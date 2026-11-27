// Impor stok awal, katalog obat, dan pemasok dari CSV: bidang, tebakan kolom, dan perapian isi sel. Murni; dipakai browser dan server.
import { GOLONGAN_OBAT, JENIS_PEMASOK, NAMA_GOLONGAN, NAMA_JENIS, bersihTeks, type GolonganObat, type JenisPemasok } from "../katalog";

export type JenisImpor = "pasien" | "stok" | "katalog" | "pemasok";
export type JenisImporBaru = Exclude<JenisImpor, "pasien">;
export type Bidang = { id: string; label: string; wajib: boolean; kamus: readonly string[]; contoh: string };

export const BIDANG_BARU: Record<JenisImporBaru, readonly Bidang[]> = {
  stok: [
    { id: "obat", label: "Obat", wajib: true, kamus: ["obat", "namaobat", "namabarang", "barang", "nama"], contoh: "Parasetamol 500 mg" },
    { id: "noBatch", label: "No. batch", wajib: true, kamus: ["nobatch", "nomorbatch", "batch", "lot"], contoh: "PCT2603" },
    { id: "ed", label: "ED", wajib: true, kamus: ["ed", "exp", "expired", "kedaluwarsa", "tanggaled", "expdate"], contoh: "2027-09" },
    { id: "jumlah", label: "Jumlah", wajib: true, kamus: ["jumlah", "qty", "stok", "sisa", "kuantitas"], contoh: "2000" },
    { id: "hargaBeli", label: "Harga beli", wajib: false, kamus: ["hargabeli", "harga", "hargasatuan", "hpp"], contoh: "200" },
  ],
  katalog: [
    { id: "nama", label: "Nama obat", wajib: true, kamus: ["nama", "namaobat", "namabarang", "obat", "barang"], contoh: "Ambroksol 30 mg" },
    { id: "zatAktif", label: "Zat aktif", wajib: false, kamus: ["zataktif", "zat", "kandungan"], contoh: "Ambroksol" },
    { id: "kekuatan", label: "Kekuatan", wajib: false, kamus: ["kekuatan", "dosis", "kadar"], contoh: "30 mg" },
    { id: "bentuk", label: "Bentuk", wajib: false, kamus: ["bentuk", "sediaan", "bentuksediaan"], contoh: "tablet" },
    { id: "golongan", label: "Golongan obat", wajib: true, kamus: ["golongan", "gol", "golonganobat"], contoh: "Bebas terbatas" },
    { id: "satuan", label: "Satuan", wajib: true, kamus: ["satuan", "sat", "satuanjual"], contoh: "tablet" },
    { id: "hargaAcuan", label: "Harga beli acuan", wajib: false, kamus: ["hargabeli", "harga", "hargaacuan", "hargabeliacuan"], contoh: "250" },
    { id: "barcode", label: "Barcode", wajib: false, kamus: ["barcode", "gtin", "ean", "kodebarcode", "kodebatang"], contoh: "8991234567891" },
  ],
  pemasok: [
    { id: "nama", label: "Nama pemasok", wajib: true, kamus: ["nama", "namapemasok", "pemasok", "supplier", "namatoko"], contoh: "PBF Mitra Sehat" },
    { id: "jenis", label: "Jenis", wajib: true, kamus: ["jenis", "tipe", "kategori"], contoh: "PBF" },
    { id: "alamat", label: "Alamat", wajib: false, kamus: ["alamat"], contoh: "Jl. Kenanga No. 1" },
    { id: "telepon", label: "No. HP / WA", wajib: false, kamus: ["telepon", "telp", "hp", "nohp", "wa", "whatsapp", "nomorhp"], contoh: "081234560210" },
    { id: "npwp", label: "NPWP", wajib: false, kamus: ["npwp"], contoh: "123456789012345" },
    { id: "lamaKirim", label: "Lama kirim (hari)", wajib: false, kamus: ["lamakirim", "lamakirimhari", "lead", "leadtime", "hari"], contoh: "3" },
    { id: "minOrder", label: "Minimal belanja", wajib: false, kamus: ["minorder", "minimalbelanja", "minimalorder", "minbelanja"], contoh: "500000" },
  ],
};

const polos = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export const ABAIKAN_BIDANG = "";

/** Satu entri per kolom file: id bidang atau ABAIKAN_BIDANG. Kolom pertama yang cocok mengambil bidangnya. */
export function tebakPemetaanBaru(header: readonly string[], bidang: readonly Bidang[]): string[] {
  const dipakai = new Set<string>();
  return header.map((h) => {
    const cocok = bidang.find((b) => !dipakai.has(b.id) && b.kamus.includes(polos(h)));
    if (cocok) dipakai.add(cocok.id);
    return cocok?.id ?? ABAIKAN_BIDANG;
  });
}

export function galatPemetaanBaru(pemetaan: readonly string[], bidang: readonly Bidang[]): string[] {
  const pakai = pemetaan.filter(Boolean);
  const galat: string[] = [];
  const ganda = [...new Set(pakai.filter((b, i) => pakai.indexOf(b) !== i))];
  if (ganda.length) galat.push(`${ganda.map((id) => bidang.find((b) => b.id === id)?.label ?? id).join(", ")} dipetakan lebih dari sekali.`);
  const hilang = bidang.filter((b) => b.wajib && !pakai.includes(b.id));
  if (hilang.length) galat.push(`Kolom wajib belum dipetakan: ${hilang.map((b) => b.label).join(", ")}.`);
  return galat;
}

export type BarisMentah = Record<string, string>;
/** Sel -> nilai per bidang, spasi dirapikan; sel kosong tidak masuk (tidak pernah menghapus isi SEDIA). */
export function bersihkanBarisBaru(sel: readonly string[], pemetaan: readonly string[]): BarisMentah {
  const hasil: BarisMentah = {};
  pemetaan.forEach((id, i) => { const v = bersihTeks(sel[i] ?? ""); if (id && v) hasil[id] = v; });
  return hasil;
}

export const golonganDariTeks = (s: string): GolonganObat | undefined =>
  GOLONGAN_OBAT.find((g) => polos(g) === polos(s) || polos(NAMA_GOLONGAN[g]) === polos(s));
export const jenisPemasokDariTeks = (s: string): JenisPemasok | undefined =>
  JENIS_PEMASOK.find((j) => polos(j) === polos(s) || polos(NAMA_JENIS[j]) === polos(s)) ?? (polos(s) === "apotek" ? "apotek_rekanan" : undefined);

/** "1.250", "1250,5", "Rp 2.000", "200" -> angka; selain itu null. Titik di antara kelompok tiga angka = pemisah ribuan. */
export function angkaDariTeks(teks: string): number | null {
  let t = teks.replace(/rp/i, "").replace(/\s/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

const BULAN_MAKS = 12;
const PUCUK_TAHUN_PENDEK = 2000;
const PANJANG_HARI = 2;
const NOMOR_BULAN: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, agu: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, des: 12 };
const dua = (n: number) => String(n).padStart(2, "0");
export const akhirBulan = (tahun: number, bulan: number) => `${tahun}-${dua(bulan)}-${dua(new Date(Date.UTC(tahun, bulan, 0)).getUTCDate())}`;
const AWALAN_ED = /^(?:best\s*before|use\s*before|expiry|expired?|exp|ed|kadaluarsa|kedaluwarsa)\b[\s.:]*(?:date\b[\s.:]*)?/i;
/** 2027-09, 2027-09-30, 2027/09, 30/09/2027, 09/2027, 09 2027, 062027, 09/27, DEC 27, DES 2027, Juni 2027, EXP: 06/2027 -> tanggal ISO (hanya bulan dan tahun = hari terakhir bulan, seperti ED bb/tt). Tak sah: null. */
export function edDariTeks(teks: string): string | null {
  const t = teks.trim().replace(AWALAN_ED, "");
  let m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?$/.exec(t);
  if (m) return tanggalSah(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : undefined);
  m = /^(?:(\d{1,2})[/.\s-])?(\d{1,2})[/.\s-](\d{4}|\d{2})$/.exec(t) ?? /^()(\d{2})(\d{4})$/.exec(t); // 062027 rapat = bbtttt
  if (m) return tanggalSah(m[3].length === 2 ? PUCUK_TAHUN_PENDEK + Number(m[3]) : Number(m[3]), Number(m[2]), m[1] ? Number(m[1]) : undefined);
  m = /^([a-z]{3})[a-z]*[\s/.-]*(\d{4}|\d{2})$/i.exec(t);
  const bulan = m && NOMOR_BULAN[m[1].toLowerCase()];
  if (m && bulan) return tanggalSah(m[2].length === 2 ? PUCUK_TAHUN_PENDEK + Number(m[2]) : Number(m[2]), bulan);
  return null;
}
function tanggalSah(tahun: number, bulan: number, hari?: number): string | null {
  if (bulan < 1 || bulan > BULAN_MAKS || tahun < PUCUK_TAHUN_PENDEK) return null; // tahun < 2000: angka rapat seperti hhbbtt salah terbaca
  const akhir = akhirBulan(tahun, bulan);
  if (hari === undefined) return akhir;
  return hari >= 1 && hari <= Number(akhir.slice(-PANJANG_HARI)) ? `${tahun}-${dua(bulan)}-${dua(hari)}` : null;
}

/** Satu sel barcode boleh memuat beberapa kode dipisah ';' atau '|'. */
export const pecahBarcode = (sel: string): string[] => sel.split(/[;|]/).map((kode) => kode.trim()).filter(Boolean);

/** Berkas contoh untuk diunduh: judul kolom dan satu baris contoh, dipisah koma. */
export function templatCsv(bidang: readonly Pick<Bidang, "label" | "contoh">[]): string {
  const sel = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return `﻿${bidang.map((b) => sel(b.label)).join(",")}\r\n${bidang.map((b) => sel(b.contoh)).join(",")}\r\n`;
}
