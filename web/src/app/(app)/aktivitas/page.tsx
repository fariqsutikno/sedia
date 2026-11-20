import Link from "next/link";
import { db } from "../../../db";
import { FormSaring } from "../../../components/aktivitas/FormSaring";
import { PerluDicek } from "../../../components/aktivitas/PerluDicek";
import { Hero } from "../../../components/shell/Hero";
import { Ikon } from "../../../components/shell/Ikon";
import { BARIS_PER_MUAT, KUNCI_JENIS, LABEL_JENIS, LABEL_RENTANG, RENTANG_CEPAT, rentangCepat, SEMBUNYI_RINCIAN, type KunciJenis, type RentangCepat } from "../../../lib/aktivitas";
import { inisialNama, warnaOrang } from "../../../lib/kalimatAktivitas";
import { hariIni } from "../../../lib/rumus/stok";
import { tglPanjang } from "../../../lib/tanggal";
import { ZONA_KLINIK } from "../../../lib/zona";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaAktivitas, type BarisAktivitas } from "../../../server/aktivitas/baca";
import { bacaPerluDicek, bolehMelihatPerluDicek } from "../../../server/aktivitas/pola";
import "../../../styles/belanja.css";
import "../../../styles/aktivitas.css";

const JAM = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const TGL = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: ZONA_KLINIK });
const TANGGAL = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK });
const jam = (d: Date) => JAM.format(d).replace(":", ".");

const Perubahan = ({ b }: { b: BarisAktivitas }) => (
  b.tersembunyi ? <span className="small muted">{SEMBUNYI_RINCIAN}</span>
    : !b.sebelum && !b.sesudah ? null
      : <span className="ak-ubah">{b.sebelum && <><span className="ak-seb">{b.sebelum}</span><span aria-label="menjadi">→</span></>}{b.sesudah && <b>{b.sesudah}</b>}</span>
);
const Label = ({ jenis }: { jenis: KunciJenis }) => { const w = LABEL_JENIS[jenis].warna; return <span className={`tag t-${w === "teal" ? "ai" : w}`}>{LABEL_JENIS[jenis].label}</span>; };
const Avatar = ({ b }: { b: BarisAktivitas }) => (
  <span className={`ak-avatar ${b.orangId ? `ak-w${warnaOrang(b.orangId)}` : "sedia"}`} aria-hidden>{b.orangId ? inisialNama(b.orangLengkap) : "✦"}</span>
);

export default async function Aktivitas({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("aktivitas");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const hari = hariIni(new Date());
  const jenis: KunciJenis | "" = (KUNCI_JENIS as readonly string[]).includes(satu("jenis")) ? (satu("jenis") as KunciJenis) : "";
  const s = { q: satu("q").trim(), orang: satu("orang"), jenis, dari: satu("dari"), sampai: satu("sampai") };
  const lihatKlinis = levelCukup(sesi.izin.pasien, "lihat");
  // Pola uang dan stok diperiksa Keuangan (hak yang sama dengan menyetujui selisih stok).
  const cek = bolehMelihatPerluDicek(sesi.izin) ? await bacaPerluDicek(db, sesi.klinikId, new Date(), sesi.izin) : null;
  const tabCek = !!cek && satu("tab") === "cek";
  const tabBar = (
    <div className="seg ak-tabs" role="tablist"><Link href="/aktivitas" role="tab" aria-selected={!tabCek} className={tabCek ? "" : "on"}>Semua catatan</Link>
      {cek && <Link href="/aktivitas?tab=cek" role="tab" aria-selected={tabCek} className={tabCek ? "on" : ""}>Perlu dicek ✦{cek.belum.length > 0 && <> <span className="n">{cek.belum.length}</span></>}</Link>}</div>
  );
  if (cek && tabCek) return <div className="ak-halaman"><Hero judul="Catatan aktivitas" kalimat="Siapa mengubah apa, kapan, dari apa menjadi apa. Catatan tidak bisa dihapus atau diubah." />{tabBar}<PerluDicek hasil={cek} /></div>;
  const { total, baris, orang } = await bacaAktivitas(db, sesi.klinikId, lihatKlinis, s);
  const tabel = satu("tampil") === "tabel";
  const filterAktif = [s.orang, s.jenis, s.dari || s.sampai].filter(Boolean).length;
  const bukaPanel = satu("filter") === "1" || filterAktif > 0;
  const ada = !!(s.q || s.orang || s.jenis || s.dari || s.sampai);
  const kueri = (o: Record<string, string>) => `/aktivitas?${new URLSearchParams(Object.entries({ ...s, tampil: satu("tampil"), filter: satu("filter"), ...o }).filter(([, v]) => v)).toString()}`;
  const unduh = `/api/v1/aktivitas/ekspor?${new URLSearchParams(Object.entries(s).filter(([, v]) => v)).toString()}`;

  const batas = Math.max(BARIS_PER_MUAT, Number(satu("n")) || 0);
  const tampil = baris.slice(0, batas);
  const hariBaris = new Map<string, BarisAktivitas[]>();
  for (const b of tampil) { const k = TANGGAL.format(b.waktu); hariBaris.set(k, [...(hariBaris.get(k) ?? []), b]); }

  return (
    <div className="ak-halaman">
      <Hero judul="Catatan aktivitas" kalimat="Siapa mengubah apa, kapan, dari apa menjadi apa. Catatan tidak bisa dihapus atau diubah." />
      {tabBar}
      <FormSaring>
        <input type="hidden" name="tampil" value={satu("tampil")} /><input type="hidden" name="filter" value={bukaPanel ? "1" : ""} />
        <div className="cari isi"><Ikon nama="magnifying-glass" className="ico" /><input type="search" name="q" defaultValue={s.q} aria-label="Cari" placeholder="Cari isi catatan… (mis. PB-2611, Parasetamol)" /></div>
        <Link className="btn" href={kueri({ filter: bukaPanel ? "" : "1" })} aria-expanded={bukaPanel}><Ikon nama="funnel" ukuran={16} />Filter{filterAktif > 0 && <span className="tag t-biru">{filterAktif}</span>}</Link>
        <span className="seg"><Link href={kueri({ tampil: "" })} className={!tabel ? "on" : ""} aria-pressed={!tabel}>Linimasa</Link><Link href={kueri({ tampil: "tabel" })} className={tabel ? "on" : ""} aria-pressed={tabel}>Tabel</Link></span>
        {baris.length > 0 && <a className="btn" href={unduh}>Ekspor CSV</a>}
        {bukaPanel && (
          <div className="card ak-panel">
            <div className="field"><label htmlFor="ak-orang">Orang</label><select id="ak-orang" name="orang" defaultValue={s.orang}><option value="">Semua orang</option>{orang.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}<option value="sistem">SEDIA</option></select></div>
            <div className="field"><label htmlFor="ak-jenis">Jenis</label><select id="ak-jenis" name="jenis" defaultValue={s.jenis}><option value="">Semua jenis</option>{KUNCI_JENIS.map((k) => <option key={k} value={k}>{LABEL_JENIS[k].label}</option>)}</select></div>
            <div className="field"><label htmlFor="ak-dari">Dari tanggal</label><input id="ak-dari" type="date" name="dari" defaultValue={s.dari} max={hari} /></div>
            <div className="field"><label htmlFor="ak-sampai">Sampai tanggal</label><input id="ak-sampai" type="date" name="sampai" defaultValue={s.sampai} max={hari} /></div>
            <div className="between ak-rentang"><span className="row">{RENTANG_CEPAT.map((r: RentangCepat) => { const x = rentangCepat(r, hari); return <Link key={r} className={`btn sm${s.dari === x.dari && s.sampai === x.sampai ? " pri" : ""}`} href={kueri({ dari: x.dari, sampai: x.sampai, filter: "1" })}>{LABEL_RENTANG[r]}</Link>; })}</span>
              {ada && <Link href="/aktivitas?filter=1">Hapus saringan</Link>}</div>
          </div>
        )}
      </FormSaring>
      <p className="small muted">{tampil.length} dari {ada ? baris.length : total} catatan</p>
      {!baris.length ? <section className="card"><p className="muted ak-kosong">Tidak ada catatan untuk saringan ini.</p></section>
        : tabel ? (
          <section className="card ak-tabel"><div className="tbl geser"><table><thead><tr><th>Waktu</th><th>Oleh</th><th>Jenis</th><th>Apa</th><th>Sebelum → sesudah</th><th>Alasan</th></tr></thead>
            <tbody>{tampil.map((b) => <tr key={b.id}><td className="ak-waktu">{TGL.format(b.waktu)} {jam(b.waktu)}</td><td className="ak-waktu">{b.orang}</td><td><Label jenis={b.jenis} /></td><td>{b.apa}</td><td><Perubahan b={b} /></td><td className="small">{b.alasan || "—"}</td></tr>)}</tbody></table></div></section>
        ) : [...hariBaris].map(([tgl, daftar]) => (
          <section key={tgl} aria-label={tgl}><h3 className="ak-hari">{tgl === hari ? "Hari ini · " : ""}{tglPanjang(tgl)}</h3>
            <div className="card ak-linimasa">{daftar.map((b) => (
              <div key={b.id} className="ak-entri"><span className="ak-jam">{jam(b.waktu)}</span><Avatar b={b} />
                <div><div><b>{b.orang}</b> · {b.apa} <Label jenis={b.jenis} /></div><div className="small"><Perubahan b={b} /></div>{b.alasan && <div className="small muted">Alasan: {b.alasan}</div>}</div></div>
            ))}</div></section>
        ))}
      {baris.length > tampil.length && <div className="ak-lagi"><Link className="btn" href={kueri({ n: String(batas + BARIS_PER_MUAT) })}>Tampilkan lebih banyak</Link></div>}
      <p className="small muted">Salah catat? Buat koreksi baru dari halaman asalnya; catatan lama tetap ada.</p>
    </div>
  );
}
