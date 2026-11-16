"use client";
import { useEffect, useRef, useState } from "react";
import "../../styles/perkiraan.css";
import type { ModePerkiraan } from "../../server/perkiraan/mode"; // type only

export function LencanaMode({ mode }: { mode: ModePerkiraan }) {
  const [buka, setBuka] = useState(false);
  const wadah = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!buka) return;
    const luar = (e: MouseEvent) => { if (!wadah.current?.contains(e.target as Node)) setBuka(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setBuka(false); };
    document.addEventListener("click", luar);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", luar); document.removeEventListener("keydown", esc); };
  }, [buka]);
  const ai = mode.mode === "AI";
  return (
    <span ref={wadah} className="mode">
      <span className={`lencana${ai ? " pakai-ai" : ""}`}>{ai ? "✦ AI" : "Dasar"}</span>
      <button type="button" className="mode-info" aria-label={`Kenapa ${ai ? "AI" : "Dasar"}?`} aria-expanded={buka} aria-controls="mode-pop" onClick={() => setBuka((b) => !b)}>ⓘ</button>
      {buka && <span id="mode-pop" className="mode-pop" role="note">{mode.alasan}</span>}
    </span>
  );
}
