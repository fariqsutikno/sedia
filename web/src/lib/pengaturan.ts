// Daftar bagian Pengaturan, pemilik, nilai bawaan, dan aturan isian (docs/prd-ukk/halaman/pengaturan.md §3, §5, §8). Tanpa akses data.
import { ATURAN_PAKAI, TINDAKAN_BAKU, TUJUAN_RUJUKAN } from "./acuanPemeriksaan";
import { TARIF_AWAL } from "./acuanBiaya";
import { BULAN_MULAI_AWAL } from "./rumus/periode";
import type { GeserHijriah } from "./rumus/hijriah";

export type Pemilik = "perawat" | "keuangan" | "peran";
export type IdBagian = "batas" | "periode" | "jasa" | "wakil" | "rujukan" | "aturan" | "paket" | "tindakan" | "bhp" | "antre" | "kalender" | "ukk" | "pengguna" | "setup" | "impor" | "ekspor";
export type Bagian = { id: IdBagian; grup: string; judul: string; pemilik: Pemilik; ket: string; kata: string; tersedia: boolean };

export const BAGIAN: readonly Bagian[] = [
  { id: "batas", grup: "Uang", judul: "Batas persetujuan belanja", pemilik: "keuangan", ket: "Di atas batas, talangan perlu disetujui dulu.", kata: "talangan limit plafon rupiah setuju", tersedia: true },
  { id: "periode", grup: "Uang", judul: "Periode anggaran", pemilik: "keuangan", ket: "Tahun anggaran dan LPJ bulanan mengikuti ini.", kata: "tahun anggaran januari desember lpj", tersedia: true },
  { id: "jasa", grup: "Uang", judul: "Tarif acuan jasa perawat", pemilik: "keuangan", ket: "Hanya memo LPJ, bukan beban.", kata: "tarif jasa perawat memo lpj nilai layanan gratis", tersedia: true },
  { id: "wakil", grup: "Pemeriksaan", judul: "Diambilkan teman", pemilik: "perawat", ket: "Yang sakit tidak diperiksa, jadi dibatasi.", kata: "wakil diwakilkan obat bebas jumlah maksimal", tersedia: true },
  { id: "rujukan", grup: "Pemeriksaan", judul: "Tujuan rujukan", pemilik: "perawat", ket: "Muncul di surat rujukan.", kata: "rujuk puskesmas rs klinik igd", tersedia: true },
  { id: "aturan", grup: "Pemeriksaan", judul: "Pilihan aturan pakai", pemilik: "perawat", ket: "Pilihan cepat di kartu obat.", kata: "dosis 3x1 sesudah makan", tersedia: true },
  { id: "paket", grup: "Pemeriksaan", judul: "Saran obat per penyakit", pemilik: "perawat", ket: "Pindah ke Katalog.", kata: "paket sedia icd resep", tersedia: true },
  { id: "tindakan", grup: "Pemeriksaan", judul: "Pilihan tindakan", pemilik: "perawat", ket: "Pindah ke Katalog.", kata: "kompres nebulizer rawat luka", tersedia: true },
  { id: "bhp", grup: "Pemeriksaan", judul: "Bahan habis pakai per tindakan", pemilik: "perawat", ket: "Biaya layanan tiap tindakan; dipakai Biaya pelayanan.", kata: "bhp biaya layanan kasa kapas plester alkohol strip gula darah tindakan", tersedia: true },
  { id: "antre", grup: "Antrean & TV", judul: "Cara antre & layar TV", pemilik: "perawat", ket: "Berlaku di kios dan layar TV.", kata: "antrian nomor kios pindai ktm tv teks berjalan", tersedia: true },
  { id: "kalender", grup: "Kalender", judul: "Kalender akademik & Hijriah", pemilik: "keuangan", ket: "Dipakai perkiraan kunjungan dan tanggal surat.", kata: "semester uas libur ramadhan hijriah tanggal", tersedia: true },
  { id: "ukk", grup: "UKK & akses", judul: "Data UKK & kop surat", pemilik: "keuangan", ket: "Muncul di surat, laporan, dan LPJ.", kata: "nama alamat kop penanda tangan ttd npwp", tersedia: true },
  { id: "pengguna", grup: "UKK & akses", judul: "Pengguna & hak", pemilik: "keuangan", ket: "Siapa boleh mengerjakan apa.", kata: "peran akses perawat keuangan hak pengguna", tersedia: true },
  { id: "setup", grup: "Data & setup awal", judul: "Setup awal", pemilik: "peran", ket: "Tujuh langkah menyiapkan SEDIA. Boleh dilewati dulu.", kata: "wizard langkah mulai pertama kali awal", tersedia: true },
  { id: "impor", grup: "Data & setup awal", judul: "Impor Excel/CSV", pemilik: "peran", ket: "Kolom dicocokkan, hasilnya dilihat dulu sebelum diterapkan.", kata: "impor excel csv unggah file mahasiswi pegawai stok batch katalog pemasok kolom bentrok", tersedia: true },
  { id: "ekspor", grup: "Data & setup awal", judul: "Ekspor & cadangan", pemilik: "peran", ket: "Ekspor dan cadangan data.", kata: "ekspor unduh cadangan backup excel csv", tersedia: true },
];
export const cariBagian = (id: string): Bagian | undefined => BAGIAN.find((b) => b.id === id);
export const NAMA_PEMILIK: Record<Pemilik, { tanda: string; kelas: string }> = {
  perawat: { tanda: "Diatur perawat", kelas: "t-ok" }, keuangan: { tanda: "Diatur keuangan", kelas: "t-biru" }, peran: { tanda: "Sesuai peran", kelas: "t-ok" },
};

/** Bagian berversi menyimpan riwayat (semua yang punya nilai di tabel pengaturan). */
export const KUNCI_TERSIMPAN = ["periode", "wakil", "rujukan", "aturan", "bhp", "jasa", "ukk", "antre", "kalender"] as const;
export type KunciTersimpan = (typeof KUNCI_TERSIMPAN)[number];
/** Batas persetujuan belanja tetap disimpan di pengaturan_uang (dipakai alur talangan), tetapi riwayat versinya di tabel versi. */
export const KUNCI_BERVERSI = [...KUNCI_TERSIMPAN, "batas"] as const;

export type PengaturanPeriksa = { aturan: string[]; tindakan: string[]; rujukan: string[]; maksWakil: number; obatWakil: string[] | null };
export const WAKIL_MIN = 1;
export const WAKIL_MAKS = 20;
export const WAKIL_AWAL = 6;
export const CARA_ANTRE = ["masuk", "nomor"] as const;
export const TAMPIL_TV = ["nomor", "inisial"] as const;
export type Antre = { cara: (typeof CARA_ANTRE)[number]; judulTv: string; tampil: (typeof TAMPIL_TV)[number]; teksJalan: string };
export const MAKS_TEKS_JALAN = 160;
/** Kosong = pakai nama yang tercatat di sistem (perawat yang memeriksa, pengguna keuangan). `kop` = kunci berkas unggahan; kosong = kop-stdi.png bawaan. */
export type Ukk = { nama: string; alamat: string; npwp: string; ttdNama: string; ttdJabatan: string; tahuNama: string; tahuJabatan: string; kop: string };
export type PengaturanHijriah = { tampil: boolean; geser: GeserHijriah };
export type NilaiPengaturan = {
  periode: { bulanMulai: number };
  /** `obat`: id obat yang boleh diambilkan teman; null = belum pernah diatur (semua obat bebas). Obat keras tidak pernah ada di sini. */
  wakil: { maks: number; obat: string[] | null }; rujukan: string[]; aturan: string[];
  /** Dibaca dari tabel `tindakan` (Katalog), bukan disimpan di pengaturan: semua yang aktif, dan yang tampil sebagai tombol cepat. */
  tindakan: string[]; tindakanCepat: string[];
  bhp: Record<string, number>; jasa: { dasar: number; tindakan: Record<string, number> };
  ukk: Ukk; antre: Antre; kalender: PengaturanHijriah;
};
/** Nilai bawaan ukk diambil dari baris klinik, bukan dari kode. */
export const NILAI_BAWAAN: NilaiPengaturan = {
  periode: { bulanMulai: BULAN_MULAI_AWAL },
  ukk: { nama: "", alamat: "", npwp: "", ttdNama: "", ttdJabatan: "", tahuNama: "", tahuJabatan: "", kop: "" },
  kalender: { tampil: false, geser: 0 },
  // Bawaan "nomor" (bukan "masuk" seperti PRD): kios dan layar TV sudah dipakai dengan alur ambil nomor.
  antre: { cara: "nomor", judulTv: "", tampil: "nomor", teksJalan: "Mohon menunggu dengan tenang. Darurat? Langsung ketuk pintu." },
  wakil: { maks: WAKIL_AWAL, obat: null }, rujukan: [...TUJUAN_RUJUKAN], aturan: [...ATURAN_PAKAI], tindakan: [...TINDAKAN_BAKU], tindakanCepat: [...TINDAKAN_BAKU],
  bhp: { ...TARIF_AWAL.bhp }, jasa: { dasar: TARIF_AWAL.jasaDasar, tindakan: { ...TARIF_AWAL.jasaTindakan } },
};

/** Daftar pilihan: pangkas; kosong atau sudah ada (sama persis) diabaikan (§5.2). */
export function tambahPilihan(daftar: readonly string[], teks: string): string[] {
  const t = teks.trim();
  return !t || daftar.includes(t) ? [...daftar] : [...daftar, t];
}
export const buangPilihan = (daftar: readonly string[], teks: string): string[] => daftar.filter((x) => x !== teks);
/** Dua huruf dari dua kata pertama nama ("Aisyah Rahmawati" → "AR"); dipakai Layar TV bila pilihan "Nomor + inisial". */
export const inisialNama = (nama: string): string => nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join("");
/** Tarif: angka ≥ 0, bulat; tak sah jadi 0. */
export const nilaiTarif = (v: unknown): number => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };
export const wakilSah = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= WAKIL_MIN && v <= WAKIL_MAKS ? v : null);

const NPWP_PENDEK = 15;
const NPWP_PANJANG = 16;
export const npwpSah = (angka: string): boolean => /^\d+$/.test(angka) && (angka.length === NPWP_PENDEK || angka.length === NPWP_PANJANG);
/** 15 angka: XX.XXX.XXX.X-XXX.XXX; 16 angka: XXXX XXXX XXXX XXXX. Selain itu apa adanya. */
export function formatNpwp(angka: string): string {
  const a = angka.replace(/\D/g, "");
  if (a.length === NPWP_PENDEK) return a.replace(/^(\d{2})(\d{3})(\d{3})(\d)(\d{3})(\d{3})$/, "$1.$2.$3.$4-$5.$6");
  if (a.length === NPWP_PANJANG) return a.replace(/(\d{4})(?=\d)/g, "$1 ");
  return a;
}

/** Pencarian bagian: cocok pada grup + judul + kata cari + keterangan (huruf kecil). */
export function cocokBagian(b: Bagian, kata: string): boolean {
  const k = kata.trim().toLowerCase();
  return !k || `${b.grup} ${b.judul} ${b.kata} ${b.ket}`.toLowerCase().includes(k);
}

/** Hak yang ditampilkan di Pengguna & hak (PRD §3.13): dibaca dari hak peran (data), didefinisikan di akses.ts. */
export { HAK } from "./akses";
