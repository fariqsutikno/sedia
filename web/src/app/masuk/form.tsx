"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function FormMasuk() {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSibuk(true);
    setGalat(null);
    try {
      const r = await fetch("/api/v1/auth/masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: f.get("username"), sandi: f.get("sandi") }),
      });
      if (r.ok) {
        router.replace("/stok"); // [ASUMSI] Q31: Hari ini arrives in Rencana 3
        return;
      }
      setGalat((await r.json().catch(() => null))?.error?.pesan ?? "Terjadi masalah di sistem. Coba lagi sebentar lagi.");
    } catch {
      setGalat("Tidak bisa terhubung ke server. Periksa sambungan lalu coba lagi.");
    }
    setSibuk(false);
  }

  return (
    <form onSubmit={kirim} style={{ display: "grid", gap: 12, marginTop: 12 }}>
      <div className="field">
        <label htmlFor="username">Nama pengguna</label>
        <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={64} />
      </div>
      <div className="field">
        <label htmlFor="sandi">Kata sandi</label>
        <input id="sandi" name="sandi" type="password" autoComplete="current-password" required maxLength={256} />
      </div>
      {galat && <div className="note n-bad" role="alert">{galat}</div>}
      <button className="btn pri" type="submit" disabled={sibuk}>Masuk</button>
    </form>
  );
}
