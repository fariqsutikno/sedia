"use client";
import { useEffect, useRef, useState } from "react";
import { hijriah } from "../../lib/rumus/beranda";
import { MENIT_PER_ORANG } from "../../lib/rumus/kios";
import { ZONA_KLINIK } from "../../lib/zona";
import type { Layar } from "../../server/kios/layar";

const LEBAR = 1920;
const TINGGI = 1080;
const SEGAR_MS = 3000;
const DURASI_KEDIP_MS = 3000;
const JEDA_JAM_MS = 10_000;
const GILIR_INFO_MS = 8000;
const INFO_TETAP: readonly (readonly [string, string])[] = [
  ["Jam buka", "Senin–Kamis 07.30–15.00 · Jumat 07.30–11.00"], ["Darurat", "Di luar jam buka: hubungi musyrifah asrama"],
  ["Kesehatan", "Minum air putih minimal 8 gelas sehari"], ["Kesehatan", "Demam lebih dari 3 hari? Segera periksa"],
  ["Antrean", "Dipanggil 2 kali tidak datang → dilewati"], ["Surat", "Surat keterangan sakit bisa dicek keasliannya lewat QR"],
];
const jamTeks = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK }).replace(":", ".");
const tanggalTeks = (d: Date) => d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONA_KLINIK });

// Kepala dua baris (nama UKK, lalu kampus); klinik belum punya kolom kampus, jadi dipisah di kata "STDI".
const pisahUnit = (nama: string) => { const i = nama.indexOf("STDI"); return i > 0 ? [nama.slice(0, i).trim(), nama.slice(i)] : [nama, ""]; };

/** Layar TV antrean (antrean-tv.md): kanvas 1920×1080 diskalakan ke jendela, hanya nomor; berkedip saat ada panggilan baru. */
export function LayarTv({ awal }: { awal: Layar }) {
  const [d, setD] = useState(awal);
  const [skala, setSkala] = useState(1);
  const [sekarang, setSekarang] = useState(() => new Date());
  const [giliran, setGiliran] = useState(0);
  const [kedip, setKedip] = useState(false);
  const terakhir = useRef(`${awal.dipanggil?.nomor}:${awal.dipanggil?.kali}`);

  useEffect(() => {
    const ukur = () => setSkala(Math.min(window.innerWidth / LEBAR, window.innerHeight / TINGGI));
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await fetch("/api/v1/antrean/layar").then((x) => x.json()).catch(() => null);
      if (!r?.layar) return; // sambungan putus: tetap tampilkan keadaan terakhir
      const kunci = `${r.layar.dipanggil?.nomor}:${r.layar.dipanggil?.kali}`;
      if (kunci !== terakhir.current && r.layar.dipanggil) { setKedip(true); setTimeout(() => setKedip(false), DURASI_KEDIP_MS); }
      terakhir.current = kunci;
      setD(r.layar);
    }, SEGAR_MS);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { const t = setInterval(() => setSekarang(new Date()), JEDA_JAM_MS); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => setGiliran((i) => i + 1), GILIR_INFO_MS); return () => clearInterval(t); }, []);

  const daftarInfo = d.teksJalan ? [["Info", d.teksJalan] as const, ...INFO_TETAP] : INFO_TETAP;
  const kini = d.dipanggil;
  const masuk = d.cara === "masuk";
  const [unit, kampus] = pisahUnit(d.unit);
  return (
    <div className="tv-latar">
      <div className="tv-kanvas" style={{ transform: `scale(${skala})` }}>
        <header className="tv-atas"><div className="tv-unit">{unit}{kampus && <small>{kampus}</small>}</div>
          <div className="tv-jam"><b>{jamTeks(sekarang)}</b><span>{tanggalTeks(sekarang)}</span><span>{hijriah(sekarang, ZONA_KLINIK)}</span></div></header>
        <div className="tv-isi">
          <section className={`tv-kini${kini?.darurat ? " tv-darurat" : ""}${kedip ? " tv-kedip" : ""}`} aria-label="Nomor dipanggil">
            <span className="tv-label">{masuk ? "Tanpa nomor antrean" : kini ? "Nomor dipanggil" : "Belum ada yang dipanggil"}</span><b className="tv-nomor">{masuk ? "Silakan masuk" : kini?.nomor ?? "—"}</b>{kini && !masuk && <span className="tv-kapsul">{kini.inisial ? `${kini.inisial} · ` : ""}silakan ke Ruang Periksa</span>}</section>
          <div className="tv-kanan">
            <section className="tv-kartu" aria-label="Berikutnya"><h2>Berikutnya</h2>
              {d.berikutnya.length ? d.berikutnya.map((b, i) => <div key={b.nomor} className={`tv-baris${b.darurat ? " tv-merah" : i === 0 ? " tv-pertama" : ""}`}><b>{b.nomor}</b>{b.inisial && <small>{b.inisial}</small>}{b.darurat && <small>darurat</small>}</div>) : <p className="tv-kosong">Belum ada yang menunggu</p>}</section>
            <section className="tv-kartu tv-angka"><div><b>{d.menunggu}</b><span>masih menunggu</span></div><div><b>±{d.menunggu * MENIT_PER_ORANG}</b><span>menit tunggu</span></div></section>
          </div>
        </div>
        <footer className="tv-bawah"><span className="tv-tag">{daftarInfo[giliran % daftarInfo.length][0]}</span><span className="tv-info" key={giliran}>{daftarInfo[giliran % daftarInfo.length][1]}</span><small>Layar ini hanya menampilkan nomor</small></footer>
      </div>
    </div>
  );
}
