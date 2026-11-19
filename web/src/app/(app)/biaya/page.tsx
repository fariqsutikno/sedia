import Link from "next/link";
import { db } from "../../../db";
import { BilahBulan, CekKeuangan, KartuBiaya, KartuPerkiraan, KartuUtang, TabelSilang, TabKunjungan, TabLpj } from "../../../components/biaya/Biaya";
import { PeriodeTanggal } from "../../../components/biaya/PeriodeTanggal";
import { Hero } from "../../../components/shell/Hero";
import { rp, rpJt } from "../../../lib/format";
import { aturPeriode, periode7Hari, periodeBulanIni, periodeHariIni } from "../../../lib/rumus/biaya";
import { hariIni } from "../../../lib/rumus/stok";
import { bulanPenuh, tglLengkap } from "../../../lib/tanggal";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaBiaya } from "../../../server/biaya/baca";
import { bacaTahunAnggaran } from "../../../server/pengaturan/periode";
import "../../../styles/belanja.css";
import "../../../styles/biaya.css";

const TAB = [["ringkasan", "Ringkasan"], ["cek", "Cek keuangan ✦"], ["baris", "Per kunjungan"], ["lpj", "Persediaan & LPJ"]] as const;
type Param = Record<string, string | string[] | undefined>;

export default async function BiayaHalaman({ searchParams }: { searchParams: Promise<Param> }) {
  const sesi = await wajibHalaman("biaya");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const sekarang = new Date();
  const hari = hariIni(sekarang);
  const awal = (await bacaTahunAnggaran(db, sesi.klinikId, hari)).mulai;
  const pilihan = satu("p");
  const periode = pilihan === "hari" ? periodeHariIni(hari) : pilihan === "7" ? periode7Hari(hari, awal) : pilihan === "bulan" ? periodeBulanIni(hari) : aturPeriode(satu("dari") || undefined, satu("sampai") || undefined, awal, hari);
  const tab = TAB.some(([k]) => k === satu("tab")) ? satu("tab") : "ringkasan";
  const bulanMinta = Number(satu("bulan")) || undefined;
  const b = await bacaBiaya(db, sesi, sekarang, periode, bulanMinta);

  const href = (o: Record<string, string>) => `/biaya?${new URLSearchParams(Object.entries({ p: pilihan, dari: periode.dari, sampai: periode.sampai, ...o }).filter(([, v]) => v)).toString()}`;
  const periodeTeks = periode.dari === periode.sampai ? tglLengkap(periode.dari) : `${tglLengkap(periode.dari)} – ${tglLengkap(periode.sampai)}`;
  const aktif = (p: { dari: string; sampai: string }) => p.dari === periode.dari && p.sampai === periode.sampai;
  const kalimat = `${bulanPenuh(b.bulan)} ${b.tahun} · ${periodeTeks} · ${b.ringkas.n} kunjungan · biaya ${rp(b.ringkas.obat + b.ringkas.layanan)} · rata-rata ${rp(b.ringkas.rata)} per kunjungan${b.lihatAnggaran && b.adaAnggaran ? ` · sisa anggaran ${rpJt(b.sisa)}` : ""}`;

  return (
    <>
      <Hero judul="Biaya pelayanan" kalimat={kalimat}>
        <div className="seg" role="tablist">{TAB.map(([k, label]) => <Link key={k} href={href({ tab: k })} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""}>{label}</Link>)}</div>
      </Hero>
      {(tab === "ringkasan" || tab === "baris") && (
        <section className="card sp bi-periode" aria-label="Periode"><div className="row"><b>Periode</b>
          <PeriodeTanggal tab={tab} dari={periode.dari} sampai={periode.sampai} min={awal} max={hari} /></div>
          <span className="seg">{([["hari", "Hari ini", periodeHariIni(hari)], ["7", "7 hari", periode7Hari(hari, awal)], ["bulan", "Bulan ini", periodeBulanIni(hari)]] as const).map(([k, label, p]) => (
            <Link key={k} href={`/biaya?tab=${tab}&p=${k}`} className={aktif(p) ? "on" : ""} aria-current={aktif(p)}>{label}</Link>))}</span>
        </section>
      )}
      {(tab === "cek" || tab === "lpj") && <BilahBulan b={b} tab={tab} />}
      {tab === "ringkasan" && (
        <div className="bi-grid"><div className="bi-kolom"><KartuBiaya b={b} periodeTeks={periodeTeks} /><TabelSilang b={b} periodeTeks={periodeTeks} /></div>
          <div className="bi-kolom"><KartuPerkiraan b={b} /><KartuUtang b={b} /></div></div>
      )}
      {tab === "cek" && <CekKeuangan b={b} />}
      {tab === "baris" && <TabKunjungan b={b} q={satu("q")} penanggung={satu("penanggung") || "semua"} hal={Number(satu("hal")) || 1} periodeTeks={periodeTeks} ringkasHref={href} />}
      {tab === "lpj" && <TabLpj b={b} />}
    </>
  );
}
