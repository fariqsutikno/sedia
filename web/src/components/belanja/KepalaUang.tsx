import { rp, rpJt } from "../../lib/format";
import { sisaMenipis } from "../../lib/rumus/anggaran";
import { rentangPendek } from "../../lib/rumus/periode";
import type { AnggaranTahun } from "../../server/uang/ringkasan";

/** Pita anggaran di dalam kepala halaman: terpakai, disetujui-belum-dibeli, sisa (satu hitungan dengan Anggaran & kas). */
export function KepalaUang({ a, ambang }: { a: AnggaranTahun; ambang: number }) {
  if (!a.adaAnggaran) return <div className="glass bl-ang"><b>Anggaran obat {a.periode.nama}</b><span className="kecil"> belum ditetapkan. Tetapkan di Anggaran &amp; kas supaya sisa anggaran terhitung.</span></div>;
  return (
    <div className="glass bl-ang">
      <div className="sp">
        <b>Anggaran obat {a.periode.nama} ({rentangPendek(a.periode)}): {rp(a.anggaran)}</b>
        <span className="kecil">Rata-rata belanja {rpJt(a.rata)}/bulan{a.bulanCukup !== null && ` · sisa cukup ±${a.bulanCukup.toLocaleString("id-ID")} bulan`}</span>
      </div>
      <div className="bl-batang" role="img" aria-label={`Terpakai ${a.persenTerpakai}%, disetujui ${a.persenKomitmen}%`}>
        <i className="bl-batang-pakai" style={{ width: `${a.persenTerpakai}%` }} /><i className="bl-batang-komit" style={{ width: `${a.persenKomitmen}%` }} />
      </div>
      <dl className="bl-ang-leg">
        <div><dt><i className="bl-batang-pakai" />Sudah dibelanjakan</dt><dd>{rp(a.terpakai)}</dd></div>
        <div><dt><i className="bl-batang-komit" />Disetujui, belum dibeli</dt><dd>{rp(a.komitmen)}</dd></div>
        <div><dt>Sisa bisa dipakai</dt><dd className={a.sisa < 0 ? "bl-merah" : ""}>{rp(a.sisa)}</dd></div>
      </dl>
      {sisaMenipis(a.sisa, ambang, a.adaAnggaran) && <p className="kecil bl-ang-awas" role="status">! Sisa anggaran di bawah {rp(ambang)}. Pertimbangkan sebelum menyetujui belanja baru.</p>}
    </div>
  );
}
