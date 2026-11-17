import { and, eq, inArray, min, ne, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { nomorDokumen } from "../../db/schema/audit";
import { antrean, kunjungan, pasien } from "../../db/schema/pasien";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import type { Pelaku } from "../belanja/dasar";
import { jejakUbah } from "../belanja/dasar";
import { mulaiKunjungan } from "../pasien/pasien";

export type Antrean = typeof antrean.$inferSelect;
export const SERI_BIASA = "A";
export const SERI_DARURAT = "D";
export const SERI_WAKIL = "W";
const KEPERLUAN: Record<string, string> = { A: "Berobat", D: "Darurat", W: "Diwakilkan" };
const BASIS_WAKTU = 36; // basis 36: nomor tamu pendek
const MASIH_ANTRE = ["menunggu", "dipanggil", "dilewati"] as const;

const kunciAntrean = async (tx: Tx, klinikId: string, id: string, status: readonly Antrean["status"][]): Promise<Antrean> => {
  const [a] = await tx.select().from(antrean).where(and(eq(antrean.id, id), eq(antrean.klinikId, klinikId))).for("update");
  if (!a) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!status.includes(a.status)) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  return a;
};

/** Nomor naik satu secara atomik per seri per hari; tidak dipakai ulang. */
async function urutBerikut(tx: Tx, klinikId: string, tanggal: string, seri: string): Promise<number> {
  const [r] = await tx.insert(nomorDokumen).values({ klinikId, jenis: `antrean-${seri}`, periode: tanggal, terakhir: 1 }).onConflictDoUpdate({
    target: [nomorDokumen.klinikId, nomorDokumen.jenis, nomorDokumen.periode],
    set: { terakhir: sql`${nomorDokumen.terakhir} + 1`, updatedAt: sql`now()`, version: sql`${nomorDokumen.version} + 1` },
  }).returning({ terakhir: nomorDokumen.terakhir });
  return r.terakhir;
}

/** Nomor yang diterima: baris antrean dan apakah baru dibuat (false = orang itu sudah punya nomor aktif hari ini). */
export type HasilNomor = { antrean: Antrean; baru: boolean };
type OpsiNomor = { seri?: string; diambilOleh?: string; keperluan?: string };

/**
 * Memberi nomor di akhir antrean (seri D disisipkan sebelum nomor biasa pertama, setelah D lain). Orang yang masih antre hari ini
 * mendapat nomornya yang lama; atomik per orang dan per hari lewat kunci antrean_nomor_uniq dan penomoran bertingkat.
 */
export async function ambilNomor(tx: Tx, p: Pelaku, pasienId: string, sekarang: Date, o: OpsiNomor = {}): Promise<HasilNomor> {
  const seri = o.seri ?? SERI_BIASA;
  if (o.diambilOleh) {
    const [teman] = await tx.select({ id: pasien.id }).from(pasien).where(and(eq(pasien.id, o.diambilOleh), eq(pasien.klinikId, p.klinikId), eq(pasien.jenis, "mahasiswi"), eq(pasien.status, "aktif")));
    if (!teman) throw new GalatSedia("TIDAK_DITEMUKAN");
  }
  const tanggal = hariIni(sekarang);
  const [orang] = await tx.select({ id: pasien.id, status: pasien.status }).from(pasien).where(and(eq(pasien.id, pasienId), eq(pasien.klinikId, p.klinikId))).for("update");
  if (!orang || orang.status !== "aktif") throw new GalatSedia("TIDAK_DITEMUKAN");
  const [ada] = await tx.select().from(antrean).where(and(eq(antrean.klinikId, p.klinikId), eq(antrean.tanggal, tanggal), eq(antrean.pasienId, pasienId), inArray(antrean.status, [...MASIH_ANTRE])));
  if (ada) return { antrean: ada, baru: false };
  const urut = await urutBerikut(tx, p.klinikId, tanggal, seri);
  let posisi = urut;
  if (seri === SERI_DARURAT) {
    // Sebelum nomor biasa pertama yang menunggu; nomor biasa bergeser satu supaya D lebih dulu tetap lebih dulu.
    const [depan] = await tx.select({ p: min(antrean.posisi) }).from(antrean).where(and(eq(antrean.klinikId, p.klinikId), eq(antrean.tanggal, tanggal), eq(antrean.status, "menunggu"), ne(antrean.seri, SERI_DARURAT)));
    if (depan?.p !== null && depan?.p !== undefined) {
      posisi = depan.p;
      await tx.update(antrean).set({ posisi: sql`${antrean.posisi} + 1` }).where(and(eq(antrean.klinikId, p.klinikId), eq(antrean.tanggal, tanggal), eq(antrean.status, "menunggu"), ne(antrean.seri, SERI_DARURAT)));
    }
  }
  const [baru] = await tx.insert(antrean).values({
    klinikId: p.klinikId, tanggal, seri, urut, pasienId, keperluan: o.keperluan ?? KEPERLUAN[seri], jamDaftar: sekarang, posisi, diambilOleh: o.diambilOleh, createdBy: p.penggunaId,
  }).returning();
  return { antrean: baru, baru: true };
}

/** Nomor di akhir antrean untuk orang itu (nomor lama bila masih antre). */
export async function daftarkan(tx: Tx, p: Pelaku, pasienId: string, sekarang: Date, o: { seri?: string; diambilOleh?: string } = {}): Promise<Antrean> {
  return (await ambilNomor(tx, p, pasienId, sekarang, o)).antrean;
}

/** Memanggil: yang sedang diperiksa dijeda dulu (kembali ke depan antrean). Kunjungan jeda dilanjutkan; selain itu dibuat baru. */
export async function panggil(tx: Tx, p: Pelaku, antreanId: string, sekarang: Date): Promise<Antrean> {
  const a = await kunciAntrean(tx, p.klinikId, antreanId, ["menunggu", "dilewati"]);
  const [sedang] = await tx.select({ id: antrean.id }).from(antrean).where(and(eq(antrean.klinikId, p.klinikId), eq(antrean.tanggal, a.tanggal), eq(antrean.status, "dipanggil")));
  if (sedang) await jeda(tx, p, sedang.id);
  const [baru] = await tx.update(antrean).set({ status: "dipanggil", kaliPanggil: a.kaliPanggil + 1, ...jejakUbah(antrean, p.penggunaId) }).where(eq(antrean.id, a.id)).returning();
  const [lama] = await tx.select({ id: kunjungan.id }).from(kunjungan).where(and(eq(kunjungan.antreanId, a.id), eq(kunjungan.status, "jeda"))).for("update");
  if (lama) await tx.update(kunjungan).set({ status: "berjalan", perawatId: p.penggunaId, ...jejakUbah(kunjungan, p.penggunaId) }).where(eq(kunjungan.id, lama.id));
  else {
    const k = await mulaiKunjungan(p.klinikId, { pasienId: a.pasienId, perawatId: p.penggunaId, mulai: sekarang, nomorAntrean: formatNomor(a.seri, a.urut), darurat: a.seri === SERI_DARURAT }, tx);
    await tx.update(kunjungan).set({ antreanId: a.id }).where(eq(kunjungan.id, k.id));
  }
  return baru;
}

export async function lewati(tx: Tx, p: Pelaku, antreanId: string): Promise<void> {
  await kunciAntrean(tx, p.klinikId, antreanId, ["menunggu"]);
  await tx.update(antrean).set({ status: "dilewati", ...jejakUbah(antrean, p.penggunaId) }).where(eq(antrean.id, antreanId));
}

/** Kembali ke urutan pertama menunggu; kunjungannya berstatus jeda (isian tersimpan). */
export async function jeda(tx: Tx, p: Pelaku, antreanId: string): Promise<void> {
  await kunciAntrean(tx, p.klinikId, antreanId, ["dipanggil"]);
  const [{ depan }] = await tx.select({ depan: min(antrean.posisi) }).from(antrean).where(and(eq(antrean.klinikId, p.klinikId), eq(antrean.status, "menunggu")));
  await tx.update(antrean).set({ status: "menunggu", posisi: (depan ?? 1) - 1, ...jejakUbah(antrean, p.penggunaId) }).where(eq(antrean.id, antreanId));
  await tx.update(kunjungan).set({ status: "jeda", ...jejakUbah(kunjungan, p.penggunaId) }).where(and(eq(kunjungan.antreanId, antreanId), eq(kunjungan.status, "berjalan")));
}

/** Orangnya tidak kembali ke antrean dan tidak masuk Selesai/Dilewati; alasan tercatat tanpa isi klinis terbuka bagi Keuangan. */
export async function batalkan(tx: Tx, p: Pelaku, antreanId: string, alasan: string): Promise<void> {
  const a = await kunciAntrean(tx, p.klinikId, antreanId, ["dipanggil"]);
  await tx.update(antrean).set({ status: "batal", ...jejakUbah(antrean, p.penggunaId) }).where(eq(antrean.id, a.id));
  const [k] = await tx.update(kunjungan).set({ status: "batal", alasanBatal: alasan, selesai: sql`now()`, ...jejakUbah(kunjungan, p.penggunaId) }).where(and(eq(kunjungan.antreanId, a.id), eq(kunjungan.status, "berjalan"))).returning({ id: kunjungan.id });
  await catatAktivitas(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Pembatalan", objekJenis: "kunjungan", objekId: k?.id ?? null, apa: `Kunjungan ${formatNomor(a.seri, a.urut)} dibatalkan`, alasan, isiKlinis: true });
}

/** Tamu hanya lewat Darurat: tanpa buku induk lengkap, tanpa riwayat. */
export async function buatTamu(tx: Tx, p: Pelaku, nama: string, sekarang: Date): Promise<string> {
  const [t] = await tx.insert(pasien).values({
    klinikId: p.klinikId, jenis: "tamu", nomorIdentitas: `T-${sekarang.getTime().toString(BASIS_WAKTU)}`, nama, unit: "Tamu · darurat", sumber: "manual", createdBy: p.penggunaId,
  }).returning({ id: pasien.id });
  await catatAktivitas(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Data pasien", objekJenis: "pasien", objekId: t.id, apa: `Tamu ${nama} dibuat lewat Darurat`, isiKlinis: true });
  return t.id;
}
