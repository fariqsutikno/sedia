import Link from "next/link";
import { db } from "../../../db";
import { BatangMendatar, KolomBulan, KolomKelompok } from "../../../components/laporan/Grafik";
import { PeriodeLaporan } from "../../../components/laporan/PeriodeLaporan";
import { Pratinjau, TabelKertas } from "../../../components/laporan/Pratinjau";
import { bacaCapDokumen } from "../../../server/pengaturan/dokumen";
import { UnduhGrafik } from "../../../components/laporan/UnduhGrafik";
import { UnduhCsv } from "../../../components/laporan/UnduhCsv";
import { Hero } from "../../../components/shell/Hero";
import { rp } from "../../../lib/format";
import { MIN_SEL_KEUANGAN } from "../../../lib/rumus/biaya";
import {
  bedaTeks, daftarPeriode, JENIS_PERIODE, nomorLaporan, pembandingOtomatis, persenDari, saringKelompokKecil, selisih, TEMPLAT, type JenisPeriode, type KunciTemplat,
} from "../../../lib/rumus/laporan";
import { bulanDalam, bulanSelesai, nomorBulan, urutBulan } from "../../../lib/rumus/periode";
import { hariIni } from "../../../lib/rumus/stok";
import { bulanPenuh, bulanPendek, tambahHari, tglLengkap } from "../../../lib/tanggal";
import { rpBertanda } from "../../../lib/rumus/opname";
import { ZONA_KLINIK } from "../../../lib/zona";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaBiaya } from "../../../server/biaya/baca";
import { namaPenyakit as namaPenyakitKlinik } from "../../../server/katalog/penyakit";
import { petakanTanya } from "../../../server/laporan/tanya";
import { keadaanStok, kunjunganPerBulan, obatKeluar, rekapRentang } from "../../../server/laporan/baca";
import { bacaTahunAnggaran } from "../../../server/pengaturan/periode";
import { bacaHalamanAnggaran } from "../../../server/uang/halaman";
import "../../../styles/belanja.css";
import "../../../styles/laporan.css";

type Param = Record<string, string | string[] | undefined>;
const TAB = [["kunjungan", "Kunjungan & penyakit"], ["obat", "Obat & stok"], ["lpj", "Pertanggungjawaban"]] as const;
const JENIS_LABEL: Record<JenisPeriode, string> = { bulan: "Bulan", triwulan: "Triwulan", tahun: "Tahun" };
const PENYAKIT_RINGKAS = 5;
const PENYAKIT_PENUH = 10;
const OBAT_GRAFIK = 8;
const OBAT_RINGKAS = 6;
const NAMA_HAMPIR_HABIS = 4; // nama obat yang disebut di kartu Keadaan stok
const BULAN_PER_TRIWULAN = 3;
const AWAL_BULAN = 5;
const AKHIR_BULAN = 7;
const jamFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });

const Tabel = ({ kepala, baris }: { kepala: string[]; baris: (string | number)[][] }) => (
    <div className="tbl geser"><table><thead><tr>{kepala.map((k) => <th key={k}>{k}</th>)}</tr></thead><tbody>{baris.map((b, i) => <tr key={i}>{b.map((c, j) => <td key={j} className={j > 1 ? "r" : ""}>{typeof c === "number" ? c.toLocaleString("id-ID") : c}</td>)}</tr>)}</tbody></table></div>
);

export default async function LaporanHalaman({ searchParams }: { searchParams: Promise<Param> }) {
  const sesi = await wajibHalaman("laporan");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const sekarang = new Date();
  const hari = hariIni(sekarang);
  const bulanIni = Number(hari.slice(AWAL_BULAN, AKHIR_BULAN));
  const ta = await bacaTahunAnggaran(db, sesi.klinikId, hari);
  const taLalu = await bacaTahunAnggaran(db, sesi.klinikId, tambahHari(ta.mulai, -1));
  const urut = urutBulan(ta, hari);
  const keuangan = levelCukup(sesi.izin.persetujuan_pesanan, "setujui");
  const lihatKlinis = levelCukup(sesi.izin.pasien, "lihat");
  const sembunyiKecil = lihatKlinis ? null : MIN_SEL_KEUANGAN;

  const jenis = (JENIS_PERIODE as readonly string[]).includes(satu("jenis")) ? (satu("jenis") as JenisPeriode) : "bulan";
  const daftar = daftarPeriode(jenis, ta, urut);
  const awalIndeks = jenis === "bulan" ? urut : jenis === "triwulan" ? Math.ceil(urut / BULAN_PER_TRIWULAN) : 1;
  const periode = daftar.find((p) => p.indeks === Number(satu("p"))) ?? daftar.find((p) => p.indeks === awalIndeks) ?? daftar[0];
  const pilihBanding = jenis === "tahun" ? undefined : daftar.find((p) => p.indeks === Number(satu("b")) && p.indeks !== periode.indeks);
  const banding = pilihBanding ?? pembandingOtomatis(periode, taLalu);
  const tab = (TAB.some(([k]) => k === satu("tab")) && (satu("tab") !== "lpj" || keuangan) ? satu("tab") : "kunjungan") as (typeof TAB)[number][0];
  const tampilTabel = satu("tampil") === "tabel";
  const sepuluh = satu("sepuluh") === "1";
  const pertanyaan = satu("q").trim();

  const awalBulan = `${hari.slice(0, AKHIR_BULAN)}-01`;
  const [rIni, rBanding, perBulan, perBulanLalu, obatIni, obatBanding, stok, biaya, anggaran, cap] = await Promise.all([
    rekapRentang(db, sesi.klinikId, periode.dari, periode.sampai), rekapRentang(db, sesi.klinikId, banding.dari, banding.sampai),
    kunjunganPerBulan(db, sesi.klinikId, ta), kunjunganPerBulan(db, sesi.klinikId, taLalu),
    obatKeluar(db, sesi.klinikId, periode.dari, periode.sampai), obatKeluar(db, sesi.klinikId, banding.dari, banding.sampai),
    keadaanStok(db, sesi.klinikId, sekarang), bacaBiaya(db, sesi, sekarang, { dari: awalBulan, sampai: hari }),
    keuangan ? bacaHalamanAnggaran(db, sesi.klinikId, sesi.klinikNama, sekarang) : null,
    bacaCapDokumen(db, sesi.klinikId, hari),
  ]);

  const href = (o: Record<string, string>) => `/laporan?${new URLSearchParams(Object.entries({ jenis, p: String(periode.indeks), b: pilihBanding ? String(pilihBanding.indeks) : "", tab, tampil: satu("tampil"), q: pertanyaan, ...o }).filter(([, v]) => v)).toString()}`;
  const penyakit = saringKelompokKecil(rIni.penyakit, sembunyiKecil);
  const penyakitBanding = saringKelompokKecil(rBanding.penyakit, sembunyiKecil);
  const namaKode = await namaPenyakitKlinik(db, sesi.klinikId, [...penyakit, ...penyakitBanding].map((p) => p.kode));
  const namaPenyakit = (kode: string) => namaKode.get(kode) ?? kode;
  const teratas = penyakit.find((p) => p.kode !== "—");
  const nilaiIni = obatIni.reduce((n, o) => n + o.nilai, 0);
  const nilaiBanding = obatBanding.reduce((n, o) => n + o.nilai, 0);
  const bandingTeks = bedaTeks(rIni.n, rBanding.n);
  const jam = jamFormat.format(sekarang).replace(":", ".");
  const nomor = (j: "kunjungan" | "obat" | "tanya") => nomorLaporan(periode.akhir.tahun, periode.akhir.bulan, j);
  const tahunIniBulan = ta.bulan.map((_, i) => i < urut ? perBulan[i] : 0);
  const rentangBerjalan = `${bulanPendek(ta.bulan[0].bulan)}–${bulanPendek(bulanIni)}`;
  const kotak = [["Kunjungan", rIni.n, rBanding.n], ["Surat istirahat", rIni.istirahat, rBanding.istirahat], ["Dirujuk", rIni.rujuk, rBanding.rujuk], ["Diwakilkan", rIni.diwakilkan, rBanding.diwakilkan]] as const;
  const namaTeratas = teratas ? namaPenyakit(teratas.kode) : null;

  // Tanya laporan: templat dipetakan model (cadangan kata kunci); angka dari server.
  const petakan = pertanyaan ? await petakanTanya(pertanyaan) : null;
  const sortirJumlah = [...obatIni].sort((a, b) => b.jumlah - a.jumlah).slice(0, OBAT_GRAFIK);
  const templat: Record<KunciTemplat, { kalimat: string; kepala: string[]; baris: (string | number)[][]; grafik: React.ReactNode }> = {
    penyakit: {
      kalimat: namaTeratas && teratas ? `${namaTeratas} paling banyak (${teratas.kasus} kasus dari ${rIni.n} kunjungan).` : "Belum ada kunjungan berkode pada periode ini.",
      kepala: ["Kode", "Penyakit", "Kasus", "%"], baris: penyakit.slice(0, PENYAKIT_PENUH).map((p) => [p.kode, p.kode === "—" ? "Lainnya (kurang dari 5 kasus)" : namaPenyakit(p.kode), p.kasus, `${persenDari(p.kasus, rIni.n)}%`]),
      grafik: <BatangMendatar aria="10 besar penyakit" baris={penyakit.slice(0, PENYAKIT_PENUH).map((p) => ({ nama: p.kode === "—" ? "Lainnya" : namaPenyakit(p.kode), nilai: p.kasus, teks: `${p.kasus} kasus` }))} />,
    },
    obat: {
      kalimat: sortirJumlah[0] ? `${sortirJumlah[0].nama} paling banyak keluar (${sortirJumlah[0].jumlah} ${sortirJumlah[0].satuan}).` : "Belum ada obat keluar pada periode ini.",
      kepala: ["Obat", "Keluar", "Satuan", "Nilai (Rp)"], baris: sortirJumlah.map((o) => [o.nama, o.jumlah, o.satuan, o.nilai]),
      grafik: <BatangMendatar aria="Obat paling banyak keluar" baris={sortirJumlah.map((o) => ({ nama: o.nama, rujuk: { jenis: "obat" as const, id: o.obatId }, nilai: o.jumlah, teks: `${o.jumlah} ${o.satuan}` }))} />,
    },
    surat: {
      kalimat: `${rIni.istirahat} surat istirahat (${rIni.hariIstirahat} hari) dan ${rIni.rujuk} rujukan dari ${rIni.n} kunjungan.`,
      kepala: ["Jenis", periode.nama, banding.nama], baris: [["Surat istirahat", rIni.istirahat, rBanding.istirahat], ["Dirujuk", rIni.rujuk, rBanding.rujuk], ["Diwakilkan", rIni.diwakilkan, rBanding.diwakilkan]],
      grafik: <KolomKelompok aria="Surat istirahat, rujukan, diwakilkan" kelompok={["Istirahat", "Dirujuk", "Diwakilkan"]} seri={[{ nama: "Periode ini", nilai: [rIni.istirahat, rIni.rujuk, rIni.diwakilkan] }, { nama: "Pembanding", nilai: [rBanding.istirahat, rBanding.rujuk, rBanding.diwakilkan] }]} />,
    },
    tren: {
      kalimat: (() => { const a = tahunIniBulan.slice(0, urut).reduce((s, n) => s + n, 0); const b = perBulanLalu.slice(0, urut).reduce((s, n) => s + n, 0); const t = bedaTeks(a, b); return `${rentangBerjalan} ${ta.nama}: ${a.toLocaleString("id-ID")} kunjungan${t ? `, ${t} ${taLalu.nama}` : `. Belum ada data ${taLalu.nama} untuk dibandingkan`}.`; })(),
      kepala: ["Bulan", ta.nama, taLalu.nama], baris: ta.bulan.slice(0, urut).map((b, i) => [bulanPendek(b.bulan), tahunIniBulan[i], perBulanLalu[i]]),
      grafik: <KolomKelompok aria="Kunjungan per bulan" kelompok={ta.bulan.slice(0, urut).map((b) => bulanPendek(b.bulan))} seri={[{ nama: ta.nama, nilai: tahunIniBulan.slice(0, urut) }, { nama: taLalu.nama, nilai: perBulanLalu.slice(0, urut) }]} />,
    },
  };
  const hasilTanya = petakan && "kunci" in petakan ? { kunci: petakan.kunci, judul: TEMPLAT.find((t) => t.kunci === petakan.kunci)!.judul, ...templat[petakan.kunci] } : null;

  const pratinjau = (jenisKertas: "kunjungan" | "obat" | "tanya") => (
    <Pratinjau nomor={nomor(jenisKertas)} judul={jenisKertas === "kunjungan" ? "LAPORAN KUNJUNGAN DAN PENYAKIT" : jenisKertas === "obat" ? "LAPORAN PEMAKAIAN OBAT DAN STOK" : `LAPORAN ${(hasilTanya?.judul ?? "").toUpperCase()}`} periode={periode.nama}
      tanggal={hari} jam={jam} penerimaAwal="Atasan UKK dan Yayasan" mengetahui={keuangan ? sesi.nama : "Keuangan kampus"} perawat={lihatKlinis ? sesi.nama : "Perawat UKK"} cap={cap}>
      {jenisKertas === "kunjungan" && <><TabelKertas kepala={["", periode.nama, banding.nama]} baris={[["Jumlah kunjungan", rIni.n, rBanding.n], ["Surat keterangan istirahat", rIni.istirahat, rBanding.istirahat], ["Dirujuk", rIni.rujuk, rBanding.rujuk], ["Kunjungan diwakilkan", rIni.diwakilkan, rBanding.diwakilkan]]} />
        <b>Sepuluh penyakit terbanyak</b><TabelKertas kepala={["Kode ICD-10", "Penyakit", "Kasus", "%"]} baris={templat.penyakit.baris} /></>}
      {jenisKertas === "obat" && <><p>Obat terpakai {rp(nilaiIni)} untuk {rIni.n} kunjungan ({banding.nama}: {rp(nilaiBanding)}).</p>
        <TabelKertas kepala={["Obat", "Keluar", "Nilai"]} baris={obatIni.slice(0, OBAT_GRAFIK).map((o) => [o.nama, `${o.jumlah} ${o.satuan}`, rp(o.nilai)])} />
        <b>Keadaan stok per {hari}</b><TabelKertas kepala={["", ""]} baris={[["Nilai stok", rp(stok.nilai)], ["Hampir habis", stok.hampirHabis.join(", ") || "tidak ada"], ["Lewat ED (dikarantina)", `${stok.lewatEd.batch} batch · ${rp(stok.lewatEd.nilai)}`]]} /></>}
      {jenisKertas === "tanya" && hasilTanya && <><p>{hasilTanya.kalimat}</p><TabelKertas kepala={hasilTanya.kepala} baris={hasilTanya.baris} /></>}
    </Pratinjau>
  );

  return (
    <div className="lp-halaman">
      <Hero judul="Laporan" kalimat="Kunjungan, penyakit, dan obat · dari catatan pemeriksaan dan stok"
        aksiAtas={keuangan ? <Link className="hbtn kuning" href="/anggaran">LPJ belum diserahkan ›</Link> : undefined}>
        <div className="glass lp-per">
          <span className="seg" role="group" aria-label="Jenis periode">{JENIS_PERIODE.map((j) => <Link key={j} href={`/laporan?jenis=${j}&tab=${tab}`} className={jenis === j ? "on" : ""} aria-current={jenis === j}>{JENIS_LABEL[j]}</Link>)}</span>
          <PeriodeLaporan jenis={jenis} tab={tab} daftar={daftar} periode={periode.indeks} banding={pilihBanding?.indeks} bandingOtomatis={banding.nama} />
        </div>
      </Hero>
      <form className="card ai lp-tanya" method="get" aria-label="Tanya laporan"><b className="small">✦ Tanya laporan</b>
        <input type="hidden" name="jenis" value={jenis} /><input type="hidden" name="p" value={periode.indeks} /><input type="hidden" name="tab" value={tab} />
        <input type="search" name="q" defaultValue={pertanyaan} aria-label="Pertanyaan laporan" placeholder="mis. obat paling banyak keluar bulan ini" /><button className="btn pri">Buat laporan</button>
        <div className="row">{TEMPLAT.map((t) => <Link key={t.kunci} className="btn sm" href={href({ q: t.judul })}>{t.judul}</Link>)}<span className="small muted">Hanya pertanyaan Anda yang dikirim; angka dihitung di server UKK.</span></div>
      </form>
      {petakan && "tolak" in petakan && (
        <section className="card" aria-label="Hasil tanya laporan"><div className="between"><span>{petakan.tolak === "orang" ? <><b>Tidak bisa dijawab.</b> <span className="muted">Laporan tidak menyebut nama atau kamar supaya tidak menunjuk orang.</span></>
          : <><b>Belum bisa dijawab.</b> <span className="muted">SEDIA baru bisa menjawab soal penyakit, obat keluar, surat & rujukan, dan kunjungan per bulan.</span></>}</span><Link className="btn sm" href={href({ q: "" })} aria-label="Tutup hasil">✕ Tutup</Link></div></section>
      )}
      {hasilTanya && (
        <div className="lp-gb">
          <section className="card" aria-label="Hasil tanya laporan">
            <div className="between"><h2>{hasilTanya.judul} <span className="tag t-ai">✦ SEDIA</span></h2><Link className="btn sm" href={href({ q: "" })} aria-label="Tutup hasil">✕ Tutup</Link></div>
            <div className="note ai">{hasilTanya.kalimat}</div>
            <div className="between"><span className="seg" role="group" aria-label="Tampilkan sebagai"><Link href={href({ tampil: "grafik" })} className={!tampilTabel ? "on" : ""}>Grafik</Link><Link href={href({ tampil: "tabel" })} className={tampilTabel ? "on" : ""}>Tabel</Link></span>
              {tampilTabel ? <UnduhCsv nama={hasilTanya.kunci} kepala={hasilTanya.kepala} baris={hasilTanya.baris} />
                : <UnduhGrafik nama={hasilTanya.kunci} bentuk={hasilTanya.kunci === "penyakit" || hasilTanya.kunci === "obat" ? "batang" : "kolom"} judul={hasilTanya.judul} sub={hasilTanya.kunci === "tren" ? `${rentangBerjalan} ${ta.nama}` : periode.nama} kepala={hasilTanya.kepala} baris={hasilTanya.baris} />}</div>
            {tampilTabel ? <Tabel kepala={hasilTanya.kepala} baris={hasilTanya.baris} /> : hasilTanya.grafik}
            <p className="small muted">{hasilTanya.kunci === "tren" ? `${rentangBerjalan} ${ta.nama}` : periode.nama} · dokumen berkop di samping.</p>
          </section>
          {pratinjau("tanya")}
        </div>
      )}
      <div className="lp-tabs" role="tablist">{TAB.filter(([k]) => k !== "lpj" || keuangan).map(([k, label]) => <Link key={k} href={href({ tab: k })} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""}>{label}</Link>)}</div>

      {tab === "kunjungan" && (
        <div className="lp-gb"><div className="lp-kolom">
          <section className="card" aria-label="Kunjungan & penyakit"><div className="between"><h2>Kunjungan & penyakit</h2><span className="tag t-biru">{periode.nama}</span></div>
            <p className="lp-kesimpulan"><b>{rIni.n} kunjungan</b>{bandingTeks ? `, ${bandingTeks} ${banding.nama} (${rBanding.n})` : ` pada ${periode.nama}; belum ada data ${banding.nama} untuk dibandingkan`}.{namaTeratas && teratas ? <> Terbanyak <b>{namaTeratas}</b> ({persenDari(teratas.kasus, rIni.n)}%).</> : null}</p>
            <div className="lp-angka">{kotak.map(([label, a, b]) => { const s = selisih(a, b); return <div key={label}><span className="small muted">{label}</span><b>{a.toLocaleString("id-ID")}</b><span className={`small lp-${s.arah}`}>{s.teks}</span></div>; })}</div>
            <p className="small muted">Selisih dibanding {banding.nama}. Diwakilkan = obat diambilkan teman.</p>
            <KolomBulan ini={tahunIniBulan} lalu={perBulanLalu} bulan={nomorBulan(ta)} dipilih={periode.posisi} banding={banding.ta.mulai === ta.mulai ? banding.posisi : []} nama={ta.nama} namaLalu={taLalu.nama} tampilAngka={periode.posisi.length <= BULAN_PER_TRIWULAN} />
            <div className="lp-legenda small muted"><span><i className="lp-kol-bar dipilih" />{periode.nama}</span>{banding.ta.mulai === ta.mulai && <span><i className="lp-kol-bar banding" />{banding.nama}</span>}<span>Arahkan ke batang untuk angka {taLalu.nama}.</span></div></section>
          <section className="ai" aria-label="SEDIA ✦"><div className="lbl">✦ SEDIA</div><div>{namaTeratas ? `${namaTeratas} paling banyak. ` : ""}Rujukan {rIni.rujuk}.</div></section>
          <section className="card" aria-label="Penyakit terbanyak"><div className="between"><h2>Penyakit terbanyak</h2><span className="small muted">kode penyakit utama (ICD-10)</span></div>
            {penyakit.length ? <BatangMendatar aria="Penyakit terbanyak" baris={penyakit.slice(0, sepuluh ? PENYAKIT_PENUH : PENYAKIT_RINGKAS).map((p) => ({ nama: p.kode === "—" ? "Lainnya" : namaPenyakit(p.kode), kode: p.kode === "—" ? undefined : p.kode, rujuk: p.kode === "—" ? undefined : { jenis: "penyakit" as const, id: p.kode }, nilai: p.kasus, teks: `${p.kasus} · ${persenDari(p.kasus, rIni.n)}%` }))} /> : <p className="small muted">Belum ada kunjungan berkode pada periode ini.</p>}
            <Link className="btn sm" href={href({ sepuluh: sepuluh ? "" : "1" })}>{sepuluh ? "5 besar saja" : "Lihat 10 besar"}</Link>
            <details className="lp-tabel-buka"><summary>Lihat sebagai tabel, dengan {banding.nama}</summary>
              <Tabel kepala={["Kode", "Penyakit", "Kasus", banding.nama, "Selisih"]} baris={penyakit.slice(0, PENYAKIT_PENUH).map((p) => { const lalu = penyakitBanding.find((x) => x.kode === p.kode)?.kasus ?? 0; return [p.kode, p.kode === "—" ? "Lainnya" : namaPenyakit(p.kode), p.kasus, lalu, selisih(p.kasus, lalu).teks]; })} /></details>
            <p className="small muted">Tanpa nama dan tanpa kamar, supaya tidak menunjuk orang.{!lihatKlinis && ` Penyakit dengan kurang dari ${MIN_SEL_KEUANGAN} kasus digabung.`}</p></section>
        </div>{pratinjau("kunjungan")}</div>
      )}

      {tab === "obat" && (
        <div className="lp-gb"><div className="lp-kolom">
          <section className="card" aria-label="Pemakaian obat"><div className="between"><h2>Pemakaian obat</h2><span className="tag t-biru">{periode.nama}</span></div>
            <p className="lp-kesimpulan">Obat terpakai senilai <b>{rp(nilaiIni)}</b>{bedaTeks(nilaiIni, nilaiBanding) ? `, ${bedaTeks(nilaiIni, nilaiBanding)} ${banding.nama}` : ""}.{rIni.n > 0 && <> Rata-rata <b>{rp(nilaiIni / rIni.n)} per kunjungan</b>.</>}</p>
            {obatIni.length ? <BatangMendatar aria="Pemakaian obat menurut nilai" baris={obatIni.slice(0, OBAT_RINGKAS).map((o) => ({ nama: o.nama, rujuk: { jenis: "obat" as const, id: o.obatId }, nilai: o.nilai, teks: rp(o.nilai) }))} /> : <p className="small muted">Belum ada obat keluar pada periode ini.</p>}
            <details className="lp-tabel-buka"><summary>Lihat sebagai tabel</summary><Tabel kepala={["Obat", "Keluar", "Nilai", banding.nama]} baris={obatIni.slice(0, OBAT_GRAFIK).map((o) => [o.nama, `${o.jumlah} ${o.satuan}`, rp(o.nilai), rp(obatBanding.find((x) => x.nama === o.nama)?.nilai ?? 0)])} /></details>
            <p className="small muted">Nilai = jumlah keluar × harga beli batch. Ini pemakaian, bukan belanja; belanja ada di Anggaran & kas.</p></section>
          <section className="card" aria-label="Keadaan stok"><div className="between"><h2>Keadaan stok</h2><span className="small muted">hari ini</span></div>
            <div className="tbl"><table><tbody><tr><td>Nilai stok di lemari</td><td className="r"><b>{rp(stok.nilai)}</b></td></tr><tr><td>Hampir habis</td><td className="r"><span className="tag t-kuning">{stok.hampirHabis.length} obat</span></td></tr>
              <tr><td>Lewat ED, dikarantina</td><td className="r">{stok.lewatEd.batch} batch · {rp(stok.lewatEd.nilai)}</td></tr><tr><td>Opname terakhir</td>{stok.opname ? <td className="r">{tglLengkap(stok.opname.tanggal)} · {stok.opname.selisih ? `${stok.opname.selisih} selisih · ${rpBertanda(stok.opname.nilai)}` : "semua cocok"}</td> : <td className="r muted">belum ada opname</td>}</tr></tbody></table></div>
            <p className="small muted">Hampir habis: {stok.hampirHabis.slice(0, NAMA_HAMPIR_HABIS).join(", ") || "tidak ada"}. <Link href="/stok">Buka Stok ›</Link></p></section>
          <section className="card" aria-label="Biaya pelayanan"><div className="between"><h2>Biaya pelayanan</h2><span className="small muted">{bulanPenuh(bulanIni)} berjalan</span></div>
            <div className="tbl"><table><tbody><tr><td><b>Biaya obat</b></td><td className="r"><b>{rp(biaya.lpj.obat)}</b></td></tr><tr><td>Biaya layanan (bahan habis pakai)</td><td className="r">{rp(biaya.lpj.layanan)}</td></tr>
              <tr><td>Obat rusak/kedaluwarsa</td><td className="r">{rp(biaya.lpj.rusak)}</td></tr><tr><td>Nilai persediaan akhir</td><td className="r">{rp(biaya.lpj.persediaanAkhir)}</td></tr><tr><td><i>Nilai jasa perawat (memo)</i></td><td className="r"><i>{rp(biaya.lpj.jasa)}</i></td></tr></tbody></table></div>
            <p className="small muted">{biaya.lpj.n} pelayanan gratis. <Link href="/biaya">Rincian biaya ›</Link></p></section>
        </div>{pratinjau("obat")}</div>
      )}

      {tab === "lpj" && anggaran && (
        <section className="card" aria-label="Pertanggungjawaban dana"><div className="between"><h2>Pertanggungjawaban dana</h2></div>
          <p className="small muted">LPJ bulanan untuk atasan UKK dan yayasan disusun di Anggaran & kas dari buku kas dan nota, supaya angkanya satu sumber.</p>
          <div className="tbl"><table><tbody>{bulanSelesai(anggaran.periode, anggaran.urut).map((b) => (
            <tr key={b}><td><b>{bulanPendek(b)} {bulanDalam(anggaran.periode, b)!.tahun}</b></td><td className="r">{anggaran.lpj[b] ? <span className="tag t-ok">Diserahkan</span> : <span className="tag t-kuning">Belum diserahkan</span>}</td></tr>))}</tbody></table></div>
          <Link className="btn pri" href="/anggaran">Buka LPJ di Anggaran & kas ›</Link></section>
      )}
    </div>
  );
}
