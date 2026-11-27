// Paragraf "Kenapa bulan ini berbeda" di Usulan (AI-8, spek §14.8.4). Angka berasal dari kode; model hanya merangkai kalimat,
// dan hasilnya dibuang bila memuat angka di luar masukan atau kata teknis. Bagian ini murni (tanpa model, tanpa basis data).

export type AlasanUtama =
  | { jenis: "kelompok_naik" | "kelompok_turun"; kelompok: string; persen: number; penyebab: string | null }
  | { jenis: "hampir_habis"; obat: string[] };

export const KATA_TERLARANG = /\b(forecast|model|ai|algoritma)\b/i;
const ANGKA = /\d+(?:[.,]\d+)?/g;

const daftarObat = (obat: string[]): string => obat.length < 2 ? obat.join("") : `${obat.slice(0, -1).join(", ")}, dan ${obat.at(-1)}`;

function kalimat(a: AlasanUtama): string {
  if (a.jenis === "hampir_habis") return `${daftarObat(a.obat)} hampir habis`;
  const arah = a.jenis === "kelompok_naik" ? "naik" : "turun";
  return `Kasus ${a.kelompok} diperkirakan ${arah} ${a.persen}%${a.penyebab ? ` karena ${a.penyebab}` : ""}`;
}

/** Paragraf cadangan, dipakai saat model mati, lambat, atau jawabannya tidak lolos cek. */
export const paragrafTemplat = (alasan: readonly AlasanUtama[]): string => `${alasan.map(kalimat).join(". ")}.`;

/** Setiap angka di keluaran harus ada di masukan (disalin persis) dan tak ada kata teknis. */
export function narasiLolos(teks: string, alasan: readonly AlasanUtama[]): boolean {
  if (!teks.trim() || KATA_TERLARANG.test(teks)) return false;
  const diizinkan = new Set(JSON.stringify(alasan).match(ANGKA) ?? []);
  return (teks.match(ANGKA) ?? []).every((n) => diizinkan.has(n));
}
