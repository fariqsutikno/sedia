import Link from "next/link";
import { cariBagian, KUNCI_BERVERSI, NAMA_PEMILIK, type Bagian, type KunciTersimpan } from "../../lib/pengaturan";
import { tglLengkap } from "../../lib/tanggal";
import type { Jejak, VersiTampil } from "../../server/pengaturan/baca";
import type { DataPengguna } from "../../server/pengaturan/pengguna";
import type { LangkahSetup } from "../../server/pengaturan/setup";
import type { TahunAnggaran } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { FormBatas, FormPeriode } from "./FormUang";
import { BagianEkspor } from "./BagianEkspor";
import { BagianImpor } from "./BagianImpor";
import { BagianPengguna } from "./BagianPengguna";
import { BagianSetup } from "./BagianSetup";
import { DaftarObatWakil } from "./DaftarObatWakil";
import { DaftarPilihan, FormTarif } from "./FormPengaturan";
import { FormAntre } from "./FormAntre";
import { FormKalender } from "./FormKalender";
import { FormUkk } from "./FormUkk";
import type { ObatWakil } from "../../server/pengaturan/obatWakil";

const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Kata yang cocok pertama dibungkus <mark> (§3.1). */
export function Sorot({ teks, kata }: { teks: string; kata: string }) {
  const k = kata.trim().toLowerCase();
  const i = k ? teks.toLowerCase().indexOf(k) : -1;
  return i < 0 ? <>{teks}</> : <>{teks.slice(0, i)}<mark>{teks.slice(i, i + k.length)}</mark>{teks.slice(i + k.length)}</>;
}

export function RiwayatVersi({ versi }: { versi: VersiTampil[] }) {
  return (
    <details className="pg-versi"><summary>Riwayat versi ({versi.length + 1})</summary>
      <p className="small muted">Versi lama tidak dihapus. Keputusan, surat, dan LPJ lama memakai versi yang berlaku saat itu.</p>
      {versi.map((v, i) => (
        <div key={v.nomor} className="between pg-versi-baris"><span><b>Berlaku mulai {tglLengkap(v.berlakuMulai)}</b> {i === 0 && <span className="tag t-ok">berlaku</span>}<br /><span className="small muted">{v.apa}</span></span><span className="small muted">{v.oleh ?? "—"}</span></div>
      ))}
      <div className="between pg-versi-baris"><span><b>Nilai awal</b> {versi.length === 0 && <span className="tag t-ok">berlaku</span>}</span><span className="small muted">—</span></div>
    </details>
  );
}

type Isi = {
  nilai: import("../../lib/pengaturan").NilaiPengaturan; kalender: { id: string; nama: string; mulai: string; selesai: string }[]; batasTalangan: number | null;
  obatWakil?: ObatWakil[]; periode?: { berjalan: TahunAnggaran; berikut: TahunAnggaran | null; bolehSekarang: boolean }; boleh: boolean; bolehImpor: boolean; pengguna?: DataPengguna; penggunaId: string; setup?: LangkahSetup[]; eksporKesehatan: boolean; eksporRupiah: boolean;
};
function IsiBagian({ b, i }: { b: Bagian; i: Isi }) {
  const { nilai, boleh } = i;
  switch (b.id) {
    case "batas": return <FormBatas key={i.batasTalangan ?? "bebas"} batas={i.batasTalangan} boleh={boleh} />;
    case "periode": return <FormPeriode key={nilai.periode.bulanMulai} bulanMulai={nilai.periode.bulanMulai} berjalan={i.periode!.berjalan} berikut={i.periode!.berikut} bolehSekarang={i.periode!.bolehSekarang} boleh={boleh} />;
    case "wakil": return <DaftarObatWakil maks={nilai.wakil.maks} obat={i.obatWakil ?? []} terpilih={nilai.wakil.obat} boleh={boleh} />;
    case "rujukan": return <DaftarPilihan kunci="rujukan" daftar={nilai.rujukan} boleh={boleh} label="Tambah tujuan" />;
    case "aturan": return <DaftarPilihan kunci="aturan" daftar={nilai.aturan} boleh={boleh} label="Tambah aturan pakai" />;
    case "tindakan": return (
      <div className="pg-isi-daftar"><div className="pg-pil">{nilai.tindakan.map((t) => <span key={t} className="pg-pilitem">{t}</span>)}</div>
        <div className="pg-sebaris"><span className="small muted">Daftar tindakan, kode ICD-9, tombol cepat, urutan, dan arsip diatur di Katalog.</span>
          <Link className="btn" href="/katalog?tab=tindakan">Atur di Katalog › Tindakan</Link></div></div>);
    case "bhp": return (<div className="pg-isi-bagian"><FormTarif kunci="bhp" tindakan={nilai.tindakan} nilai={nilai.bhp} boleh={boleh} />
      <p className="small muted">Kasa, kapas, plester, alkohol, strip gula darah. Tindakan baru di Katalog › Tindakan otomatis muncul di sini (Rp 0).</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></div>);
    case "jasa": return (<div className="pg-isi-bagian"><FormTarif kunci="jasa" tindakan={nilai.tindakan} nilai={nilai.jasa.tindakan} dasar={nilai.jasa.dasar} boleh={boleh} />
      <p className="small muted">Nilai jasa = memo di LPJ (“layanan senilai Rp X diberikan gratis”). Gaji perawat dibayar terpisah; bukan beban.</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></div>);
    case "antre": return <FormAntre nilai={nilai.antre} boleh={boleh} />;
    case "pengguna": return <BagianPengguna />;
    case "setup": return <BagianSetup />;
    case "ekspor": return <BagianEkspor />;
    case "kalender": return <FormKalender kegiatan={i.kalender} hari={hariIni(new Date())} hijri={nilai.kalender} boleh={boleh} />;
    case "ukk": return <FormUkk ukk={nilai.ukk} boleh={boleh} />;
    case "paket": return <div className="pg-sebaris"><span className="small muted">Paket obat per penyakit diatur bersama daftar obat dan pemasok.</span><Link className="btn" href="/katalog?tab=penyakit">Atur di Katalog › Penyakit</Link></div>;
    case "impor": return <BagianImpor />;
    default: return <p className="muted">Bagian ini belum tersedia di versi ini.</p>;
  }
}

export function KartuBagian({ b, kata, i, versi, jejak, namaPemilik }: { b: Bagian; kata: string; i: Isi; versi?: VersiTampil[]; jejak?: Jejak; namaPemilik: string }) {
  const tanda = NAMA_PEMILIK[b.pemilik];
  const tersimpan = (KUNCI_BERVERSI as readonly string[]).includes(b.id);
  return (
    <section className="card pg-kartu" aria-label={b.judul}>
      <div><div className="between"><h2><Sorot teks={b.judul} kata={kata} /></h2><span className={`tag ${tanda.kelas}`}>{tanda.tanda}</span></div><p className="small muted"><Sorot teks={b.ket} kata={kata} /></p></div>
      {!i.boleh && b.pemilik !== "peran" && b.tersedia && <p className="pg-kunci">Hanya {namaPemilik} yang bisa mengubah bagian ini.</p>}
      <IsiBagian b={b} i={i} />
      {tersimpan && versi && <RiwayatVersi versi={versi} />}
      <p className="pg-jejak small muted">{jejak ? `Terakhir: ${jejak.apa} oleh ${jejak.oleh ?? "—"}, ${WAKTU.format(jejak.kapan).replace(",", "")}. ` : "Belum pernah diubah. "}</p>
    </section>
  );
}
export { cariBagian };
export type { KunciTersimpan };
