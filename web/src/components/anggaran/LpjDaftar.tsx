import Link from "next/link";
import { bulanDalam, type TahunAnggaran } from "../../lib/rumus/periode";
import { bulanPendek, tglLengkap } from "../../lib/tanggal";

const LPJ_AWAL = 4;
const LPJ_SEMUA = 10;

/** Daftar LPJ (anggaran.md §3.7): bulan tahun anggaran yang sudah tertutup (`selesai`, nomor bulan kalender), terbaru di atas; URL ?lpj=bulan membuka lembar. */
export function LpjDaftar({ periode, selesai, lpj, semua }: { periode: TahunAnggaran; selesai: number[]; lpj: Record<number, { diserahkanPada: string }>; semua: boolean }) {
  const bulan = selesai;
  const belum = bulan.filter((b) => !lpj[b]).length;
  const tampil = bulan.slice(0, semua ? LPJ_SEMUA : LPJ_AWAL);
  return (
    <section className="card" aria-label="Laporan pertanggungjawaban">
      <div className="between"><h2>Laporan pertanggungjawaban</h2>
        {belum ? <span className="tag t-kuning">{belum} belum diserahkan</span> : <span className="tag t-ok">Semua diserahkan</span>}</div>
      <p className="small muted">Tiap bulan, kepada atasan UKK dan yayasan. SEDIA menyusun dari buku kas dan nota.</p>
      <div className="tbl"><table><tbody>
        {tampil.map((b) => (
          <tr key={b}>
            <td><b>{bulanPendek(b)} {bulanDalam(periode, b)!.tahun}</b><div className="small muted">{lpj[b] ? `Diserahkan ${tglLengkap(lpj[b].diserahkanPada)}` : "Belum diserahkan"}</div></td>
            <td className="r"><Link className={`btn sm ${lpj[b] ? "" : "pri"}`} href={`/anggaran?lpj=${b}`}>{lpj[b] ? "Lihat" : "Susun & serahkan"}</Link></td>
          </tr>
        ))}
        {!tampil.length && <tr><td className="muted">Belum ada bulan yang selesai di tahun anggaran ini.</td></tr>}
      </tbody></table></div>
      {!semua && bulan.length > LPJ_AWAL && <Link className="btn sm" href="/anggaran?lpjSemua=1">Lihat bulan sebelumnya</Link>}
    </section>
  );
}
