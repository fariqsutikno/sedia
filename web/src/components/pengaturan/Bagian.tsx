import Image from "next/image";
import Link from "next/link";
import { cariBagian, KUNCI_TERSIMPAN, NAMA_PEMILIK, type Bagian, type KunciTersimpan } from "../../lib/pengaturan";
import { rp } from "../../lib/format";
import { tglLengkap } from "../../lib/tanggal";
import type { Jejak, VersiTampil } from "../../server/pengaturan/baca";
import { BatasTalangan } from "../belanja/AksiUang";
import { HAK } from "../../lib/pengaturan";
import { DATASET } from "../../server/ekspor/ekspor";
import type { DataPengguna } from "../../server/pengaturan/pengguna";
import type { LangkahSetup } from "../../server/pengaturan/setup";
import { DaftarPilihan, FormAntre, FormKalender, FormTarif, FormUkk, FormWakil } from "./FormPengaturan";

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
        <div key={v.nomor} className="between"><div>Berlaku mulai {tglLengkap(v.berlakuMulai)} {i === 0 && <span className="tag t-ok">berlaku</span>}<div className="small muted">{v.apa}</div></div><span className="small muted">{v.oleh ?? "—"}</span></div>
      ))}
      <div className="between"><div>Nilai awal</div><span className="small muted">—</span></div>
    </details>
  );
}

type Isi = {
  nilai: import("../../lib/pengaturan").NilaiPengaturan; kalender: { id: string; nama: string; mulai: string; selesai: string }[]; batasTalangan: number | null;
  boleh: boolean; bolehImpor: boolean; pengguna?: DataPengguna; penggunaId: string; setup?: LangkahSetup[]; eksporKesehatan: boolean; eksporRupiah: boolean;
};
/** Tanpa hak, pilihan tetap terlihat (mati) dengan yang berlaku bertanda, seperti prototipe. */
function PilihanBatasBaca({ batas }: { batas: number | null }) {
  const pilihan = [["Tidak dibatasi", batas === null], [batas === null ? "Perlu persetujuan di atas batas" : `Perlu persetujuan di atas ${rp(batas)}`, batas !== null]] as const;
  return <fieldset disabled className="pg-cara">{pilihan.map(([label, on]) => <label key={label}><input type="radio" name="batas-baca" checked={on} readOnly /> <b>{label}</b></label>)}</fieldset>;
}
function IsiBagian({ b, i }: { b: Bagian; i: Isi }) {
  const { nilai, boleh } = i;
  switch (b.id) {
    case "batas": return (
      <div><p>{i.batasTalangan === null ? "Tidak dibatasi: perawat boleh menalangi berapa pun; keuangan tetap mengganti setelah melihat nota." : `Perlu persetujuan di atas ${rp(i.batasTalangan)}: di atas batas, tombol talangan mati dan perawat minta persetujuan dulu.`}</p>
        {boleh ? <BatasTalangan batas={i.batasTalangan} /> : <PilihanBatasBaca batas={i.batasTalangan} />}</div>);
    case "wakil": return <FormWakil maks={nilai.wakil.maks} boleh={boleh} />;
    case "rujukan": return <DaftarPilihan kunci="rujukan" daftar={nilai.rujukan} boleh={boleh} label="Tambah tujuan" />;
    case "aturan": return <DaftarPilihan kunci="aturan" daftar={nilai.aturan} boleh={boleh} label="Tambah aturan pakai" />;
    case "tindakan": return (
      <div><p>{nilai.tindakan.length} tindakan berlaku. Daftar tindakan, kode ICD-9, tombol cepat, urutan, dan arsip diatur di Katalog.</p>
        <Link className="btn sm" href="/katalog?tab=tindakan">Buka Katalog › Tindakan</Link></div>);
    case "bhp": return (<><FormTarif kunci="bhp" tindakan={nilai.tindakan} nilai={nilai.bhp} boleh={boleh} />
      <p className="small muted">Kasa, kapas, plester, alkohol, strip gula darah. Tindakan baru di Katalog › Tindakan otomatis muncul di sini (Rp 0).</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></>);
    case "jasa": return (<><FormTarif kunci="jasa" tindakan={nilai.tindakan} nilai={nilai.jasa.tindakan} dasar={nilai.jasa.dasar} boleh={boleh} />
      <p className="small muted">Nilai jasa = memo di LPJ (“layanan senilai Rp X diberikan gratis”). Gaji perawat dibayar terpisah; bukan beban.</p>
      <p className="pg-biru">Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama.</p></>);
    case "antre": return <FormAntre nilai={nilai.antre} boleh={boleh} />;
    case "pengguna": return i.pengguna ? (
      <div>
        <h3>Pengguna</h3>
        {i.pengguna.pengguna.map((o) => <div key={o.id} className="between kt-rw"><span><b>{o.nama}</b>{o.id === i.penggunaId && <span className="small muted"> · Anda</span>}<div className="small muted">{o.peran}{o.aktif ? "" : " · nonaktif"}</div></span></div>)}
        <h3>Hak tiap peran</h3>
        <div className="tbl geser"><table><thead><tr><th>Hak</th>{i.pengguna.peran.map((p) => <th key={p.id}>{p.nama}</th>)}</tr></thead>
          <tbody>{HAK.map((h) => <tr key={h.judul}><td>{h.judul}</td>{i.pengguna!.peran.map((p) => <td key={p.id} aria-label={`${h.judul} · ${p.nama}`}>{h.dipegang(p.izin) ? "✓" : "—"}</td>)}</tr>)}</tbody></table></div>
        <p className="small muted">Satu hak sebaiknya dipegang satu orang, dan menyetujui sebaiknya tidak di orang yang sama dengan yang mengajukan. Mengubah hak dan mengatur ulang sandi belum bisa dari sini.</p>
      </div>) : null;
    case "setup": return i.setup ? (
      <div>
        <p><b>{i.setup.filter((l) => l.siap).length} dari {i.setup.length} siap</b> <span className="small muted">Dihitung dari data yang sudah ada. Boleh dikerjakan urutan apa saja.</span></p>
        <progress max={i.setup.length} value={i.setup.filter((l) => l.siap).length} aria-label="Kemajuan setup" className="pg-bar" />
        {i.setup.map((l) => (
          <div key={l.no} className="between kt-rw"><span><b>{l.no}. {l.judul}</b> <span className={`tag ${l.siap ? "t-ok" : "t-kuning"}`}>{l.siap ? "Siap" : "Belum"}</span><div className="small muted">{l.ket}</div></span>
            <Link className="btn sm" href={l.href}>{l.tombol}</Link></div>
        ))}
      </div>) : null;
    case "ekspor": return (
      <div>
        <p className="small muted">Berkas CSV (UTF-8) yang dibuka langsung di Excel. Setiap unduhan tercatat atas nama Anda.</p>
        {DATASET.map((d) => {
          const terkunci = (d.kesehatan && !i.eksporKesehatan) || (d.uang && !i.eksporRupiah);
          return (
            <div key={d.id} className="between kt-rw"><span><b>{d.nama}</b>{d.kesehatan && <> <span className="tag t-abu">data kesehatan</span></>}<div className="small muted">{terkunci ? (d.kesehatan ? "Hanya pemegang hak ekspor data kesehatan." : "Hanya yang boleh melihat rupiah.") : d.ket}</div></span>
              {terkunci ? <button type="button" className="btn sm" disabled>Ekspor</button> : <a className="btn sm" href={`/api/v1/ekspor/${d.id}`} download>Ekspor</a>}</div>
          );
        })}
        <div className="between kt-rw"><span><b>Catatan aktivitas</b><div className="small muted">{i.eksporKesehatan ? "Semua perubahan, siapa dan kapan." : "Rincian kesehatan disembunyikan."}</div></span><a className="btn sm" href="/api/v1/aktivitas/ekspor" download>Ekspor</a></div>
        <p className="small muted">Cadangan lengkap satu berkas, Kas, dan Biaya pelayanan belum tersedia di sini.</p>
      </div>);
    case "kalender": return <FormKalender kegiatan={i.kalender} boleh={boleh} />;
    case "ukk": return (<><FormUkk nama={nilai.ukk.nama} alamat={nilai.ukk.alamat} npwp={nilai.ukk.npwp} boleh={boleh} />
      <h3>Kop surat</h3><Image src="/kop-stdi.png" alt="Kop surat" width={KOP_LEBAR} height={KOP_TINGGI} className="pg-kop" unoptimized /></>);
    case "paket": return <Link className="btn sm" href="/katalog?tab=penyakit">Atur di Katalog › Penyakit</Link>;
    case "impor": return i.bolehImpor ? <p>Impor pasien ada di halaman <Link href="/mahasiswi">Pasien</Link> (tombol Impor). Impor stok dan katalog menyusul.</p> : <p className="pg-kunci">Impor hanya untuk pemegang hak impor.</p>;
    default: return <p className="muted">Bagian ini belum tersedia di versi ini.</p>;
  }
}

export function KartuBagian({ b, kata, i, versi, jejak, namaPemilik }: { b: Bagian; kata: string; i: Isi; versi?: VersiTampil[]; jejak?: Jejak; namaPemilik: string }) {
  const tanda = NAMA_PEMILIK[b.pemilik];
  const tersimpan = (KUNCI_TERSIMPAN as readonly string[]).includes(b.id);
  return (
    <section className="card" aria-label={b.judul}>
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
