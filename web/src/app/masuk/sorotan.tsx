"use client";
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";

const SLIDE = [
  { gambar: "/masuk/beranda.png", alt: "Layar Beranda SEDIA", judul: "Mulai hari dari satu layar", isi: "Antrean, tugas yang perlu dikerjakan, dan peringatan stok terlihat sejak halaman awal." },
  { gambar: "/masuk/stok.png", alt: "Layar Stok dan opname SEDIA", judul: "Stok dan kedaluwarsa terpantau", isi: "Obat yang hampir habis dan yang perlu dipakai dulu ditandai, lengkap dengan batch dan opname." },
  { gambar: "/masuk/perkiraan.png", alt: "Layar Perkiraan kunjungan dan kebutuhan SEDIA", judul: "Kebutuhan obat diperkirakan lebih awal", isi: "SEDIA membaca pola kunjungan dan musim, lalu menunjukkan obat yang akan kurang." },
  { gambar: "/masuk/laporan.png", alt: "Layar Laporan SEDIA", judul: "Laporan siap cetak", isi: "Kunjungan, penyakit, dan obat dirangkum jadi surat laporan untuk atasan dan yayasan." },
];
const GANTI_MS = 5000;
const GERAK_KURANG = "(prefers-reduced-motion: reduce)";
const pantauGerak = (ubah: () => void) => {
  const m = window.matchMedia(GERAK_KURANG);
  m.addEventListener("change", ubah);
  return () => m.removeEventListener("change", ubah);
};

/** Panel kanan halaman masuk: tangkapan layar aplikasi bergantian; berhenti saat disorot atau bila pengguna meminta gerak dikurangi. */
export default function Sorotan() {
  const [ke, setKe] = useState(0);
  const [jeda, setJeda] = useState(false);
  const diam = useSyncExternalStore(pantauGerak, () => window.matchMedia(GERAK_KURANG).matches, () => false);

  useEffect(() => {
    if (jeda || diam) return;
    const t = setTimeout(() => setKe((i) => (i + 1) % SLIDE.length), GANTI_MS);
    return () => clearTimeout(t);
  }, [ke, jeda, diam]);

  return (
    <aside className="msk-kanan" aria-roledescription="carousel" aria-label="Sekilas fitur SEDIA"
      onMouseEnter={() => setJeda(true)} onMouseLeave={() => setJeda(false)} onFocus={() => setJeda(true)} onBlur={() => setJeda(false)}>
      <div className="msk-layar">
        {SLIDE.map((s, i) => (
          <Image key={s.gambar} src={s.gambar} alt={s.alt} width={1280} height={800} unoptimized priority={i === 0}
            className={i === ke ? "on" : ""} aria-hidden={i !== ke} />
        ))}
      </div>
      <div className="msk-teks" aria-live={jeda || diam ? "polite" : "off"}>
        <h2>{SLIDE[ke].judul}</h2>
        <p>{SLIDE[ke].isi}</p>
      </div>
      <div className="msk-bar">
        {SLIDE.map((s, i) => (
          <button key={s.gambar} type="button" aria-label={`Tampilkan: ${s.judul}`} aria-current={i === ke} onClick={() => setKe(i)}
            className={i === ke ? "on" : i < ke ? "lalu" : ""}>
            <span style={i === ke && !jeda && !diam ? { animationDuration: `${GANTI_MS}ms` } : undefined} />
          </button>
        ))}
      </div>
    </aside>
  );
}
