"use client";
import { useEffect, useState } from "react";
import type { Perkiraan } from "../../server/perkiraan/baca"; // type only

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const LEBAR_AWAL = 640; // server render and first client render; the real width arrives after mount
const LEBAR_MIN = 300;
const LEBAR_MAKS = 640;
const MARGIN_KARTU = 80; // card padding + page gutter around the plot
const SEKAT_Y = [0, 0.25, 0.5, 0.75, 1];
const LEBAR_SEMPIT = 480; // below this the chart uses the compact size
const UKURAN_SEMPIT = { tinggi: 190, margin: 30, radius: 2.5 };
const UKURAN_LEBAR = { tinggi: 200, margin: 36, radius: 3 };
const RUANG_ATAS = 1.25;
const HARI_PERTAMA_SENIN = 7;

type Titik = number | null;

/** Month label on the week whose Monday is the first Monday of its month. */
const labelBulan = (minggu: string) => {
  const [, bulan, hari] = minggu.split("-").map(Number);
  return +hari <= HARI_PERTAMA_SENIN ? BULAN[bulan - 1] : "";
};

export function GrafikPerkiraan({ nyata, ramalan }: Pick<Perkiraan, "nyata" | "ramalan">) {
  const [lebarMain, setLebarMain] = useState(LEBAR_AWAL + MARGIN_KARTU);
  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    const ukur = () => setLebarMain(main.clientWidth);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(main);
    return () => ro.disconnect();
  }, []);

  const W = Math.max(LEBAR_MIN, Math.min(LEBAR_MAKS, lebarMain - MARGIN_KARTU));
  const { tinggi: H, margin: P, radius: radiusTitik } = W < LEBAR_SEMPIT ? UKURAN_SEMPIT : UKURAN_LEBAR;
  const aktual: Titik[] = nyata.map((n) => n.jumlah);
  const jumlahNyata = aktual.length;
  const semua: Titik[] = [...aktual, ...ramalan.map((r) => r.angka)];
  const n = semua.length;
  const puncakY = Math.max(1, ...semua.filter((v): v is number => v !== null), ...ramalan.map((r) => r.atas)) * RUANG_ATAS;
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, n - 1);
  const y = (v: number) => H - P - (v / puncakY) * (H - 2 * P);
  const satuDesimal = (v: number) => v.toFixed(1);

  // NULL weeks break the line: a new subpath starts after each gap.
  const garis = aktual.map((v, i) => (v === null ? "" : `${i === 0 || aktual[i - 1] === null ? "M" : "L"}${satuDesimal(x(i))},${satuDesimal(y(v))}`)).join("");
  const jangkar = aktual.map((v, i) => (v === null ? -1 : i)).reduce((a, b) => Math.max(a, b), -1);
  const dari = jangkar >= 0 ? ([[jangkar, aktual[jangkar] as number, aktual[jangkar] as number]] as [number, number, number][]) : [];
  const titikRamalan = ramalan.map((r, j) => [jumlahNyata + j, r.bawah, r.atas, r.angka] as const);
  const sisi = (pilih: (t: (typeof titikRamalan)[number]) => number) => titikRamalan.map((t) => `${satuDesimal(x(t[0]))},${satuDesimal(y(pilih(t)))}`);
  const mulai = dari.length ? `${satuDesimal(x(dari[0][0]))},${satuDesimal(y(dari[0][1]))}` : "";
  const pita = mulai && titikRamalan.length
    ? `M${[mulai, ...sisi((t) => t[2])].join("L")}L${[...sisi((t) => t[1])].reverse().concat(mulai).join("L")}Z` : "";
  const garisRamalan = mulai && titikRamalan.length ? `M${[mulai, ...sisi((t) => t[3])].join("L")}` : "";
  const xHariIni = x(jumlahNyata - 0.5);
  const labelMinggu = [...nyata.map((a) => a.minggu), ...ramalan.map((r) => r.minggu)]
    .map((m, i) => (i === 0 ? BULAN[+m.split("-")[1] - 1] : labelBulan(m)));

  return (
    <div className="card">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: "100%", height: "auto", display: "block" }} role="img" aria-label="Grafik pasien per minggu">
        {SEKAT_Y.map((t) => (
          <g key={t}>
            <line x1={P} x2={W - P} y1={y(puncakY * t)} y2={y(puncakY * t)} stroke="var(--line)" />
            <text x={P - 6} y={y(puncakY * t) + 4} fontSize="11" textAnchor="end" fill="var(--ink-muted)" fontFamily="IBM Plex Mono">{Math.round(puncakY * t)}</text>
          </g>
        ))}
        <path d={pita} fill="var(--accent-tint)" />
        <path d={garis} fill="none" stroke="var(--primary)" strokeWidth="2" />
        <path d={garisRamalan} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" />
        {semua.map((v, i) => v === null ? null : (
          <circle key={i} cx={x(i)} cy={y(v)} r={radiusTitik} fill={i < jumlahNyata ? "var(--primary)" : "var(--accent)"} />
        ))}
        <line x1={xHariIni} x2={xHariIni} y1={P / 2} y2={H - P} stroke="var(--line-strong)" strokeDasharray="2 3" />
        <text x={xHariIni + 6} y={P / 2 + 10} fontSize="11" fill="var(--ink-muted)">Hari ini</text>
        {labelMinggu.map((l, i) => l && (
          <text key={i} x={x(i)} y={H - 12} fontSize="11" textAnchor="middle" fill="var(--ink-muted)">{l}</text>
        ))}
      </svg>
      <div className="row small muted" style={{ gap: 16 }}>
        <span><span className="dot" style={{ background: "var(--primary)" }} />Catatan nyata</span>
        <span><span className="dot" style={{ background: "var(--accent)" }} />Perkiraan SEDIA</span>
        <span><span className="dot" style={{ background: "var(--accent-tint)", border: "1px solid var(--accent)" }} />Rentang biasa</span>
      </div>
    </div>
  );
}
