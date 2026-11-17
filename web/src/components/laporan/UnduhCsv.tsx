"use client";
import { keCsv } from "../../lib/rumus/laporan";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

/** Mengunduh tabel hasil sebagai CSV (BOM UTF-8, titik koma) yang terbuka di Excel. Berkas dibuat di peramban dari data yang sudah ditampilkan. */
export function UnduhCsv({ nama, kepala, baris }: { nama: string; kepala: string[]; baris: (string | number)[][] }) {
  function unduh() {
    const url = URL.createObjectURL(new Blob([keCsv(kepala, baris)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `laporan-${nama}.csv` });
    a.click();
    URL.revokeObjectURL(url);
    toast("Tabel diunduh (CSV, bisa dibuka di Excel).");
  }
  return <><button type="button" className="btn sm" onClick={unduh}>Unduh tabel (Excel/CSV)</button><Toast /></>;
}
