"use client";
import { useEffect, useState } from "react";
import { KEJADIAN_TOAST } from "./kirim";
import { TOAST_MS } from "./label";

export function Toast() {
  const [teks, setTeks] = useState<string | null>(null);
  useEffect(() => {
    let waktu: ReturnType<typeof setTimeout>;
    const pasang = (e: Event) => {
      setTeks((e as CustomEvent<string>).detail);
      clearTimeout(waktu);
      waktu = setTimeout(() => setTeks(null), TOAST_MS);
    };
    window.addEventListener(KEJADIAN_TOAST, pasang);
    return () => { window.removeEventListener(KEJADIAN_TOAST, pasang); clearTimeout(waktu); };
  }, []);
  return teks ? <div className="toast" role="status">{teks}</div> : null;
}
