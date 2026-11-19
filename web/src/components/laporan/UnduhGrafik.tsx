"use client";
import { gambarGrafik, type Baris } from "../../lib/grafikPng";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

export function UnduhGrafik({ nama, bentuk, judul, sub, kepala, baris }: { nama: string; bentuk: "batang" | "kolom"; judul: string; sub: string; kepala: string[]; baris: Baris[] }) {
  async function unduh() {
    await document.fonts?.ready;
    gambarGrafik(bentuk, judul, sub, kepala, baris).toBlob((blob) => {
      if (!blob) { toast("Grafik gagal dibuat. Coba lagi."); return; }
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `laporan-${nama}.png` }).click();
      URL.revokeObjectURL(url);
      toast("Grafik diunduh (PNG).");
    }, "image/png");
  }
  return <><button type="button" className="btn sm" onClick={() => void unduh()}>Unduh grafik (PNG)</button><Toast /></>;
}
