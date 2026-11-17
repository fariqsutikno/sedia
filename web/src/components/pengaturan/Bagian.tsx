import Image from "next/image";
import Link from "next/link";
import { cariBagian, KUNCI_TERSIMPAN, NAMA_PEMILIK, type Bagian, type KunciTersimpan } from "../../lib/pengaturan";
import { rp } from "../../lib/format";
import { tglLengkap } from "../../lib/tanggal";
import type { Jejak, VersiTampil } from "../../server/pengaturan/baca";
import { BatasTalangan } from "../belanja/AksiUang";
import { DaftarPilihan, FormKalender, FormTarif, FormUkk, FormWakil } from "./FormPengaturan";

const KOP_LEBAR = 420;
const KOP_TINGGI = 594; // rasio kop-stdi.png 1414:2000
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
        <div key={v.nomor} className="between"><div>Berlaku mulai {tglLengkap(v.berlakuMulai)} {i === 0 && <span className="chip c-ok">berlaku</span>}<div className="small muted">{v.apa}</div></div><span className="small muted">{v.oleh ?? "—"}</span></div>
      ))}
      <div className="between"><div>Nilai awal</div><span className="small muted">—</span></div>
    </details>
  );
}

type Isi = {
  nilai: import("../../lib/pengaturan").NilaiPengaturan; kalender: { id: string; nama: string; mulai: string; selesai: string }[]; batasTalangan: number | null;
  boleh: boolean; bolehImpor: boolean;
};
function IsiBagian({ b, i }: { b: Bagian; i: Isi }) {
  const { nilai, boleh } = i;
  switch (b.id) {
    case "batas": return (
      <div><p>{i.batasTalangan === null ? "Tidak dibatasi: perawat boleh menalangi berapa pun; keuangan tetap mengganti setelah melihat nota." : `Perlu persetujuan di atas ${rp(i.batasTalangan)}: di atas batas, tombol talangan mati dan perawat minta persetujuan dulu.`}</p>
        {boleh ? <BatasTalangan batas={i.batasTalangan} /> : null}</div>);
    case "wakil": return <FormWakil maks={nilai.wakil.maks} boleh={boleh} />;
    case "rujukan": return <DaftarPilihan kunci="rujukan" daftar={nilai.rujukan} boleh={boleh} label="Tambah tujuan" />;
    case "aturan": return <DaftarPilihan kunci="aturan" daftar={nilai.aturan} boleh={boleh} label="Tambah aturan pakai" />;
    case "tindakan": return <DaftarPilihan kunci="tindakan" daftar={nilai.tindakan} boleh={boleh} label="Tambah tindakan" />;
    case "bhp": return (<><FormTarif kunci="bhp" tindakan={nilai.tindakan} nilai={nilai.bhp} boleh={boleh} />
      <p className="small muted">Kasa, kapas, plester, alkohol, strip gula darah. Tindakan baru di Pilihan tindakan otomatis muncul di sini (Rp 0).</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></>);
    case "jasa": return (<><FormTarif kunci="jasa" tindakan={nilai.tindakan} nilai={nilai.jasa.tindakan} dasar={nilai.jasa.dasar} boleh={boleh} />
      <p className="small muted">Nilai jasa = memo di LPJ (“layanan senilai Rp X diberikan gratis”). Gaji perawat dibayar terpisah; bukan beban.</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></>);
    case "kalender": return <FormKalender kegiatan={i.kalender} boleh={boleh} />;
    case "ukk": return (<><FormUkk nama={nilai.ukk.nama} alamat={nilai.ukk.alamat} npwp={nilai.ukk.npwp} boleh={boleh} />
      <h3>Kop surat</h3><Image src="/kop-stdi.png" alt="Kop surat" width={KOP_LEBAR} height={KOP_TINGGI} className="pg-kop" unoptimized /></>);
    case "paket": return <Link className="btn sm" href="/katalog?tab=penyakit">Atur di Katalog › Penyakit</Link>;
    case "impor": return i.bolehImpor ? <p>Impor mahasiswi dan pegawai ada di halaman <Link href="/mahasiswi">Mahasiswi</Link> (tombol Impor). Impor stok dan katalog menyusul.</p> : <p className="pg-kunci">Impor hanya untuk pemegang hak impor.</p>;
    default: return <p className="muted">Bagian ini belum tersedia di versi ini.</p>;
  }
}

export function KartuBagian({ b, kata, i, versi, jejak, namaPemilik }: { b: Bagian; kata: string; i: Isi; versi?: VersiTampil[]; jejak?: Jejak; namaPemilik: string }) {
  const tanda = NAMA_PEMILIK[b.pemilik];
  const tersimpan = (KUNCI_TERSIMPAN as readonly string[]).includes(b.id);
  return (
    <section className="card" aria-label={b.judul}>
      <div className="between"><div><h2><Sorot teks={b.judul} kata={kata} /></h2><p className="small muted"><Sorot teks={b.ket} kata={kata} /></p></div><span className={`chip ${tanda.kelas}`}>{tanda.tanda}</span></div>
      {!i.boleh && b.pemilik !== "peran" && b.tersedia && <p className="pg-kunci">Hanya {namaPemilik} yang bisa mengubah bagian ini.</p>}
      <IsiBagian b={b} i={i} />
      {tersimpan && versi && <RiwayatVersi versi={versi} />}
      <p className="pg-jejak small muted">{jejak ? `Terakhir: ${jejak.apa} oleh ${jejak.oleh ?? "—"}, ${WAKTU.format(jejak.kapan).replace(",", "")}. ` : "Belum pernah diubah. "}</p>
    </section>
  );
}
export { cariBagian };
export type { KunciTersimpan };
