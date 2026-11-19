// Membaca berkas impor di browser: CSV apa adanya, .xlsx lewat pustaka (dimuat hanya saat dipakai) lalu dijadikan teks CSV yang sama.
import { IMPOR_BYTE_MAKS } from "../mahasiswi/impor";

const PANJANG_TANGGAL_ISO = 10;
type Sel = string | number | boolean | Date | null | undefined;
const selKeCsv = (v: Sel): string => {
  const teks = v instanceof Date ? v.toISOString().slice(0, PANJANG_TANGGAL_ISO) : v == null ? "" : String(v);
  return `"${teks.replace(/"/g, '""')}"`;
};

export class GalatBerkas extends Error {}

/** Isi berkas sebagai teks CSV. Galat berbahasa Indonesia untuk pengguna (GalatBerkas). */
export async function bacaBerkasImpor(f: File): Promise<string> {
  if (f.size > IMPOR_BYTE_MAKS) throw new GalatBerkas("Berkas terlalu besar (maks 2 MB).");
  if (/\.xls$/i.test(f.name)) throw new GalatBerkas("Format .xls lama tidak didukung. Simpan sebagai .xlsx atau CSV.");
  if (!/\.xlsx$/i.test(f.name)) return f.text();
  try {
    const { readSheet } = await import("read-excel-file/universal");
    const baris = (await readSheet(f)) as Sel[][];
    return baris.map((b) => b.map(selKeCsv).join(",")).join("\r\n");
  } catch {
    throw new GalatBerkas("Berkas Excel tidak bisa dibaca. Coba simpan ulang sebagai .xlsx atau CSV.");
  }
}
