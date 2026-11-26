"use client";
import Image from "next/image";
import { useState } from "react";

const SLIDE = [
  { gambar: "/masuk/beranda.png", alt: "Layar Beranda SEDIA", judul: "Mulai hari dari satu layar", isi: "Antrean, tugas yang perlu dikerjakan, dan peringatan stok terlihat sejak halaman awal." },
  { gambar: "/masuk/stok.png", alt: "Layar Stok dan opname SEDIA", judul: "Stok dan kedaluwarsa terpantau", isi: "Obat yang hampir habis dan yang perlu dipakai dulu ditandai, lengkap dengan batch dan opname." },
  { gambar: "/masuk/perkiraan.png", alt: "Layar Perkiraan kunjungan dan kebutuhan SEDIA", judul: "Kebutuhan obat diperkirakan lebih awal", isi: "SEDIA membaca pola kunjungan dan musim, lalu menunjukkan obat yang akan kurang." },
  { gambar: "/masuk/laporan.png", alt: "Layar Laporan SEDIA", judul: "Laporan siap cetak", isi: "Kunjungan, penyakit, dan obat dirangkum jadi surat laporan untuk atasan dan yayasan." },
];
const GANTI_MS = 5000;

/** Panel kanan halaman masuk: tangkapan layar aplikasi bergantian; pindah slide saat bar progres selesai (CSS); disorot = bar berhenti, gerak dikurangi = tidak berganti sendiri. */
export default function Sorotan() {
  const [ke, setKe] = useState(0);
  const [jeda, setJeda] = useState(false);

  return (
    <aside className={`msk-kanan${jeda ? " jeda" : ""}`} aria-roledescription="carousel" aria-label="Sekilas fitur SEDIA"
      onMouseEnter={() => setJeda(true)} onMouseLeave={() => setJeda(false)} onFocus={() => setJeda(true)} onBlur={() => setJeda(false)}>
      <div className="msk-layar">
        {SLIDE.map((s, i) => (
          <Image key={s.gambar} src={s.gambar} alt={s.alt} width={1280} height={800} unoptimized priority={i === 0}
            className={i === ke ? "on" : ""} aria-hidden={i !== ke} />
        ))}
      </div>
      <div className="msk-teks" aria-live={jeda ? "polite" : "off"}>
        <h2>{SLIDE[ke].judul}</h2>
        <p>{SLIDE[ke].isi}</p>
      </div>
      <div className="msk-bar">
        {SLIDE.map((s, i) => (
          <button key={s.gambar} type="button" aria-label={`Tampilkan: ${s.judul}`} aria-current={i === ke} onClick={() => setKe(i)}
            className={i === ke ? "on" : i < ke ? "lalu" : ""}>
            <span><i style={{ animationDuration: `${GANTI_MS}ms` }} onAnimationEnd={() => i === ke && setKe((k) => (k + 1) % SLIDE.length)} /></span>
          </button>
        ))}
      </div>
    </aside>
  );
}
