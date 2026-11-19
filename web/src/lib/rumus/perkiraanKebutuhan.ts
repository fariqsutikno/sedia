// Kebutuhan obat sampai belanja berikutnya: rantai pesan lengkap (lib/rumus/pesan.ts) dengan pemakaian dikalikan faktor perkiraan.
import {
  HARI_CEK_STOK, JARAK_BELANJA_HARI, jumlahSaran, lamaTungguAwal, LAYANAN_VEN, KELAS_VEN_BAWAAN, sdLamaAwal, titikPesanDanIsiSampai,
} from "./pesan";

const PERSEN = 100;
export type ObatMasuk = { harian: number; sdHarian: number; stok: number; lamaKirim: number; stokMinimum: number };
export type Kebutuhan = {
  /** Pemakaian per hari setelah faktor. */
  perHari: number;
  /** Untuk (jarak belanja + lama tunggu) hari. */
  pakai: number;
  cadangan: number;
  butuh: number;
  /** Jumlah yang kurang, dibulatkan kelipatan kemasan yang sama dengan saran Belanja. 0 = cukup. */
  kurang: number;
  cukupHari: number;
};

export const lamaTungguTerlihat = (lamaKirim: number): number => lamaTungguAwal(lamaKirim) + HARI_CEK_STOK;
export const PELUANG_CUKUP_PERSEN = Math.round(LAYANAN_VEN[KELAS_VEN_BAWAAN] * PERSEN); // 95
/** Hari yang harus dicukupi stok: jarak belanja + lama tunggu (+ jeda cek). */
export const hariDicukupi = (lamaKirim: number): number => JARAK_BELANJA_HARI + lamaTungguTerlihat(lamaKirim);

export function hitungKebutuhan(o: ObatMasuk, faktor: number): Kebutuhan {
  const perHari = o.harian * faktor;
  const lama = lamaTungguAwal(o.lamaKirim);
  const { titikPesan, isiSampai } = titikPesanDanIsiSampai({
    d: perHari, sd: o.sdHarian * faktor, lama, sdLama: sdLamaAwal(lama), jarak: JARAK_BELANJA_HARI, stokMinimum: o.stokMinimum,
  });
  const pakai = Math.ceil(perHari * hariDicukupi(o.lamaKirim));
  const butuh = Math.max(pakai, Math.ceil(isiSampai));
  return {
    perHari, pakai, cadangan: butuh - pakai, butuh,
    kurang: jumlahSaran({ isiSampai, titikPesan, stokTersedia: o.stok, d: perHari }),
    cukupHari: perHari > 0 ? Math.floor(o.stok / perHari) : Infinity,
  };
}
