"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { Hero } from "../shell/Hero";
import { Ikon } from "../shell/Ikon";
import { useBukaLaci } from "../shell/LaciProfil";

const CARI_MINIMAL = 1;
const JEDA_MS = 250;
const MAKS_HASIL = 6;
const MAKS_OBAT = 3;
const NAMA_STATUS = { buka: "Buka", istirahat: "Istirahat", tutup: "Tutup" } as const;
type Status = keyof typeof NAMA_STATUS;
type ObatCari = { obat_id: string; nama: string; satuan: string; stok: string };

/** Hero: salam, status UKK (klinis), kotak cari (beranda.md §3.1–3.3). Mahasiswi → profil; obat → Stok. */
export function HeroBeranda({ sapa, tanggal, peran, status, klinis, pimpinan = false }: { sapa: string; tanggal: string; peran: string; status: Status; klinis: boolean; pimpinan?: boolean }) {
  const router = useRouter();
  const buka = useBukaLaci();
  const [q, setQ] = useState("");
  const [orang, setOrang] = useState<{ untuk: string; daftar: HasilCari[]; obat: ObatCari[]; nota: { id: string; judul: string; ket: string }[]; pemasok: { id: string; nama: string; jenis: string }[] } | null>(null);
  const kata = q.trim();

  useEffect(() => {
    if (kata.length < CARI_MINIMAL) return;
    const t = setTimeout(async () => {
      const [o, s, k] = await Promise.all([
        klinis ? fetch(`/api/v1/pemeriksaan/cari?q=${encodeURIComponent(kata)}`).then((r) => r.json()).catch(() => null) : null,
        fetch(`/api/v1/stok?q=${encodeURIComponent(kata)}`).then((r) => r.json()).catch(() => null),
        klinis ? null : fetch(`/api/v1/beranda/cari?q=${encodeURIComponent(kata)}`).then((r) => r.json()).catch(() => null),
      ]);
      setOrang({ untuk: kata, daftar: o?.hasil ?? [], obat: (s?.["data"] ?? []).slice(0, MAKS_OBAT), nota: k?.nota ?? [], pemasok: k?.pemasok ?? [] });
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
    <>
      <Hero judul={sapa} kalimat={`${tanggal} · ${peran}`}
        aksiAtas={klinis && <button type="button" className="br-status" title="Ganti status UKK" onClick={putarStatus}><i className={`br-titik br-${status}`} />UKK {NAMA_STATUS[status].toLowerCase()} ▾</button>}>
        <div className="cari">
          <Ikon nama="magnifying-glass" className="ico" />
          <input type="search" aria-label="Cari" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={klinis ? "Cari pasien (nama, NIM, kamar) atau obat…" : "Cari nota, obat, atau pemasok…"} />
          {hasil && (
            <div className="br-hasil" role="listbox">
              <div className="small muted">{hasil.daftar.length + hasil.obat.length + hasil.nota.length + hasil.pemasok.length ? "Hasil teratas" : "Tidak ada yang cocok"}</div>
              {hasil.daftar.slice(0, MAKS_HASIL - hasil.obat.length).map((h) => (
                <button key={h.pasienId} type="button" role="option" aria-selected={false} onClick={() => { setQ(""); buka?.({ jenis: "orang", id: h.nomorIdentitas, nama: h.nama }); }}>
                  <span><b>{h.nama}</b> <span className="small muted">{h.nomorIdentitas} · {h.kamar ?? "—"}</span></span><span className="tag t-biru">Profil</span></button>
              ))}
              {hasil.nota.map((n) => (
                <Link key={n.id} href={`/belanja?buka=${n.id}`} role="option" aria-selected={false} onClick={() => setQ("")}>
                  <span><b>{n.judul}</b> <span className="small muted">{n.ket}</span></span><span className="tag t-biru">Nota</span></Link>
              ))}
              {hasil.pemasok.map((p) => (
                <Link key={p.id} href={`/katalog?tab=pemasok&pilih=${p.id}`} role="option" aria-selected={false} onClick={() => setQ("")}>
                  <span><b>{p.nama}</b></span><span className="tag t-kuning">Pemasok</span></Link>
              ))}
              {hasil.obat.map((o) => (
                <Link key={o.obat_id} href={`/stok?q=${encodeURIComponent(o.nama)}`} role="option" aria-selected={false} onClick={() => setQ("")}>
                  <span><b>{o.nama}</b> <span className="small muted">sisa {Number(o.stok).toLocaleString("id-ID")} {o.satuan}</span></span><span className="tag t-ok">Obat</span></Link>
              ))}
            </div>
          )}
        </div>
        {klinis ? <><Link className="hbtn" href="/pemeriksaan"><Ikon nama="identification" /> Pindai KTM</Link><Link className="hbtn darurat" href="/pemeriksaan"><Ikon nama="exclamation-triangle" /> Darurat</Link></>
          : pimpinan ? <Link className="hbtn" href="/belanja?status=anda"><Ikon nama="receipt-percent" /> Pengajuan menunggu Anda</Link>
          : <Link className="hbtn" href="/belanja"><Ikon nama="receipt-percent" /> Catat nota</Link>}
      </Hero>
      <Toast />
    </>
  );
}
