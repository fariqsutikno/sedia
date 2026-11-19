import { rentangPekan, noPekan, type Gabungan } from "../../lib/rumus/perkiraan";

/** Tiga kotak angka: rentang pekan depan, puncak, dan seberapa sering tebakan meleset. */
export function KotakRingkas({ g, mingguDepan }: { g: Gabungan; mingguDepan: string[] }) {
  const puncak = g.depan.indexOf(Math.max(...g.depan));
  return (
    <div className="pk-kotak3">
      <div><span className="small muted">Pekan depan</span><b>{Math.round(g.bawah[0])}–{Math.round(g.atas[0])}</b><span className="small muted">kunjungan</span></div>
      <div>
        <span className="small muted">Puncak</span><b>Pekan {noPekan(mingguDepan[puncak])}</b>
        <span className="small muted">{rentangPekan(mingguDepan[puncak])} · ±{Math.round(g.depan[puncak])}</span>
      </div>
      <div>
        <span className="small muted">Tebakan selama ini</span>
        <b>{g.meleset === null ? "belum diuji" : `meleset ${g.meleset}%`}</b>
        <span className="small muted">{g.lama === null ? "cara lama belum bisa dinilai" : `cara lama ${g.lama}%`}</span>
      </div>
    </div>
  );
}
