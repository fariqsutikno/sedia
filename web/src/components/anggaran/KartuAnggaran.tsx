import { rp, rpJt } from "../../lib/format";
import { persenCair } from "../../lib/rumus/anggaran";
import { tglLengkap } from "../../lib/tanggal";
import type { HalamanAnggaran } from "../../server/uang/halaman";
import { BatasTalangan } from "../belanja/AksiUang";
import { Alur } from "./Alur";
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
          <div className="row"><AturAnggaran nama={h.periode.nama} versi={h.versi} /><CatatPencairan kecil hari={h.hari} sudahAda={h.danaMasuk.length} /></div></div>
        <Alur langkah={[
          { judul: "Ditetapkan", ket: adaAnggaran ? `${rpJt(anggaran)} · ${berlaku.nomor === 0 ? tglLengkap(berlaku.tanggal) : `Revisi ${berlaku.nomor} · ${tglLengkap(berlaku.tanggal)}`}` : "belum", status: adaAnggaran ? "sudah" : "kini" },
          { judul: "Dibagi per bulan", ket: berlaku?.pembagian === "rata" ? "rata" : "ikut pola", status: adaAnggaran ? "sudah" : "belum" },
          { judul: "Cair dari pusat", ket: `${h.danaMasuk.length}× · ${rpJt(totalCair)}`, status: lunas ? "sudah" : adaAnggaran ? "kini" : "belum" },
        ]} />        <div className="ag-bar" role="img" aria-label={`Cair ${persenCair(totalCair, anggaran)}% dari anggaran`}><i style={{ width: `${persenCair(totalCair, anggaran)}%` }} /></div>
        <div className="between small"><span>Cair <b>{rp(totalCair)}</b></span><span className="muted">Belum cair <b>{rp(belumCair)}</b></span></div>
        {h.danaMasuk.length > 0 && <div className="tbl"><table><tbody>{h.danaMasuk.map((d) => <tr key={d.id}><td>{tglLengkap(d.tanggal)}</td><td>{d.keterangan}</td><td className="r">{rp(d.jumlah)}</td></tr>)}</tbody></table></div>}
        <p className="small">Dana belanja di tangan <b>{rp(danaDiTangan)}</b>{belumDiganti > 0 && <> · {rp(belumDiganti)} di antaranya untuk mengganti talangan</>}.</p>
      </section>
      <section className="card" aria-label="Batas persetujuan">
        <div className="between"><h2>Batas persetujuan</h2><BatasTalangan ringkas batas={h.batasTalangan} /></div>
        <div className="tbl ag-kv"><table><tbody>
          <tr><td>Talangan tanpa persetujuan dulu</td><td className="r"><b>{h.batasTalangan === null ? "Tidak dibatasi" : rp(h.batasTalangan)}</b></td></tr>
          {/* Belum ada pengaturannya di backend; baris ditampilkan agar bentuknya sama dengan prototipe, tanpa angka karangan. */}
          <tr><td>Belanja perlu persetujuan pimpinan di atas</td><td className="r muted">Belum tersedia</td></tr>
          <tr><td>Peringatan bila sisa anggaran di bawah</td><td className="r muted">Belum tersedia</td></tr>
        </tbody></table></div>
        <p className="small muted">Belum ada aturan kampus; bawaan tidak dibatasi. Berlaku juga di Belanja obat.</p>
      </section>
    </>
  );
}
