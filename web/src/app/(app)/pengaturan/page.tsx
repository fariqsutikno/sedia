import Link from "next/link";
import { db } from "../../../db";
import { KartuBagian, Sorot } from "../../../components/pengaturan/Bagian";
import { Hero } from "../../../components/shell/Hero";
import { BAGIAN, cocokBagian, type KunciTersimpan } from "../../../lib/pengaturan";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaBatasTalangan } from "../../../server/belanja/nota";
import { bacaJejak, bacaNilai, bacaVersi } from "../../../server/pengaturan/baca";
import { bacaSetup } from "../../../server/pengaturan/setup";
import { bolehLihatRupiah } from "../../../server/redaksi";
import { bacaPengguna } from "../../../server/pengaturan/pengguna";
import { daftarKalender } from "../../../server/pengaturan/kalender";
import { bolehMengubah } from "../../../server/pengaturan/simpan";
import "../../../styles/belanja.css";
import "../../../styles/pengaturan.css";

const PEMILIK_NAMA = { keuangan: "keuangan", perawat: "perawat", peran: "pemegang hak" } as const;

export default async function Pengaturan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("pengaturan");
  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const kata = satu("q");
  const hasil = BAGIAN.filter((b) => cocokBagian(b, kata));
  const dipilih = hasil.find((b) => b.id === satu("bagian")) ?? hasil[0];
  const [nilai, versi, jejak, kalender, batas, pengguna, setup] = await Promise.all([
    bacaNilai(db, sesi.klinikId), bacaVersi(db, sesi.klinikId), bacaJejak(db, sesi.klinikId), daftarKalender(db, sesi.klinikId), bacaBatasTalangan(db, sesi.klinikId),
    dipilih?.id === "pengguna" ? bacaPengguna(db, sesi.klinikId) : undefined,
    dipilih?.id === "setup" ? bacaSetup(db, sesi.klinikId, new Date()) : undefined,
  ]);
  const grup = [...new Set(hasil.map((b) => b.grup))];
  const href = (id: string) => `/pengaturan?bagian=${id}${kata ? `&q=${encodeURIComponent(kata)}` : ""}`;

  return (
    <div className={`pg-halaman${satu("bagian") ? " pg-isi" : ""}`}>
      <Hero judul="Pengaturan" kalimat="Tiap bagian diatur satu orang. Semua perubahan tercatat." />
      <form method="get" className="pg-cari"><input type="search" name="q" defaultValue={kata} aria-label="Cari pengaturan" placeholder="Cari pengaturan… (mis. rujukan, TV, batas)" /></form>
      <div className="pg-lay">
        <nav className="pg-nav" aria-label="Bagian pengaturan">
          {grup.map((g) => (
            <div key={g}><h3>{g}</h3>{hasil.filter((b) => b.grup === g).map((b) => (
              <Link key={b.id} href={href(b.id)} aria-current={dipilih?.id === b.id ? "true" : undefined} className={dipilih?.id === b.id ? "on" : ""}><span><Sorot teks={b.judul} kata={kata} /></span><span aria-hidden>›</span></Link>
            ))}</div>
          ))}
        </nav>
        <div className="pg-konten">
          <Link className="pg-kembali btn sm" href="/pengaturan">‹ Semua pengaturan</Link>
          {dipilih ? (
            <KartuBagian b={dipilih} kata={kata} namaPemilik={PEMILIK_NAMA[dipilih.pemilik]}
              i={{ nilai, kalender: kalender.map((k) => ({ id: k.id, nama: k.nama, mulai: k.mulai, selesai: k.selesai })), batasTalangan: batas, boleh: bolehMengubah(sesi.izin, dipilih.pemilik), bolehImpor: levelCukup(sesi.izin.pasien, "kerjakan"), pengguna, penggunaId: sesi.penggunaId, setup, eksporKesehatan: levelCukup(sesi.izin.pasien, "kerjakan"), eksporRupiah: bolehLihatRupiah(sesi) }}
              versi={versi[dipilih.id as KunciTersimpan]} jejak={jejak[dipilih.id]} />
          ) : <section className="card"><p className="muted">Tidak ada pengaturan berisi “{kata}”.</p></section>}
        </div>
      </div>
    </div>
  );
}
