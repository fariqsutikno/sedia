import Link from "next/link";
import { db } from "../../../db";
import { KartuBagian, Sorot } from "../../../components/pengaturan/Bagian";
import { Hero } from "../../../components/shell/Hero";
import { Ikon } from "../../../components/shell/Ikon";
import { BAGIAN, cocokBagian, type KunciTersimpan, type Pemilik } from "../../../lib/pengaturan";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaBatasTalangan } from "../../../server/belanja/batas";
import { bacaJejak, bacaNilai, bacaVersi } from "../../../server/pengaturan/baca";
import { bacaPeriodeBerjalan } from "../../../server/pengaturan/periode";
import { hariIni } from "../../../lib/rumus/stok";
import { bacaSetup } from "../../../server/pengaturan/setup";
import { bacaObatWakil } from "../../../server/pengaturan/obatWakil";
import { bolehLihatRupiah } from "../../../server/redaksi";
import { bacaPengguna, type DataPengguna } from "../../../server/pengaturan/pengguna";
import { daftarKalender } from "../../../server/pengaturan/kalender";
import { bolehMengubah } from "../../../server/pengaturan/simpan";
import "../../../styles/belanja.css";
import "../../../styles/pengaturan.css";

const PEMILIK_PERAN = { keuangan: "keuangan", perawat: "perawat", peran: "pemegang hak" } as const;

/** Nama orang yang boleh mengubah bagian; bila tak ada yang memegang, nama perannya. */
function pemegang(daftarOrang: DataPengguna, pemilik: Pemilik): string {
  const izinPeran = new Map(daftarOrang.peran.map((p) => [p.nama, p.izin]));
  const nama = daftarOrang.pengguna.filter((o) => o.aktif && izinPeran.has(o.peran) && bolehMengubah(izinPeran.get(o.peran)!, pemilik)).map((o) => o.nama);
  return nama.length ? nama.join(" dan ") : PEMILIK_PERAN[pemilik];
}

export default async function Pengaturan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("pengaturan");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const kata = satu("q");
  const hasil = BAGIAN.filter((b) => cocokBagian(b, kata));
  const dipilih = hasil.find((b) => b.id === satu("bagian")) ?? hasil[0];
  const [nilai, versi, jejak, kalender, batas, semuaPengguna, setup, obatWakil, periode] = await Promise.all([
    bacaNilai(db, sesi.klinikId), bacaVersi(db, sesi.klinikId), bacaJejak(db, sesi.klinikId), daftarKalender(db, sesi.klinikId), bacaBatasTalangan(db, sesi.klinikId),
    bacaPengguna(db, sesi.klinikId),
    dipilih?.id === "setup" ? bacaSetup(db, sesi.klinikId, new Date()) : undefined,
    dipilih?.id === "wakil" ? bacaObatWakil(db, sesi.klinikId) : undefined,
    dipilih?.id === "periode" ? bacaPeriodeBerjalan(db, sesi.klinikId, hariIni(new Date())) : undefined,
  ]);
  const grup = [...new Set(hasil.map((b) => b.grup))];
  const href = (id: string) => `/pengaturan?bagian=${id}${kata ? `&q=${encodeURIComponent(kata)}` : ""}`;

  return (
    <div className={`pg-halaman${satu("bagian") ? " pg-isi" : ""}`}>
      <Hero judul="Pengaturan" kalimat="Tiap bagian diatur satu orang. Semua perubahan tercatat.">
        <form method="get" className="cari"><Ikon nama="magnifying-glass" ukuran={20} className="ico" /><input type="search" name="q" defaultValue={kata} aria-label="Cari pengaturan" placeholder="Cari pengaturan… (mis. rujukan, TV, batas)" /></form>
      </Hero>
      <div className="pg-lay">
        <nav className="card pg-nav" aria-label="Bagian pengaturan">
          {grup.map((g) => (
            <div key={g}><h3>{g}</h3>{hasil.filter((b) => b.grup === g).map((b) => (
              <Link key={b.id} href={href(b.id)} aria-current={dipilih?.id === b.id ? "true" : undefined} className={dipilih?.id === b.id ? "on" : ""}><span><Sorot teks={b.judul} kata={kata} /></span><span aria-hidden>›</span></Link>
            ))}</div>
          ))}
        </nav>
        <div className="pg-konten">
          <Link className="pg-kembali btn sm" href="/pengaturan">‹ Semua pengaturan</Link>
          {dipilih ? (
            <KartuBagian b={dipilih} kata={kata} namaPemilik={pemegang(semuaPengguna, dipilih.pemilik)}
              i={{ nilai, kalender: kalender.map((k) => ({ id: k.id, nama: k.nama, mulai: k.mulai, selesai: k.selesai })), batasTalangan: batas, obatWakil, periode, boleh: bolehMengubah(sesi.izin, dipilih.pemilik), bolehImpor: levelCukup(sesi.izin.pasien, "kerjakan"), pengguna: dipilih.id === "pengguna" ? semuaPengguna : undefined, penggunaId: sesi.penggunaId, setup, eksporKesehatan: levelCukup(sesi.izin.pasien, "kerjakan"), eksporRupiah: bolehLihatRupiah(sesi) }}
              versi={versi[dipilih.id as KunciTersimpan]} jejak={jejak[dipilih.id]} />
          ) : <section className="card"><p className="muted">Tidak ada pengaturan berisi “{kata}”.</p></section>}
        </div>
      </div>
    </div>
  );
}
