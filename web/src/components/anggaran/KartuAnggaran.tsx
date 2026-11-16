import { rp, rpJt } from "../../lib/format";
import { persenCair } from "../../lib/rumus/anggaran";
import { tglLengkap } from "../../lib/tanggal";
import type { HalamanAnggaran } from "../../server/uang/halaman";
import { BatasTalangan } from "../belanja/AksiUang";
import { AturAnggaran, CatatPencairan } from "./DialogUang";

/** Anggaran & pencairan (anggaran.md §3.8) dan Batas talangan (§3.9; batas lain menyusul bersama Pengaturan). */
export function KartuAnggaran({ h, totalCair, danaDiTangan, belumDiganti }: { h: HalamanAnggaran; totalCair: number; danaDiTangan: number; belumDiganti: number }) {
  const { anggaran, adaAnggaran } = h.ringkas;
  const belumCair = Math.max(0, anggaran - totalCair);
  const berlaku = h.versi[0];
  const lunas = adaAnggaran && belumCair === 0;
  return (
    <>
      <section className="card" aria-label="Anggaran dan pencairan">
        <div className="between"><h2>Anggaran &amp; pencairan</h2>
          <div className="row"><AturAnggaran tahun={h.tahun} versi={h.versi} /><CatatPencairan kecil hari={h.hari} sudahAda={h.danaMasuk.length} /></div></div>
        <ol className="ag-alur ag-alur3">
          <li className={adaAnggaran ? "sudah" : "kini"}>{adaAnggaran ? "✓" : "1"} Ditetapkan · {adaAnggaran ? `${rpJt(anggaran)} · ${berlaku.nomor === 0 ? tglLengkap(berlaku.tanggal) : `Revisi ${berlaku.nomor} · ${tglLengkap(berlaku.tanggal)}`}` : "belum"}</li>
          <li className={adaAnggaran ? "sudah" : ""}>{adaAnggaran ? "✓" : "2"} Dibagi per bulan · {berlaku?.pembagian === "rata" ? "rata" : "ikut pola"}</li>
          <li className={lunas ? "sudah" : adaAnggaran ? "kini" : ""}>{lunas ? "✓" : "3"} Cair dari pusat · {h.danaMasuk.length}× · {rpJt(totalCair)}</li>
        </ol>
        <div className="ag-bar" role="img" aria-label={`Cair ${persenCair(totalCair, anggaran)}% dari anggaran`}><i style={{ width: `${persenCair(totalCair, anggaran)}%` }} /></div>
        <div className="between"><span>Cair <b>{rp(totalCair)}</b></span><span className="muted">Belum cair <b>{rp(belumCair)}</b></span></div>
        {h.danaMasuk.length > 0 && <div className="tbl"><table><tbody>{h.danaMasuk.map((d) => <tr key={d.id}><td>{tglLengkap(d.tanggal)}</td><td>{d.keterangan}</td><td className="r">{rp(d.jumlah)}</td></tr>)}</tbody></table></div>}
        <p className="small">Dana belanja di tangan <b>{rp(danaDiTangan)}</b>{belumDiganti > 0 && <> · {rp(belumDiganti)} di antaranya untuk mengganti talangan</>}.</p>
      </section>
      <section className="card" aria-label="Batas persetujuan">
        <div className="between"><h2>Batas persetujuan</h2><BatasTalangan batas={h.batasTalangan} /></div>
        <div className="tbl"><table><tbody>
          <tr><td>Talangan tanpa persetujuan dulu</td><td className="r"><b>{h.batasTalangan === null ? "Tidak dibatasi" : rp(h.batasTalangan)}</b></td></tr>
        </tbody></table></div>
        <p className="small muted">Belum ada aturan kampus; bawaan tidak dibatasi. Berlaku juga di Belanja obat.</p>
      </section>
    </>
  );
}
