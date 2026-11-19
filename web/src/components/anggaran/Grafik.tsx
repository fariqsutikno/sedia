import { rp, rpJt } from "../../lib/format";
import { jatahKumulatif, kumulatif, type Perkiraan, type Pembagian } from "../../lib/rumus/anggaran";
import { bulanPendek } from "../../lib/tanggal";

const LANGKAH_SUMBU = 3;
const JUTA = 1_000_000;
const SATU_DESIMAL = 10;
const PERSEN = 100;

/* Garis digambar svg yang boleh melar (tanpa teks); semua huruf dan titik adalah HTML supaya ukurannya tetap di layar lebar. */
const persenY = (v: number, puncak: number) => (1 - v / puncak) * PERSEN;
const persenX = (i: number, terakhir: number) => (i / Math.max(1, terakhir)) * PERSEN;

/**
 * Laju pemakaian (anggaran.md §3.2): kumulatif nyata, jatah anggaran, dan perkiraan sampai akhir tahun anggaran. Tooltip lewat atribut title.
 * `bulan` = nomor bulan kalender tiap bulan tahun anggaran (berurutan), `urut` = urutan bulan berjalan (1 = bulan mulai).
 */
export function GrafikLaju({ anggaran, pembagian, belanjaPerBulan, bulan, urut, terpakai, p }: {
  anggaran: number; pembagian: Pembagian; belanjaPerBulan: number[]; bulan: number[]; urut: number; terpakai: number; p: Perkiraan;
}) {
  const terakhir = bulan.length - 1;
  const jatah = jatahKumulatif(anggaran, pembagian, bulan);
  const nyata = kumulatif(belanjaPerBulan).slice(0, urut - 1);
  nyata.push(terpakai);
  const sudahBulanIni = belanjaPerBulan[urut - 1] ?? 0;
  const sisaBulanIni = p.perBulan.length ? Math.max(0, p.perBulan[0] - sudahBulanIni) : 0;
  const ramalan = [terpakai];
  p.perBulan.forEach((v, i) => ramalan.push(ramalan[i] + (i === 0 ? sisaBulanIni : v)));
  const puncak = Math.max(anggaran, ...nyata, ...ramalan, 1);
  const garis = (titik: [number, number][]) => titik.map(([i, v]) => `${i},${persenY(v, puncak).toFixed(2)}`).join(" ");
  const sumbu = Array.from({ length: LANGKAH_SUMBU + 1 }, (_, k) => (puncak * k) / LANGKAH_SUMBU);
  // Dua titik seperti prototipe: posisi sekarang, lalu akhir tahun sesuai perkiraan.
  const titikRamalan: [number, number][] = urut < bulan.length ? [[urut - 1, terpakai], [terakhir, ramalan.at(-1) ?? terpakai]] : [];
  return (
    <div className="ag-cht" role="img" aria-label={`Terpakai kumulatif ${rp(terpakai)} dari ${rp(anggaran)}`}>
      <div className="ag-area">
        {sumbu.map((v) => (
          <div key={v} className="ag-bantu" style={{ top: `${persenY(v, puncak)}%` }}><span className="ag-label ag-sumbu">{Math.round((v / JUTA) * SATU_DESIMAL) / SATU_DESIMAL} jt</span></div>
        ))}
        <svg className="ag-svg" viewBox={`0 0 ${Math.max(1, terakhir)} ${PERSEN}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={garis(jatah.map((v, i) => [i, v]))} className="ag-jatah" fill="none" vectorEffect="non-scaling-stroke" />
          {titikRamalan.length > 0 && <polyline points={garis(titikRamalan)} className="ag-ramalan" fill="none" vectorEffect="non-scaling-stroke" />}
          <polyline points={garis(nyata.map((v, i) => [i, v]))} className="ag-nyata" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        {nyata.map((v, i) => (
          <span key={i} className={`ag-titik${i === urut - 1 ? " kini" : ""}`} style={{ left: `${persenX(i, terakhir)}%`, top: `${persenY(v, puncak)}%` }}
            title={`${bulanPendek(bulan[i])} · kumulatif ${rp(v)} · jatah s.d. bulan ini ${rp(jatah[i])}`} />
        ))}
        <span className="ag-label ag-tebal ag-nilai-kini" style={{ left: `${persenX(urut - 1, terakhir)}%`, top: `${persenY(terpakai, puncak)}%` }}>{rpJt(terpakai)}</span>
        {bulan.map((b, i) => <span key={i} className={`ag-label ag-bln${i % 2 ? " ag-hp-x" : ""}`} style={{ left: `${persenX(i, terakhir)}%` }}>{bulanPendek(b)}</span>)}
      </div>
    </div>
  );
}

/** Belanja per bulan (anggaran.md §3.3): batang dari bulan mulai sampai bulan berjalan; bulan berjalan lebih muda karena belum penuh. `bulan` = nomor bulan kalender tiap batang. */
export function BatangBulanan({ nilai, bulan, rentang }: { nilai: number[]; bulan: number[]; rentang: string }) {
  const berjalan = nilai.length - 1;
  const puncak = Math.max(...nilai, 1);
  return (
    <div className="ag-batang-wrap" role="img" aria-label={`Belanja per bulan ${rentang}`}>
      {nilai.map((v, i) => (
        <div key={i} className="ag-kol" title={`${bulanPendek(bulan[i])}${i === berjalan ? " (berjalan)" : ""}: ${rp(v)}`}>
          <div className="ag-isi">
            <i className={i === berjalan ? "baru" : ""} style={{ height: `${(v / puncak) * PERSEN}%` }}>{v === puncak && v > 0 && <b className="ag-label ag-tebal">{rpJt(v)}</b>}</i>
          </div>
          <span className="ag-label">{bulanPendek(bulan[i])}</span>
        </div>
      ))}
    </div>
  );
}

/** Biaya obat per kelompok obat, mendatar; angka abu di kanan seperti prototipe. */
export function BatangKelompok({ kelompok }: { kelompok: { kelompok: string; biaya: number }[] }) {
  const puncak = kelompok[0]?.biaya ?? 1;
  return (
    <div className="stack">
      {kelompok.map((k) => (
        <div key={k.kelompok} className="ag-hb" title={`${k.kelompok}: ${rp(k.biaya)}`}>
          <span>{k.kelompok}</span><div className="ag-hb-batang" style={{ width: `${(k.biaya / puncak) * PERSEN}%` }} /><span className="r muted">{rp(k.biaya)}</span>
        </div>
      ))}
    </div>
  );
}
