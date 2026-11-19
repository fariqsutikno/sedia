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
import { bulanLpj, perkirakanSisaTahun, rekapBulanKas } from "../../../lib/rumus/anggaran";
import { bulanPendek } from "../../../lib/tanggal";
import { levelCukup } from "../../../server/auth/izin";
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
  if (!levelCukup(sesi.izin.persetujuan_pesanan, "setujui")) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const sekarang = new Date();
  const h = await bacaHalamanAnggaran(db, sesi.klinikId, sesi.klinikNama, sekarang);
  const biaya = await bacaBiaya(db, sesi, sekarang, { dari: `${h.tahun}-01-01`, sampai: h.hari });
  const { anggaran, terpakai, adaAnggaran } = h.ringkas;
  const sisa = anggaran - terpakai; // R2: tanpa komitmen; Belanja obat mengurangi komitmen juga
  const totalCair = sum(h.danaMasuk.map((d) => d.jumlah));
  const p = perkirakanSisaTahun({ belanjaPerBulan: h.belanjaPerBulan, bulanBerjalan: h.bulanBerjalan, sisa });
  const belumDiganti = sum(h.talangan.filter((t) => !t.digantiCara).map((t) => t.nilai));
  const danaDiTangan = h.kas.at(-1)?.saldo ?? 0;

  const bulanSelesai = bulanLpj(h.bulanBerjalan);
  const lpjBelum = bulanSelesai.filter((b) => !h.lpj[b]);
  const bulanBuka = Number(satu("lpj"));
  const lembar = bulanSelesai.includes(bulanBuka) ? bulanBuka : null;
  const pembagian = h.versi[0]?.pembagian ?? "pola";
  const akhirBulan = bulanPendek(h.bulanBerjalan);
  const cap = lembar ? await bacaCapDokumen(db, sesi.klinikId, h.lpj[lembar]?.diserahkanPada ?? h.hari) : null;

  return (
    <>
      <Hero judul={judul} kalimat={`Anggaran obat ${h.tahun} (Jan–Des) dari keuangan kampus · dana cair dari pusat`}
        aksiAtas={<>
          <CatatPencairan hari={h.hari} sudahAda={h.danaMasuk.length} label="+ Catat pencairan" kepala />
          {lpjBelum.length > 0
            ? <Link className="hbtn kuning" href={`/anggaran?lpj=${lpjBelum[0]}`}>LPJ {bulanPendek(lpjBelum[0])} belum diserahkan ›</Link>
            : bulanSelesai.length > 0 && <Link className="hbtn" href={`/anggaran?lpj=${bulanSelesai[0]}`}>Laporan pertanggungjawaban ›</Link>}
        </>}>
        <dl className="glass ag-angka">
          <div><dt>Anggaran {h.tahun}</dt><dd>{adaAnggaran ? rpJt(anggaran) : "Belum ditetapkan"}</dd></div>
          <div><dt>Terpakai Jan–{akhirBulan}</dt><dd>{rpJt(terpakai)}</dd></div>
          <div><dt>Sisa</dt><dd className={sisa < 0 ? "min" : ""}>{rpJt(sisa)}</dd></div>
          <div><dt>Belum cair dari pusat</dt><dd>{rpJt(Math.max(0, anggaran - totalCair))}</dd></div>
          <div><dt>Sampai Desember</dt><dd>{adaAnggaran ? (p.cukup ? "Cukup" : "Kurang") : "—"}</dd></div>
        </dl>
      </Hero>
      <div className="ag-grid">
        <div className="stack">
          <section className="card" aria-label="Laju pemakaian">
            <div className="between"><h2>Laju pemakaian</h2>
              {adaAnggaran && (p.cukup ? <span className="tag t-ok">✓ Cukup sampai Desember</span> : <span className="tag t-kuning">! Tidak cukup sampai Desember</span>)}</div>
            {adaAnggaran ? (
              <>
                <div className="ai"><div className="lbl">✦ SEDIA</div>
                  <div className="small">
                    {p.rata > 0 ? <>Rata-rata belanja <b>{rp(p.rata)}/bulan</b>. {akhirBulan}–Des diperkirakan butuh <b>{rp(p.butuh)}</b>. {p.akhir >= 0 ? <>Sisa cukup; akhir Desember tersisa ±<b>{rpJt(p.akhir)}</b>.</> : <>Kurang ±<b>{rpJt(-p.akhir)}</b>; ajukan tambahan.</>}</>
                      : "Belum ada bulan yang selesai, jadi belum bisa memperkirakan."}
                    <span className="muted"> Faktor musim (hujan, UAS) memakai angka tetap yang belum terbukti oleh data.</span>
                  </div></div>
                <GrafikLaju anggaran={anggaran} pembagian={pembagian} belanjaPerBulan={h.belanjaPerBulan} bulanBerjalan={h.bulanBerjalan} terpakai={terpakai} p={p} />
                <ul className="ag-legenda"><li><i className="ag-k-nyata" />Terpakai (kumulatif)</li><li><i className="ag-k-ramalan" />Perkiraan SEDIA</li><li><i className="ag-k-jatah" />Jatah anggaran ({pembagian === "rata" ? "dibagi rata" : "ikut pola bulan"})</li></ul>
              </>
            ) : <p className="muted">Anggaran {h.tahun} belum ditetapkan. Tetapkan lewat tombol Atur anggaran di kartu Anggaran &amp; pencairan.</p>}
          </section>
          <BelanjaGrafik belanjaPerBulan={h.belanjaPerBulan} bulanBerjalan={h.bulanBerjalan} kelompok={biaya.kelompok} />
          <BukuKas kas={h.kas} />
        </div>
        <div className="stack">
          <KartuBiaya bulan={h.bulanBerjalan} lpj={biaya.lpj} persediaan={biaya.lpj.persediaanAkhir} />
          <KartuTalangan talangan={h.talangan} />
          <LpjDaftar bulanBerjalan={h.bulanBerjalan} tahun={h.tahun} lpj={h.lpj} semua={satu("lpjSemua") === "1"} />
          <KartuAnggaran h={h} totalCair={totalCair} danaDiTangan={danaDiTangan} belumDiganti={belumDiganti} />
        </div>
      </div>
      {lembar && (
        <LembarLpj d={{
          cap: cap!, bulan: lembar, tahun: h.tahun, klinikNama: h.klinikNama, perawatNama: h.perawatNama, keuanganNama: sesi.nama, hari: h.hari,
          rekap: rekapBulanKas(h.kas, h.tahun, lembar), jumlahNota: h.notaPerBulan[lembar - 1].jumlah, tanpaFoto: h.notaPerBulan[lembar - 1].tanpaFoto,
          anggaran, terpakaiSd: sum(h.belanjaPerBulan.slice(0, lembar)), diserahkan: h.lpj[lembar] ?? null, tutupHref: "/anggaran",
        }} />
      )}
      <Toast />
    </>
  );
}
