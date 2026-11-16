"use client";
import { useEffect, useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";

export const CARI_MINIMAL = 2;
const JEDA_KETIK_MS = 250;

/** Hasil cari orang untuk kata `q`; null selama belum ada hasil untuk kata yang sama (hasil lama tidak pernah tampil). */
export function useHasilCari(q: string): HasilCari[] | null {
  const [temuan, setTemuan] = useState<{ untuk: string; daftar: HasilCari[] } | null>(null);
  const kata = q.trim();
  useEffect(() => {
    if (kata.length < CARI_MINIMAL) return;
    const jeda = setTimeout(async () => {
      const r = await fetch(`/api/v1/pemeriksaan/cari?q=${encodeURIComponent(kata)}`).then((x) => x.json()).catch(() => null);
      setTemuan({ untuk: kata, daftar: r?.hasil ?? [] });
    }, JEDA_KETIK_MS);
    return () => clearTimeout(jeda);
  }, [kata]);
  return temuan && temuan.untuk === kata ? temuan.daftar : null;
}
