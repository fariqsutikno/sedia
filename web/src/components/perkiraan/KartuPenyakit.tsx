import Link from "next/link";
import { naikMerah, perubahanDariPekanLalu, persenTeks } from "../../lib/rumus/perkiraan";
import type { KelompokRingkas } from "../../server/perkiraan/ringkasan";

const SPARK = { lebar: 120, tinggi: 28, tepi: 2 };
const WARNA = { nyata: "#1F6FEB", depan: "#0F9486" };
const AMBANG_TURUN = -0.05;

/** Garis mini tanpa sumbu: biru = pekan nyata, teal putus-putus = perkiraan, disambung dari titik nyata terakhir. Skala min-maks gabungan. */
function Garis({ nyata, depan }: { nyata: (number | null)[]; depan: number[] }) {
  const semua = [...nyata, ...depan].filter((v): v is number => v !== null);
  const n = nyata.length + depan.length;
  const [rendah, tinggi] = [Math.min(...semua), Math.max(...semua)];
  const x = (i: number) => (i * SPARK.lebar) / (n - 1);
  const y = (v: number) => SPARK.tinggi - SPARK.tepi - ((v - rendah) / (tinggi - rendah || 1)) * (SPARK.tinggi - 2 * SPARK.tepi);
  const titikNyata = nyata.map((v, i) => (v === null ? null : [x(i), y(v)] as const));
  const jalurNyata = titikNyata.map((t, i) => (t === null ? "" : `${i === 0 || titikNyata[i - 1] === null ? "M" : "L"}${t[0]},${t[1]}`)).join("");
  const akhir = titikNyata.findLastIndex((t) => t !== null);
  const jalurDepan = akhir < 0 ? "" : `M${titikNyata[akhir]![0]},${titikNyata[akhir]![1]}${depan.map((v, j) => `L${x(nyata.length + j)},${y(v)}`).join("")}`;
  return (
    <svg viewBox={`0 0 ${SPARK.lebar} ${SPARK.tinggi}`} width="100%" height={SPARK.tinggi} preserveAspectRatio="none" aria-hidden="true">
      <path d={jalurNyata} fill="none" stroke={WARNA.nyata} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <path d={jalurDepan} fill="none" stroke={WARNA.depan} strokeWidth="2" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Satu ubin per kelompok: nama, angka pekan depan, persen dibanding biasanya, garis mini. Memilih lewat ?kelompok= (tab di kepala ikut). */
export function KartuPenyakit({ kelompok, dipilih }: { kelompok: KelompokRingkas[]; dipilih: string | undefined }) {
  return (
    <div className="pk-ubin">
      {kelompok.map((k) => {
        const h = k.hitung;
        const naik = h ? perubahanDariPekanLalu(h.nyata, h.depan) : 0;
        const kelas = naikMerah(naik) ? "naik" : naik < AMBANG_TURUN ? "turun" : "muted";
        return (
          <Link key={k.id} href={`?kelompok=${k.id}`} className={k.id === dipilih ? "on" : ""} aria-current={k.id === dipilih ? "true" : undefined} scroll={false}>
            <span className="nm">{k.nama}</span>
            {h ? (
              <>
                <span className="v">{Math.round(h.depan[0])} <span className={`small ${kelas}`}>{persenTeks(naik)}</span></span>
                <Garis nyata={h.nyata} depan={h.depan} />
              </>
            ) : <span className="small muted">Belum ada perkiraan</span>}
          </Link>
        );
      })}
    </div>
  );
}

