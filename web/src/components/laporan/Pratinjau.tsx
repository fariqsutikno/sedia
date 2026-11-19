"use client";
import { useState } from "react";
import { tglPanjang } from "../../lib/tanggal";
import type { CapDokumen } from "../../server/pengaturan/dokumen";

/** Pratinjau cetak berkop (laporan.md §3.8). "Kepada" mengubah kertas langsung; PDF dan Cetak sama-sama membuka dialog cetak peramban (PDF = pilih "Simpan sebagai PDF"). */
export function Pratinjau({ nomor, judul, periode, tanggal, jam, penerimaAwal, mengetahui, perawat, cap, children }: {
  nomor: string; judul: string; periode: string; tanggal: string; jam: string; penerimaAwal: string; mengetahui: string; perawat: string; cap: CapDokumen; children: React.ReactNode;
}) {
  const [kepada, setKepada] = useState(penerimaAwal);
  return (
    <section className="card lp-pratinjau" aria-label="Pratinjau cetak">
      <div className="between"><h2>Pratinjau cetak</h2>
        <span className="row"><button type="button" className="btn sm" title="Pilih “Simpan sebagai PDF” di dialog cetak" onClick={() => window.print()}>PDF</button><button type="button" className="btn pri sm" onClick={() => window.print()}>Cetak</button></span></div>
      <div className="field"><label htmlFor="lp-kepada">Kepada</label><input id="lp-kepada" type="text" value={kepada} onChange={(e) => setKepada(e.target.value)} maxLength={120} /></div>
      <article className="lp-kertas" aria-label="Kertas laporan">
        <div className="lp-unit">UNIT KESEHATAN KAMPUS<span>Asrama Putri</span></div>
        <div className="lp-isi">
          <h3>{judul}</h3>
          <p className="lp-no">No. {nomor} · {periode}</p>
          <p>Kepada Yth. {kepada}</p>
          {children}
          <div className="lp-ttd">
            <div><div>Mengetahui,</div><div>{cap.ukk.tahuJabatan || "Keuangan kampus"}</div><div className="lp-ruang" /><b className="lp-nama">{cap.ukk.tahuNama || mengetahui}</b></div>
            <div><div>Jember, {tglPanjang(tanggal)}{cap.hijriah && <> / {cap.hijriah}</>}</div><div>{cap.ukk.ttdJabatan || "Perawat UKK"},</div>
              <div className="lp-kotak">✓ Ditandatangani secara elektronik<br />{tglPanjang(tanggal)}, {jam} WIB</div><b className="lp-nama">{cap.ukk.ttdNama || perawat}</b></div>
          </div>
        </div>
      </article>
    </section>
  );
}

/** Tabel di atas kertas: kelas sendiri supaya tidak ikut gaya table/th/td aplikasi. Kolom ke-3 dst rata kanan. */
export function TabelKertas({ kepala, baris }: { kepala: string[]; baris: (string | number)[][] }) {
  return (
    <table className="lp-tabel">
      <thead><tr>{kepala.map((k, j) => <th key={j} className={j > 1 ? "r" : ""}>{k}</th>)}</tr></thead>
      <tbody>{baris.map((b, i) => <tr key={i}>{b.map((c, j) => <td key={j} className={j > 1 ? "r" : ""}>{typeof c === "number" ? c.toLocaleString("id-ID") : c}</td>)}</tr>)}</tbody>
    </table>
  );
}
