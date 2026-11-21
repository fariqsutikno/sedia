import { trenTeks } from "../../../lib/rumus/tren";
import { trenPerKode } from "../../../server/katalog/tren";
import Link from "next/link";
import { db } from "../../../db";
import { CariKatalogBarcode } from "../../../components/katalog/CariKatalogBarcode";
import { FormObat, FormPemasok } from "../../../components/katalog/FormKatalog";
import { FormPenyakit } from "../../../components/katalog/FormPenyakit";
import { ProfilObatView, ProfilPemasokView, ProfilPenyakitView } from "../../../components/katalog/Profil";
import { TindakanKatalog } from "../../../components/katalog/TindakanKatalog";
import { Hero } from "../../../components/shell/Hero";
import { Ikon } from "../../../components/shell/Ikon";
import { normalkanBarcode, cocokBarcode } from "../../../lib/barcode";
import { rp } from "../../../lib/format";
import { cocokKata, NAMA_GOLONGAN, NAMA_JENIS, PER_TAMPIL, type JenisPemasok } from "../../../lib/katalog";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { daftarObatKatalog, daftarPemasokKatalog, daftarPenyakit, profilObat, profilPemasok, riwayat } from "../../../server/katalog/baca";
import { daftarTindakan } from "../../../server/katalog/tindakan";
import { bacaNilai } from "../../../server/pengaturan/baca";
import "../../../styles/belanja.css";
import "../../../styles/katalog.css";

const TAB = [["penyakit", "Penyakit"], ["obat", "Obat"], ["pemasok", "Pemasok"], ["tindakan", "Tindakan"]] as const;
type Tab = (typeof TAB)[number][0];
const PLACEHOLDER: Record<Tab, string> = { penyakit: "Cari nama, kode ICD-10, atau keluhan…", obat: "Cari nama obat atau isi zat…", pemasok: "Cari apotek, PBF, atau obat…", tindakan: "Cari nama tindakan atau kode ICD-9…" };
const JUDUL: Record<Tab, string> = { penyakit: "Paling sering di UKK", obat: "Obat di lemari", pemasok: "Tempat beli", tindakan: "Tindakan di UKK" };
const TAMBAH: Record<Tab, string> = { penyakit: "+ Tambah penyakit", obat: "+ Tambah obat", pemasok: "+ Tambah tempat beli", tindakan: "+ Tambah tindakan" };
const PAKET_KARTU = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Katalog({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("katalog");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const tab: Tab = TAB.some(([k]) => k === satu("tab")) ? (satu("tab") as Tab) : "penyakit";
  const q = satu("q").trim();
  const semua = satu("semua") === "1";
  const arsip = satu("arsip") === "1";
  const pilih = satu("pilih");
  const boleh = levelCukup(sesi.izin.stok, "kerjakan");
  const sekarang = new Date();
  const href = (o: Record<string, string>) => `/katalog?${new URLSearchParams(Object.entries({ tab, q, semua: satu("semua"), arsip: satu("arsip"), ...o }).filter(([, v]) => v)).toString()}`;

  const [penyakit, obat, pemasok] = await Promise.all([daftarPenyakit(db, sesi.klinikId, sekarang), daftarObatKatalog(db, sesi.klinikId, sekarang), daftarPemasokKatalog(db, sesi.klinikId)]);
  const tren = await trenPerKode(db, sesi.klinikId, penyakit.map((p) => p.kode));
  const [tindakan, nilaiTarif] = await Promise.all([daftarTindakan(db, sesi.klinikId), tab === "tindakan" ? bacaNilai(db, sesi.klinikId) : null]);
  const aktifObat = obat.filter((o) => o.aktif);
  const aktifPemasok = pemasok.filter((p) => p.aktif);
  const jumlah: Record<Tab, number> = { penyakit: penyakit.filter((p) => p.aktif).length, obat: aktifObat.length, pemasok: aktifPemasok.length, tindakan: tindakan.filter((t) => t.aktif).length };
  const adaArsip = tab === "obat" ? obat.some((o) => !o.aktif) : tab === "pemasok" ? pemasok.some((p) => !p.aktif) : penyakit.some((p) => !p.aktif);

  const sumber = tab === "obat" ? obat.filter((o) => o.aktif !== arsip) : tab === "pemasok" ? pemasok.filter((p) => p.aktif !== arsip) : penyakit.filter((p) => p.aktif !== arsip);
  const cocok = q ? sumber.filter((x) => ("kode" in x ? cocokKata(q, x.kode, x.nama, x.medis, x.pemicu, ...x.paketTeks) : "isi" in x ? cocokKata(q, x.nama, x.isi) || cocokBarcode(q, x.barcode) : cocokKata(q, x.nama, x.alamat, x.jenis))) : sumber;
  const barcodeBelumDikenal = tab === "obat" && !arsip && !cocok.length && normalkanBarcode(q) !== null;
  const tampil = q || semua ? cocok : cocok.slice(0, PER_TAMPIL);

  const adaPilih = tab === "penyakit" ? penyakit.find((k) => k.kode === pilih) : UUID.test(pilih) ? pilih : null;
  const panel = satu("tambah") === "1" && boleh ? "tambah" : adaPilih ? "profil" : null;
  const obatPaket = aktifObat.filter((o) => o.golongan !== "keras").map((o) => ({ id: o.id, nama: o.nama, satuan: o.satuan }));
  const riwayatPenyakit = panel === "profil" && tab === "penyakit" && typeof adaPilih === "object" && adaPilih ? await riwayat(db, sesi.klinikId, "penyakit", adaPilih.id) : [];
  const [pObat, pPemasok] = await Promise.all([
    panel === "profil" && tab === "obat" ? profilObat(db, sesi.klinikId, pilih, sekarang) : null,
    panel === "profil" && tab === "pemasok" ? profilPemasok(db, sesi.klinikId, pilih) : null,
  ]);

  return (
    <div className={`kt-halaman${panel ? " kt-dengan-panel" : ""}`}>
      <Hero judul="Katalog" kalimat="Penyakit, obat, dan tempat beli. Ubah lewat ikon pensil; setiap perubahan tercatat.">
        <div className="seg kt-tab" role="tablist">{TAB.map(([k, label]) => <Link key={k} href={`/katalog?tab=${k}`} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""}>{label}<span className="n">{jumlah[k]}</span></Link>)}</div>
        <form method="get" className="cari"><input type="hidden" name="tab" value={tab} /><Ikon nama="magnifying-glass" ukuran={20} className="ico" /><input key={q} type="search" name="q" defaultValue={q} aria-label="Cari" placeholder={PLACEHOLDER[tab]} />{tab === "obat" && <CariKatalogBarcode kenal={barcodeBelumDikenal ? { kode: q, pilihan: aktifObat.map((o) => ({ id: o.id, nama: o.nama })), bolehSimpan: boleh } : undefined} />}</form>
      </Hero>
      {tab === "tindakan" ? <TindakanKatalog daftar={tindakan} tarif={{ bhp: nilaiTarif?.bhp ?? {}, jasa: nilaiTarif?.jasa.tindakan ?? {} }} q={q} kategori={satu("kat")} arsip={arsip} pilih={pilih} tambah={satu("tambah") === "1"} boleh={boleh} /> : <div className="kt-lay">
        <section className="card" id="daftar" aria-label={JUDUL[tab]}>
          {arsip && <p className="note">Diarsipkan: tidak muncul di Pemeriksaan, Stok, dan Belanja. Bisa dipulihkan.</p>}
          <div className="between"><h2>{q ? `${cocok.length} hasil untuk “${q}”` : JUDUL[tab]}</h2>
            <div className="row">{!q && cocok.length > tampil.length && <span className="small muted">{tampil.length} dari {cocok.length}</span>}
              {boleh && <Link className="btn pri sm" href={href({ tambah: "1", pilih: "" })}>{TAMBAH[tab]}</Link>}</div></div>
          {tampil.length ? (
            <div className="kt-kisi">{tampil.map((x) => {
              const id = "kode" in x ? x.kode : x.id;
              return (
                <Link key={id} href={href({ pilih: id, tambah: "" })} className={`kt-kartu${pilih === id ? " on" : ""}`}>
                  {"kode" in x ? <><div className="between"><b>{x.nama}</b><span className="tag t-abu">{x.kode}</span></div><div className="small muted">{x.medis} · ±{x.perBulan}/bulan</div><div className="chips">{tren[x.kode] !== undefined && <span className={`tag ${trenTeks(tren[x.kode]).ai ? "t-ai" : "t-abu"}`}>{trenTeks(tren[x.kode]).teks}</span>}{x.paketTeks.slice(0, PAKET_KARTU).map((p) => <span key={p} className="tag t-biru">{p}</span>)}</div></>
                    : "isi" in x ? <><div className="between"><b>{x.nama}</b><span className={`tag ${x.golongan === "keras" ? "t-merah" : x.golongan === "bebas" ? "t-ok" : "t-biru"}`}>{x.golongan === "keras" ? "🔒 " : ""}{NAMA_GOLONGAN[x.golongan]}</span></div><div className="small muted">{x.isi || "—"}</div><div className="between small"><span>Stok <b>{x.stok}</b> {x.satuan}</span><span>{x.harga ? rp(x.harga) : "—"}</span></div></>
                    : <><div className="between"><b>{x.nama}</b><span className={`tag ${x.jenis === "pbf" ? "t-kuning" : "t-biru"}`}>{NAMA_JENIS[x.jenis as JenisPemasok]}</span></div><div className="small muted">{x.alamat ?? "—"}</div><div className="small">{x.lamaKirim === null ? "—" : x.lamaKirim === 0 ? "hari itu" : `±${x.lamaKirim} hari`} · {x.nObat} obat langganan</div></>}
                </Link>
              );
            })}</div>
          ) : <p className="note">Tidak ada. Cek ejaan atau nama dagang.</p>}
          {!q && cocok.length > PER_TAMPIL && <Link className="btn sm" href={href({ semua: semua ? "" : "1" })}>{semua ? "Tampilkan yang sering saja" : `Tampilkan semua (${cocok.length})`}</Link>}
          {adaArsip && <Link className="btn sm" href={href({ arsip: arsip ? "" : "1", semua: "" })}>{arsip ? "← Kembali ke yang aktif" : "Lihat yang diarsipkan"}</Link>}
        </section>
        {panel && (
          <aside className="kt-panel" aria-label="Profil">
            <Link className="btn sm" href={href({ pilih: "", tambah: "" })}>✕ Tutup</Link>
            {panel === "tambah" && <section className="card"><h2>{tab === "obat" ? "Obat baru" : tab === "penyakit" ? "Penyakit baru" : "Tempat beli baru"}</h2>
              {tab === "penyakit" ? <FormPenyakit baru obat={obatPaket} kodeAda={penyakit.map((p) => p.kode)} awal={{ kode: "", nama: "", medis: "", pemicu: "", paket: [] }} /> : tab === "obat" ? <FormObat baru awal={{ nama: "", zat: "", kekuatan: "", bentuk: "", satuan: "tablet", golongan: "bebas" }} /> : <FormPemasok baru awal={{ nama: "", jenis: "apotek_rekanan", telepon: "", alamat: "", minOrder: "", lamaKirim: "", npwp: "" }} />}</section>}
            {panel === "profil" && tab === "penyakit" && typeof adaPilih === "object" && adaPilih && <ProfilPenyakitView k={adaPilih} tren={tren[adaPilih.kode]} boleh={boleh} obat={obatPaket} riwayat={riwayatPenyakit} />}
            {pObat && <ProfilObatView p={pObat} boleh={boleh} />}
            {pPemasok && <ProfilPemasokView p={pPemasok} boleh={boleh} />}
            {panel === "profil" && tab !== "penyakit" && !pObat && !pPemasok && <section className="card"><p className="muted">Data tidak ditemukan.</p></section>}
          </aside>
        )}
      </div>}
    </div>
  );
}
