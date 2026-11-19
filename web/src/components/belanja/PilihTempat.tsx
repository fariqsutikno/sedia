"use client";
import { useId } from "react";

export type Tempat = { id: string; nama: string };
export type PilihanTempat = { pemasokId?: string; nama: string };
export const LAIN = "lain";

/** Tempat beli: salah satu pemasok terdaftar, atau "Tempat lain…" dengan nama diketik (tidak masuk katalog pemasok). */
export function PilihTempat({ tempat, nilai, lain, onUbah, label = "Beli di mana?" }: {
  tempat: Tempat[]; nilai: string; lain: string; onUbah: (nilai: string, lain: string) => void; label?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={nilai} onChange={(e) => onUbah(e.target.value, lain)}>
        <option value="">Pilih tempat beli…</option>
        {tempat.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
        <option value={LAIN}>Tempat lain…</option>
      </select>
      {nilai === LAIN && <input type="text" placeholder="Nama apotek / PBF" aria-label="Nama tempat beli" value={lain} onChange={(e) => onUbah(nilai, e.target.value)} />}
    </div>
  );
}

/** Nilai pilihan jadi nama dan id pemasok; null bila belum dipilih atau nama "lain" kosong. */
export function bacaTempat(tempat: Tempat[], nilai: string, lain: string): PilihanTempat | null {
  if (nilai === LAIN) return lain.trim() ? { nama: lain.trim() } : null;
  const t = tempat.find((x) => x.id === nilai);
  return t ? { pemasokId: t.id, nama: t.nama } : null;
}
