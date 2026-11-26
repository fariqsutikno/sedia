"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ikon } from "../../components/shell/Ikon";
import type { AkunDemo } from "../../server/auth/akunDemo";

const SANDI_DEMO_TAMPIL = "••••••••";

const inisial = (nama: string) => nama.replace(/^(Ns\.|Pak|Bu)\s+/, "").slice(0, 1).toUpperCase();

export default function FormMasuk({ akunDemo }: { akunDemo: AkunDemo[] }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [sandi, setSandi] = useState("");
  const [demo, setDemo] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(url: string, badan: object) {
    setSibuk(true);
    setGalat(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (r.ok) {
        router.replace("/beranda");
        return;
      }
      setGalat((await r.json().catch(() => null))?.error?.pesan ?? "Terjadi masalah di sistem. Coba lagi sebentar lagi.");
    } catch {
      setGalat("Tidak bisa tersambung. Periksa sambungan lalu coba lagi.");
    }
    setDemo(false);
    setSibuk(false);
  }

  function pilihAkun(akun: AkunDemo) {
    setUsername(akun.username);
    setDemo(true);
    setLihat(false);
    void kirim("/api/v1/auth/masuk-demo", { username: akun.username });
  }

  return (
    <>
      {akunDemo.length > 0 && (
        <div className="msk-demo">
          <div className="kecil tebal mut" id="msk-demo-judul">Pilih akun demo</div>
          <div className="msk-akun" role="group" aria-labelledby="msk-demo-judul">
            {akunDemo.map((a) => (
              <button key={a.username} type="button" className="msk-pilih" disabled={sibuk} onClick={() => pilihAkun(a)}
                aria-label={`Pilih akun ${a.nama}, ${a.jabatan}`}>
                <span className="msk-av" aria-hidden="true">{inisial(a.nama)}</span>
                <span><b>{a.nama}</b><small>{a.jabatan}</small></span>
              </button>
            ))}
          </div>
          <div className="msk-atau"><span>atau ketik sendiri</span></div>
        </div>
      )}
      <form
        onSubmit={(e) => { e.preventDefault(); void kirim("/api/v1/auth/masuk", { username, sandi }); }}
        className="st"
      >
        <div className="field">
          <label htmlFor="username">Nama pengguna</label>
          <div className="msk-isian">
            <Ikon nama="user" ukuran={18} />
            <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={64}
              value={username} onChange={(e) => { setUsername(e.target.value); setDemo(false); }} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="sandi">Kata sandi</label>
          <div className="msk-isian">
            <Ikon nama="lock-closed" ukuran={18} />
            <input id="sandi" name="sandi" type={lihat && !demo ? "text" : "password"} autoComplete="current-password" required maxLength={256}
              value={demo ? SANDI_DEMO_TAMPIL : sandi} readOnly={demo} onChange={(e) => setSandi(e.target.value)} />
            <button type="button" className="msk-mata" disabled={demo} aria-pressed={lihat} aria-label={lihat ? "Sembunyikan sandi" : "Lihat sandi"}
              onClick={() => setLihat((v) => !v)}>
              <Ikon nama={lihat ? "eye-slash" : "eye"} ukuran={18} />
            </button>
          </div>
        </div>
        {galat && <div className="note n-bad" role="alert">{galat}</div>}
        <button className="btn pri" type="submit" disabled={sibuk}>Masuk</button>
      </form>
    </>
  );
}
