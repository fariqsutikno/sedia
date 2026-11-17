import { and, asc, eq } from "drizzle-orm";
import type { Tx } from "../../db";
import { kunjungan, pasien, wali } from "../../db/schema/pasien";
import { catatAktivitas } from "../audit/catat";
import type { Pelaku } from "../belanja/dasar";
import { GalatSedia } from "../galat";

const KODE_NEGARA = "62";
const NOMOR_NASIONAL_AWAL = /^0/;
const PANJANG_NOMOR_MIN = 9;
const PANJANG_NOMOR_MAKS = 15;
const SAPAAN: Record<string, string> = { Ibu: "Ibu", Ayah: "Bapak", Paman: "Bapak", Bibi: "Ibu", Kakek: "Bapak", Nenek: "Ibu" };
const tolak = (pesan: string) => new GalatSedia("PEMERIKSAAN_TIDAK_SAH", { pesan });

/** 0812-3301-1011 → 6281233011011; selain angka dibuang. Bentuk tak masuk akal → null. */
export function nomorWa(hp: string): string | null {
  const angka = hp.replace(/\D/g, "").replace(NOMOR_NASIONAL_AWAL, KODE_NEGARA);
  return angka.startsWith(KODE_NEGARA) && angka.length >= PANJANG_NOMOR_MIN && angka.length <= PANJANG_NOMOR_MAKS ? angka : null;
}

/**
 * Tautan WhatsApp (klik-untuk-chat) ke wali yang disetujui mahasiswi, untuk kunjungan yang dirujuk dengan "Kabari wali".
 * Pesan hanya memuat nama dan tujuan rujukan, tidak ada keluhan atau penyakit (konsep §4.4). Pengiriman dilakukan perawat dari WhatsApp-nya sendiri.
 */
export async function tautanKabariWali(tx: Tx, p: Pelaku, kunjunganId: string): Promise<{ tautan: string; wali: string }> {
  const [k] = await tx.select({ k: kunjungan, nama: pasien.nama, jenis: pasien.jenis }).from(kunjungan).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
    .where(and(eq(kunjungan.id, kunjunganId), eq(kunjungan.klinikId, p.klinikId)));
  if (!k) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (k.k.status !== "selesai" || k.k.hasil !== "rujuk" || !k.k.kabariWali || k.jenis !== "mahasiswi") throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  const daftar = await tx.select().from(wali).where(and(eq(wali.klinikId, p.klinikId), eq(wali.pasienId, k.k.pasienId), eq(wali.setujuDikabari, true))).orderBy(asc(wali.urutan));
  const tujuan = daftar.find((w) => nomorWa(w.hp));
  if (!tujuan) throw tolak("Belum ada kontak wali yang disetujui mahasiswi dan bernomor sah.");
  const pesan = `Assalamualaikum ${SAPAAN[tujuan.hubungan] ?? ""} ${tujuan.nama}. Kami dari Unit Kesehatan Kampus STDI Imam Syafi'i Jember. ${k.nama} hari ini dirujuk ke ${k.k.rujukTujuan}. Mohon segera dihubungi.`.replace(/\s+/g, " ");
  await catatAktivitas(tx, { klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Kunjungan", objekJenis: "kunjungan", objekId: k.k.id, apa: `Kabari wali ${tujuan.hubungan} ${tujuan.nama} lewat WhatsApp dibuka`, isiKlinis: true });
  return { tautan: `https://wa.me/${nomorWa(tujuan.hp)}?text=${encodeURIComponent(pesan)}`, wali: `${tujuan.hubungan} ${tujuan.nama}` };
}
