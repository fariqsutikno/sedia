// Aturan Belanja yang tidak bergantung pada data: tingkat konfirmasi, nomor, ED (04-fitur-tambahan.md §2-§3, belanja.md §5.8).
import { hariIni } from "./rumus/stok";

/** Tingkat konfirmasi (04-fitur-tambahan.md §2): 0 langsung, 1 dialog, 2 dialog + PIN. Tingkat 3 sesudah lomba. */
export type Tingkat = 0 | 1 | 2;
export const PANJANG_PIN = 6;
export const PANJANG_ED = 5; // "bb/tt"
/** Panjang maksimum no. batch dari kemasan; impor memakai batas yang sama (di sana masih bernama MAKS_SATUAN). */
export const MAKS_NO_BATCH = 30;
export const AMBANG_PIN_RUPIAH = 1_000_000; // "ambang besar" bawaan; belum bisa diatur (sesudah lomba)

const TINGKAT_AKSI = {
  tambah: 0, ubah: 0, hapus: 0, reset: 0, saran: 0, pesan: 0, rutin: 0, mendesak: 0,
  ajukan: 1, batalkan: 1, kembalikan: 1, tidak_tersedia: 1, terima: 1, minta_mendesak: 1,
  setujui: 2, ganti: 2, koreksi: 2, batas: 2, setujui_pimpinan: 2,
  kembalikan_pimpinan: 1, tarik: 1, batas_pimpinan: 2,
  nota: 1, talangan: 1, // naik ke 2 bila nilainya >= AMBANG_PIN_RUPIAH
} as const satisfies Record<string, Tingkat>;
export type NamaAksi = keyof typeof TINGKAT_AKSI;
const BERNILAI: readonly NamaAksi[] = ["nota", "talangan"];

export const tingkatAksi = (aksi: NamaAksi, nilai = 0): Tingkat =>
  BERNILAI.includes(aksi) && nilai >= AMBANG_PIN_RUPIAH ? 2 : TINGKAT_AKSI[aksi];

export const adaAksi = (nama: string): nama is NamaAksi => Object.hasOwn(TINGKAT_AKSI, nama);

/**
 * Pemisahan tugas tahap pimpinan: yang menyusun, mengajukan, atau menyetujui di tahap Keuangan tidak boleh memutuskan di tahap ini.
 * Berlaku tanpa pengecualian satu pengguna (beda dengan tahap Keuangan): tahap ini ada justru supaya ada orang ketiga.
 */
export const bolehMemutuskanSebagaiPimpinan = (berkas: { createdBy: string | null; diajukanOleh: string | null; diputusOleh: string | null }, penggunaId: string, pencatatNota: readonly string[] = []): boolean =>
  ![berkas.createdBy, berkas.diajukanOleh, berkas.diputusOleh, ...pencatatNota].includes(penggunaId);

const PANJANG_URUT_MIN = 2;
/** PB-2611-01, NT-2611-12: urut dua digit, tidak patah di atas 99. */
export const formatNomor = (awalan: "PB" | "NT", yymm: string, urut: number): string =>
  `${awalan}-${yymm}-${String(urut).padStart(PANJANG_URUT_MIN, "0")}`;

/** yymm dari tanggal kalender YYYY-MM-DD. */
const PANJANG_TAHUN_PENDEK = 2;
export const yymmDari = (tanggal: string): string => {
  const [tahun, bulan] = tanggal.split("-");
  return tahun.slice(tahun.length - PANJANG_TAHUN_PENDEK) + bulan;
};

const BULAN_PER_TAHUN = 12;
const ABAD = 2000;
const BENTUK_ED = /^(0[1-9]|1[0-2])\/(\d{2})$/;

/** ED `bb/tt` harus sesudah bulan ini. Tersimpan sebagai hari terakhir bulan ED; null bila tidak sah. */
export function bacaEd(teks: string, sekarang: Date): string | null {
  const m = BENTUK_ED.exec(teks.trim());
  if (!m) return null;
  const bulan = Number(m[1]);
  const tahun = ABAD + Number(m[2]);
  const [ty, tm] = hariIni(sekarang).split("-").map(Number);
  if (tahun * BULAN_PER_TAHUN + bulan <= ty * BULAN_PER_TAHUN + tm) return null;
  const akhir = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
  return `${tahun}-${String(bulan).padStart(2, "0")}-${akhir}`;
}

/** Pemisahan tugas §1.4: berlaku bila fasilitas punya >= 2 pengguna aktif; satu pengguna boleh, tapi ditandai. */
export const perluPemisahanTugas = (penggunaAktif: number): boolean => penggunaAktif >= 2;

const PANJANG_BULAN = 2;
const PANJANG_DIGIT_ED = 4;
/** Topeng isian ED saat mengetik (belanja.md §5.8): angka saja, bulan 01-12, "/" otomatis sesudah dua digit. */
export function topengEd(masuk: string): string {
  let angka = masuk.replace(/\D/g, "").slice(0, PANJANG_DIGIT_ED);
  if (angka.length && Number(angka[0]) > 1) angka = `0${angka}`.slice(0, PANJANG_DIGIT_ED);
  if (angka.length >= PANJANG_BULAN && (Number(angka.slice(0, PANJANG_BULAN)) < 1 || Number(angka.slice(0, PANJANG_BULAN)) > BULAN_PER_TAHUN)) angka = angka.slice(0, 1);
  return angka.length > PANJANG_BULAN ? `${angka.slice(0, PANJANG_BULAN)}/${angka.slice(PANJANG_BULAN)}` : angka;
}
