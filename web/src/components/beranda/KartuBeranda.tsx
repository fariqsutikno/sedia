import Link from "next/link";
import { tinggiBatang, type Teks } from "../../lib/rumus/beranda";
import { NamaProfil } from "../shell/LaciProfil";
import type { Beranda } from "../../server/beranda/baca";
import { IkonBeranda } from "./ikonBeranda";

/** Kalimat dengan nama obat yang bisa diketuk (laci profil). */
function IsiTeks({ t }: { t: Teks | string }) {
  return <>{(typeof t === "string" ? [t] : t).map((x, i) => (typeof x === "string" ? <span key={i}>{x}</span> : <NamaProfil key={i} jenis={x.jenis} id={x.id}>{x.nama}</NamaProfil>))}</>;
}

const CEPAT_KLINIS = [["Pindai KTM", "ktm", "/pemeriksaan"], ["Panggil berikutnya", "panggil", "/pemeriksaan"], ["Kunjungan darurat", "darurat", "/pemeriksaan"],
  ["Cek obat & pengganti", "obat", "/katalog?tab=obat"], ["Susun usulan belanja", "kotak", "/belanja"], ["Buka laporan", "grafik", "/laporan"]] as const;
const CEPAT_KEUANGAN = [["Catat nota", "nota", "/belanja"], ["Anggaran terpakai", "dompet", "/anggaran"], ["Ganti talangan", "tangan", "/belanja"],
  ["Buka laporan", "grafik", "/laporan"], ["Perkiraan anggaran", "kalender", "/anggaran"], ["Ketepatan SEDIA", "cek", "/perkiraan"]] as const;

const CEPAT_PIMPINAN = [["Pengajuan menunggu Anda", "cek", "/belanja?status=anda"], ["Anggaran terpakai", "dompet", "/anggaran"], ["Buka laporan", "grafik", "/laporan"]] as const;

/** Kerjakan sekarang. Tugas pertama menonjol hanya bila `menonjol` (Keuangan); Perawat memakai kartu Antrean untuk yang utama. */
export function KerjakanSekarang({ tugas, menonjol }: { tugas: Beranda["tugas"]; menonjol: boolean }) {
  return (
    <section className="card st" aria-label="Kerjakan sekarang">
      <div className="between"><h2>Kerjakan sekarang</h2><span className="tag t-biru">{tugas.length}</span></div>
      {tugas.map((t, i) => (
        <div key={t.id} className={`br-tugas${menonjol && i === 0 ? " br-utama" : ""}`}>
          <span className={`br-ikon${t.peringatan ? " warn" : ""}`}><IkonBeranda nama={t.ikon} /></span>
          <div className="br-tugas-isi"><b>{t.judul}</b><div className="small muted"><IsiTeks t={t.ket} /></div></div>
          <Link className={`btn${menonjol && i === 0 ? "" : " sm"}`} href={t.href}>{t.tombol}</Link>
        </div>
      ))}
    </section>
  );
}

export function TugasCepat({ klinis, pimpinan = false }: { klinis: boolean; pimpinan?: boolean }) {
  return (
    <section className="card st" aria-label="Tugas cepat"><h2>Tugas cepat</h2>
      <div className="br-cepat">{(klinis ? CEPAT_KLINIS : pimpinan ? CEPAT_PIMPINAN : CEPAT_KEUANGAN).map(([label, ikon, href]) => (
        <Link key={label} href={href}><span className="br-ikon"><IkonBeranda nama={ikon} /></span>{label}</Link>
      ))}</div>
    </section>
  );
}

export function HariIni({ angka, perJam, jamKini }: { angka: Beranda["angka"]; perJam: Beranda["perJam"]; jamKini: number }) {
  const maks = Math.max(0, ...perJam.map((p) => p.n));
  return (
    <section className="card st" aria-label="Hari ini"><h2>Hari ini</h2>
      <div className="br-angka">{angka.map((a) => (
        <div key={a.label}><div className="row muted small"><IkonBeranda nama={a.ikon} ukuran={16} /> {a.label}</div><b>{a.angka}</b>
          {a.persen !== undefined && <><div className="br-bar"><i className={a.rendah ? "warn" : ""} style={{ width: `${a.persen}%` }} /></div><div className="small muted">{a.persen}% tersisa</div></>}</div>
      ))}</div>
      {perJam.length > 0 && (
        <div role="img" aria-label={`Kunjungan per jam: ${perJam.filter((p) => p.n > 0).map((p) => `jam ${p.jam} ${p.n}`).join(", ") || "belum ada"}`}>
          <div className="small muted tebal">Kunjungan per jam</div>
          <div className="br-jam">{perJam.map((p) => (
            <div key={p.jam}><span className="small">{p.n || ""}</span>
              <i className={p.jam === jamKini ? "kini" : p.n > 0 ? "isi" : "depan"} style={{ height: tinggiBatang(p.n, maks) }} /><span className="small muted">{String(p.jam).padStart(2, "0")}</span></div>
          ))}</div>
        </div>
      )}
    </section>
  );
}

export function KartuAiBeranda({ ai }: { ai: Beranda["ai"] }) {
  return (
    <section className="card ai st8" aria-label="SEDIA ✦"><b className="small">SEDIA ✦</b><p><IsiTeks t={ai.kalimat} /></p><div><Link className="btn sm" href={ai.href}>Lihat selengkapnya ›</Link></div></section>
  );
}

export function Menunggu({ daftar }: { daftar: Beranda["menunggu"] }) {
  return (
    <section className="card st8" aria-label="Menunggu orang lain"><h2>Menunggu orang lain</h2>
      {daftar.length ? daftar.map((m) => <div key={m.id} className="br-li"><span className="br-ikon ok"><IkonBeranda nama="jam" /></span><div className="br-tugas-isi"><b>{m.judul}</b><div className="small muted">{m.ket}</div></div>{m.ingatkan && <a className="btn sm" href={m.ingatkan} target="_blank" rel="noopener noreferrer">Ingatkan</a>}</div>)
        : <p className="muted">Tidak ada yang sedang ditunggu.</p>}
    </section>
  );
}

export function AkanDatang({ daftar }: { daftar: Beranda["akanDatang"] }) {
  return (
    <section className="card st8" aria-label="Akan datang"><h2>Akan datang</h2>
      {daftar.length ? daftar.map((a) => <div key={a.id} className="br-datang"><span className="br-tgl"><b>{a.tanggal}</b><small>{a.bulan}</small></span><div className="br-tugas-isi"><b>{a.judul}</b></div></div>)
        : <p className="muted">Belum ada kejadian di kalender.</p>}
    </section>
  );
}
