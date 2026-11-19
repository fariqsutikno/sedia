import { and, desc, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { pengajuanStok } from "../../db/schema/opname";
import { pengguna } from "../../db/schema/orang";
import {
  MAKS_ALASAN_TOLAK, MAKS_CATATAN, MAKS_JUMLAH_PENGAJUAN, NAMA_ALASAN, type AlasanSelisih, type JenisPengajuan, type StatusOpname,
} from "../../lib/opname";
import { nilaiPengajuan, selisihPengajuan } from "../../lib/rumus/opname";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import type { Pelaku } from "../belanja/dasar";
import { GalatSedia } from "../galat";
import { catatMutasi } from "./mutasi";

type Conn = Tx | typeof db;
const PECAHAN_PER_SATUAN = 100;
const bulat = (n: number) => Math.round(n * PECAHAN_PER_SATUAN) / PECAHAN_PER_SATUAN;
const RIWAYAT_MAKS = 30;
const tidakSah = (pesan: string) => new GalatSedia("PENGAJUAN_STOK_TIDAK_SAH", { pesan });

/** Jenis mutasi dan dokumen yang ditulis saat disetujui. Rusak memakai `pemusnahan` agar ikut "obat rusak" di cek cocok persediaan (server/biaya). */
const MUTASI_PENGAJUAN = {
  rusak: { jenis: "pemusnahan", dokumen: "lapor_rusak" },
  koreksi: { jenis: "penyesuaian", dokumen: "koreksi_jumlah" },
} as const;
const kataJenis = (j: JenisPengajuan) => (j === "rusak" ? "lapor rusak / ED" : "koreksi jumlah");
const teksAlasan = (alasan: AlasanSelisih, catatan: string | null) => (catatan ? `${NAMA_ALASAN[alasan]}: ${catatan}` : NAMA_ALASAN[alasan]);

export type MasukanPengajuan = { jenis: JenisPengajuan; batchId: string; jumlah: number; alasan: AlasanSelisih; catatan: string | null };

/**
 * Mengajukan lapor rusak / koreksi jumlah satu batch. Stok belum berubah; Keuangan (orang lain) memutuskan.
 * Server menimbang ulang stok batch: rusak tidak boleh melebihi isi batch, koreksi tidak boleh sama dengan catatan.
 */
export async function ajukanPengajuan(tx: Tx, p: Pelaku, m: MasukanPengajuan): Promise<{ id: string }> {
  if (m.jumlah > MAKS_JUMLAH_PENGAJUAN) throw tidakSah("Jumlahnya terlalu besar.");
  if (m.catatan && m.catatan.length > MAKS_CATATAN) throw new GalatSedia("DATA_TIDAK_SAH");
  const [b] = await tx.select({ id: batch.id, status: batch.status, noBatch: batch.noBatch, nama: obat.nama, satuan: obat.satuanJual, harga: sql<string>`coalesce(${batch.hargaBeli}, ${obat.hargaBeliAcuan}, 0)` })
    .from(batch).innerJoin(obat, eq(obat.id, batch.obatId))
    .where(and(eq(batch.id, m.batchId), eq(batch.klinikId, p.klinikId))).for("update", { of: batch });
  if (!b) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (b.status === "KARANTINA") throw tidakSah("Batch ini sedang di karantina. Kembalikan dulu bila perlu dihitung.");
  const [{ s }] = await tx.select({ s: sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)` }).from(mutasiStok).where(eq(mutasiStok.batchId, b.id));
  const sisa = bulat(Number(s));
  if (m.jenis === "rusak") {
    if (m.jumlah <= 0) throw tidakSah("Isi jumlah yang rusak, minimal 1.");
    if (m.jumlah > sisa) throw tidakSah(`Jumlah rusak melebihi isi batch (${sisa} ${b.satuan}).`);
  } else if (m.jumlah === sisa) {
    throw tidakSah(`Jumlahnya sama dengan catatan (${sisa} ${b.satuan}). Tidak ada yang perlu dikoreksi.`);
  }
  const [row] = await tx.insert(pengajuanStok).values({
    klinikId: p.klinikId, createdBy: p.penggunaId, jenis: m.jenis, batchId: b.id, menurutCatatan: String(sisa), jumlah: String(m.jumlah),
    harga: Number(b.harga), alasan: m.alasan, catatan: m.catatan,
  }).returning({ id: pengajuanStok.id });
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Stok opname", objekJenis: "pengajuan_stok", objekId: row.id,
    apa: `Ajukan ${kataJenis(m.jenis)} ${b.nama} batch ${b.noBatch}: ${m.jumlah} ${b.satuan}`, alasan: teksAlasan(m.alasan, m.catatan),
    sebelum: { stok: sisa }, sesudah: { status: "menunggu", jumlah: m.jumlah },
  });
  return { id: row.id };
}

/**
 * Keuangan menyetujui (mutasi bertanda + batch berubah, satu transaksi) atau menolak dengan alasan.
 * Pengaju tidak boleh memutuskan pengajuannya sendiri. Stok yang sudah tak cukup membatalkan seluruhnya (STOK_TIDAK_CUKUP).
 */
export async function putuskanPengajuan(tx: Tx, p: Pelaku, id: string, m: { setuju: boolean; alasan?: string }): Promise<void> {
  const [row] = await tx.select().from(pengajuanStok).where(and(eq(pengajuanStok.id, id), eq(pengajuanStok.klinikId, p.klinikId))).for("update");
  if (!row) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (row.status !== "menunggu") throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  if (row.createdBy === p.penggunaId) throw new GalatSedia("SETUJUI_SENDIRI");
  const alasanTolak = m.alasan?.trim();
  if (!m.setuju && (!alasanTolak || alasanTolak.length > MAKS_ALASAN_TOLAK)) throw new GalatSedia("DATA_TIDAK_SAH");
  const angka = { jenis: row.jenis, menurutCatatan: Number(row.menurutCatatan), jumlah: Number(row.jumlah) };
  if (m.setuju) {
    await catatMutasi(tx, {
      klinikId: p.klinikId, batchId: row.batchId, jenis: MUTASI_PENGAJUAN[row.jenis].jenis, jumlah: selisihPengajuan(angka),
      dokumenJenis: MUTASI_PENGAJUAN[row.jenis].dokumen, dokumenId: id, olehId: p.penggunaId,
    });
  }
  await tx.update(pengajuanStok).set({
    status: m.setuju ? "disetujui" : "ditolak", diputuskanOleh: p.penggunaId, diputuskanPada: sql`now()`, alasanTolak: m.setuju ? null : alasanTolak,
    updatedBy: p.penggunaId, updatedAt: sql`now()`, version: sql`${pengajuanStok.version} + 1`,
  }).where(eq(pengajuanStok.id, id));
  const [b] = await tx.select({ noBatch: batch.noBatch, nama: obat.nama }).from(batch).innerJoin(obat, eq(obat.id, batch.obatId)).where(eq(batch.id, row.batchId));
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Stok opname", objekJenis: "pengajuan_stok", objekId: id,
    apa: `${m.setuju ? "Setujui" : "Tolak"} ${kataJenis(row.jenis)} ${b.nama} batch ${b.noBatch}`, alasan: m.setuju ? undefined : alasanTolak,
    sebelum: { status: "menunggu" }, sesudah: { status: m.setuju ? "disetujui" : "ditolak" },
  });
}

export type RiwayatPengajuan = {
  id: string; jenis: JenisPengajuan; obatId: string; obat: string; noBatch: string; satuan: string; menurutCatatan: number; jumlah: number;
  /** Perubahan stok bertanda bila disetujui. */
  selisih: number; harga: number; nilai: number; alasan: AlasanSelisih; catatan: string | null; status: StatusOpname;
  pengaju: string; pengajuId: string | null; waktu: string; diputuskanOleh: string | null; alasanTolak: string | null;
};

/** Yang menunggu dulu, lalu terbaru. Hanya klinik pembaca; tanpa data pasien. */
export async function bacaPengajuan(conn: Conn, klinikId: string): Promise<RiwayatPengajuan[]> {
  const [baris, orang] = await Promise.all([
    conn.select({ p: pengajuanStok, obatId: obat.id, obat: obat.nama, noBatch: batch.noBatch, satuan: obat.satuanJual })
      .from(pengajuanStok).innerJoin(batch, eq(batch.id, pengajuanStok.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
      .where(eq(pengajuanStok.klinikId, klinikId))
      .orderBy(sql`(${pengajuanStok.status} = 'menunggu') desc`, desc(pengajuanStok.createdAt)).limit(RIWAYAT_MAKS),
    conn.select({ id: pengguna.id, nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengguna).where(eq(pengguna.klinikId, klinikId)),
  ]);
  const nama = new Map(orang.map((u) => [u.id, u.nama ?? u.lengkap]));
  const jam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  return baris.map(({ p, obatId, obat: namaObat, noBatch, satuan }) => {
    const angka = { jenis: p.jenis, menurutCatatan: Number(p.menurutCatatan), jumlah: Number(p.jumlah) };
    return {
      id: p.id, jenis: p.jenis, obatId, obat: namaObat, noBatch, satuan, menurutCatatan: angka.menurutCatatan, jumlah: angka.jumlah,
      selisih: selisihPengajuan(angka), harga: p.harga, nilai: nilaiPengajuan({ ...angka, harga: p.harga }), alasan: p.alasan, catatan: p.catatan, status: p.status,
      pengaju: p.createdBy ? nama.get(p.createdBy) ?? "—" : "Sistem", pengajuId: p.createdBy,
      waktu: `${hariIni(p.createdAt)} ${jam.format(p.createdAt).replace(":", ".")}`,
      diputuskanOleh: p.diputuskanOleh ? nama.get(p.diputuskanOleh) ?? "—" : null, alasanTolak: p.alasanTolak,
    };
  });
}

/** Rupiah hilang (bukan nol) bila pembaca tidak boleh melihatnya (§11.6). */
export type PengajuanTampil = Omit<RiwayatPengajuan, "harga" | "nilai"> & { nilai?: number };
export const pengajuanUntukPembaca = ({ harga, nilai, ...sisa }: RiwayatPengajuan, bolehRupiah: boolean): PengajuanTampil => {
  void harga;
  return bolehRupiah ? { ...sisa, nilai } : sisa;
};
