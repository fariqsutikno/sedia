// Catatan aktivitas (docs/prd-ukk/halaman/aktivitas.md): pengelompokan jenis, teks nilai, rentang cepat. Tanpa akses data.
import { tambahHari } from "./tanggal";

export const KUNCI_JENIS = ["katalog", "mahasiswi", "kunjungan", "surat", "alergi", "belanja", "talangan", "opname", "pengaturan", "akses", "cek"] as const;
export type KunciJenis = (typeof KUNCI_JENIS)[number];
export const LABEL_JENIS: Record<KunciJenis, { label: string; warna: "abu" | "kuning" | "biru" | "teal" }> = {
  katalog: { label: "Katalog", warna: "abu" }, mahasiswi: { label: "Data mahasiswi", warna: "abu" }, kunjungan: { label: "Kunjungan", warna: "abu" },
  surat: { label: "Surat", warna: "kuning" }, alergi: { label: "Alergi", warna: "kuning" }, belanja: { label: "Belanja", warna: "biru" }, talangan: { label: "Talangan", warna: "biru" },
  opname: { label: "Opname", warna: "abu" }, pengaturan: { label: "Pengaturan", warna: "biru" }, akses: { label: "Masuk & keluar", warna: "abu" }, cek: { label: "Perlu dicek", warna: "teal" },
};

/** Jenis tulis (string yang dipakai penulis catatan) → kunci jenis di halaman. Satu sumber; jenis baru ditambahkan di sini. */
const PETA: Record<string, KunciJenis> = {
  Katalog: "katalog", "Data pasien": "mahasiswi",
  Kunjungan: "kunjungan", Pembatalan: "kunjungan", "Penyerahan obat": "kunjungan", "Keluar ruang periksa": "kunjungan", Koreksi: "kunjungan",
  Belanja: "belanja", Penerimaan: "belanja", Harga: "belanja", "Nomor dokumen": "belanja", Talangan: "talangan",
  "Stok opname": "opname", Karantina: "opname", Retur: "opname", Pemusnahan: "opname", "Status batch": "opname",
  Pengaturan: "pengaturan", Anggaran: "pengaturan", "Dana masuk": "pengaturan", LPJ: "pengaturan", Tarif: "pengaturan", "Status UKK": "pengaturan", "Hak akses": "pengaturan",
  "Aturan penjamin": "pengaturan", Rekening: "pengaturan", Diskon: "pengaturan", "Tutup kasir": "pengaturan", "Data contoh": "pengaturan", Persetujuan: "pengaturan",
  "Masuk/keluar": "akses", "Ekspor data": "akses", "Perlu dicek": "cek",
};
export const kunciJenis = (jenis: string): KunciJenis => PETA[jenis] ?? "pengaturan";
export const jenisTulisDari = (kunci: KunciJenis): string[] => Object.entries(PETA).filter(([, v]) => v === kunci).map(([k]) => k);

/** sebelum/sesudah tersimpan sebagai JSON; tampil sebagai teks. Kosong → "—". */
export function teksNilai(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.length ? v.map(teksNilai).join(", ") : "—";
  if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${teksNilai(x)}`).join(", ") || "—";
  return String(v);
}

export const RENTANG_CEPAT = ["hari", "7", "30", "semua"] as const;
export type RentangCepat = (typeof RENTANG_CEPAT)[number];
export const LABEL_RENTANG: Record<RentangCepat, string> = { hari: "Hari ini", "7": "7 hari", "30": "30 hari", semua: "Semua" };
const HARI_PEKAN = 7;
const HARI_BULAN = 30;
export function rentangCepat(r: RentangCepat, hari: string): { dari: string; sampai: string } {
  if (r === "semua") return { dari: "", sampai: "" };
  const dari = r === "hari" ? hari : tambahHari(hari, 1 - (r === "7" ? HARI_PEKAN : HARI_BULAN));
  return { dari, sampai: hari };
}
export const SEMBUNYI_RINCIAN = "Rincian kesehatan hanya untuk perawat.";
/** Batas baris yang dimuat satu halaman (tanpa penomoran halaman, PRD §3.5); yang lebih tua tidak ikut sampai saringan menyempit. */
export const MAKS_BARIS = 1000;

export const NAMA_HASIL = { wajar: "Wajar", ditindak: "Sudah ditindak" } as const;
