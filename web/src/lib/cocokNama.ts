// Pencocokan nama bebas (hasil baca nota) ke daftar nama baku (katalog obat, pemasok). Sederhana: kemiripan tiga huruf.
const BENTUK_SEDIAAN = new Set(["tab", "tablet", "kaplet", "kap", "kapsul", "caps", "capsule", "sirup", "syr", "syrup", "botol", "btl", "strip", "box", "dus", "tube", "salep", "pcs", "buah", "ml", "mg", "gr", "g"]);
export const KATA_BADAN_USAHA = ["apotek", "pbf", "pt", "cv", "toko", "ud"];
const AMBANG_KEMIRIPAN = 0.6;
const BONUS_DOSIS_SAMA = 0.1;
const DENDA_DOSIS_BEDA = 0.25;
const PANJANG_POTONGAN = 3;

/** Ejaan serapan disamakan ("amoxicillin" dan "amoksisilin" jadi sama). */
const samakanEjaan = (s: string) => s.replace(/x/g, "ks").replace(/c(?=[ei])/g, "s").replace(/c/g, "k").replace(/ph/g, "f").replace(/ll/g, "l").replace(/y/g, "i").replace(/th/g, "t");

function pecah(nama: string, abaikan: readonly string[]): { kata: string; angka: string[] } {
  const bagian = nama.toLowerCase().replace(/(\d)([a-z])/g, "$1 $2").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  const angka = bagian.filter((b) => /^\d+$/.test(b));
  const kata = bagian.filter((b) => !/^\d+$/.test(b) && !BENTUK_SEDIAAN.has(b) && !abaikan.includes(b)).join("");
  return { kata: samakanEjaan(kata), angka };
}

const potongan = (s: string): Set<string> => {
  const p = ` ${s} `;
  return new Set(Array.from({ length: Math.max(0, p.length - PANJANG_POTONGAN + 1) }, (_, i) => p.slice(i, i + PANJANG_POTONGAN)));
};

function kemiripan(a: { kata: string; angka: string[] }, b: { kata: string; angka: string[] }): number {
  if (!a.kata || !b.kata) return 0;
  const pa = potongan(a.kata), pb = potongan(b.kata);
  const sama = [...pa].filter((x) => pb.has(x)).length;
  const dasar = (2 * sama) / (pa.size + pb.size);
  if (!a.angka.length || !b.angka.length) return dasar;
  const dosisSama = a.angka.join(",") === b.angka.join(",");
  return Math.min(1, dasar + (dosisSama ? BONUS_DOSIS_SAMA : -DENDA_DOSIS_BEDA));
}

/** Kandidat paling mirip dengan `nama`, atau null bila tidak ada yang cukup mirip. Dosis yang sama menaikkan, dosis beda menurunkan skor. */
export function cocokkanNama<T extends { nama: string }>(nama: string, kandidat: readonly T[], abaikan: readonly string[] = []): T | null {
  const dicari = pecah(nama, abaikan);
  let terbaik: { k: T; skor: number } | null = null;
  for (const k of kandidat) {
    const skor = kemiripan(dicari, pecah(k.nama, abaikan));
    if (skor >= AMBANG_KEMIRIPAN && (!terbaik || skor > terbaik.skor)) terbaik = { k, skor };
  }
  return terbaik?.k ?? null;
}
