"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { labelPekan, noPekan } from "../../lib/rumus/perkiraan";

// Warna sama dengan prototipe (perkiraan.html grafik()).
const WARNA = { nyata: "#1F6FEB", tebak: "#0F9486", pita: "#D3F0EC", kisi: "#E1EBFA", teks: "#516178", hariIni: "#BFD3F2", kursor: "#14233A" };
const LEBAR_AWAL = 640; // render server dan render klien pertama; lebar asli datang setelah dipasang
const LEBAR_MIN = 280;
const LEBAR_SEMPIT = 480; // di bawah ini: grafik pendek dan label pekan dijarangkan
const TINGGI = { sempit: 190, lebar: 230 };
const MARGIN = { kiri: 34, kanan: 10, atas: 16, bawah: 40 };
const RADIUS_TITIK = 4;
const KELIPATAN_SUMBU = 10;
const RUANG_ATAS = 1.05;
const LEBAR_TIP = 200;
const ARAH_PANAH: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

type Titik = number | null;
export type DataGrafik = {
  nama: string;
  mingguNyata: string[]; mingguDepan: string[];
  nyata: Titik[]; tebak: Titik[];
  depan: number[]; bawah: number[]; atas: number[];
};

const bulat = (v: number) => Math.round(v);
const garis = (titik: readonly (readonly [number, number] | null)[]) =>
  titik.map((t, i) => (t === null ? "" : `${i === 0 || titik[i - 1] === null ? "M" : "L"}${t[0].toFixed(1)},${t[1].toFixed(1)}`)).join("");

export function GrafikPerkiraan({ d }: { d: DataGrafik }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(LEBAR_AWAL);
  const [aktif, setAktif] = useState<number | null>(null);
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const ukur = () => setLebar(Math.max(LEBAR_MIN, el.clientWidth));
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const jumlahNyata = d.nyata.length;
  const n = jumlahNyata + d.depan.length;
  const sempit = lebar < LEBAR_SEMPIT;
  const tinggi = sempit ? TINGGI.sempit : TINGGI.lebar;
  const minggu = [...d.mingguNyata, ...d.mingguDepan];
  const nilaiTertinggi = Math.max(1, ...d.nyata.filter((v): v is number => v !== null), ...d.tebak.filter((v): v is number => v !== null), ...d.atas);
  const puncakY = Math.ceil((nilaiTertinggi * RUANG_ATAS) / KELIPATAN_SUMBU) * KELIPATAN_SUMBU;
  const lebarPlot = lebar - MARGIN.kiri - MARGIN.kanan;
  const x = (i: number) => MARGIN.kiri + (i * lebarPlot) / Math.max(1, n - 1);
  const y = (v: number) => MARGIN.atas + (1 - v / puncakY) * (tinggi - MARGIN.atas - MARGIN.bawah);
  const xy = (i: number, v: Titik) => (v === null ? null : ([x(i), y(v)] as const));

  const terakhirNyata = d.nyata.reduce<number>((a, v, i) => (v === null ? a : i), -1);
  const sambung = terakhirNyata >= 0 ? ([x(terakhirNyata), y(d.nyata[terakhirNyata] as number)] as const) : null;
  const titikDepan = d.depan.map((v, j) => [x(jumlahNyata + j), y(v)] as const);
  const sisi = (batas: number[]) => batas.map((v, j) => `${x(jumlahNyata + j).toFixed(1)},${y(v).toFixed(1)}`);
  const awalPita = sambung ? `${sambung[0].toFixed(1)},${sambung[1].toFixed(1)}` : "";
  const pita = awalPita ? `M${[awalPita, ...sisi(d.atas)].join("L")}L${[...sisi(d.bawah)].reverse().concat(awalPita).join("L")}Z` : "";
  const garisDepan = sambung ? garis([sambung, ...titikDepan]) : "";
  const xHariIni = x(jumlahNyata - 0.5);
  const tahun = (i: number) => Number(minggu[i].slice(0, 4));
  const catatanSumbu = `pekan ke- (tahun ${tahun(0) === tahun(n - 1) ? tahun(0) : `${tahun(0)}–${tahun(n - 1)}`})`;

  const isiTip = (i: number) => {
    const j = i - jumlahNyata;
    if (j >= 0) return `Perkiraan ${bulat(d.depan[j])} (biasanya ${bulat(d.bawah[j])}–${bulat(d.atas[j])})`;
    const nyata = d.nyata[i] === null ? "belum tercatat" : String(d.nyata[i]);
    return `Nyata ${nyata}${d.tebak[i] === null ? "" : ` · tebakan ${bulat(d.tebak[i] as number)}`}`;
  };
  const terdekat = (e: PointerEvent<HTMLDivElement>) => {
    const kotak = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round((e.clientX - kotak.left - MARGIN.kiri) / (lebarPlot / Math.max(1, n - 1)))));
  };
  const tekanKunci = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") setAktif(null);
    else if (e.key === "Home") setAktif(0);
    else if (e.key === "End") setAktif(n - 1);
    else if (e.key in ARAH_PANAH) setAktif(Math.max(0, Math.min(n - 1, (aktif ?? jumlahNyata - 1) + ARAH_PANAH[e.key])));
    else return;
    e.preventDefault();
  };

  return (
    <div>
      <div
        ref={wadah} className="pk-grafik" tabIndex={0} role="group" aria-label={`Kunjungan ${d.nama} per pekan: nyata, tebakan SEDIA, dan perkiraan ${d.depan.length} pekan ke depan. Gunakan panah kiri dan kanan untuk membaca tiap pekan.`}
        onPointerMove={(e) => { if (e.pointerType === "mouse") setAktif(terdekat(e)); }}
        onPointerDown={(e) => setAktif(terdekat(e))}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") setAktif(null); }}
        onKeyDown={tekanKunci} onFocus={() => setAktif((a) => a ?? Math.max(0, jumlahNyata - 1))} onBlur={() => setAktif(null)}
      >
        <svg width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`} role="img" aria-hidden="true">
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={MARGIN.kiri} x2={lebar - MARGIN.kanan} y1={y(puncakY * t)} y2={y(puncakY * t)} stroke={WARNA.kisi} />
              <text x={MARGIN.kiri - 6} y={y(puncakY * t) + 4} fontSize="11" textAnchor="end" fill={WARNA.teks}>{puncakY * t}</text>
            </g>
          ))}
          <path d={pita} fill={WARNA.pita} />
          <line x1={xHariIni} x2={xHariIni} y1={MARGIN.atas} y2={tinggi - MARGIN.bawah} stroke={WARNA.hariIni} strokeDasharray="2 3" />
          <text x={xHariIni + 5} y={MARGIN.atas + 8} fontSize="11" fill={WARNA.teks}>Hari ini</text>
          <path d={garis(d.tebak.map((v, i) => xy(i, v)))} fill="none" stroke={WARNA.tebak} strokeWidth="2" strokeDasharray="5 4" />
          <path d={garisDepan} fill="none" stroke={WARNA.tebak} strokeWidth="2" strokeDasharray="5 4" />
          <path d={garis(d.nyata.map((v, i) => xy(i, v)))} fill="none" stroke={WARNA.nyata} strokeWidth="2" />
          {d.nyata.map((v, i) => v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={RADIUS_TITIK} fill={WARNA.nyata} stroke="#fff" strokeWidth="2" />)}
          {d.depan.map((v, j) => <circle key={`d${j}`} cx={x(jumlahNyata + j)} cy={y(v)} r={RADIUS_TITIK - 1} fill={WARNA.tebak} stroke="#fff" strokeWidth="1.5" />)}
          {minggu.map((m, i) => (sempit && i % 2 ? null : (
            <text key={m} x={x(i)} y={tinggi - MARGIN.bawah + 16} fontSize="11" textAnchor="middle" fill={WARNA.teks}>{noPekan(m)}</text>
          )))}
          <text x={lebar - MARGIN.kanan} y={tinggi - 4} fontSize="11" textAnchor="end" fill={WARNA.teks}>{catatanSumbu}</text>
          {aktif !== null && <line x1={x(aktif)} x2={x(aktif)} y1={MARGIN.atas} y2={tinggi - MARGIN.bawah} stroke={WARNA.kursor} strokeOpacity=".35" />}
        </svg>
        {aktif !== null && (
          <div className="pk-tip" role="status" style={{ left: Math.min(lebar - LEBAR_TIP, Math.max(0, x(aktif) - LEBAR_TIP / 2)) }}>
            <b>{labelPekan(minggu[aktif])}</b><br />{isiTip(aktif)}
          </div>
        )}
      </div>
      <p className="small muted pk-petunjuk">Ketuk atau arahkan penunjuk ke grafik untuk melihat angka tiap pekan. Dengan papan ketik: fokus ke grafik, lalu panah kiri dan kanan.</p>
      <details className="pk-tabel">
        <summary>Lihat sebagai tabel</summary>
        <table>
          <caption className="sr-only">Kunjungan {d.nama} per pekan: nyata, tebakan SEDIA, dan perkiraan</caption>
          <thead><tr><th scope="col">Pekan</th><th scope="col">Nyata</th><th scope="col">Tebakan SEDIA</th><th scope="col">Perkiraan (biasanya)</th></tr></thead>
          <tbody>
            {d.nyata.map((v, i) => (
              <tr key={minggu[i]}><th scope="row">{labelPekan(minggu[i])}</th><td><b>{v ?? "—"}</b></td><td>{d.tebak[i] === null ? "—" : bulat(d.tebak[i] as number)}</td><td>—</td></tr>
            ))}
            {d.depan.map((v, j) => (
              <tr key={minggu[jumlahNyata + j]}><th scope="row">{labelPekan(minggu[jumlahNyata + j])}</th><td>—</td><td>—</td><td><b>{bulat(v)}</b> ({bulat(d.bawah[j])}–{bulat(d.atas[j])})</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
