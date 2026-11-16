"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { inisialDari } from "../../lib/nama";

const SUDAH_KELUAR = 401; // already signed out elsewhere

type Props = { nama: string; namaPendek: string; jabatan: string; namaCookieCsrf: string };

export function KartuAkun({ nama, namaPendek, jabatan, namaCookieCsrf }: Props) {
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState(false);
  const wadah = useRef<HTMLSpanElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (!buka) return;
    const luar = (e: MouseEvent) => { if (!wadah.current?.contains(e.target as Node)) setBuka(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setBuka(false); };
    document.addEventListener("click", luar);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", luar); document.removeEventListener("keydown", esc); };
  }, [buka]);

  async function keluar() {
    setSibuk(true);
    setGalat(false);
    const csrf = document.cookie.split("; ").find((c) => c.startsWith(`${namaCookieCsrf}=`))?.slice(namaCookieCsrf.length + 1) ?? "";
    const res = await fetch("/api/v1/auth/keluar", { method: "POST", headers: { "X-CSRF-Token": csrf } }).catch(() => null);
    if (res?.status !== SUDAH_KELUAR && !res?.ok) { setSibuk(false); setGalat(true); return; }
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <span ref={wadah} style={{ display: "contents" }}>
      <button className="akun" aria-label="Akun" aria-expanded={buka} onClick={() => setBuka((b) => !b)}>
        <span className="ava">{inisialDari(nama)}</span>
        <span className="nm">{namaPendek}<small>{jabatan}</small></span>
      </button>
      {buka && (
        <div className="pop" role="dialog" aria-label="Akun">
          <h3>{nama}<small>{jabatan}</small></h3>
          <hr />
          <button className="it" onClick={keluar} disabled={sibuk}><span>Keluar</span></button>
          {galat && <p className="galat" role="alert">Gagal keluar. Coba lagi.</p>}
        </div>
      )}
    </span>
  );
}
