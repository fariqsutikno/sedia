import { cocokBarcode } from "../../lib/barcode";
import { angka } from "../../lib/format";
import { NAMA_GOLONGAN } from "../../lib/katalog";
import { hariKeEd } from "../../lib/rumus/stok";
import { bulanPendek } from "../../lib/tanggal";
import type { StokObat } from "../../server/stok/baca"; // type only

/** `nilaiBerisiko` is absent when the session may not see rupiah (§11.6); batches carry no price. */
export type BarisStok = Omit<StokObat, "batches" | "nilaiBerisiko" | "titikPesan" | "isiSampai"> & {
  nilaiBerisiko?: number;
  batches: { ed: string; jumlah: number }[];
  barcode: string[];
};

export const ED_DEKAT_HARI = 90; // same window as the "Pakai dulu" status (PRD §3.5)

export type Tampil = "tindak" | "habis" | "dulu" | "lewat" | "semua";
export const cocokTampil = (s: BarisStok, t: Tampil): boolean =>
  t === "semua" || (t === "tindak" ? s.status !== "Cukup" || s.lewatEd > 0 : t === "habis" ? s.status === "Hampir habis" : t === "lewat" ? s.lewatEd > 0 : s.status === "Perlu dipakai dulu");

/** "Obat keras · Lemari A": golongan, lalu rak bila sudah diisi di Katalog. */
export const golonganRak = (s: BarisStok): string => [NAMA_GOLONGAN[s.golonganObat], s.rak].filter(Boolean).join(" · ");

/** Cari mencakup nama, isi, nomor batch, dan barcode kemasan (bentuk apa pun yang bisa dinormalkan). */
export const cocokCari = (s: BarisStok, q: string): boolean =>
  [s.nama, s.isi, ...s.noBatches].join(" ").toLocaleLowerCase("id").includes(q) || cocokBarcode(q, s.barcode);

export const edTeks = (ed: string): string => { const [tahun, bulan] = ed.split("-"); return `${bulanPendek(Number(bulan))} ${tahun}`; };

const HARI_SEBULAN = 30;
const HARI_SETAHUN = 365;
/** "6 bulan lagi" style distance to an ED (YYYY-MM-DD). */
export function edSisa(ed: string, sekarang: Date): string {
  const h = hariKeEd(ed, sekarang);
  return h < 0 ? "sudah lewat" : h <= HARI_SEBULAN + 1 ? "bulan ini" : h < HARI_SETAHUN ? `${Math.round(h / HARI_SEBULAN)} bulan lagi` : `${(h / HARI_SETAHUN).toFixed(1).replace(".", ",")} tahun lagi`;
}

/** Status tag and the one-line reason beside it in the list. */
export function ringkasStok(s: BarisStok, sekarang: Date): { tag: string; kelas: string; kalimat: string } {
  if (s.lewatEd > 0) return { tag: "Lewat ED", kelas: "t-merah", kalimat: `${angka(s.lewatEd)} ${s.satuan} masih di lemari` };
  if (s.status === "Hampir habis") return { tag: "Hampir habis", kelas: "t-merah", kalimat: `Habis ±${Math.floor(s.hariCukup)} hari lagi` };
  if (s.status === "Perlu dipakai dulu") {
    const b = [...s.batches].sort((x, y) => x.ed.localeCompare(y.ed)).find((x) => hariKeEd(x.ed, sekarang) <= ED_DEKAT_HARI);
    return { tag: "Pakai dulu", kelas: "t-kuning", kalimat: b ? `${angka(b.jumlah)} ${s.satuan} kedaluwarsa ${edTeks(b.ed)}` : "Ada batch yang segera kedaluwarsa" };
  }
  if (s.jarang) return { tag: "Pemakaian jarang", kelas: "t-abu", kalimat: "Hampir tidak terpakai" };
  return { tag: "Cukup", kelas: "t-ok", kalimat: Number.isFinite(s.hariCukup) ? `Cukup ±${Math.floor(s.hariCukup)} hari` : "Cukup" };
}
