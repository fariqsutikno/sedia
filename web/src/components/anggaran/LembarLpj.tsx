"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { rp } from "../../lib/format";
import { bulanPendek, bulanPenuh, tglLengkap } from "../../lib/tanggal";
import { toast } from "../belanja/kirim";
import { serahkanLpj } from "./DialogUang";
import type { rekapBulanKas } from "../../lib/rumus/anggaran";
import type { Biaya } from "../../server/biaya/baca";
import type { CapDokumen } from "../../server/pengaturan/dokumen";

const PENERIMA_BAWAAN = "Atasan UKK dan yayasan";

export type DataLembar = {
  cap: CapDokumen;
  bulan: number; tahun: number; periodeNama: string; klinikNama: string; perawatNama: string | null; keuanganNama: string; hari: string;
  biaya: Biaya["lpj"]; rekap: ReturnType<typeof rekapBulanKas>; jumlahNota: number; tanpaFoto: number; anggaran: number; terpakaiSd: number;
  diserahkan: { diserahkanPada: string; kepada: string } | null; tutupHref: string;
};

/** Biaya pelayanan bulan itu (gratis bagi pasien, ditanggung kampus); tanpa kunjungan, kalimat pendek saja. */
function BiayaPelayanan({ b, nama, tahun }: { b: Biaya["lpj"]; nama: string; tahun: number }) {
  if (b.n === 0) return <p><b>Biaya pelayanan</b>: belum ada kunjungan tercatat pada {nama} {tahun}.</p>;
  return (
    <>
      <p><b>Biaya pelayanan (gratis bagi pasien, ditanggung kampus)</b></p>
      <table><tbody>
        <tr><td>Biaya obat</td><td className="r">{rp(b.obat)}</td></tr>
        <tr><td>Biaya layanan (bahan habis pakai)</td><td className="r">{rp(b.layanan)}</td></tr>
        <tr><td>Obat rusak/kedaluwarsa</td><td className="r">{rp(b.rusak)}</td></tr>
        {b.akhirDiketahui && <tr><td>Nilai persediaan akhir</td><td className="r">{rp(b.persediaanAkhir)}</td></tr>}
        <tr><td><i>Nilai jasa perawat (memo, bukan beban)</i></td><td className="r"><i>{rp(b.jasa)}</i></td></tr>
      </tbody></table>
      <p>Selama {nama} UKK memberikan {b.n} pelayanan gratis senilai {rp(b.obat + b.layanan + b.jasa)}.</p>
    </>
  );
}

/** Lembar LPJ (anggaran.md §5.5): kertas siap cetak; tombol Cetak memakai cetak browser (bisa simpan PDF). */
export function LembarLpj({ d }: { d: DataLembar }) {
  const router = useRouter();
  const [kepada, setKepada] = useState(PENERIMA_BAWAAN);
  const [tanggal, setTanggal] = useState(d.hari);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const nama = bulanPendek(d.bulan);

  async function tandai() {
    setSibuk(true);
    const h = await serahkanLpj(d.bulan, tanggal, kepada);
    setSibuk(false);
    if (!h.ok) { setGalat(h.pesan); return; }
    toast(`LPJ ${nama} ditandai diserahkan kepada ${kepada}.`);
    router.push(d.tutupHref);
    router.refresh();
  }

  return (
    <div className="modal-bg">
      <div className="modal ag-lpj" role="dialog" aria-modal="true" aria-label={`LPJ ${nama} ${d.tahun}`}>
        <div className="between"><h2>LPJ {nama} {d.tahun}</h2>
          {d.diserahkan ? <span className="tag t-ok">Diserahkan {tglLengkap(d.diserahkan.diserahkanPada)}</span> : <span className="tag t-kuning">Belum diserahkan</span>}</div>
        {!d.diserahkan && (
          <div className="ai"><div className="lbl">✦ SEDIA memeriksa</div>
            <div className="small">{d.jumlahNota} nota bulan ini{d.tanpaFoto ? `; ${d.tanpaFoto} belum berfoto (foto nota belum tersimpan di versi ini)` : ", semua berfoto"}.</div></div>
        )}
        <article className="lpj-kertas">
          <div className="lpj-unit">UNIT KESEHATAN KAMPUS<span>Asrama Putri</span></div>
          <div className="lpj-isi">
            <div className="lpj-judul"><b>LAPORAN PERTANGGUNGJAWABAN BELANJA OBAT</b><br />Bulan {nama} {d.tahun}</div>
            <p>Kepada Yth. Atasan UKK dan Yayasan</p>
            <table><tbody>
              <tr><td>Saldo awal bulan</td><td className="r">{rp(d.rekap.saldoAwal)}</td></tr>
              <tr><td>Dana masuk dari pusat</td><td className="r">{rp(d.rekap.masuk)}</td></tr>
              <tr><td>Belanja obat ({d.jumlahNota} nota)</td><td className="r">{rp(d.rekap.keluar)}</td></tr>
              <tr><td><b>Saldo akhir bulan</b></td><td className="r"><b>{rp(d.rekap.saldoAkhir)}</b></td></tr>
            </tbody></table>
            <p><b>Rincian belanja</b></p>
            <table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Tempat · nota</th><th className="r">Nilai</th></tr></thead>
              <tbody>{d.rekap.rincianKeluar.map((b, i) => <tr key={i}><td>{tglLengkap(b.tanggal)}</td><td>{b.ket}</td><td>{b.sub}</td><td className="r">{rp(b.keluar)}</td></tr>)}
                {!d.rekap.rincianKeluar.length && <tr><td colSpan={4} className="muted">Tidak ada belanja bulan ini.</td></tr>}</tbody></table>
            <BiayaPelayanan b={d.biaya} nama={bulanPenuh(d.bulan)} tahun={d.tahun} />
            <p>Anggaran {d.periodeNama} {rp(d.anggaran)} · terpakai s.d. {nama} {rp(d.terpakaiSd)} · sisa {rp(d.anggaran - d.terpakaiSd)}. Lampiran: {d.jumlahNota - d.tanpaFoto} foto nota.</p>
            <div className="ttd">
              <div>Mengetahui,<br />{d.cap.ukk.tahuJabatan || "Perawat UKK"}<br /><br /><br /><b>{d.cap.ukk.tahuNama || (d.perawatNama ?? "—")}</b></div>
              <div>Jember, {d.diserahkan ? tglLengkap(d.diserahkan.diserahkanPada) : tglLengkap(d.hari)}{d.cap.hijriah && <> / {d.cap.hijriah}</>}<br />Keuangan kampus<br /><br /><br /><b>{d.keuanganNama}</b></div>
            </div>
          </div>
        </article>
        {!d.diserahkan && (
          <div className="row">
            <div className="field"><label htmlFor="lpj-kepada">Diserahkan kepada</label><input id="lpj-kepada" type="text" value={kepada} onChange={(e) => setKepada(e.target.value)} /></div>
            <div className="field"><label htmlFor="lpj-tgl">Tanggal</label><input id="lpj-tgl" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></div>
          </div>
        )}
        {galat && <p className="note n-bad" role="alert">{galat}</p>}
        <div className="row bl-dialog-aksi">
          <button type="button" className="btn" onClick={() => router.push(d.tutupHref)}>Tutup</button>
          <button type="button" className="btn" onClick={() => window.print()}>Cetak</button>
          {!d.diserahkan && <button type="button" className="btn pri" disabled={sibuk} onClick={tandai}>Tandai sudah diserahkan</button>}
        </div>
      </div>
    </div>
  );
}
