"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hrefHalaman } from "../../lib/halaman";
import type { Notifikasi } from "../../server/notifikasi";
import { Ikon } from "./Ikon";

export function Lonceng({ notifikasi }: { notifikasi: Notifikasi[] }) {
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

  return (
    <span ref={wadah} style={{ display: "contents" }}>
      <button className="ib" aria-label="Notifikasi" aria-expanded={buka} onClick={() => setBuka((b) => !b)}>
        <Ikon nama="bell" />
        {notifikasi.length > 0 && <span className="n">{notifikasi.length}</span>}
      </button>
      {buka && (
        <div className="pop" role="dialog" aria-label="Notifikasi">
          <h3>Notifikasi</h3>
          {notifikasi.length === 0 && <p className="mut">Tidak ada.</p>}
          {notifikasi.map((n) => (
            <Link key={n.judul} className="it" href={hrefHalaman(n.halaman)} onClick={() => setBuka(false)}>
              <span className={`tt ${n.warna}`} /><span>{n.judul}<small>{n.keterangan}</small></span>
            </Link>
          ))}
        </div>
      )}
    </span>
  );
}
