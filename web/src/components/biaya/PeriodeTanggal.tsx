"use client";
import { useRouter } from "next/navigation";

/** Dua tanggal periode; tiap ganti langsung pindah URL (tanpa tombol Terapkan). Server yang merapikan urutan dari–sampai. */
export function PeriodeTanggal({ tab, dari, sampai, min, max }: { tab: string; dari: string; sampai: string; min: string; max: string }) {
  const router = useRouter();
  const pindah = (d: string, s: string) => { if (d && s) router.push(`/biaya?tab=${tab}&dari=${d}&sampai=${s}`); };
  return (
    <>
      <input type="date" style={{ width: "auto" }} defaultValue={dari} min={min} max={max} aria-label="Dari tanggal" onChange={(e) => pindah(e.target.value, sampai)} />
      <span className="muted">–</span>
      <input type="date" style={{ width: "auto" }} defaultValue={sampai} min={dari} max={max} aria-label="Sampai tanggal" onChange={(e) => pindah(dari, e.target.value)} />
    </>
  );
}
