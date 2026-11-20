import Link from "next/link";
import { NAMA_HASIL } from "../../lib/aktivitas";
import type { Pola, Tingkat } from "../../lib/rumus/pola";
import type { PerluDicek as Hasil } from "../../server/aktivitas/pola"; // type only
import { Toast } from "../belanja/Toast";
import { TombolTandai } from "./TombolTandai";

const NAMA_TINGKAT: Record<Tingkat, [string, string]> = { tinggi: ["Tinggi", "ak-kuning"], sedang: ["Sedang", "ak-biru"], rendah: ["Rendah", "ak-abu"] };
const href = (p: Pola) => ("q" in p.saringan ? `/aktivitas?q=${encodeURIComponent(p.saringan.q)}` : `/aktivitas?jenis=${p.saringan.jenis}`);

export function PerluDicek({ hasil }: { hasil: Hasil }) {
  return (
    <>
      <p className="small muted ak-pengantar">Pola yang tidak biasa dibanding kebiasaan UKK ini, ditandai SEDIA ✦. <b>Bukan tuduhan</b>; lihat dulu, lalu tandai hasilnya.</p>
      <section className="card ak-cek" aria-label="Perlu dicek">
      {hasil.belum.length === 0 ? <p className="muted ak-kosong">Tidak ada yang perlu dicek.</p> : hasil.belum.map((p, i) => (
        <details key={`${p.pola}:${p.kunci}`} name="pola" className="ak-pola" open={i === 0}>
          <summary><span className={`ak-label ${NAMA_TINGKAT[p.tingkat][1]}`}>{NAMA_TINGKAT[p.tingkat][0]}</span>
            <span><b>{p.judul}</b> <span className="small muted">· {p.obyek}</span><span className="small ak-ringkas">{p.ringkasan}</span></span></summary>
          <div className="ak-penjelasan"><b>✦ Kemungkinan penjelasan:</b> <span className="small">{p.penjelasan}</span></div>
          <div className="row"><Link className="btn sm" href={href(p)}>Lihat catatannya</Link>
            {p.bolehTandai ? <>
              <TombolTandai pola={p.pola} kunci={p.kunci} hasil="wajar" label={NAMA_HASIL.wajar} />
              <TombolTandai pola={p.pola} kunci={p.kunci} hasil="ditindak" label={NAMA_HASIL.ditindak} utama /></>
              : <span className="small muted">Hanya pimpinan yang menandai hasilnya.</span>}</div>
        </details>
      ))}
      {hasil.sudah.length > 0 && (
        <details className="ak-sudah"><summary>Sudah dicek ({hasil.sudah.length})</summary>
          <ul>{hasil.sudah.map((s, i) => <li key={i}>{s.judul} · {s.obyek} → <b>{NAMA_HASIL[s.hasil]}</b></li>)}</ul></details>
      )}
      <Toast />
      </section>
    </>
  );
}
