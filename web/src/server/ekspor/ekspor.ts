import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { berkasBelanja, nota } from "../../db/schema/belanja";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { kunjungan, pasien } from "../../db/schema/pasien";
import { kunjunganObat } from "../../db/schema/pasien";
import { pengguna } from "../../db/schema/orang";
import { pemasok } from "../../db/schema/pengadaan";
import { danaMasuk, talangan } from "../../db/schema/uang";
import { biayaLayanan, biayaObat, nilaiJasa } from "../../lib/rumus/biaya";
import { hariIni } from "../../lib/rumus/stok";
import { ZONA_KLINIK } from "../../lib/zona";
import { catatAktivitas } from "../audit/catat";
import { bacaBaris } from "../biaya/baca";
import { daftarTarif } from "../pengaturan/baca";

type Conn = Tx | typeof db;
export type Dataset = { id: string; nama: string; ket: string; kesehatan: boolean; uang: boolean; berkas: string };
export type Berkas = { kepala: string[]; baris: (string | number)[][] };

/** Daftar ekspor (pengaturan.md §3.16). `kesehatan` = hak "Ekspor data kesehatan"; `uang` = hanya pembaca yang boleh melihat rupiah. */
export const DATASET: readonly Dataset[] = [
  { id: "mhs", nama: "Pasien (mahasiswi & pegawai)", ket: "Identitas, unit, asrama, kamar, status", kesehatan: true, uang: false, berkas: "mahasiswi-pegawai" },
  { id: "kunjungan", nama: "Kunjungan", ket: "Riwayat pemeriksaan, diagnosis, hasil, obat", kesehatan: true, uang: false, berkas: "kunjungan" },
  { id: "stok", nama: "Stok per batch", ket: "Tiap batch dengan ED dan sisa", kesehatan: false, uang: false, berkas: "stok-per-batch" },
  { id: "katalog", nama: "Katalog obat", ket: "Obat, golongan, satuan", kesehatan: false, uang: false, berkas: "katalog-obat" },
  { id: "pemasok", nama: "Pemasok", ket: "Tempat beli, kontak, lama kirim", kesehatan: false, uang: false, berkas: "pemasok" },
  { id: "belanja", nama: "Belanja & nota", ket: "Nota belanja dan nilainya", kesehatan: false, uang: true, berkas: "nota-belanja" },
  { id: "kas", nama: "Buku kas", ket: "Dana masuk dan talangan perawat", kesehatan: false, uang: true, berkas: "buku-kas" },
  { id: "biaya", nama: "Biaya pelayanan", ket: "Biaya obat, layanan, dan nilai jasa per kunjungan", kesehatan: false, uang: true, berkas: "biaya-pelayanan" },
];
export const cariDataset = (id: string): Dataset | undefined => DATASET.find((d) => d.id === id);

const SEJAK_AWAL = "2000-01-01"; // sebelum SEDIA dipakai: semua kunjungan selesai
const tanggalLokal = (kolom: typeof kunjungan.mulai) => sql<string>`(${kolom} AT TIME ZONE ${sql.raw(`'${ZONA_KLINIK}'`)})::date::text`;

/** Isi berkas ekspor. Harga hanya bila `lihatRupiah`. Dibuat di server: yang tidak berhak tidak pernah menerima kolom itu. */
export async function bangunEkspor(conn: Conn, klinikId: string, id: string, lihatRupiah: boolean, sekarang = new Date()): Promise<Berkas> {
  switch (id) {
    case "mhs": {
      const rows = await conn.select().from(pasien).where(and(eq(pasien.klinikId, klinikId), inArray(pasien.jenis, ["mahasiswi", "pegawai"]))).orderBy(pasien.nama);
      return { kepala: ["Jenis", "Nomor identitas", "Nama", "Unit", "Angkatan", "Asrama", "Kamar", "Status"], baris: rows.map((p) => [p.jenis, p.nomorIdentitas, p.nama, p.unit, p.angkatan ?? "", p.asrama ?? "", p.kamar ?? "", p.status]) };
    }
    case "kunjungan": {
      const [rows, obatRows] = await Promise.all([
        conn.select({ k: kunjungan, nim: pasien.nomorIdentitas, nama: pasien.nama, tanggal: tanggalLokal(kunjungan.mulai) }).from(kunjungan).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
          .where(eq(kunjungan.klinikId, klinikId)).orderBy(desc(kunjungan.mulai)),
        conn.select({ kunjunganId: kunjunganObat.kunjunganId, nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat).innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(eq(kunjunganObat.klinikId, klinikId)),
      ]);
      const obatPer = new Map<string, string[]>();
      for (const o of obatRows) obatPer.set(o.kunjunganId, [...(obatPer.get(o.kunjunganId) ?? []), `${o.nama} ${Number(o.jumlah)}`]);
      return { kepala: ["Tanggal", "Nomor antrean", "Nomor identitas", "Nama", "Diagnosis (ICD-10)", "Hasil", "Status", "Obat"],
        baris: rows.map(({ k, nim, nama, tanggal }) => [tanggal, k.nomorAntrean ?? "", nim, nama, (k.kodePenyakit ?? []).join(", "), k.hasil ?? "", k.status, (obatPer.get(k.id) ?? []).join("; ")]) };
    }
    case "stok": {
      const sisa = sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`;
      const rows = await conn.select({ obat: obat.nama, satuan: obat.satuanJual, no: batch.noBatch, ed: batch.ed, status: batch.status, harga: sql<string>`coalesce(${batch.hargaBeli}, ${obat.hargaBeliAcuan}, 0)`, sisa })
        .from(batch).innerJoin(obat, eq(obat.id, batch.obatId)).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id)).where(eq(batch.klinikId, klinikId)).groupBy(batch.id, obat.id).orderBy(obat.nama, batch.ed);
      return { kepala: ["Obat", "Satuan", "No. batch", "ED", "Status", "Sisa", ...(lihatRupiah ? ["Harga beli"] : [])], baris: rows.map((r) => [r.obat, r.satuan, r.no, r.ed, r.status, Number(r.sisa), ...(lihatRupiah ? [Number(r.harga)] : [])]) };
    }
    case "katalog": {
      const rows = await conn.select().from(obat).where(eq(obat.klinikId, klinikId)).orderBy(obat.nama);
      return { kepala: ["Nama", "Zat aktif", "Kekuatan", "Bentuk", "Golongan", "Satuan", "Aktif", ...(lihatRupiah ? ["Harga acuan"] : [])],
        baris: rows.map((o) => [o.nama, o.zatAktif ?? "", o.kekuatan ?? "", o.bentuk ?? "", o.golonganObat, o.satuanJual, o.aktif ? "ya" : "tidak", ...(lihatRupiah ? [o.hargaBeliAcuan ?? ""] : [])]) };
    }
    case "pemasok": {
      const rows = await conn.select().from(pemasok).where(eq(pemasok.klinikId, klinikId)).orderBy(pemasok.nama);
      return { kepala: ["Nama", "Jenis", "Alamat", "Telepon", "Lama kirim (hari)", "Aktif"], baris: rows.map((p) => [p.nama, p.jenis, p.alamat ?? "", p.teleponWa ?? "", p.lamaKirimHari ?? "", p.aktif ? "ya" : "tidak"]) };
    }
    case "belanja": {
      const rows = await conn.select({ no: nota.no, berkas: berkasBelanja.no, tanggal: nota.tanggal, tempat: nota.tempatBeli, nilai: nota.nilai, sumber: nota.sumber }).from(nota)
        .innerJoin(berkasBelanja, eq(berkasBelanja.id, nota.berkasId)).where(eq(nota.klinikId, klinikId)).orderBy(asc(nota.tanggal), asc(nota.no));
      return { kepala: ["Nota", "Berkas", "Tanggal", "Tempat beli", "Nilai", "Sumber"], baris: rows.map((r) => [r.no, r.berkas, r.tanggal, r.tempat, r.nilai, r.sumber]) };
    }
    case "kas": {
      const [masuk, talang] = await Promise.all([
        conn.select().from(danaMasuk).where(eq(danaMasuk.klinikId, klinikId)),
        conn.select({ t: talangan, oleh: pengguna.nama }).from(talangan).innerJoin(pengguna, eq(pengguna.id, talangan.dibayarOleh)).where(eq(talangan.klinikId, klinikId)),
      ]);
      const baris: [string, string, string, number, string][] = [
        ...masuk.map((m): [string, string, string, number, string] => [m.tanggal, "Dana masuk", m.keterangan, m.jumlah, "Diterima"]),
        ...talang.map(({ t, oleh }): [string, string, string, number, string] => [hariIni(t.dibayarPada), "Talangan", `${t.tempatBeli} (${oleh})`, -t.nilai, t.digantiPada ? `Diganti ${t.digantiPada}` : "Belum diganti"]),
      ];
      return { kepala: ["Tanggal", "Jenis", "Keterangan", "Jumlah (masuk +, keluar −)", "Status"], baris: baris.sort((a, b) => a[0].localeCompare(b[0])) };
    }
    case "biaya": {
      const [rows, versi] = await Promise.all([bacaBaris(conn, klinikId, SEJAK_AWAL, hariIni(sekarang), false), daftarTarif(conn, klinikId)]);
      return { kepala: ["Tanggal", "Nomor", "Penanggung", "Biaya obat", "Biaya layanan", "Nilai jasa (memo)"], baris: rows.map((r) => [r.tanggal, r.nomor, r.penanggung, biayaObat(r), biayaLayanan(r, versi), nilaiJasa(r, versi)]) };
    }
  }
  return { kepala: [], baris: [] };
}

/** Pengunduhan tercatat atas nama pengguna (sama dengan ekspor Catatan aktivitas). */
export async function catatEksporData(tx: Tx, klinikId: string, penggunaId: string, d: Dataset, jumlah: number): Promise<void> {
  await catatAktivitas(tx, { klinikId, penggunaId, jenis: "Ekspor data", objekJenis: "ekspor", objekId: null, apa: `Ekspor ${d.nama}`, sesudah: `${jumlah} baris (CSV)` });
}
export const namaBerkas = (d: Dataset, sekarang: Date): string => `${d.berkas}-${hariIni(sekarang)}.csv`;
