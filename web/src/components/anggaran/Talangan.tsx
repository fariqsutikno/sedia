import { rp } from "../../lib/format";
import { tglLengkap } from "../../lib/tanggal";
import type { TalanganTampil } from "../../server/uang/halaman";
import { GantiTalangan } from "../belanja/AksiUang";
import { Alur } from "./Alur";

const PANJANG_TANGGAL = 10;
const hariDari = (iso: string): string => iso.slice(0, PANJANG_TANGGAL);
const CARA = { transfer: "Transfer", tunai: "Tunai" } as const;

/** Talangan perawat (anggaran.md §3.6): yang belum diganti dengan alur dua langkah, riwayat yang sudah diganti di lipatan. */
export function KartuTalangan({ talangan, bolehGanti }: { talangan: TalanganTampil[]; bolehGanti: boolean }) {
  const belum = talangan.filter((t) => !t.digantiCara);
  const sudah = talangan.filter((t) => t.digantiCara);
  const totalBelum = belum.reduce((s, t) => s + t.nilai, 0);
  return (
    <section className="card" aria-label="Talangan perawat">
      <div className="between"><h2>Talangan perawat</h2>
        {belum.length ? <span className="tag t-kuning">{belum.length} belum diganti · {rp(totalBelum)}</span> : <span className="tag t-ok">Semua sudah diganti</span>}</div>
      <p className="small muted">Belanja mendesak dibayar perawat dulu, barang langsung masuk stok, lalu diganti dari dana belanja.</p>
      {belum.map((t) => (
        <div key={t.id} className="ag-tl">
          <div className="between"><div><b>{t.judul}</b> <span className="small muted">· {t.berkasNo}</span>
            <div className="small muted">{t.tempatBeli}{t.nomorNota ? ` · nota ${t.nomorNota}` : ""}</div></div><b>{rp(t.nilai)}</b></div>
          <Alur langkah={[{ judul: `Dibayar ${t.pembayar}`, ket: tglLengkap(hariDari(t.dibayarPada)), status: "sudah" }, { judul: "Diganti keuangan", ket: "menunggu", status: "kini" }]} />
          {bolehGanti && <div className="row ag-kanan"><GantiTalangan berkasId={t.berkasId} notaId={t.notaId} nilai={t.nilai} pembayar={t.pembayar} rincian={`${t.judul} · dibayar ${t.pembayar} ${tglLengkap(hariDari(t.dibayarPada))}`} /></div>}
        </div>
      ))}
      {sudah.length > 0 && (
        <details className="small"><summary>Sudah diganti · {sudah.length}</summary>
          <div className="tbl"><table><tbody>{sudah.map((t) => (
            <tr key={t.id}><td><b>{t.judul}</b><div className="muted">{tglLengkap(hariDari(t.dibayarPada))} · {CARA[t.digantiCara!]} · {tglLengkap(t.digantiPada!)}</div></td><td className="r">{rp(t.nilai)}</td></tr>
          ))}</tbody></table></div>
        </details>
      )}
    </section>
  );
}
