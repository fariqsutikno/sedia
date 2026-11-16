import { rp, rpJt } from "../../lib/format";
import { jatahKumulatif, kumulatif, type Perkiraan, type Pembagian } from "../../lib/rumus/anggaran";
import { bulanPendek } from "../../lib/tanggal";

const LEBAR = 640;
const TINGGI = 220;
const KIRI = 44;
const ATAS = 16;
const BAWAH = 28;
const KANAN = 16;
const LANGKAH_SUMBU = 3;
const JUTA = 1_000_000;
const INDEKS_DES = 11;
const BULAN_PER_TAHUN = 12;
const JARAK_LABEL_SUMBU = 6;
const GESER_TEKS_Y = 4;
const JARAK_LABEL_BULAN = 8;
const JARI_TITIK = 3;
const JARI_TITIK_KINI = 5;
const JARAK_LABEL_TITIK = 8;
const SATU_DESIMAL = 10;
const SUDUT_BATANG = 4;
const CELAH_BATANG = 8;
const GESER_BATANG = CELAH_BATANG / 2;
const JARAK_NILAI_BATANG = 4;

/** Laju pemakaian (anggaran.md §3.2): kumulatif nyata, jatah anggaran, dan perkiraan sampai Desember. Tooltip lewat <title> bawaan browser. */
export function GrafikLaju({ anggaran, pembagian, belanjaPerBulan, bulanBerjalan, terpakai, p }: {
  anggaran: number; pembagian: Pembagian; belanjaPerBulan: number[]; bulanBerjalan: number; terpakai: number; p: Perkiraan;
}) {
  const jatah = jatahKumulatif(anggaran, pembagian);
  const nyata = kumulatif(belanjaPerBulan).slice(0, bulanBerjalan - 1);
  nyata.push(terpakai);
  const sudahBulanIni = belanjaPerBulan[bulanBerjalan - 1] ?? 0;
  const sisaBulanIni = p.perBulan.length ? Math.max(0, p.perBulan[0] - sudahBulanIni) : 0;
  const ramalan = [terpakai];
  p.perBulan.forEach((v, i) => ramalan.push(ramalan[i] + (i === 0 ? sisaBulanIni : v)));
  const puncak = Math.max(anggaran, ...nyata, ...ramalan, 1);
  const x = (i: number) => KIRI + (i * (LEBAR - KIRI - KANAN)) / INDEKS_DES;
  const y = (v: number) => ATAS + (TINGGI - ATAS - BAWAH) * (1 - v / puncak);
  const garis = (titik: [number, number][]) => titik.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const sumbu = Array.from({ length: LANGKAH_SUMBU + 1 }, (_, k) => (puncak * k) / LANGKAH_SUMBU);
  const titikRamalan: [number, number][] = ramalan.map((v, k) => [bulanBerjalan - 1 + (k === 0 ? 0 : k), v]);
  return (
    <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} className="ag-grafik" role="img" aria-label={`Terpakai kumulatif ${rp(terpakai)} dari ${rp(anggaran)}`}>
      {sumbu.map((v) => (
        <g key={v}><line x1={KIRI} x2={LEBAR - KANAN} y1={y(v)} y2={y(v)} className="ag-bantu" /><text x={KIRI - JARAK_LABEL_SUMBU} y={y(v) + GESER_TEKS_Y} textAnchor="end" className="ag-label">{Math.round((v / JUTA) * SATU_DESIMAL) / SATU_DESIMAL} jt</text></g>
      ))}
      {Array.from({ length: BULAN_PER_TAHUN }, (_, i) => <text key={i} x={x(i)} y={TINGGI - JARAK_LABEL_BULAN} textAnchor="middle" className="ag-label">{bulanPendek(i + 1)}</text>)}
      <polyline points={garis(jatah.map((v, i) => [i, v]))} className="ag-jatah" fill="none"><title>Jatah anggaran</title></polyline>
      {titikRamalan.length > 1 && <polyline points={garis(titikRamalan)} className="ag-ramalan" fill="none"><title>Perkiraan SEDIA</title></polyline>}
      <polyline points={garis(nyata.map((v, i) => [i, v]))} className="ag-nyata" fill="none"><title>Terpakai (kumulatif)</title></polyline>
      {nyata.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === bulanBerjalan - 1 ? JARI_TITIK_KINI : JARI_TITIK} className="ag-titik">
          <title>{`${bulanPendek(i + 1)} · kumulatif ${rp(v)} · jatah s.d. bulan ini ${rp(jatah[i])}`}</title>
        </circle>
      ))}
      <text x={x(bulanBerjalan - 1) - JARAK_LABEL_TITIK} y={y(terpakai) - JARAK_LABEL_TITIK} textAnchor="end" className="ag-label ag-tebal">{rpJt(terpakai)}</text>
    </svg>
  );
}

/** Belanja per bulan (anggaran.md §3.3): batang Jan sampai bulan berjalan; bulan berjalan lebih muda karena belum penuh. */
export function BatangBulanan({ belanjaPerBulan, bulanBerjalan }: { belanjaPerBulan: number[]; bulanBerjalan: number }) {
  const nilai = belanjaPerBulan.slice(0, bulanBerjalan);
  const puncak = Math.max(...nilai, 1);
  const lebarBatang = (LEBAR - KIRI - KANAN) / nilai.length;
  const tinggi = (v: number) => ((TINGGI - ATAS - BAWAH) * v) / puncak;
  return (
    <>
      <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} className="ag-grafik" role="img" aria-label={`Belanja per bulan Jan–${bulanPendek(bulanBerjalan)}`}>
        {nilai.map((v, i) => (
          <g key={i}>
            <rect x={KIRI + i * lebarBatang + GESER_BATANG} y={TINGGI - BAWAH - tinggi(v)} width={lebarBatang - CELAH_BATANG} height={tinggi(v)} rx={SUDUT_BATANG} className={i === bulanBerjalan - 1 ? "ag-batang-baru" : "ag-batang"}>
              <title>{`${bulanPendek(i + 1)}${i === bulanBerjalan - 1 ? " (berjalan)" : ""}: ${rp(v)}`}</title>
            </rect>
            {v === puncak && v > 0 && <text x={KIRI + i * lebarBatang + lebarBatang / 2} y={TINGGI - BAWAH - tinggi(v) - JARAK_NILAI_BATANG} textAnchor="middle" className="ag-label ag-tebal">{rpJt(v)}</text>}
            <text x={KIRI + i * lebarBatang + lebarBatang / 2} y={TINGGI - JARAK_LABEL_BULAN} textAnchor="middle" className="ag-label">{bulanPendek(i + 1)}</text>
          </g>
        ))}
      </svg>
      <p className="small muted">{bulanPendek(bulanBerjalan)} masih berjalan (baru {rp(nilai.at(-1) ?? 0)}). Arahkan ke batang untuk angkanya.</p>
      <details className="small"><summary>Lihat sebagai tabel</summary>
        <div className="tbl"><table><tbody>{nilai.map((v, i) => <tr key={i}><td>{bulanPendek(i + 1)}</td><td className="r">{rp(v)}</td></tr>)}</tbody></table></div>
      </details>
    </>
  );
}
