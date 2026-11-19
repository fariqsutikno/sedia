"use client";
import { useRouter } from "next/navigation";

/** Daftar pilih bulan: langsung berlaku saat diganti (alamat berubah), tanpa tombol Terapkan. */
export function PilihBulan({ tab, bulan, dipilih, opsi }: { tab: string; bulan: number[]; dipilih: number; opsi: Record<number, string> }) {
  const router = useRouter();
  return (
    <label className="row"><b>Bulan</b>
      <select aria-label="Bulan" style={{ width: "auto" }} value={dipilih} onChange={(e) => router.push(`/biaya?tab=${tab}&bulan=${e.target.value}`)}>
        {bulan.map((m) => <option key={m} value={m}>{opsi[m]}</option>)}
      </select></label>
  );
}
