"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ikon } from "./Ikon";

export function MenuAkun({ nama, paket, inisial, namaCookieCsrf }: { nama: string; paket: string; inisial: string; namaCookieCsrf: string }) {
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!buka) return;
    const tutup = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setBuka(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setBuka(false); tombol.current?.focus(); } };
    document.addEventListener("click", tutup);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", tutup); document.removeEventListener("keydown", esc); };
  }, [buka]);

  async function keluar() {
    setSibuk(true);
    setGalat(false);
    const csrf = document.cookie.split("; ").find((c) => c.startsWith(`${namaCookieCsrf}=`))?.slice(namaCookieCsrf.length + 1) ?? "";
    const res = await fetch("/api/v1/auth/keluar", { method: "POST", headers: { "X-CSRF-Token": csrf } }).catch(() => null);
    if (res?.status === 401) { router.replace("/masuk"); router.refresh(); return; } // already signed out elsewhere
    if (!res?.ok) { setSibuk(false); setGalat(true); return; }
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <div className="dd" ref={ref}>
      <button ref={tombol} className="avbtn" aria-label={`Akun ${nama}`} aria-expanded={buka} onClick={() => setBuka((b) => !b)}>
        <span className="av">{inisial}</span>
        <span className="w"><b>{nama}</b><small>{paket}</small></span>
        <Ikon nama="chev" ukuran={14} />
      </button>
      {buka && (
        <div className="ddm">
          <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 10px" }}>
            <span className="av" style={{ width: 40, height: 40 }}>{inisial}</span>
            <span><b>{nama}</b><br /><span className="small muted">{paket}</span></span>
          </div>
          <hr />
          {/* Profil saya, Ubah PIN, Bantuan arrive in Rencana 8 */}
          <button className="mi danger" onClick={keluar} disabled={sibuk}><Ikon nama="x" /> Keluar</button>
          {galat && <div className="note n-bad" role="alert">Gagal keluar. Coba lagi.</div>}
        </div>
      )}
    </div>
  );
}
