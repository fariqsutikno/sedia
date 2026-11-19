"use client";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

/** Di atas laci profil (65) agar dialog yang dibuka dari laci terlihat dan bisa diklik; di bawah toast (70). */
const Z_DIALOG = 68;
const FOKUS = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Dialog di tengah layar. Esc menutup dialog saja (bukan laci di bawahnya); Tab berputar di dalam. Mahasiswi.md §5. */
export function Modal({ judul, tutup, lebar = 460, tanpaTutup, kepala, children }: { judul: string; tutup: () => void; lebar?: number; tanpaTutup?: boolean; kepala?: React.ReactNode; children: React.ReactNode }) {
  const id = useId();
  const kotak = useRef<HTMLDivElement>(null);
  useEffect(() => { (kotak.current?.querySelector<HTMLElement>("input, select, textarea") ?? kotak.current?.querySelector<HTMLElement>("button"))?.focus(); }, []);

  function tombol(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); tutup(); return; }
    if (e.key !== "Tab") return;
    const f = [...kotak.current!.querySelectorAll<HTMLElement>(FOKUS)].filter((x) => !x.hasAttribute("disabled"));
    if (!f.length) return;
    const aktif = document.activeElement;
    if (e.shiftKey && (aktif === f[0] || !kotak.current!.contains(aktif))) { e.preventDefault(); f.at(-1)!.focus(); }
    else if (!e.shiftKey && aktif === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
  return createPortal(
    <div className="modal-bg" style={{ zIndex: Z_DIALOG }} onKeyDown={tombol}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={id} ref={kotak} style={{ width: `min(${lebar}px,100%)` }}>
        <div className="between">
          <h2 id={id}>{judul}</h2>
          {kepala}
          {!tanpaTutup && <button className="btn sm" type="button" onClick={tutup}>Tutup</button>}
        </div>
        {children}
      </div>
    </div>, document.body);
}

/** Isian dengan label dan galat pendek di bawahnya. */
export function Isian({ label, galat, untuk, children, bantu }: { label: string; galat?: string; untuk: string; children: React.ReactNode; bantu?: string }) {
  return (
    <div className="field">
      <label htmlFor={untuk}>{label}</label>
      {children}
      {bantu && !galat && <span className="small muted">{bantu}</span>}
      {galat && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat}</span>}
    </div>
  );
}
