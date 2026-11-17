"use client";
import { useState } from "react";
import { tglPanjang } from "../../lib/tanggal";

/** Pratinjau cetak berkop (laporan.md §3.8). "Kepada" mengubah kertas langsung; Cetak membuka dialog cetak peramban (juga untuk simpan PDF). */
export function Pratinjau({ nomor, judul, periode, tanggal, jam, penerimaAwal, mengetahui, perawat, children }: {
  nomor: string; judul: string; periode: string; tanggal: string; jam: string; penerimaAwal: string; mengetahui: string; perawat: string; children: React.ReactNode;
}) {
  const [kepada, setKepada] = useState(penerimaAwal);
  return (
    <section className="card lp-pratinjau" aria-label="Pratinjau cetak">
      <div className="between"><h2>Pratinjau cetak</h2><button type="button" className="btn pri sm" onClick={() => window.print()}>Cetak / PDF</button></div>
      <div className="field"><label htmlFor="lp-kepada">Kepada</label><input id="lp-kepada" value={kepada} onChange={(e) => setKepada(e.target.value)} maxLength={120} /></div>
      <article className="lp-kertas" aria-label="Kertas laporan">
        <div className="lp-unit">UNIT KESEHATAN KAMPUS<span>Asrama Putri</span></div>
        <div className="lp-isi">
          <h3>{judul}</h3>
          <p className="lp-no">No. {nomor} · {periode}</p>
          <p>Kepada Yth. {kepada}</p>
          {children}
          <div className="lp-ttd">
            <div><div>Mengetahui,</div><div>Keuangan kampus</div><div className="lp-ruang" /><u>{mengetahui}</u></div>
            <div><div>Jember, {tglPanjang(tanggal)}</div><div>Perawat UKK,</div>
              <div className="lp-kotak">✓ Ditandatangani secara elektronik<br />{tglPanjang(tanggal)}, {jam} WIB</div><u>{perawat}</u></div>
          </div>
        </div>
      </article>
    </section>
  );
}
