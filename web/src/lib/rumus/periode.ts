// Tahun anggaran: satu-satunya tempat bulan mulai, rentang, nama, dan urutan bulan dihitung. Tanpa akses data; bulan 1-12.
//
// Aturan nama: tahun anggaran yang mulai dan berakhir di tahun kalender yang sama bernama "2026";
// yang melewati pergantian tahun bernama "tahun-mulai/tahun-akhir", mis. Juli 2026 – Juni 2027 = "2026/2027".
//
// Perubahan bulan mulai berlaku mulai tahun anggaran berikutnya (`awalBerlakuPeriode`). Tahun anggaran pertama sesudah
// perubahan dimulai tepat di akhir tahun lama dan berakhir di batas tahun baru yang pertama, jadi bisa lebih pendek dari
// 12 bulan ("tahun peralihan"); sesudahnya selalu 12 bulan. Tahun yang sudah berjalan tidak pernah berubah.

import { bulanPendek } from "../tanggal";

export const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"] as const;
export const BULAN_PER_TAHUN = NAMA_BULAN.length;
export const BULAN_MULAI_AWAL = 1;

export const bulanMulaiSah = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= BULAN_PER_TAHUN;

/** Satu pengaturan bulan mulai; `berlakuMulai` (YYYY-MM-DD) adalah awal tahun anggaran pertama yang memakainya. */
export type VersiPeriode = { berlakuMulai: string; bulanMulai: number };
export type BulanKalender = { tahun: number; bulan: number };

export type TahunAnggaran = {
  /** Tanggal pertama dan tanggal pertama tahun berikutnya (batas atas tidak ikut). */
  mulai: string; sampai: string;
  /** Tahun kalender bulan pertama. */
  tahun: number;
  /** "2026" atau "2026/2027". */
  nama: string;
  /** "Juli 2026 – Juni 2027". */
  teks: string;
  /** Bulan-bulannya berurutan; indeks larik per bulan di seluruh aplikasi = urutan ini. */
  bulan: BulanKalender[];
};

const dua = (n: number) => String(n).padStart(2, "0");
export const awalBulan = (tahun: number, bulan: number): string => `${tahun}-${dua(bulan)}-01`;
const PANJANG_TAHUN = 4;
const AKHIR_BULAN = 7; // "YYYY-MM".length
const urai = (hari: string): BulanKalender => ({ tahun: Number(hari.slice(0, PANJANG_TAHUN)), bulan: Number(hari.slice(PANJANG_TAHUN + 1, AKHIR_BULAN)) });
const geser = ({ tahun, bulan }: BulanKalender, n: number): BulanKalender => {
  const urut = tahun * BULAN_PER_TAHUN + (bulan - 1) + n;
  return { tahun: Math.floor(urut / BULAN_PER_TAHUN), bulan: (urut % BULAN_PER_TAHUN) + 1 };
};
const awal = (b: BulanKalender) => awalBulan(b.tahun, b.bulan);
/** Tanggal pertama bulan sesudah (tahun, bulan); batas atas bulan itu, tidak ikut. */
export const awalBulanBerikut = (tahun: number, bulan: number): string => awal(geser({ tahun, bulan }, 1));

type Rezim = { dari: string; bulanMulai: number };

/** Urut menurut tanggal berlaku (yang sama: versi terbaru menang); rezim yang tidak mengubah bulan mulai dibuang. */
function susunRezim(versi: readonly VersiPeriode[]): Rezim[] {
  const urut = versi.map((v, i) => ({ v, i })).sort((a, b) => a.v.berlakuMulai.localeCompare(b.v.berlakuMulai) || a.i - b.i);
  const hasil: Rezim[] = [{ dari: "", bulanMulai: BULAN_MULAI_AWAL }];
  for (const { v } of urut) {
    if (hasil.at(-1)!.dari === v.berlakuMulai) hasil.pop();
    hasil.push({ dari: v.berlakuMulai, bulanMulai: v.bulanMulai });
  }
  return hasil.filter((r, i) => i === 0 || r.bulanMulai !== hasil[i - 1].bulanMulai);
}

/** Tahun anggaran yang memuat `hari` (YYYY-MM-DD). Tanpa `versi`, bulan mulai = Januari. */
export function tahunAnggaranMemuat(hari: string, versi: readonly VersiPeriode[] = []): TahunAnggaran {
  const rezim = susunRezim(versi);
  const i = rezim.findLastIndex((r) => r.dari <= hari);
  const { bulanMulai } = rezim[i];
  const ini = urai(hari);
  const mulaiAlami = ini.bulan >= bulanMulai ? { tahun: ini.tahun, bulan: bulanMulai } : { tahun: ini.tahun - 1, bulan: bulanMulai };
  const sampaiAlami = awal(geser(mulaiAlami, BULAN_PER_TAHUN));
  const mulai = awal(mulaiAlami) < rezim[i].dari ? rezim[i].dari : awal(mulaiAlami);
  const berikut = rezim[i + 1]?.dari;
  const sampai = berikut && berikut < sampaiAlami ? berikut : sampaiAlami;

  const awalBulanPertama = urai(mulai);
  const jumlah = (urai(sampai).tahun - awalBulanPertama.tahun) * BULAN_PER_TAHUN + urai(sampai).bulan - awalBulanPertama.bulan;
  const bulan = Array.from({ length: jumlah }, (_, k) => geser(awalBulanPertama, k));
  const [pertama, terakhir] = [bulan[0], bulan[jumlah - 1]];
  return {
    mulai, sampai, tahun: pertama.tahun,
    nama: terakhir.tahun === pertama.tahun ? String(pertama.tahun) : `${pertama.tahun}/${terakhir.tahun}`,
    teks: jumlah === 1 ? `${NAMA_BULAN[pertama.bulan - 1]} ${pertama.tahun}` : `${NAMA_BULAN[pertama.bulan - 1]} ${pertama.tahun} – ${NAMA_BULAN[terakhir.bulan - 1]} ${terakhir.tahun}`,
    bulan,
  };
}

/** Awal tahun anggaran berikutnya: tanggal berlaku perubahan bulan mulai yang disimpan pada `hari`. */
export const awalBerlakuPeriode = (hari: string, versi: readonly VersiPeriode[]): string => tahunAnggaranMemuat(hari, versi).sampai;

/** Urutan bulan `hari` di tahun anggaran itu, mulai 1; 0 bila `hari` di luar tahun itu. */
export function urutBulan(ta: TahunAnggaran, hari: string): number {
  const { tahun, bulan } = urai(hari);
  return ta.bulan.findIndex((b) => b.tahun === tahun && b.bulan === bulan) + 1;
}

/** Bulan kalender (1-12) yang sudah selesai di tahun anggaran itu pada urutan berjalan `urut`, terbaru dulu: bulan yang bisa dibuat LPJ. */
export const bulanSelesai = (ta: TahunAnggaran, urut: number): number[] =>
  ta.bulan.slice(0, Math.max(0, urut - 1)).map((b) => b.bulan).reverse();

/** Bulan kalender (tahun + bulan) di tahun anggaran itu menurut nomor bulan 1-12; undefined bila bulan itu bukan bagian tahun tersebut. */
/** Nomor bulan kalender (1-12) tiap bulan tahun anggaran, berurutan: pasangan larik per bulan. */
export const nomorBulan = (ta: TahunAnggaran): number[] => ta.bulan.map((b) => b.bulan);

/** "Jan–Des" / "Jul–Jun": rentang bulan tahun anggaran untuk kalimat pendek. */
export const rentangPendek = (ta: TahunAnggaran): string => `${bulanPendek(ta.bulan[0].bulan)}–${bulanPendek(ta.bulan.at(-1)!.bulan)}`;

export const bulanDalam = (ta: TahunAnggaran, bulan: number): BulanKalender | undefined => ta.bulan.find((b) => b.bulan === bulan);
