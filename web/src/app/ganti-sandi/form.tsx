"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tokenCsrf } from "../../components/belanja/kirim";

const PANJANG_SANDI_MIN = 10; // sama dengan aturan server (server/auth/sandi.ts); server tetap yang memutuskan
const PANJANG_SANDI_MAKS = 256;

export default function FormGantiSandi() {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("sandi_baru") !== f.get("ulangi")) { setGalat("Kata sandi baru dan ulangannya tidak sama."); return; }
    setSibuk(true);
    setGalat(null);
    try {
      const r = await fetch("/api/v1/me/sandi", {
        method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() },
        body: JSON.stringify({ sandi_lama: f.get("sandi_lama"), sandi_baru: f.get("sandi_baru") }),
      });
      if (r.ok) { router.replace("/beranda"); router.refresh(); return; }
      setGalat((await r.json().catch(() => null))?.error?.pesan ?? "Terjadi masalah di sistem. Coba lagi sebentar lagi.");
    } catch {
      setGalat("Tidak bisa tersambung. Periksa sambungan lalu coba lagi.");
    }
    setSibuk(false);
  }

  return (
    <form onSubmit={kirim} style={{ display: "grid", gap: 12, marginTop: 12 }}>
      <div className="field"><label htmlFor="sandi_lama">Kata sandi sementara</label>
        <input id="sandi_lama" name="sandi_lama" type="password" autoComplete="current-password" required maxLength={PANJANG_SANDI_MAKS} /></div>
      <div className="field"><label htmlFor="sandi_baru">Kata sandi baru</label>
        <input id="sandi_baru" name="sandi_baru" type="password" autoComplete="new-password" required minLength={PANJANG_SANDI_MIN} maxLength={PANJANG_SANDI_MAKS} />
        <span className="small muted">Minimal {PANJANG_SANDI_MIN} karakter.</span></div>
      <div className="field"><label htmlFor="ulangi">Ulangi kata sandi baru</label>
        <input id="ulangi" name="ulangi" type="password" autoComplete="new-password" required maxLength={PANJANG_SANDI_MAKS} /></div>
      {galat && <div className="note n-bad" role="alert">{galat}</div>}
      <button className="btn pri" type="submit" disabled={sibuk}>Simpan kata sandi</button>
    </form>
  );
}
