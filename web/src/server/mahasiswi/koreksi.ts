import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { kunjungan, kunjunganObat, koreksiKunjungan, type IsiKoreksi } from "../../db/schema/pasien";
import { tglPendek } from "../../lib/tanggal";
import { hariIni } from "../../lib/rumus/stok";
import { labelHasil, MAKS_TEKS_HASIL, MAKS_TEKS_OBAT, teksObat } from "../../lib/mahasiswi/riwayat";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { kodeAktif, namaPenyakit } from "../katalog/penyakit";
import { cariPasienByNomor } from "../pasien/pasien";
import { perluKlinis, type SesiMahasiswi } from "./hak";

type Conn = Tx | typeof db;
export type Gagal = { galat: Record<string, string> };
export type MasukanKoreksi = { kodePenyakit: string; obat: string; hasil: string; alasan: string };
export type VersiKoreksi = { kapan: Date; oleh: string | null; alasan: string; sebelum: IsiKoreksi; sesudah: IsiKoreksi };

/**
 * KEPUTUSAN (mahasiswi.md §13 butir 11): koreksi hanya mengubah catatan klinis di riwayat. Stok, mutasi stok, dan biaya TIDAK disesuaikan:
 * baris `kunjungan` dan `kunjungan_obat` tidak disentuh, versi lama tetap terbaca di `koreksi_kunjungan`. Obat yang salah keluar gudang
 * dikoreksi lewat Stok (retur atau opname), bukan lewat sini.
 */
export async function simpanKoreksi(sesi: SesiMahasiswi, nomor: string, kunjunganId: string, m: MasukanKoreksi, conn: Conn = db): Promise<Gagal | { berubah: boolean }> {
  perluKlinis(sesi, "kerjakan");
  const galat: Record<string, string> = {};
  if (!m.alasan.trim()) galat.alasan = "Alasan wajib diisi.";
  if (!m.hasil.trim()) galat.hasil = "Hasil tidak boleh kosong.";
  if (m.hasil.length > MAKS_TEKS_HASIL) galat.hasil = `Hasil paling banyak ${MAKS_TEKS_HASIL} huruf.`;
  if (m.obat.length > MAKS_TEKS_OBAT) galat.obat = `Obat paling banyak ${MAKS_TEKS_OBAT} huruf.`;
  if (Object.keys(galat).length) return { galat };

  return (conn as typeof db).transaction(async (tx): Promise<Gagal | { berubah: boolean }> => {
    const p = await cariPasienByNomor(sesi.klinikId, nomor, tx);
    if (!p) throw new GalatSedia("TIDAK_DITEMUKAN");
    const [k] = await tx.select().from(kunjungan)
      .where(and(eq(kunjungan.klinikId, sesi.klinikId), eq(kunjungan.id, kunjunganId), eq(kunjungan.pasienId, p.id), eq(kunjungan.status, "selesai")))
      .for("update"); // dua koreksi serentak: yang kedua membaca versi terbaru
    if (!k) throw new GalatSedia("TIDAK_DITEMUKAN");
    const sebelum = await isiTerkini(tx, sesi.klinikId, k);
    const kode = m.kodePenyakit.trim();
    // Kode yang sama dengan kode utama sekarang = tidak diubah; kunjungan berkode ganda tidak kehilangan kode lain.
    if (kode !== sebelum.kodePenyakit[0] && !(await kodeAktif(tx, sesi.klinikId)).has(kode)) return { galat: { kodePenyakit: "Pilih penyakit dari daftar." } };
    const sesudah: IsiKoreksi = { kodePenyakit: kode === sebelum.kodePenyakit[0] ? sebelum.kodePenyakit : [kode], obat: m.obat.trim(), hasil: m.hasil.trim() };
    const nama = await namaPenyakit(tx, sesi.klinikId, [...sebelum.kodePenyakit, ...sesudah.kodePenyakit]);
    const tampilKode = (c: string[]) => (c.length ? c.map((x) => `${nama.get(x) ?? x} (${x})`).join(", ") : "—");
    const beda = {
      Penyakit: sebelum.kodePenyakit.join() !== sesudah.kodePenyakit.join() ? [tampilKode(sebelum.kodePenyakit), tampilKode(sesudah.kodePenyakit)] : null,
      Obat: sebelum.obat !== sesudah.obat ? [sebelum.obat || "—", sesudah.obat || "—"] : null,
      Hasil: sebelum.hasil !== sesudah.hasil ? [sebelum.hasil, sesudah.hasil] : null,
    };
    const berubah = Object.entries(beda).filter((e): e is [string, string[]] => e[1] !== null);
    if (!berubah.length) return { galat: { form: "Belum ada yang diubah. Ubah penyakit, obat, atau hasil dulu." } };

    await tx.insert(koreksiKunjungan).values({ klinikId: sesi.klinikId, kunjunganId: k.id, sebelum, sesudah, alasan: m.alasan.trim(), createdBy: sesi.penggunaId, createdAt: sql`clock_timestamp()` });
    await catatAktivitas(tx, {
      klinikId: sesi.klinikId, penggunaId: sesi.penggunaId, jenis: "Kunjungan", objekJenis: "kunjungan", objekId: k.id, isiKlinis: true,
      apa: `Koreksi kunjungan ${tglPendek(hariIni(k.mulai))} · ${p.nomorIdentitas}`, alasan: m.alasan.trim(),
      sebelum: Object.fromEntries(berubah.map(([l, v]) => [l, v[0]])), sesudah: Object.fromEntries(berubah.map(([l, v]) => [l, v[1]])),
    });
    return { berubah: true };
  });
}

/** Isi klinis kunjungan sekarang: `sesudah` koreksi terbaru, atau isi asli bila belum pernah dikoreksi. */
async function isiTerkini(conn: Conn, klinikId: string, k: typeof kunjungan.$inferSelect): Promise<IsiKoreksi> {
  const [terbaru] = await conn.select({ sesudah: koreksiKunjungan.sesudah }).from(koreksiKunjungan)
    .where(and(eq(koreksiKunjungan.klinikId, klinikId), eq(koreksiKunjungan.kunjunganId, k.id))).orderBy(desc(koreksiKunjungan.createdAt)).limit(1);
  if (terbaru) return terbaru.sesudah;
  const daftar = await conn.select({ nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat).innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(eq(kunjunganObat.kunjunganId, k.id));
  return { kodePenyakit: k.kodePenyakit ?? [], obat: teksObat(daftar.map((d) => ({ nama: d.nama, jumlah: Number(d.jumlah) }))), hasil: labelHasil(k.hasil, k.hariSurat, k.rujukTujuan).teks };
}

/** Semua versi koreksi per kunjungan, terbaru dulu (untuk kotak kuning di riwayat). */
export async function bacaKoreksi(conn: Conn, klinikId: string, kunjunganIds: string[]): Promise<Map<string, VersiKoreksi[]>> {
  if (!kunjunganIds.length) return new Map();
  const baris = await conn.select({ kunjunganId: koreksiKunjungan.kunjunganId, kapan: koreksiKunjungan.createdAt, alasan: koreksiKunjungan.alasan, sebelum: koreksiKunjungan.sebelum, sesudah: koreksiKunjungan.sesudah, oleh: pengguna.namaPendek, olehNama: pengguna.nama })
    .from(koreksiKunjungan).leftJoin(pengguna, eq(pengguna.id, koreksiKunjungan.createdBy))
    .where(and(eq(koreksiKunjungan.klinikId, klinikId), inArray(koreksiKunjungan.kunjunganId, kunjunganIds))).orderBy(desc(koreksiKunjungan.createdAt));
  const peta = new Map<string, VersiKoreksi[]>();
  for (const b of baris) peta.set(b.kunjunganId, [...(peta.get(b.kunjunganId) ?? []), { kapan: b.kapan, oleh: b.oleh ?? b.olehNama, alasan: b.alasan, sebelum: b.sebelum, sesudah: b.sesudah }]);
  return peta;
}
