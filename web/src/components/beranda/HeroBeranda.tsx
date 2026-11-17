"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { useBukaLaci } from "../shell/LaciProfil";

const CARI_MINIMAL = 1;
const JEDA_MS = 250;
const MAKS_HASIL = 6;
const MAKS_OBAT = 3;
const NAMA_STATUS = { buka: "Buka", istirahat: "Istirahat", tutup: "Tutup" } as const;
type Status = keyof typeof NAMA_STATUS;
type ObatCari = { obat_id: string; nama: string; satuan: string; stok: string };

/** Hero: salam, status UKK (klinis), kotak cari (beranda.md §3.1–3.3). Mahasiswi → profil; obat → Stok. */
export function HeroBeranda({ sapa, tanggal, peran, status, klinis }: { sapa: string; tanggal: string; peran: string; status: Status; klinis: boolean }) {
  const router = useRouter();
  const buka = useBukaLaci();
  const [q, setQ] = useState("");
  const [orang, setOrang] = useState<{ untuk: string; daftar: HasilCari[]; obat: ObatCari[] } | null>(null);
  const kata = q.trim();

  useEffect(() => {
    if (kata.length < CARI_MINIMAL) return;
    const t = setTimeout(async () => {
      const [o, s] = await Promise.all([
        klinis ? fetch(`/api/v1/pemeriksaan/cari?q=${encodeURIComponent(kata)}`).then((r) => r.json()).catch(() => null) : null,
        fetch(`/api/v1/stok?q=${encodeURIComponent(kata)}`).then((r) => r.json()).catch(() => null),
      ]);
      setOrang({ untuk: kata, daftar: o?.hasil ?? [], obat: (s?.["data"] ?? []).slice(0, MAKS_OBAT) });
    }, JEDA_MS);
    return () => clearTimeout(t);
  }, [kata, klinis]);
  const hasil = orang && orang.untuk === kata ? orang : null;

  async function putarStatus() {
    const r = await fetch("/api/v1/beranda/status", { method: "POST", headers: { "X-CSRF-Token": document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "" } });
    const isi = await r.json().catch(() => null);
    if (!r.ok) { toast(isi?.error?.pesan ?? "Terjadi masalah di sistem."); return; }
    toast(`Status UKK: ${NAMA_STATUS[isi.status as Status]}`);
    router.refresh();
  }

  return (
    <div className="br-hero">
      <div className="between">
        <div><h1>{sapa}</h1><p className="br-sub">{tanggal} · {peran}</p></div>
        {klinis && <button type="button" className="br-status" title="Ganti status UKK" onClick={putarStatus}><i className={`br-titik br-${status}`} />UKK {NAMA_STATUS[status].toLowerCase()} ▾</button>}
      </div>
      <div className="br-hero-baris">
        <div className="br-cari">
          <input type="search" aria-label="Cari" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={klinis ? "Cari mahasiswi (nama, NIM, kamar) atau obat…" : "Cari obat…"} />
          {hasil && (
            <div className="br-hasil" role="listbox">
              <div className="small muted">{hasil.daftar.length + hasil.obat.length ? "Hasil teratas" : "Tidak ada yang cocok"}</div>
              {hasil.daftar.slice(0, MAKS_HASIL - hasil.obat.length).map((h) => (
                <button key={h.pasienId} type="button" role="option" aria-selected={false} onClick={() => { setQ(""); buka?.({ jenis: "orang", id: h.nomorIdentitas, nama: h.nama }); }}>
                  <span><b>{h.nama}</b><span className="small muted br-blok">{h.nomorIdentitas} · {h.kamar ?? "—"}</span></span><span className="chip c-info">Profil</span></button>
              ))}
              {hasil.obat.map((o) => (
                <Link key={o.obat_id} href={`/stok?q=${encodeURIComponent(o.nama)}`} role="option" aria-selected={false} onClick={() => setQ("")}>
                  <span><b>{o.nama}</b><span className="small muted br-blok">sisa {Number(o.stok).toLocaleString("id-ID")} {o.satuan}</span></span><span className="chip c-ok">Obat</span></Link>
              ))}
            </div>
          )}
        </div>
        {klinis ? <><Link className="btn br-hbtn" href="/pemeriksaan">Pindai KTM</Link><Link className="btn br-hbtn br-merah" href="/pemeriksaan">Darurat</Link></>
          : <Link className="btn br-hbtn" href="/belanja">Catat nota</Link>}
      </div>
      <Toast />
    </div>
  );
}
