import Link from "next/link";
import { db } from "../../../db";
import { BukuKas } from "../../../components/anggaran/BukuKas";
import { CatatPencairan } from "../../../components/anggaran/DialogUang";
import { BelanjaGrafik } from "../../../components/anggaran/BelanjaGrafik";
import { GrafikLaju } from "../../../components/anggaran/Grafik";
import { KartuBiaya } from "../../../components/anggaran/KartuBiaya";
import { KartuAnggaran } from "../../../components/anggaran/KartuAnggaran";
import { LembarLpj } from "../../../components/anggaran/LembarLpj";
import { LpjDaftar } from "../../../components/anggaran/LpjDaftar";
import { KartuTalangan } from "../../../components/anggaran/Talangan";
import { Toast } from "../../../components/belanja/Toast";
import { Hero } from "../../../components/shell/Hero";
import { rp, rpJt } from "../../../lib/format";
import { perkirakanSisaTahun, rekapBulanKas, sisaMenipis } from "../../../lib/rumus/anggaran";
import { bulanDalam, bulanSelesai as bulanLpjSelesai, nomorBulan, rentangPendek } from "../../../lib/rumus/periode";
import { bulanPendek, bulanPenuh } from "../../../lib/tanggal";
import { levelCukup } from "../../../server/auth/izin";
import { adaPemegangPimpinan } from "../../../server/belanja/batas";
import { bolehLihatAnggaran } from "../../../server/belanja/giliran";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { bacaBiaya } from "../../../server/biaya/baca";
import { bacaCapDokumen } from "../../../server/pengaturan/dokumen";
import { bacaHalamanAnggaran } from "../../../server/uang/halaman";
import "../../../styles/belanja.css";
import "../../../styles/anggaran.css";

const sum = (n: readonly number[]) => n.reduce((s, x) => s + x, 0);

export default async function Anggaran({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("anggaran");
  const judul = "Anggaran & kas";
  if (!bolehLihatAnggaran(sesi.izin)) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const kelola = levelCukup(sesi.izin.persetujuan_pesanan, "setujui"); // pimpinan hanya membaca: tanpa tombol ubah, tanpa LPJ
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const sekarang = new Date();
  const h = await bacaHalamanAnggaran(db, sesi.klinikId, sesi.klinikNama, sekarang);
  const biaya = await bacaBiaya(db, sesi, sekarang, { dari: h.periode.mulai, sampai: h.hari });
  const { anggaran, terpakai, adaAnggaran } = h.ringkas;
  const sisa = anggaran - terpakai; // R2: tanpa komitmen; Belanja obat mengurangi komitmen juga
  const totalCair = sum(h.danaMasuk.map((d) => d.jumlah));
  const bulanKalender = nomorBulan(h.periode);
  const p = perkirakanSisaTahun({ belanjaPerBulan: h.belanjaPerBulan, bulan: bulanKalender, urut: h.urut, sisa });
  const bulanAkhir = h.periode.bulan.at(-1)!.bulan;
  const namaAkhir = bulanPenuh(bulanAkhir);
  const belumDiganti = sum(h.talangan.filter((t) => !t.digantiCara).map((t) => t.nilai));
  const danaDiTangan = h.kas.at(-1)?.saldo ?? 0;

  const bulanSelesai = bulanLpjSelesai(h.periode, h.urut);
  const lpjBelum = bulanSelesai.filter((b) => !h.lpj[b]);
  const bulanBuka = Number(satu("lpj"));
  const lembar = kelola && bulanSelesai.includes(bulanBuka) ? bulanBuka : null;
  const urutLembar = lembar ? bulanKalender.indexOf(lembar) : -1;
  const pembagian = h.versi[0]?.pembagian ?? "pola";
  const akhirBulan = bulanPendek(h.bulanBerjalan);
  const biayaLembar = lembar ? (await bacaBiaya(db, sesi, sekarang, { dari: h.periode.mulai, sampai: h.hari }, lembar)).lpj : null;
  const cap = lembar ? await bacaCapDokumen(db, sesi.klinikId, h.lpj[lembar]?.diserahkanPada ?? h.hari) : null;

  return (
    <>
      <Hero judul={judul} kalimat={`Anggaran obat ${h.periode.nama} (${rentangPendek(h.periode)}) dari keuangan kampus · dana cair dari pusat`}
        aksiAtas={<>
          {kelola && <CatatPencairan hari={h.hari} sudahAda={h.danaMasuk.length} label="+ Catat pencairan" kepala />}
          {!kelola ? null : lpjBelum.length > 0
            ? <Link className="hbtn kuning" href={`/anggaran?lpj=${lpjBelum[0]}`}>LPJ {bulanPendek(lpjBelum[0])} belum diserahkan ›</Link>
            : bulanSelesai.length > 0 && <Link className="hbtn" href={`/anggaran?lpj=${bulanSelesai[0]}`}>Laporan pertanggungjawaban ›</Link>}
        </>}>
        <dl className="glass ag-angka">
          <div><dt>Anggaran {h.periode.nama}</dt><dd>{adaAnggaran ? rpJt(anggaran) : "Belum ditetapkan"}</dd></div>
          <div><dt>Terpakai {bulanPendek(h.periode.bulan[0].bulan)}–{akhirBulan}</dt><dd>{rpJt(terpakai)}</dd></div>
          <div><dt>Sisa</dt><dd className={sisa < 0 ? "min" : ""}>{rpJt(sisa)}</dd></div>
          <div><dt>Belum cair dari pusat</dt><dd>{rpJt(Math.max(0, anggaran - totalCair))}</dd></div>
          <div><dt>Sampai {namaAkhir}</dt><dd>{adaAnggaran ? (p.cukup ? "Cukup" : "Kurang") : "—"}</dd></div>
        </dl>
      </Hero>
      <div className="ag-grid">
        <div className="stack">
          <section className="card" aria-label="Laju pemakaian">
            <div className="between"><h2>Laju pemakaian</h2>
              {adaAnggaran && (p.cukup ? <span className="tag t-ok">✓ Cukup sampai {namaAkhir}</span> : <span className="tag t-kuning">! Tidak cukup sampai {namaAkhir}</span>)}</div>
            {sisaMenipis(sisa, h.batas.ambangSisa, adaAnggaran) && <p className="note n-warn" role="status">! Sisa anggaran {rp(sisa)} di bawah batas peringatan {rp(h.batas.ambangSisa)}. Belanja baru bisa tidak tertutup; bicarakan tambahan dengan pusat.</p>}
            {adaAnggaran ? (
              <>
                <div className="ai"><div className="lbl">✦ SEDIA</div>
                  <div>
                    {p.rata > 0 ? <>Rata-rata belanja <b>{rp(p.rata)}/bulan</b>. {akhirBulan}–{bulanPendek(bulanAkhir)} diperkirakan butuh <b>{rp(p.butuh)}</b>. {p.akhir >= 0 ? <>Sisa cukup; akhir {namaAkhir} tersisa ±<b>{rpJt(p.akhir)}</b>.</> : <>Kurang ±<b>{rpJt(-p.akhir)}</b>; ajukan tambahan.</>}</>
                      : "Belum ada bulan yang selesai, jadi belum bisa memperkirakan."}
                    <span className="muted small"> Faktor musim (hujan, UAS) memakai angka tetap yang belum terbukti oleh data.</span>
                  </div></div>
                <GrafikLaju anggaran={anggaran} pembagian={pembagian} belanjaPerBulan={h.belanjaPerBulan} bulan={bulanKalender} urut={h.urut} terpakai={terpakai} p={p} />
                <ul className="ag-legenda"><li><i className="ag-k-nyata" />Terpakai (kumulatif)</li><li><i className="ag-k-ramalan" />Perkiraan SEDIA</li><li><i className="ag-k-jatah" />Jatah anggaran ({pembagian === "rata" ? "dibagi rata" : "ikut pola bulan"})</li></ul>
              </>
            ) : <p className="muted">Anggaran {h.periode.nama} belum ditetapkan. Tetapkan lewat tombol Atur anggaran di kartu Anggaran &amp; pencairan.</p>}
          </section>
          <BelanjaGrafik belanjaPerBulan={h.belanjaPerBulan} bulan={bulanKalender} tahun={h.periode.bulan.map((b) => b.tahun)} urut={h.urut} kelompok={biaya.kelompok} />
          <BukuKas kas={h.kas} />
        </div>
        <div className="stack">
          <KartuBiaya bulan={h.bulanBerjalan} lpj={biaya.lpj} persediaan={biaya.lpj.persediaanAkhir} />
          <KartuTalangan talangan={h.talangan} bolehGanti={kelola} />
          {kelola && <LpjDaftar periode={h.periode} selesai={bulanSelesai} lpj={h.lpj} semua={satu("lpjSemua") === "1"} />}
          <KartuAnggaran h={h} totalCair={totalCair} danaDiTangan={danaDiTangan} belumDiganti={belumDiganti} bolehUbah={kelola} sebagaiPimpinan={levelCukup(sesi.izin.persetujuan_pimpinan, "setujui")} adaPimpinan={await adaPemegangPimpinan(db, sesi.klinikId)} />
        </div>
      </div>
      {lembar && (
        <LembarLpj d={{
          cap: cap!, biaya: biayaLembar!, bulan: lembar, tahun: bulanDalam(h.periode, lembar!)!.tahun, periodeNama: h.periode.nama, klinikNama: h.klinikNama, perawatNama: h.perawatNama, keuanganNama: sesi.nama, hari: h.hari,
          rekap: rekapBulanKas(h.kas, bulanDalam(h.periode, lembar)!.tahun, lembar), jumlahNota: h.notaPerBulan[urutLembar].jumlah, tanpaFoto: h.notaPerBulan[urutLembar].tanpaFoto,
          anggaran, terpakaiSd: sum(h.belanjaPerBulan.slice(0, urutLembar + 1)), diserahkan: h.lpj[lembar] ?? null, tutupHref: "/anggaran",
        }} />
      )}
      <Toast />
    </>
  );
}
