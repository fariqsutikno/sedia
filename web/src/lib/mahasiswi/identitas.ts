// Aturan identitas mahasiswi: satu sumber untuk browser, server, dan impor (docs/prd-ukk/halaman/mahasiswi.md §7 dan §8.5).
// Tanpa import server: berkas ini ikut ke browser.

export type Prodi = { nama: string; kode: string; singkatan: string };
/** Urutan = urutan pilihan. Singkatan Idad Lughawiy belum diketahui (mahasiswi.md §13.8): "IL" dan kode "MB" diterima. */
export const PRODI: readonly Prodi[] = [
  { nama: "Hukum Keluarga Islam", kode: "03", singkatan: "HKI" },
  { nama: "Hukum Ekonomi Syariah", kode: "33", singkatan: "HES" },
  { nama: "Ilmu Hadis", kode: "38", singkatan: "IH" },
  { nama: "Bahasa & Sastra Arab", kode: "13", singkatan: "BSA" },
  { nama: "Idad Lughawiy", kode: "MB", singkatan: "IL" },
];
export const KODE_PRODI_TEKS = PRODI.map((p) => p.kode).join(", ");

export const ASRAMA = [
  { huruf: "A", nama: "Asrama Khadijah" }, { huruf: "B", nama: "Asrama Aisyah" },
  { huruf: "C", nama: "Asrama Fatimah" }, { huruf: "D", nama: "Asrama Saudah" },
] as const;

/** Hubungan wali -> sapaan di depan nama. */
export const HUBUNGAN: Record<string, string> = {
  Ibu: "Ibu", Ayah: "Bapak", "Kakak laki-laki": "Saudara", "Kakak perempuan": "Saudari", Paman: "Bapak", Bibi: "Ibu",
  Kakek: "Bapak", Nenek: "Ibu", Suami: "Bapak", "Ayah mertua": "Bapak", "Ibu mertua": "Ibu",
  "Ipar laki-laki": "Saudara", "Ipar perempuan": "Saudari", "Wali lain": "",
};
export const DAFTAR_HUBUNGAN = Object.keys(HUBUNGAN);

export const GOLONGAN_DARAH = ["A", "B", "AB", "O", "Belum tahu"] as const;
export const DAFTAR_ALERGI = ["Parasetamol", "Ibuprofen", "Amoksisilin", "Asam mefenamat", "Setirizin", "Antasida doen", "Penisilin", "Aspirin", "Sulfa", "Metamizol"];

/** Pola STDI tetap (04-fitur-tambahan.md §4 MVP): tahun masuk . kode prodi . nomor urut. */
export const POLA_NIM = /^(\d{4})\.([0-9A-Z]{2})\.(\d{4})$/;
export const NIM_PANJANG_MAKS = 10; // tanpa titik
export const HP_PANJANG_MAKS = 13; // angka saja
const NIM_TAHUN = 4;
const NIM_TAHUN_DAN_KODE = 6;
const HP_KELOMPOK = 4;
export const CARI_MEMUAT_MIN = 4; // teks cari sependek ini hanya dicocokkan sebagai awalan NIM

/** Normalisasi untuk ketikan dan pemindai: huruf besar, buang selain angka/huruf, pecah 4 . 2 . sisa. */
export function formatNim(v: string): string {
  const s = v.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, NIM_PANJANG_MAKS);
  return [s.slice(0, NIM_TAHUN), s.slice(NIM_TAHUN, NIM_TAHUN_DAN_KODE), s.slice(NIM_TAHUN_DAN_KODE)].filter(Boolean).join(".");
}

const AWALAN_KODE_KARTU = /^SEDIA:/i;
const NIM_DI_ISI = /(?<![0-9A-Z])(\d{4})[ .-]?([0-9A-Z]{2})[ .-]?(\d{4})(?![0-9A-Z])/gi;
/** NIM pertama (berkode prodi dikenal) di teks mana pun: isi barcode/QR, atau hasil OCR angka yang tercetak di KTM. */
export function cariNimDiTeks(teks: string): string | null {
  for (const [, tahun, prodi, urut] of teks.matchAll(NIM_DI_ISI)) {
    const nim = formatNim(`${tahun}${prodi}${urut}`);
    if (pecahNim(nim)) return nim;
  }
  return null;
}
/**
 * Isi barcode/QR KTM atau kartu berobat ("SEDIA:NIM") jadi NIM terformat; dipakai kamera dan pemindai kios.
 * Isi kode KTM belum dipastikan (docs/prd-ukk/03-belum-jelas.md A12): NIM dicari di mana pun di isinya (teks polos, "SEDIA:...", URL, JSON).
 * Tak ada yang cocok: isi dipakai apa adanya, seperti ketikan.
 */
export const nimDariKode = (kode: string): string => cariNimDiTeks(kode) ?? formatNim(kode.trim().replace(AWALAN_KODE_KARTU, ""));

export type NimTerpecah = { angkatan: number; prodi: Prodi; urut: string };
export function pecahNim(nim: string): NimTerpecah | null {
  const m = POLA_NIM.exec(nim);
  const prodi = m && PRODI.find((p) => p.kode === m[2]);
  return m && prodi ? { angkatan: Number(m[1]), prodi, urut: m[3] } : null;
}

const angkaSaja = (v: string) => v.replace(/\D/g, "");
/** 6281233011011 -> 0812-3301-1011. */
export function formatHp(v: string): string {
  let d = angkaSaja(v);
  if (d.startsWith("62")) d = "0" + d.slice(2);
  d = d.slice(0, HP_PANJANG_MAKS);
  return [d.slice(0, HP_KELOMPOK), d.slice(HP_KELOMPOK, 2 * HP_KELOMPOK), d.slice(2 * HP_KELOMPOK)].filter(Boolean).join("-");
}
export const hpSah = (v: string): boolean => /^08\d{8,11}$/.test(angkaSaja(v));
export const linkTelepon = (hp: string) => `tel:${angkaSaja(hp)}`;
export const linkWhatsApp = (hp: string) => `https://wa.me/62${angkaSaja(hp).slice(1)}`;

const SAPAAN = /^(ibu|ibuk|bu|buk|bapak|bpk\.?|pak|saudara|saudari|sdr\.?|sdri\.?)\s+/i;
export const tanpaSapaan = (nama: string): string => nama.trim().replace(SAPAAN, "").trim();
export const namaWali = (w: { hubungan: string; nama: string }): string => [HUBUNGAN[w.hubungan], w.nama].filter(Boolean).join(" ");

/** Gelar di depan nama ditolak (§8.1): sapaan di atas ditambah gelar umum. */
const GELAR_DEPAN = /^(dr|drs|dra|ns|prof|hj|h|apt|ir|kh|ustadz|ustadzah)\.?\s/i;
export const adaGelar = (nama: string): boolean => SAPAAN.test(nama.trim() + " ") || GELAR_DEPAN.test(nama.trim() + " ");
/** Huruf awal tiap kata kapital, sisanya kecil: "siti AMINAH al-fatih" -> "Siti Aminah Al-Fatih". */
export const rapikanNama = (nama: string): string =>
  nama.trim().replace(/\s+/g, " ").toLocaleLowerCase("id").replace(/(^|[\s-])(\p{L})/gu, (_, sebelum: string, h: string) => sebelum + h.toLocaleUpperCase("id"));

export const kamarSah = (kamar: string, asramaHuruf: string): boolean =>
  new RegExp(`^${asramaHuruf}-\\d{1,3}$`).test(kamar);
export const asramaDariNama = (nama: string | null | undefined) => ASRAMA.find((a) => a.nama === nama);

/** Cocok NIM untuk pencarian (§8.1): keduanya huruf kecil tanpa pemisah; awalan, atau memuat bila teks >= 4. */
const polosNim = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function cocokNim(nim: string, teks: string): boolean {
  const n = polosNim(nim), t = polosNim(teks);
  return t.length >= 2 && (n.startsWith(t) || (t.length >= CARI_MEMUAT_MIN && n.includes(t)));
}
export const CARI_PANJANG_MIN = 2;
