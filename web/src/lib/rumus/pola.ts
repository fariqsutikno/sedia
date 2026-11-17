import { rp } from "../format";
import { tambahHari } from "../tanggal";

/** Pola uang dan stok yang tidak biasa (aktivitas.md §9). Aturan tetap dengan ambang bernama; bukan model, bukan tuduhan. */
export type Tingkat = "tinggi" | "sedang" | "rendah";
export type KunciPola = "selisih" | "harga" | "koreksi";
export type Pola = {
  pola: KunciPola; /** Menandai kejadian tertentu; kejadian baru dari pola yang sama muncul lagi. */ kunci: string;
  tingkat: Tingkat; judul: string; obyek: string; ringkasan: string; penjelasan: string;
  saringan: { q: string } | { jenis: "kunjungan" };
};
export const URUT_TINGKAT: Record<Tingkat, number> = { tinggi: 0, sedang: 1, rendah: 2 };

export const OPNAME_BERTURUT = 3;
export const BATAS_HARGA_PERSEN = 30;
export const HARI_PEMBANDING_HARGA = 90;
export const HARI_HARGA_BARU = 30;
export const HARI_KOREKSI = 7;
export const BATAS_KOREKSI = 2;
const PERSEN = 100;
const bulat = (n: number) => Math.round(n * PERSEN) / PERSEN;
const minus = (n: number) => `−${Math.abs(n)}`;

export type SelisihOpnameObat = { opnameId: string; obatId: string; obat: string; satuan: string; delta: number };
/** `opname` = id opname disetujui terbaru dulu (maksimal OPNAME_BERTURUT yang dipakai). Obat kurang di semua opname itu → pola Tinggi. */
export function polaSelisih(opname: string[], baris: SelisihOpnameObat[]): Pola[] {
  const dipakai = opname.slice(0, OPNAME_BERTURUT);
  if (dipakai.length < OPNAME_BERTURUT) return [];
  const hasil: Pola[] = [];
  for (const obatId of new Set(baris.map((b) => b.obatId))) {
    const deret = dipakai.map((id) => baris.filter((b) => b.opnameId === id && b.obatId === obatId).reduce((n, b) => n + b.delta, 0));
    if (!deret.every((d) => d < 0)) continue;
    const { obat, satuan } = baris.find((b) => b.obatId === obatId)!;
    hasil.push({
      pola: "selisih", kunci: `${obatId}:${dipakai[0]}`, tingkat: "tinggi", judul: "Selisih opname berulang", obyek: obat,
      ringkasan: `Kurang di ${OPNAME_BERTURUT} opname terakhir: ${[...deret].reverse().map((d) => minus(bulat(d))).join(", ")} ${satuan}.`,
      penjelasan: "Selisihnya searah tiap bulan, jadi kecil kemungkinan salah hitung. Cek cara membagi obat dan pencatatan saat UKK ramai.",
      saringan: { q: obat },
    });
  }
  return hasil;
}

export type HargaObat = { id: string; obatId: string; obat: string; harga: number; mulai: string; dibuat: number };
const median = (n: number[]) => { const s = [...n].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Harga terbaru (dalam HARI_HARGA_BARU) di atas BATAS_HARGA_PERSEN dari median harga sebelumnya untuk obat itu. */
export function polaHarga(hari: string, riwayat: HargaObat[]): Pola[] {
  const hasil: Pola[] = [];
  for (const obatId of new Set(riwayat.map((r) => r.obatId))) {
    const urut = riwayat.filter((r) => r.obatId === obatId).sort((a, b) => b.mulai.localeCompare(a.mulai) || b.dibuat - a.dibuat);
    const [baru, ...lama] = urut;
    if (!lama.length || baru.mulai < tambahHari(hari, -HARI_HARGA_BARU)) continue;
    const biasa = median(lama.map((l) => l.harga));
    const persen = Math.round((baru.harga / biasa - 1) * PERSEN);
    if (persen < BATAS_HARGA_PERSEN) continue;
    hasil.push({
      pola: "harga", kunci: baru.id, tingkat: "sedang", judul: "Harga beli di atas biasa", obyek: baru.obat,
      ringkasan: `${rp(baru.harga)} per satuan; biasanya ${rp(biasa)} (+${persen}%).`,
      penjelasan: "Bisa jadi dibeli mendesak di tempat yang lebih mahal. Cek foto nota dan bandingkan harga per tempat beli.",
      saringan: { q: baru.obat },
    });
  }
  return hasil;
}

export type KoreksiAktivitas = { id: string; penggunaId: string; nama: string };
/** Satu pelaku dengan BATAS_KOREKSI koreksi atau lebih dalam HARI_KOREKSI (baris sudah disaring waktunya oleh pembaca). */
export function polaKoreksi(baris: KoreksiAktivitas[]): Pola[] {
  const hasil: Pola[] = [];
  for (const penggunaId of new Set(baris.map((b) => b.penggunaId))) {
    const milik = baris.filter((b) => b.penggunaId === penggunaId);
    if (milik.length < BATAS_KOREKSI) continue;
    hasil.push({
      pola: "koreksi", kunci: `${penggunaId}:${milik[0].id}`, tingkat: "sedang", judul: "Koreksi kunjungan sering", obyek: milik[0].nama,
      ringkasan: `${milik.length} kunjungan dikoreksi dalam ${HARI_KOREKSI} hari; biasanya 0–1 per pekan.`,
      penjelasan: "Mungkin salah pilih atau salah ketik. Bisa jadi isian di form periksa membingungkan.",
      saringan: { jenis: "kunjungan" },
    });
  }
  return hasil;
}

export const urutkanPola = (p: Pola[]): Pola[] => [...p].sort((a, b) => URUT_TINGKAT[a.tingkat] - URUT_TINGKAT[b.tingkat]);
