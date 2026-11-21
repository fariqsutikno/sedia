// Barcode kemasan obat: bentuk simpan (GTIN-14 atau teks), baca GS1 (batch, ED), dan pencocokan. Murni; dipakai browser dan server.
import { edDariTeks } from "./impor/bidang";

export const MAKS_PANJANG_BARCODE = 48;
const MIN_PANJANG_BARCODE_TEKS = 4;
const PANJANG_GTIN = 14;
const PANJANG_EAN_8 = 8;
const PANJANG_UPC_A = 12;
const PANJANG_EAN_13 = 13;
const PANJANG_GTIN_SAH: readonly number[] = [PANJANG_EAN_8, PANJANG_UPC_A, PANJANG_EAN_13, PANJANG_GTIN];
const PANJANG_TANGGAL_AI = 6;
const PANJANG_TAHUN_BULAN_AI = 4;
const MAKS_PANJANG_AI_VARIABEL = 20;
const PANJANG_AI = 2;
const KODE_GS = 29;
const BOBOT_DIGIT_GS1 = 3;
const BASIS_DIGIT_CEK = 10;
const PUCUK_TAHUN_AI = 2000;
const GS = String.fromCharCode(KODE_GS);
const AI_GTIN = "01";
const AI_BATCH = "10";
const AI_ED = "17";
const AI_TANGGAL_LAIN = ["11", "15"];
const AI_VARIABEL = [AI_BATCH, "21"];

export type BacaanKemasan = { kode: string; noBatch: string | null; ed: string | null };

export function digitCekGs1Sah(angka: string): boolean {
  if (!/^\d+$/.test(angka) || !PANJANG_GTIN_SAH.includes(angka.length)) return false;
  const digit = [...angka].map(Number);
  const cek = digit.pop();
  const jumlah = digit.reverse().reduce((total, d, i) => total + d * (i % 2 === 0 ? BOBOT_DIGIT_GS1 : 1), 0);
  return (BASIS_DIGIT_CEK - (jumlah % BASIS_DIGIT_CEK)) % BASIS_DIGIT_CEK === cek;
}

/** YYMMDD; DD=00 berarti akhir bulan. */
function edDariTanggalAi(yymmdd: string): string | null {
  const tahun = PUCUK_TAHUN_AI + Number(yymmdd.slice(0, 2));
  const bulan = yymmdd.slice(PANJANG_AI, PANJANG_TAHUN_BULAN_AI);
  const hari = yymmdd.slice(PANJANG_TAHUN_BULAN_AI);
  return edDariTeks(hari === "00" ? `${tahun}-${bulan}` : `${tahun}-${bulan}-${hari}`);
}

/** Rangkaian mentah: AI (01) di depan, lalu AI yang dikenali; berhenti di AI asing, yang sudah didapat tetap dipakai. */
function pecahAiMentah(teks: string): Map<string, string> {
  const nilai = new Map<string, string>();
  let posisi = 0;
  while (posisi < teks.length) {
    const ai = teks.slice(posisi, posisi + PANJANG_AI);
    posisi += PANJANG_AI;
    let panjang: number;
    if (ai === AI_GTIN) panjang = PANJANG_GTIN;
    else if (ai === AI_ED || AI_TANGGAL_LAIN.includes(ai)) panjang = PANJANG_TANGGAL_AI;
    else if (AI_VARIABEL.includes(ai)) {
      const akhirGs = teks.indexOf(GS, posisi);
      panjang = Math.min(MAKS_PANJANG_AI_VARIABEL, (akhirGs === -1 ? teks.length : akhirGs) - posisi);
    } else break;
    nilai.set(ai, teks.slice(posisi, posisi + panjang));
    posisi += panjang;
    if (teks[posisi] === GS) posisi += 1;
  }
  return nilai;
}

function pecahAi(teks: string): Map<string, string> {
  if (teks.startsWith("(")) return new Map([...teks.matchAll(/\((\d{2,4})\)([^(]*)/g)].map(([, ai, isi]) => [ai, isi.replaceAll(GS, "")]));
  if (/^https?:\/\//i.test(teks)) {
    const gtin = /\/01\/(\d{14})(?:[/?#]|$)/.exec(teks)?.[1];
    return new Map(gtin ? [[AI_GTIN, gtin]] : []);
  }
  return teks.startsWith(AI_GTIN) ? pecahAiMentah(teks) : new Map();
}

/** Teks mentah (kamera, USB, ketik, sel impor) -> bentuk simpan plus batch dan ED dari GS1; null bila tak sah. */
export function bacaKodeKemasan(mentah: string): BacaanKemasan | null {
  const teks = mentah.replace(/[\s-]+/g, "").replace(/^\][A-Za-z]\d/, "").replace(new RegExp(`^${GS}+`), "");
  const nilai = pecahAi(teks);
  const gtin = nilai.get(AI_GTIN);
  if (gtin && digitCekGs1Sah(gtin)) {
    const ed = edDariTanggalAi(nilai.get(AI_ED) ?? "");
    return { kode: gtin, noBatch: nilai.get(AI_BATCH) || null, ed };
  }
  const polos = teks.replaceAll(GS, "");
  if (digitCekGs1Sah(polos)) return { kode: polos.padStart(PANJANG_GTIN, "0"), noBatch: null, ed: null };
  const kode = polos.toUpperCase();
  const sah = new RegExp(`^[\\x21-\\x7E]{${MIN_PANJANG_BARCODE_TEKS},${MAKS_PANJANG_BARCODE}}$`).test(kode);
  return sah ? { kode, noBatch: null, ed: null } : null;
}

export const normalkanBarcode = (mentah: string): string | null => bacaKodeKemasan(mentah)?.kode ?? null;

/** GTIN-14 berawalan 0 ditampilkan 13 digit, seperti tercetak di kemasan. */
export const tampilBarcode = (kode: string): string => (kode.length === PANJANG_GTIN && kode.startsWith("0") ? kode.slice(1) : kode);

/** Untuk filter cari: sama persis pada bentuk normal; teks yang tak bisa dinormalkan tidak cocok. */
export function cocokBarcode(cari: string, kode: readonly string[]): boolean {
  const normal = normalkanBarcode(cari);
  return normal !== null && kode.includes(normal);
}

export const cariObatDariKode = <T extends { barcode: readonly string[] }>(kode: string, kandidat: readonly T[]): T | null =>
  kandidat.find((obat) => obat.barcode.includes(kode)) ?? null;
