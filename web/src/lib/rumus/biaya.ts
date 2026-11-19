// Hitungan Biaya pelayanan (docs/prd-ukk/halaman/biaya.md §8 B1–B11). Tanpa akses data.
import { KELOMPOK_TANPA, PENANGGUNG, type Penanggung, type TarifVersi } from "../acuanBiaya";
import { tambahHari } from "../tanggal";
import type { BulanKalender } from "./periode";

const PERSEN = 100;
/** Biaya per kunjungan berubah paling sedikit sekian dari bulan lalu baru jadi temuan (B10). */
export const BATAS_BERUBAH = 0.1;
export const BATAS_HARI_PERSEDIAAN = { tindak: 14, perhatikan: 60 } as const;
export const BATAS_KELOMPOK_BESAR = 0.25;
/** Sel yang berisi kurang dari ini disembunyikan dari Keuangan (kerangka privasi; biaya.md §13.5). */
export const MIN_SEL_KEUANGAN = 5;
export const PER_HALAMAN = 10;
const SEPEKAN_HARI = 7;
const SELISIH_TOLERANSI = 1;

export type ObatBiaya = { kelompok: string; jumlah: number; biaya: number };
export type BarisBiaya = { id: string; tanggal: string; penanggung: Penanggung; obat: ObatBiaya[]; tindakan: string[] };

/** B4: versi terakhir yang berlaku pada tanggal itu; tak ada → versi pertama. */
export function tarifPada(versi: readonly TarifVersi[], tanggal: string): TarifVersi {
  return [...versi].filter((v) => v.berlakuMulai <= tanggal).sort((a, b) => a.berlakuMulai.localeCompare(b.berlakuMulai)).at(-1) ?? versi[0];
}
const jumlahTindakan = (peta: Record<string, number>, tindakan: readonly string[]) => tindakan.reduce((s, t) => s + (peta[t] ?? 0), 0);
export const biayaObat = (b: BarisBiaya): number => b.obat.reduce((s, o) => s + o.biaya, 0);
/** B2 */
export const biayaLayanan = (b: BarisBiaya, versi: readonly TarifVersi[]): number => jumlahTindakan(tarifPada(versi, b.tanggal).bhp, b.tindakan);
/** B3: memo, bukan beban. */
export const nilaiJasa = (b: BarisBiaya, versi: readonly TarifVersi[]): number => { const t = tarifPada(versi, b.tanggal); return t.jasaDasar + jumlahTindakan(t.jasaTindakan, b.tindakan); };

export type RingkasBiaya = { n: number; obat: number; layanan: number; jasa: number; rata: number };
/** B6 */
export function ringkasBiaya(baris: readonly BarisBiaya[], versi: readonly TarifVersi[]): RingkasBiaya {
  const obat = baris.reduce((s, b) => s + biayaObat(b), 0);
  const layanan = baris.reduce((s, b) => s + biayaLayanan(b, versi), 0);
  return { n: baris.length, obat, layanan, jasa: baris.reduce((s, b) => s + nilaiJasa(b, versi), 0), rata: baris.length ? (obat + layanan) / baris.length : 0 };
}

export function perPenanggung(baris: readonly BarisBiaya[], versi: readonly TarifVersi[]): Record<Penanggung, { n: number; biaya: number }> {
  const hasil = Object.fromEntries(PENANGGUNG.map((p) => [p, { n: 0, biaya: 0 }])) as Record<Penanggung, { n: number; biaya: number }>;
  for (const b of baris) { hasil[b.penanggung].n += 1; hasil[b.penanggung].biaya += biayaObat(b) + biayaLayanan(b, versi); }
  return hasil;
}

/** Biaya obat per kelompok obat, terbesar dulu. */
export function perKelompokObat(baris: readonly BarisBiaya[]): { kelompok: string; biaya: number }[] {
  const peta = new Map<string, number>();
  for (const b of baris) for (const o of b.obat) peta.set(o.kelompok, (peta.get(o.kelompok) ?? 0) + o.biaya);
  return [...peta].map(([kelompok, biaya]) => ({ kelompok, biaya })).filter((x) => x.biaya > 0).sort((a, b) => b.biaya - a.biaya);
}

export const MIN_KELOMPOK_KEUANGAN = 5; // Keuangan tidak melihat kelompok penyakit dengan kunjungan lebih sedikit (privasi)
const PERSEN_SATU = 1;

/**
 * Rincian "Cara menghitung" kartu Perkiraan: tiap kunjungan masuk satu kelompok penyakit (kelompok obat berbiaya terbesar di kunjungan itu);
 * porsi = bagian kunjungan, rata = biaya obat + layanan per kunjungan di kelompok itu. `layanan` = biaya layanan satu kunjungan.
 */
export function perKelompokKunjungan(baris: readonly BarisBiaya[], layanan: (b: BarisBiaya) => number): { kelompok: string; n: number; porsi: number; rata: number }[] {
  const peta = new Map<string, { n: number; biaya: number }>();
  for (const b of baris) {
    const terbesar = [...b.obat].sort((x, y) => y.biaya - x.biaya)[0];
    const k = terbesar?.kelompok ?? KELOMPOK_TANPA;
    const x = peta.get(k) ?? { n: 0, biaya: 0 };
    peta.set(k, { n: x.n + PERSEN_SATU, biaya: x.biaya + b.obat.reduce((j, o) => j + o.biaya, 0) + layanan(b) });
  }
  return [...peta].map(([kelompok, x]) => ({ kelompok, n: x.n, porsi: x.n / (baris.length || PERSEN_SATU), rata: x.biaya / x.n })).sort((a, b) => b.n - a.n);
}

export type SelSilang = { biaya: number; n: number };
export type BarisSilang = { kelompok: string; sel: Record<Penanggung, SelSilang>; total: number };
/** Tabel silang kelompok obat × penanggung; `n` = kunjungan yang memuat kelompok itu (dasar penyembunyian sel kecil). */
export function tabelSilang(baris: readonly BarisBiaya[]): { baris: BarisSilang[]; total: Record<Penanggung, number>; jumlah: number } {
  const peta = new Map<string, Record<Penanggung, SelSilang>>();
  for (const b of baris) {
    const dilihat = new Set<string>();
    for (const o of b.obat) {
      const sel = peta.get(o.kelompok) ?? Object.fromEntries(PENANGGUNG.map((p) => [p, { biaya: 0, n: 0 }])) as Record<Penanggung, SelSilang>;
      sel[b.penanggung].biaya += o.biaya;
      if (!dilihat.has(o.kelompok)) { sel[b.penanggung].n += 1; dilihat.add(o.kelompok); }
      peta.set(o.kelompok, sel);
    }
  }
  const hasil = [...peta].map(([kelompok, sel]) => ({ kelompok, sel, total: PENANGGUNG.reduce((s, p) => s + sel[p].biaya, 0) })).filter((x) => x.total > 0).sort((a, b) => b.total - a.total);
  const total = Object.fromEntries(PENANGGUNG.map((p) => [p, hasil.reduce((s, x) => s + x.sel[p].biaya, 0)])) as Record<Penanggung, number>;
  return { baris: hasil, total, jumlah: PENANGGUNG.reduce((s, p) => s + total[p], 0) };
}

/** Jepit periode: dari di antara awal dan hari ini; sampai di antara dari dan hari ini (§4). */
export function aturPeriode(dari: string | undefined, sampai: string | undefined, awal: string, hari: string): { dari: string; sampai: string } {
  const sah = (t: string | undefined, bawah: string, atas: string) => (t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? (t < bawah ? bawah : t > atas ? atas : t) : undefined);
  const d = sah(dari, awal, hari) ?? hari.slice(0, "YYYY-MM".length) + "-01";
  return { dari: d, sampai: sah(sampai, d, hari) ?? hari };
}
export const periodeHariIni = (hari: string) => ({ dari: hari, sampai: hari });
export const periode7Hari = (hari: string, awal: string) => ({ dari: tambahHari(hari, 1 - SEPEKAN_HARI) < awal ? awal : tambahHari(hari, 1 - SEPEKAN_HARI), sampai: hari });
export const periodeBulanIni = (hari: string) => ({ dari: `${hari.slice(0, "YYYY-MM".length)}-01`, sampai: hari });

export type BarisPerkiraan = { bulan: number; kunjungan: [number, number]; biaya: [number, number] };
const hariDalamBulan = (tahun: number, bulan: number) => new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
/**
 * Perkiraan biaya sampai akhir tahun anggaran dari laju kunjungan harian (aturan, bukan model): batas bawah dan atas = laju terkecil dan terbesar
 * di antara rata-rata bulan ini dan rata-rata sepekan terakhir; biaya = kunjungan × biaya rata. `sisaBulan` = bulan berjalan sampai bulan terakhir
 * tahun anggaran; bulan berjalan (yang pertama) hanya sisa harinya.
 */
export function perkiraanBiaya(m: { sisaBulan: readonly BulanKalender[]; hari: number; kunjunganBulanIni: number; kunjungan7Hari: number; rata: number }): { baris: BarisPerkiraan[]; total: [number, number] } {
  const laju = [m.hari > 0 ? m.kunjunganBulanIni / m.hari : 0, Math.min(m.hari, SEPEKAN_HARI) > 0 ? m.kunjungan7Hari / Math.min(m.hari, SEPEKAN_HARI) : 0];
  const [bawah, atas] = [Math.min(...laju), Math.max(...laju)];
  const baris: BarisPerkiraan[] = [];
  for (const [i, { tahun, bulan }] of m.sisaBulan.entries()) {
    const hariSisa = i === 0 ? hariDalamBulan(tahun, bulan) - m.hari : hariDalamBulan(tahun, bulan);
    const kunjungan: [number, number] = [Math.round(bawah * hariSisa), Math.round(atas * hariSisa)];
    baris.push({ bulan, kunjungan, biaya: [Math.round(kunjungan[0] * m.rata), Math.round(kunjungan[1] * m.rata)] });
  }
  return { baris, total: [baris.reduce((s, b) => s + b.biaya[0], 0), baris.reduce((s, b) => s + b.biaya[1], 0)] };
}

export type Tingkat = "tindak" | "perhatikan" | "baik";
export type Temuan = { tingkat: Tingkat; judul: string; ket: string; aksi?: { label: string; href: string; hanyaKeuangan?: boolean } };
const URUT_TINGKAT: Record<Tingkat, number> = { tindak: 0, perhatikan: 1, baik: 2 };
const kecil = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** B10 temuan 1–7. `selisihPersediaan` null = belum ada opname bulan lalu untuk dicocokkan. `rp` dan `rpJt` memformat rupiah. */
export function susunTemuan(m: {
  sisaAkhir: number; /** mis. "Desember" */ bulanAkhir: string; adaAnggaran: boolean; utang: { total: number; n: number }; rata: number; rataLalu: number | null;
  cukupHari: number | null; nilaiPersediaan: number; rusak: number; kelompokTerbesar: { kelompok: string; persen: number } | null;
  selisihPersediaan?: number | null; rp: (n: number) => string; rpJt: (n: number) => string;
}): Temuan[] {
  const t: Temuan[] = [];
  if (m.adaAnggaran) {
    t.push(m.sisaAkhir >= 0
      ? { tingkat: "baik", judul: `Anggaran cukup sampai ${m.bulanAkhir}`, ket: `Setelah perkiraan biaya terburuk, sisa ±${m.rpJt(m.sisaAkhir)}. Bisa untuk stok awal tahun depan.`, aksi: { label: "Buka Anggaran", href: "/anggaran", hanyaKeuangan: true } }
      : { tingkat: "tindak", judul: "Anggaran bisa kurang", ket: `Perkiraan terburuk melebihi sisa ${m.rpJt(-m.sisaAkhir)}. Tunda obat yang stoknya masih cukup.`, aksi: { label: "Buka Anggaran", href: "/anggaran", hanyaKeuangan: true } });
  }
  if (m.utang.n > 0) t.push({ tingkat: "tindak", judul: `Utang ke perawat ${m.rp(m.utang.total)}`, ket: `${m.utang.n} talangan perawat belum diganti.`, aksi: { label: "Ganti sekarang", href: "/biaya?tab=ringkasan#utang", hanyaKeuangan: true } });
  if (m.rataLalu !== null && m.rataLalu > 0) {
    const naik = m.rata / m.rataLalu - 1;
    const banding = `${m.rp(m.rata)} per kunjungan, bulan lalu ${m.rp(m.rataLalu)}.`;
    const persen = Math.round(Math.abs(naik) * PERSEN);
    if (naik >= BATAS_BERUBAH) t.push({ tingkat: "perhatikan", judul: `Biaya per kunjungan naik ${persen}%`, ket: `${banding} Cek obat yang paling banyak keluar.` });
    else t.push({ tingkat: "baik", judul: naik <= -BATAS_BERUBAH ? `Biaya per kunjungan turun ${persen}%` : "Biaya per kunjungan wajar", ket: banding });
  }
  if (m.cukupHari !== null) {
    if (m.cukupHari < BATAS_HARI_PERSEDIAAN.tindak) t.push({ tingkat: "tindak", judul: `Persediaan tinggal ±${m.cukupHari} hari`, ket: "Nilai obat di lemari kurang dari 2 pekan pemakaian. Percepat usulan belanja.", aksi: { label: "Buka Belanja", href: "/belanja" } });
    else if (m.cukupHari > BATAS_HARI_PERSEDIAAN.perhatikan) t.push({ tingkat: "perhatikan", judul: `Persediaan ±${m.cukupHari} hari`, ket: `Uang ${m.rp(m.nilaiPersediaan)} diam di lemari. Belanja berikutnya bisa lebih kecil.`, aksi: { label: "Buka Stok", href: "/stok" } });
    else t.push({ tingkat: "baik", judul: `Persediaan ±${m.cukupHari} hari`, ket: `Cukup sampai belanja berikutnya (nilai ${m.rp(m.nilaiPersediaan)}).` });
  }
  if (m.rusak > 0) t.push({ tingkat: "perhatikan", judul: `Obat terbuang ${m.rp(m.rusak)}`, ket: "Ada obat yang dimusnahkan bulan ini. Beli obat yang jarang keluar dalam jumlah kecil tapi lebih sering.", aksi: { label: "Buka Stok", href: "/stok" } });
  if (m.selisihPersediaan != null && selisihBermakna(m.selisihPersediaan)) {
    t.push({ tingkat: "perhatikan", judul: `Selisih persediaan ${m.rp(m.selisihPersediaan)}`, ket: "Ada barang keluar yang belum tercatat. Dicek saat opname berikutnya.", aksi: { label: "Lihat cek cocok", href: "/biaya?tab=lpj" } });
  }
  if (m.kelompokTerbesar && m.kelompokTerbesar.persen / PERSEN > BATAS_KELOMPOK_BESAR) {
    t.push({ tingkat: "perhatikan", judul: `${m.kelompokTerbesar.kelompok} = ${m.kelompokTerbesar.persen}% biaya obat`, ket: "Kelompok ini paling menentukan biaya. Bandingkan harga per tempat beli sebelum belanja.", aksi: { label: "Bandingkan harga", href: "/katalog?tab=pemasok" } });
  }
  return t.map((x, i) => ({ x, i })).sort((a, b) => URUT_TINGKAT[a.x.tingkat] - URUT_TINGKAT[b.x.tingkat] || a.i - b.i).map(({ x }) => x);
}

/** Kalimat ✦ Cek keuangan dari hitungan temuan (§3.6). */
export function kalimatTemuan(t: readonly Temuan[]): string {
  const n = (k: Tingkat) => t.filter((x) => x.tingkat === k).length;
  if (!t.length) return "Belum ada data untuk diperiksa.";
  const awal = `${n("tindak") > 0 ? `${n("tindak")} perlu ditindak, ` : ""}${n("perhatikan")} perlu diperhatikan, ${n("baik")} baik. `;
  return awal + (t[0].tingkat !== "baik" ? `Paling dulu: ${kecil(t[0].judul)}.` : "Keuangan UKK sehat.");
}

export const kelompokUtama = (kelompok: string | null | undefined): string => kelompok || KELOMPOK_TANPA;
export const selisihBermakna = (selisih: number): boolean => Math.abs(selisih) >= SELISIH_TOLERANSI;
