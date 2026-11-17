import { bulanPendek } from "../../lib/tanggal";

const LEBAR = 520;
const BARIS = 24;
const LABEL_KIRI = 150;
const LABEL_KANAN = 110;
const TINGGI_KOLOM = 160;
const UKURAN = { tengah: 2, jarakBaris: 10, ujungKanan: 6, ruangBawah: 30, tepiKolom: 0.15, lebarKolom: 0.7, atasKolom: 14, labelBawah: 28, angkaAtas: 10, tepiKelompok: 0.1, geserSeri: 0.4, lebarSeri: 0.36 } as const;
const U = UKURAN;
const WARNA = { dipilih: "#1F6FEB", banding: "#8FA3BD", lain: "#A9C8F5", tahunLalu: "#C9D5E5" } as const;

/** Batang mendatar terurut (penyakit, obat). Lebar batang = nilai / nilai terbesar; baris pertama harus terbesar. */
export function BatangMendatar({ baris, aria }: { baris: { label: string; nilai: number; teks: string }[]; aria: string }) {
  const maks = Math.max(1, ...baris.map((b) => b.nilai));
  const area = LEBAR - LABEL_KIRI - LABEL_KANAN;
  return (
    <svg viewBox={`0 0 ${LEBAR} ${baris.length * BARIS + BARIS}`} role="img" aria-label={aria} className="lp-grafik">
      {baris.map((b, i) => (
        <g key={b.label} transform={`translate(0 ${i * BARIS + BARIS / U.tengah})`}>
          <title>{`${b.label}: ${b.teks}`}</title>
          <text x={0} y={BARIS / U.tengah} className="lp-label" dominantBaseline="middle">{b.label}</text>
          <rect x={LABEL_KIRI} y={4} width={(b.nilai / maks) * area} height={BARIS - U.jarakBaris} rx={4} fill={WARNA.dipilih} />
          <text x={LABEL_KIRI + (b.nilai / maks) * area + U.ujungKanan} y={BARIS / U.tengah} className="lp-label" dominantBaseline="middle">{b.teks}</text>
        </g>
      ))}
    </svg>
  );
}

/** Kolom kunjungan per bulan, dua seri (tahun ini dan tahun lalu); bulan terpilih dan pembanding diwarnai. */
export function KolomBulan({ ini, lalu, dipilih, banding, tahun, tampilAngka }: { ini: number[]; lalu: number[]; dipilih: number[]; banding: number[]; tahun: number; tampilAngka: boolean }) {
  const maks = Math.max(1, ...ini, ...lalu);
  const lebarKolom = LEBAR / ini.length;
  return (
    <svg viewBox={`0 0 ${LEBAR} ${TINGGI_KOLOM + U.ruangBawah}`} role="img" aria-label={`Kunjungan per bulan ${tahun}`} className="lp-grafik">
      {ini.map((n, i) => {
        const tinggi = (n / maks) * TINGGI_KOLOM;
        const warna = dipilih.includes(i + 1) ? WARNA.dipilih : banding.includes(i + 1) ? WARNA.banding : WARNA.lain;
        return (
          <g key={i} transform={`translate(${i * lebarKolom} 0)`}>
            <title>{`${bulanPendek(i + 1)} · ${n} kunjungan\n${tahun - 1}: ${lalu[i]}`}</title>
            <rect x={lebarKolom * U.tepiKolom} y={TINGGI_KOLOM - tinggi + U.atasKolom} width={lebarKolom * U.lebarKolom} height={tinggi} rx={3} fill={warna} />
            {tampilAngka && (dipilih.includes(i + 1) || banding.includes(i + 1)) && <text x={lebarKolom / U.tengah} y={TINGGI_KOLOM - tinggi + U.angkaAtas} textAnchor="middle" className="lp-label">{n}</text>}
            <text x={lebarKolom / U.tengah} y={TINGGI_KOLOM + U.labelBawah} textAnchor="middle" className="lp-label">{bulanPendek(i + 1)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Kolom berkelompok dengan dua seri (periode ini dan pembanding). */
export function KolomKelompok({ kelompok, seri, aria }: { kelompok: string[]; seri: [{ nama: string; nilai: number[] }, { nama: string; nilai: number[] }]; aria: string }) {
  const maks = Math.max(1, ...seri[0].nilai, ...seri[1].nilai);
  const lebar = LEBAR / kelompok.length;
  return (
    <svg viewBox={`0 0 ${LEBAR} ${TINGGI_KOLOM + U.ruangBawah}`} role="img" aria-label={aria} className="lp-grafik">
      {kelompok.map((k, i) => (
        <g key={k} transform={`translate(${i * lebar} 0)`}>
          {seri.map((s, j) => {
            const tinggi = (s.nilai[i] / maks) * TINGGI_KOLOM;
            return <g key={s.nama}><title>{`${k} · ${s.nama}: ${s.nilai[i]}`}</title><rect x={lebar * (U.tepiKelompok + j * U.geserSeri)} y={TINGGI_KOLOM - tinggi + U.atasKolom} width={lebar * U.lebarSeri} height={tinggi} rx={3} fill={j === 0 ? WARNA.dipilih : WARNA.tahunLalu} /></g>;
          })}
          <text x={lebar / U.tengah} y={TINGGI_KOLOM + U.labelBawah} textAnchor="middle" className="lp-label">{k}</text>
        </g>
      ))}
    </svg>
  );
}
