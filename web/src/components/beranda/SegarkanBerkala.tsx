"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const SEGAR_MS = 15_000;

/** Antrean dan angka berubah dari layar lain; Beranda memuat ulang datanya berkala selama tab terlihat (beranda.md §6). */
export function SegarkanBerkala() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, SEGAR_MS);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
