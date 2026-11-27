import { and, eq, inArray } from "drizzle-orm";
import type { Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { antrean, HARI_SURAT_MAKS, kunjungan, kunjunganObat, pasien } from "../../db/schema/pasien";
import { kodeAktif } from "../katalog/penyakit";
import { alergiKena, BATAS_WAKIL, bolehDiwakilkan, formatNomor, type Vital } from "../../lib/rumus/pemeriksaan";
import { catatAktivitas } from "../audit/catat";
import { jejakUbah, type Pelaku } from "../belanja/dasar";
import type { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { terbitkanSurat } from "./surat";
import { keluarkanFefo } from "./stokKeluar";

export const HASIL_BIASA = ["kembali", "istirahat", "rujuk"] as const;
export const HASIL_WAKIL = ["cukup", "datang"] as const;
const SEMUA_HASIL = [...HASIL_BIASA, ...HASIL_WAKIL] as const;
const VITAL_KUNCI = ["suhu", "tensi", "nadi", "napas", "spo2", "gds", "bb", "nyeri"] as const;
const tolak = (pesan: string) => new GalatSedia("PEMERIKSAAN_TIDAK_SAH", { pesan });

export type TakTerlayani = { obatId: string; diminta: number };

export type Draf = {
  vital: Vital; keluhan: string; kode: string[]; obat: { obatId: string; jumlah: number; aturan: string }[]; takTerlayani?: TakTerlayani[];
  tindakan: string[]; catatan: string; hasil: (typeof SEMUA_HASIL)[number]; hariSurat: number;
  rujukTujuan: string; alasanRujuk: string; kabariWali: boolean;
};

/** Kode ada di Katalog dan masih aktif (penyakit yang diarsipkan tidak bisa dipilih untuk kunjungan baru). */
async function pastikanKodeSah(tx: Tx, klinikId: string, kode: readonly string[]): Promise<void> {
  const sah = await kodeAktif(tx, klinikId);
  if (kode.some((c) => !sah.has(c))) throw new GalatSedia("DATA_TIDAK_SAH");
}

/** Isian kunjungan dari badan permintaan (snake_case). Bentuk salah → DATA_TIDAK_SAH. */
export function bacaDraf(m: Masukan, aturanSah: readonly string[]): Draf {
  const v = m.objek("vital");
  const vital: Vital = {};
  for (const k of VITAL_KUNCI) { const t = v.teksOpsional(k)?.trim(); if (t) vital[k] = t; }
  return {
    vital, keluhan: m.teks("keluhan", { kosong: true }).trim(), kode: [...new Set(m.teksDaftar("kode"))],
    obat: m.daftar("obat", (o) => ({ obatId: o.uuid("obat_id"), jumlah: o.bulat("jumlah"), aturan: o.pilihan("aturan", aturanSah) })),
    takTerlayani: m.mentah("tak_terlayani") === undefined ? [] : m.daftar("tak_terlayani", (t) => ({ obatId: t.uuid("obat_id"), diminta: t.bulat("diminta") })),
    tindakan: m.teksDaftar("tindakan"), catatan: m.teks("catatan", { kosong: true }),
    hasil: m.pilihan("hasil", SEMUA_HASIL), hariSurat: m.bulat("hari_surat"),
    rujukTujuan: m.teks("rujuk_tujuan", { kosong: true }), alasanRujuk: m.teks("alasan_rujuk", { kosong: true }).trim(), kabariWali: m.mentah("kabari_wali") === true,
  };
}

const kunjunganAktif = async (tx: Tx, klinikId: string, antreanId: string) => {
  const [k] = await tx.select().from(kunjungan).where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.antreanId, antreanId), inArray(kunjungan.status, ["berjalan", "jeda"]))).for("update");
  if (!k) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  return k;
};

/** Permintaan yang tinggal selisihnya: diminta lebih banyak dari jumlah akhir di daftar obat (0 bila obatnya diganti). Obat harus milik klinik ini. */
async function hitungTakTerlayani(tx: Tx, klinikId: string, d: Draf): Promise<(TakTerlayani & { diberikan: number })[]> {
  const diminta = d.takTerlayani ?? [];
  if (!diminta.length) return [];
  const ids = [...new Set(diminta.map((t) => t.obatId))];
  const ada = await tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, klinikId), inArray(obat.id, ids)));
  if (ada.length !== ids.length) throw new GalatSedia("DATA_TIDAK_SAH");
  const diberikan = (obatId: string) => d.obat.filter((o) => o.obatId === obatId).reduce((s, o) => s + o.jumlah, 0);
  return ids.map((obatId) => ({ obatId, diminta: Math.max(...diminta.filter((t) => t.obatId === obatId).map((t) => t.diminta)), diberikan: diberikan(obatId) }))
    .filter((t) => t.diminta > t.diberikan);
}

/** Menyimpan isian apa adanya (Jeda). Baris obat diganti seluruhnya. */
export async function simpanDraf(tx: Tx, p: Pelaku, antreanId: string, d: Draf): Promise<typeof kunjungan.$inferSelect> {
  const k = await kunjunganAktif(tx, p.klinikId, antreanId);
  await pastikanKodeSah(tx, p.klinikId, d.kode.filter((c) => !k.kodePenyakit?.includes(c))); // kode lama dari draf yang sama tetap boleh
  // Obat dari isian pengguna: wajib milik klinik ini (kunci asing obat tidak membawa klinik).
  const ids = [...new Set(d.obat.map((o) => o.obatId))];
  if (ids.length) {
    const ada = await tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, p.klinikId), inArray(obat.id, ids)));
    if (ada.length !== ids.length || ids.length !== d.obat.length) throw new GalatSedia("DATA_TIDAK_SAH");
  }
  const takTerlayani = await hitungTakTerlayani(tx, p.klinikId, d);
  const [baru] = await tx.update(kunjungan).set({
    vital: d.vital, takTerlayani, keluhan: d.keluhan, kodePenyakit: d.kode, tindakan: d.tindakan, catatan: d.catatan, hasil: d.hasil,
    hariSurat: d.hasil === "istirahat" ? d.hariSurat : null, rujukTujuan: d.hasil === "rujuk" ? d.rujukTujuan : null,
    alasanRujuk: d.hasil === "rujuk" ? d.alasanRujuk : null, kabariWali: d.hasil === "rujuk" ? d.kabariWali : null, ...jejakUbah(kunjungan, p.penggunaId),
  }).where(eq(kunjungan.id, k.id)).returning();
  await tx.delete(kunjunganObat).where(eq(kunjunganObat.kunjunganId, k.id));
  if (d.obat.length) await tx.insert(kunjunganObat).values(d.obat.map((o) => ({ klinikId: p.klinikId, kunjunganId: k.id, obatId: o.obatId, jumlah: String(o.jumlah), aturan: o.aturan, createdBy: p.penggunaId })));
  return baru;
}

/** §4.3: periksa dulu, lalu stok keluar (ED terdekat dulu), kunjungan dan antrean selesai, semua dalam satu transaksi. */
export async function selesaikan(tx: Tx, p: Pelaku, antreanId: string, d: Draf, sekarang: Date, wakilAturan: { maks: number; obat: string[] | null } = { maks: BATAS_WAKIL, obat: null }): Promise<void> {
  if (!d.kode.length) throw tolak('Pilih minimal satu penyakit (boleh "Belum pasti").');
  await pastikanKodeSah(tx, p.klinikId, d.kode).catch(() => { throw tolak('Pilih minimal satu penyakit (boleh "Belum pasti").'); });
  if (d.hasil === "istirahat" && (d.hariSurat < 1 || d.hariSurat > HARI_SURAT_MAKS)) throw new GalatSedia("DATA_TIDAK_SAH");
  if (d.hasil === "rujuk" && !d.alasanRujuk) throw tolak("Tulis alasan rujukan dulu.");
  const [a] = await tx.select().from(antrean).where(and(eq(antrean.id, antreanId), eq(antrean.klinikId, p.klinikId), eq(antrean.status, "dipanggil"))).for("update");
  if (!a) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  const [orang] = await tx.select({ alergi: pasien.alergi }).from(pasien).where(eq(pasien.id, a.pasienId));
  const wakil = a.seri === "W";
  if ((HASIL_WAKIL as readonly string[]).includes(d.hasil) !== wakil) throw tolak(wakil ? "Kunjungan diwakilkan hanya bisa Cukup obat atau Minta datang sendiri." : "Hasil itu hanya untuk kunjungan diwakilkan.");
  const daftarObat = d.obat.length ? await tx.select({ id: obat.id, nama: obat.nama, golongan: obat.golonganObat }).from(obat).where(and(eq(obat.klinikId, p.klinikId), inArray(obat.id, d.obat.map((o) => o.obatId)))) : [];
  for (const o of d.obat) {
    const obatTercatat = daftarObat.find((x) => x.id === o.obatId);
    if (!obatTercatat || o.jumlah < 1) throw new GalatSedia("DATA_TIDAK_SAH");
    if (wakil && !bolehDiwakilkan(obatTercatat, wakilAturan.obat)) throw tolak(`Diwakilkan: ${obatTercatat.nama} tidak termasuk obat yang boleh diambilkan teman (hanya obat bebas pilihan perawat).`);
    if (wakil && o.jumlah > wakilAturan.maks) throw tolak(`Diwakilkan: paling banyak ${wakilAturan.maks} per obat.`);
    if (obatTercatat.golongan === "keras") throw tolak(`${obatTercatat.nama} obat keras: perlu pelimpahan dokter.`);
    const kena = alergiKena(orang?.alergi ?? [], obatTercatat.nama);
    if (kena) throw tolak(`Ada obat yang cocok dengan alergi ${kena}. Hapus dulu.`);
  }
  const k = await simpanDraf(tx, p, antreanId, wakil ? { ...d, vital: {} } : d);
  for (const o of d.obat) await keluarkanFefo(tx, p, k.id, o.obatId, o.jumlah, sekarang);
  await tx.update(kunjungan).set({ status: "selesai", selesai: sekarang, perawatId: p.penggunaId, ...jejakUbah(kunjungan, p.penggunaId) }).where(eq(kunjungan.id, k.id));
  if (d.hasil === "istirahat") await terbitkanSurat(tx, p, k.id, "SK", sekarang);
  if (d.hasil === "rujuk") await terbitkanSurat(tx, p, k.id, "RJ", sekarang);
  await tx.update(antrean).set({ status: "selesai", ...jejakUbah(antrean, p.penggunaId) }).where(eq(antrean.id, a.id));
  await catatAktivitas(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Kunjungan", objekJenis: "kunjungan", objekId: k.id, apa: `Kunjungan ${formatNomor(a.seri, a.urut)} selesai`, isiKlinis: true });
}
