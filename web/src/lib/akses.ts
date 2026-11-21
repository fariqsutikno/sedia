// Hak yang bisa dicentang per peran di Pengaturan › Pengguna & hak, dan aturannya. Murni: tanpa akses data.
import { levelCukup, type IzinPenuh, type KunciIzin, type Level } from "../server/auth/izin";

type Syarat = { kunci: KunciIzin; minimal: Level; /** Level yang dipakai saat centang dicabut: tidak pernah lebih tinggi dari "lihat" kecuali data kesehatan, yang jadi "none". */ bilaDicabut: Level };
export type HakAkses = { id: string; judul: string; /** Hal lain yang ikut mengikuti hak ini (izin yang sama dipakai di tempat lain). */ juga?: string; syarat: Syarat[]; dipegang: (i: IzinPenuh) => boolean };

const hak = (id: string, judul: string, syarat: Syarat[], juga?: string): HakAkses =>
  ({ id, judul, juga, syarat, dipegang: (i) => syarat.every((s) => levelCukup(i[s.kunci], s.minimal)) });

/** Sumber tunggal daftar hak. Urutan = urutan baris di tabel. */
export const HAK: readonly HakAkses[] = [
  hak("periksa", "Memeriksa & menulis surat", [{ kunci: "pemeriksaan", minimal: "kerjakan", bilaDicabut: "none" }], "Juga mengatur pemeriksaan & antrean."),
  hak("kesehatan", "Mengubah alergi & data kesehatan", [{ kunci: "pasien", minimal: "kerjakan", bilaDicabut: "none" }], "Juga impor pasien dan ekspor data kesehatan."),
  hak("stok", "Stok & opname (menghitung)", [{ kunci: "stok", minimal: "kerjakan", bilaDicabut: "lihat" }, { kunci: "opname", minimal: "kerjakan", bilaDicabut: "lihat" }], "Juga impor stok dan katalog, dan barcode obat."),
  hak("selisih", "Menyetujui selisih opname", [{ kunci: "selisih_stok", minimal: "setujui", bilaDicabut: "none" }]),
  hak("usulan", "Menyusun usulan belanja & talangan", [{ kunci: "pesanan", minimal: "kerjakan", bilaDicabut: "lihat" }]),
  hak("setujui", "Menyetujui belanja & mengganti talangan", [{ kunci: "persetujuan_pesanan", minimal: "setujui", bilaDicabut: "none" }], "Juga mengatur uang, kalender, UKK, pengguna & hak."),
  hak("pimpinan", "Menyetujui belanja di atas batas pimpinan", [{ kunci: "persetujuan_pimpinan", minimal: "setujui", bilaDicabut: "none" }], "Hanya berlaku bila batas persetujuan pimpinan diatur di Anggaran."),
  hak("laporan", "Laporan (melihat)", [{ kunci: "laporan", minimal: "lihat", bilaDicabut: "none" }]),
];
export const cariHak = (id: string): HakAkses | undefined => HAK.find((h) => h.id === id);

/** Salinan izin dengan hak dicentang (naik ke level minimal bila masih di bawahnya) atau dicabut. */
export function aturHak(izin: IzinPenuh, h: HakAkses, nyala: boolean): IzinPenuh {
  const baru = { ...izin };
  for (const s of h.syarat) {
    if (nyala && !levelCukup(baru[s.kunci], s.minimal)) baru[s.kunci] = s.minimal;
    if (!nyala && levelCukup(baru[s.kunci], s.minimal)) baru[s.kunci] = s.bilaDicabut;
  }
  return baru;
}

/**
 * Judul hak yang tadinya dipegang minimal satu orang tetapi sesudahnya tidak ada lagi yang memegang.
 * Hak persetujuan pimpinan hanya wajib punya pemegang selama batas pimpinan diatur: tanpa batas tidak ada berkas yang menunggunya.
 */
export function hakKosong(sebelum: readonly IzinPenuh[], sesudah: readonly IzinPenuh[], batasPimpinanDiatur = true): string[] {
  return HAK.filter((h) => (batasPimpinanDiatur || h.id !== "pimpinan") && sebelum.some(h.dipegang) && !sesudah.some(h.dipegang)).map((h) => h.judul);
}

const USERNAME_MIN = 3;
const USERNAME_MAKS = 32;
const NAMA_MIN = 2;
export const NAMA_MAKS = 120;
const BENTUK_USERNAME = new RegExp(`^[a-z0-9][a-z0-9._-]{${USERNAME_MIN - 1},${USERNAME_MAKS - 1}}$`);

/** Nama pengguna disimpan huruf kecil (masuk juga memakai huruf kecil). */
export const rapikanUsername = (teks: string): string => teks.trim().toLowerCase();
export const galatUsername = (u: string): string | null => BENTUK_USERNAME.test(u) ? null : `Nama pengguna ${USERNAME_MIN}–${USERNAME_MAKS} karakter: huruf kecil, angka, titik, strip, atau garis bawah.`;
export const galatNamaLengkap = (n: string): string | null => n.trim().length < NAMA_MIN ? "Isi nama lengkap." : n.trim().length > NAMA_MAKS ? `Nama paling panjang ${NAMA_MAKS} karakter.` : null;
