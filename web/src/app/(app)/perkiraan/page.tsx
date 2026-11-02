import Link from "next/link";
import { GalatSedia, KATALOG_GALAT } from "../../../server/galat";
import { Hero } from "../../../components/shell/Hero";
import { GrafikPerkiraan } from "../../../components/perkiraan/GrafikPerkiraan";
import { KartuAkurasi } from "../../../components/perkiraan/KartuAkurasi";
import { levelCukup } from "../../../server/auth/izin";
import { wajibSesi } from "../../../server/auth/sesi";
import { bacaPerkiraan } from "../../../server/perkiraan/baca";

const JUDUL = "Perkiraan kebutuhan";
const KALIMAT = "Jumlah pasien per minggu menurut kelompok penyakit. Dihitung setiap malam dari catatan klinik.";
// The mockup styles `.tabs button`; these are links, so the same look is repeated here.
const CSS_TAB = ".tabs a{text-decoration:none;padding:8px 12px;border-bottom:2px solid transparent;color:var(--ink-muted);font-weight:500;min-height:40px;display:inline-flex;align-items:center}.tabs a.on{color:var(--primary-ink);border-bottom-color:var(--primary)}";
// Mockup ILL_DEFAULT, slot ilustrasi/perkiraan_belum (120x84).
const ILUSTRASI = '<svg viewBox="0 0 120 84" aria-hidden="true"><rect x="14" y="10" width="54" height="68" rx="10" fill="#fff" stroke="var(--primary)" stroke-width="2"/><rect x="30" y="4" width="22" height="12" rx="5" fill="var(--primary)"/><path d="M26 34h30M26 46h30M26 58h18" stroke="var(--line-strong)" stroke-width="3" stroke-linecap="round"/><rect x="62" y="38" width="44" height="20" rx="10" transform="rotate(-30 84 48)" fill="var(--accent)"/><rect x="62" y="38" width="22" height="20" rx="10" transform="rotate(-30 84 48)" fill="#fff" stroke="var(--accent)" stroke-width="2"/><circle cx="104" cy="16" r="4" fill="#F5B83D"/><circle cx="96" cy="74" r="3" fill="var(--primary)"/></svg>';

export default async function PerkiraanKebutuhan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibSesi();
  if (!levelCukup(sesi.izin.stok, "lihat")) return <Hero judul={JUDUL} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const dipilih = Array.isArray(sp.kelompok) ? sp.kelompok[0] : sp.kelompok;
  let p;
  try { p = await bacaPerkiraan(sesi.klinikId, dipilih); } catch (e) {
    if (e instanceof GalatSedia && e.kode === "TIDAK_DITEMUKAN") return <Hero judul={JUDUL} kalimat={KATALOG_GALAT.TIDAK_DITEMUKAN.pesan} />;
    throw e;
  }

  if (p.tahap === "Stok minimum") {
    return (
      <>
        <Hero judul={JUDUL} />
        <div className="card stack">
          <span className="slot" data-slot="ilustrasi/perkiraan_belum" data-size="120x84" style={{ width: 120, height: 84 }} dangerouslySetInnerHTML={{ __html: ILUSTRASI }} />
          <h2>Perkiraan SEDIA belum aktif</h2>
          <p className="muted" style={{ margin: 0 }}>Klinik Anda baru punya data {p.bulanData} bulan. Saat ini usulan pesanan memakai <b>stok minimum</b>. Setelah 3 bulan memakai <b>rata-rata pemakaian</b>, dan setelah 12 bulan ditambah <b>perkiraan SEDIA</b>.</p>
          {/* [ASUMSI] Q38-style: import arrives in Rencana 8. */}
          <div className="row"><button className="btn pri" disabled title="Segera tersedia">Impor data Excel lama</button></div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{CSS_TAB}</style>
      <Hero judul={JUDUL} kalimat={KALIMAT} />
      <div className="tabs">
        {p.kelompok.map((k) => <Link key={k.id} href={`?kelompok=${k.id}`} className={k.id === p.dipilih ? "on" : ""}>{k.nama}</Link>)}
      </div>
      <div className="ai" style={{ marginBottom: 16 }}>
        <div className="lbl">PERKIRAAN SEDIA · 4 MINGGU KE DEPAN</div>
        <div style={{ fontSize: 16, marginTop: 4 }}>
          {p.faktor > 1 ? <b>{p.alasan}.</b> : `${p.alasan}.`} {p.kalimatRentang}{p.kasar && " (perkiraan kasar)"}
        </div>
        {/* [ASUMSI] Q48 */}
        <div className="small muted" style={{ marginTop: 4 }}>Dasar: {p.bulanData} bulan data klinik + kalender kejadian. Model terpilih lewat uji ulang data lama.</div>
      </div>
      <GrafikPerkiraan nyata={p.nyata} ramalan={p.ramalan} />
      {p.akurasi && <KartuAkurasi akurasi={p.akurasi} />}
    </>
  );
}
