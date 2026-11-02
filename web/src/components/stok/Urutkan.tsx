"use client";
import { SORT_STOK, type SortStok } from "../../lib/stokParam";

export const LABEL_SORT: Record<SortStok, string> = {
  obat: "Obat", sisa: "Sisa", harian: "Pakai/hari", habis: "Perkiraan habis", ed: "ED terdekat", status: "Status",
};

/** Phone-only sort control (docs/03-ui-pages.md §13.3 #1): same columns plus direction. Hidden on desktop by .urutkan-hp. */
export function Urutkan({ sort, dir, onUbah }: { sort: SortStok | undefined; dir: "asc" | "desc"; onUbah: (sort: SortStok, dir: "asc" | "desc") => void }) {
  return (
    <div className="urutkan-hp row" style={{ marginBottom: 8 }}>
      <select aria-label="Urutkan" value={sort ?? "obat"} onChange={(e) => onUbah(e.target.value as SortStok, dir)}>
        {SORT_STOK.map((k) => <option key={k} value={k}>{LABEL_SORT[k]}</option>)}
      </select>
      <select aria-label="Arah urutan" value={dir} onChange={(e) => onUbah(sort ?? "obat", e.target.value as "asc" | "desc")}>
        <option value="asc">Naik</option>
        <option value="desc">Turun</option>
      </select>
    </div>
  );
}
