import Link from "next/link";
import { GalatSedia, KATALOG_GALAT } from "../../../server/galat";
import { Hero } from "../../../components/shell/Hero";
import { Analisis } from "../../../components/perkiraan/Analisis";
import { ArtinyaUkk } from "../../../components/perkiraan/ArtinyaUkk";
import { CaraMenebak } from "../../../components/perkiraan/CaraMenebak";
import { KartuPrediksi } from "../../../components/perkiraan/KartuPrediksi";
import { PitaInfo } from "../../../components/perkiraan/PitaInfo";
import { SeberapaTepat } from "../../../components/perkiraan/SeberapaTepat";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import "../../../styles/perkiraan.css";
import { faktorObat, gabung } from "../../../lib/rumus/perkiraan";
import { bacaKebutuhan } from "../../../server/perkiraan/kebutuhan";
import { bacaRingkasan } from "../../../server/perkiraan/ringkasan";
import { bacaSebaran } from "../../../server/perkiraan/sebaran";
import { bacaSumber } from "../../../server/perkiraan/sumber";

const JUDUL = "Perkiraan kunjungan & kebutuhan";
const KALIMAT = "Berapa pasien yang akan datang 4 minggu ke depan, dan apa artinya untuk obat dan antrean";
// Mockup ILL_DEFAULT, slot ilustrasi/perkiraan_belum (120x84).
const ILUSTRASI = '<svg viewBox="0 0 120 84" aria-hidden="true"><rect x="14" y="10" width="54" height="68" rx="10" fill="#fff" stroke="var(--primary)" stroke-width="2"/><rect x="30" y="4" width="22" height="12" rx="5" fill="var(--primary)"/><path d="M26 34h30M26 46h30M26 58h18" stroke="var(--line-strong)" stroke-width="3" stroke-linecap="round"/><rect x="62" y="38" width="44" height="20" rx="10" transform="rotate(-30 84 48)" fill="var(--accent)"/><rect x="62" y="38" width="22" height="20" rx="10" transform="rotate(-30 84 48)" fill="#fff" stroke="var(--accent)" stroke-width="2"/><circle cx="104" cy="16" r="4" fill="#F5B83D"/><circle cx="96" cy="74" r="3" fill="var(--primary)"/></svg>';

export default async function PerkiraanKebutuhan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("perkiraan");
  if (!levelCukup(sesi.izin.stok, "lihat")) return <Hero judul={JUDUL} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const dipilih = Array.isArray(sp.kelompok) ? sp.kelompok[0] : sp.kelompok;
  let r;
  try { r = await bacaRingkasan(sesi.klinikId); } catch (e) {
    if (e instanceof GalatSedia && e.kode === "TIDAK_DITEMUKAN") return <Hero judul={JUDUL} kalimat={KATALOG_GALAT.TIDAK_DITEMUKAN.pesan} />;
    throw e;
  }
  const terpilih = dipilih ? r.kelompok.find((k) => k.id === dipilih) : undefined;
  if (dipilih && !terpilih) return <Hero judul={JUDUL} kalimat={KATALOG_GALAT.TIDAK_DITEMUKAN.pesan} />;
  const daftar = terpilih ? [terpilih] : r.kelompok.filter((k) => k.hitung);

  if (daftar.length === 0 || (terpilih && !terpilih.hitung)) {
    return (
      <>
        <Hero judul={JUDUL} kalimat={KALIMAT} />
        <div className="card stack">
          <span className="slot" data-slot="ilustrasi/perkiraan_belum" data-size="120x84" style={{ width: 120, height: 84 }} dangerouslySetInnerHTML={{ __html: ILUSTRASI }} />
          {/* 3 and 12 months mirror worker faktor.BULAN_RATA_RATA / BULAN_PERKIRAAN. */}
          <h2>Perkiraan SEDIA belum aktif</h2>
          <p className="muted" style={{ margin: 0 }}>Klinik Anda baru punya data {r.bulanData} bulan. Saat ini usulan pesanan memakai <b>stok minimum</b>. Setelah 3 bulan memakai <b>rata-rata pemakaian</b>, dan setelah 12 bulan ditambah <b>perkiraan SEDIA</b>.</p>
          {/* [ASUMSI] Q38-style: import arrives in Rencana 8. */}
          <div className="row"><button className="btn pri" disabled aria-describedby="alasan-impor">Impor data Excel lama</button><span id="alasan-impor" className="small muted">Belum tersedia. Fitur impor menyusul di pembaruan berikutnya.</span></div>
        </div>
      </>
    );
  }

  const sekarang = new Date();
  const g = gabung(terpilih?.nama ?? "Semua penyakit", daftar.map((k) => k.hitung!));
  const faktorPerKelompok = new Map(daftar.map((k) => [k.id, faktorObat(k.hitung!.depan, k.hitung!.nyata)]));
  const [kebutuhan, sebaran, sumber] = await Promise.all([
    bacaKebutuhan(sesi.klinikId, faktorPerKelompok, sekarang),
    bacaSebaran(sesi.klinikId, daftar.map((k) => k.id), sekarang),
    bacaSumber(sesi.klinikId, sekarang),
  ]);
  const mingguNyata = daftar[0].mingguNyata;
  const mingguDepan = daftar[0].mingguDepan;

  return (
    <>
      <Hero judul={JUDUL} kalimat={KALIMAT}>
        <nav className="seg" aria-label="Kelompok penyakit">
          {r.kelompok.map((k) => <Link key={k.id} href={`?kelompok=${k.id}`} className={k.id === terpilih?.id ? "on" : ""} aria-current={k.id === terpilih?.id ? "page" : undefined}>{k.nama}</Link>)}
        </nav>
      </Hero>
      <PitaInfo p={{ mingguDepan, dihitung: sumber.dihitungPada, awalData: r.awalData, akhirData: r.akhirData, bulanData: r.bulanData, kunjungan: r.kunjunganNyata, sumber }} />
      <div className="small muted pk-catatan">
        <span className="ai-nama">✦ SEDIA</span> menghitung semua ini dari data lama, jadi <b>bisa meleset</b>
        {g.meleset !== null && <> (selama ini rata-rata {g.meleset}%, lihat “Seberapa tepat SEDIA” di bawah)</>}. Keputusan beli dan tindakan tetap di perawat dan keuangan.
      </div>
      <div className="grid pk-utama">
        <div className="st">
          <KartuPrediksi g={g} semua={r.kelompok} terpilih={terpilih} daftar={daftar} mingguNyata={mingguNyata} mingguDepan={mingguDepan} bulanData={r.bulanData} />
          <Analisis daftar={daftar} terpilih={terpilih} mingguNyata={mingguNyata} sebaran={sebaran} />
        </div>
        <div className="st pk-sticky">
          <ArtinyaUkk nama={g.nama} k={kebutuhan} g={g} sebaran={sebaran} perawat={levelCukup(sesi.izin.pemeriksaan, "lihat")} />
        </div>
      </div>
      <div className="grid pk-bawah">
        <SeberapaTepat semua={r.kelompok} daftar={daftar} g={g} />
        <CaraMenebak g={g} k={kebutuhan} namaKelompok={Object.fromEntries(r.kelompok.map((k) => [k.id, k.nama]))} />
      </div>
    </>
  );
}
