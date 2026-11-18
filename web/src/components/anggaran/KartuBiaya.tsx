import Link from "next/link";
import { rp } from "../../lib/format";
import { bulanPendek } from "../../lib/tanggal";
import type { Biaya } from "../../server/biaya/baca";

/** Ringkasan biaya pelayanan bulan berjalan; rincian ada di halaman Biaya pelayanan. */
export function KartuBiaya({ bulan, lpj, persediaan }: { bulan: number; lpj: Biaya["lpj"]; persediaan: number }) {
  const biaya = lpj.obat + lpj.layanan;
  return (
    <section className="card" aria-label="Biaya pelayanan">
      <div className="between"><h2>Biaya pelayanan · {bulanPendek(bulan)}</h2><Link className="btn sm" href="/biaya">Rincian ›</Link></div>
      <p className="small muted">Gratis bagi mahasiswi &amp; pegawai; biaya ditanggung kampus.</p>
      <div className="tbl"><table><tbody>
        <tr><td>{lpj.n} kunjungan · biaya obat + layanan</td><td className="r"><b>{rp(biaya)}</b></td></tr>
        <tr><td>Rata-rata per kunjungan</td><td className="r">{lpj.n ? rp(biaya / lpj.n) : "—"}</td></tr>
        <tr><td>Nilai persediaan obat sekarang</td><td className="r">{rp(persediaan)}</td></tr>
      </tbody></table></div>
    </section>
  );
}
