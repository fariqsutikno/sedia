"use client";
import { useRouter } from "next/navigation";

type Opsi = { indeks: number; nama: string };

/** Pilihan periode dan pembanding di kepala; tiap ganti langsung pindah URL (tanpa tombol Terapkan). */
export function PeriodeLaporan({ jenis, tab, daftar, periode, banding, bandingOtomatis }: { jenis: string; tab: string; daftar: Opsi[]; periode: number; banding?: number; bandingOtomatis: string }) {
  const router = useRouter();
  const pindah = (p: number, b?: number) => router.push(`/laporan?${new URLSearchParams({ jenis, tab, p: String(p), ...(b && b !== p ? { b: String(b) } : {}) })}`);
  const tahun = jenis === "tahun";
  return (
    <>
      <select aria-label="Pilih periode" value={periode} onChange={(e) => pindah(Number(e.target.value), banding)}>{daftar.map((p) => <option key={p.indeks} value={p.indeks}>{p.nama}</option>)}</select>
      <span className="small">dibanding</span>
      <select aria-label="Bandingkan dengan" value={banding ?? ""} disabled={tahun} onChange={(e) => pindah(periode, e.target.value ? Number(e.target.value) : undefined)}>
        <option value="">{tahun ? bandingOtomatis : "Periode sebelumnya"}</option>
        {!tahun && daftar.filter((p) => p.indeks !== periode).map((p) => <option key={p.indeks} value={p.indeks}>{p.nama}</option>)}
      </select>
    </>
  );
}
