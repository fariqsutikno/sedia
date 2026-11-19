"use client";
import { useEffect, useState } from "react";
import "../../styles/profil.css";
import { rp } from "../../lib/format";
import { edBulanTahun, NAMA_JENIS, type JenisPemasok } from "../../lib/katalog";
import { kirim } from "../mahasiswi/kirim";
import { NamaProfil } from "../shell/LaciProfil";
import type { IsiLaci, JenisLaci } from "../../server/katalog/profilLaci";
import { KontakPemasok, TagGolongan } from "./BagianProfil";

/** Bentuk kabel (snake_case) dari tipe server; hanya tipe, tanpa kode server. */
type Snake<S extends string> = S extends `${infer A}${infer B}` ? `${A extends Lowercase<A> ? A : `_${Lowercase<A>}`}${Snake<B>}` : S;
type Kabel<T> = T extends (infer U)[] ? Kabel<U>[] : T extends object ? { [K in keyof T as Snake<K & string>]: Kabel<T[K]> } : T;
type IsiKabel = Kabel<IsiLaci>;

const HTTP_TIDAK_DITEMUKAN = 404;
const PESAN_KOSONG = "Data ini tidak ditemukan atau sudah dihapus.";
const harga = (h: number | null | undefined) => (h ? rp(h) : "—");

/** Isi laci profil bersama: sama dengan profil di Katalog (mode laci), hanya baca. Memuat dari rute profil; nama di dalamnya membuka laci tingkat dua. */
export function LaciKatalog({ jenis, id }: { jenis: JenisLaci; id: string }) {
  const [isi, setIsi] = useState<IsiKabel | null>(null);
  const [galat, setGalat] = useState("");
  const [muatKe, setMuatKe] = useState(0);
  useEffect(() => {
    let batal = false;
    kirim<IsiKabel>("GET", `/api/v1/katalog/profil/${jenis}/${encodeURIComponent(id)}`).then((r) => {
      if (batal) return;
      if (r.ok) { setIsi(r.isi); setGalat(""); } else setGalat(r.status === HTTP_TIDAK_DITEMUKAN ? PESAN_KOSONG : r.pesan);
    });
    return () => { batal = true; };
  }, [jenis, id, muatKe]);

  if (galat) return <div className="lk" role="alert"><p>{galat}</p>{galat !== PESAN_KOSONG && <button type="button" className="btn" onClick={() => { setGalat(""); setMuatKe((n) => n + 1); }}>Coba lagi</button>}</div>;
  if (!isi) return <p className="muted" role="status">Memuat…</p>;
  return <div className="lk">{isi.jenis === "obat" ? <Obat o={isi} /> : isi.jenis === "penyakit" ? <Penyakit k={isi} /> : <Pemasok p={isi} />}</div>;
}

const Diarsipkan = ({ aktif }: { aktif: boolean }) => (aktif ? null : <span className="tag t-kuning">Diarsipkan</span>);

function Obat({ o }: { o: Extract<IsiKabel, { jenis: "obat" }> }) {
  return (
    <>
      <h3 className="lk-judul">{o.nama}</h3>
      <div className="chips"><TagGolongan golongan={o.golongan} />{o.isi && <span className="tag t-abu">{o.isi}</span>}<Diarsipkan aktif={o.aktif} /></div>
      {o.golongan === "keras" && <p className="note">🔒 Terkunci: belum ada pelimpahan dokter, jadi tidak bisa diberikan di Pemeriksaan dan tidak masuk saran.</p>}
      <section><h4>Stok</h4>
        <div className="tbl"><table><tbody>
          <tr><td>Stok sekarang</td><td className="r"><b>{o.stok}</b> {o.satuan}</td></tr>
          <tr><td>Rak</td><td className="r">{o.rak ?? "—"}</td></tr>
          <tr><td>Status</td><td className="r">{o.status ?? "—"}</td></tr>
          <tr><td>ED terdekat</td><td className="r">{o.ed_terdekat ? edBulanTahun(o.ed_terdekat) : "Belum ada batch"}</td></tr>
          {"harga_terakhir" in o && <tr><td>Harga terakhir</td><td className="r">{harga(o.harga_terakhir)}</td></tr>}
        </tbody></table></div></section>
      <section><h4>Tempat beli</h4>
        {o.tempat_beli.length ? <div className="tbl"><table><tbody>{o.tempat_beli.map((t) => (
          <tr key={t.pemasok_id} className={t.termurah ? "kt-murah" : ""}>
            <td><NamaProfil jenis="pemasok" id={t.pemasok_id}>{t.pemasok}</NamaProfil></td>
            <td className="r">{"harga" in t ? harga(t.harga) : "Tersembunyi"}{t.termurah && <span className="small"> · termurah</span>}</td>
          </tr>))}</tbody></table></div> : <p className="small muted">Belum pernah dibeli. Harga terisi dari nota.</p>}</section>
      <section><h4>Isi sama & pengganti</h4>
        {o.isi_sama.length + o.pengganti.length
          ? <div className="chips">{o.isi_sama.map((x) => <NamaProfil key={x.id} jenis="obat" id={x.id}>{x.nama}</NamaProfil>)}{o.pengganti.map((x) => <NamaProfil key={x.id} jenis="obat" id={x.id}>{x.nama}</NamaProfil>)}</div>
          : <p className="small muted">Belum ada.</p>}</section>
      <section><h4>Penyakit terkait</h4>
        {o.penyakit.length ? <div className="chips">{o.penyakit.map((k) => <NamaProfil key={k.kode} jenis="penyakit" id={k.kode}>{k.nama}</NamaProfil>)}</div> : <p className="small muted">Belum masuk paket penyakit mana pun.</p>}</section>
    </>
  );
}

function Penyakit({ k }: { k: Extract<IsiKabel, { jenis: "penyakit" }> }) {
  return (
    <>
      <h3 className="lk-judul">{k.nama}</h3>
      <p className="small muted">{k.kode} · {k.medis}</p>
      {!k.aktif && <div className="chips"><Diarsipkan aktif={false} /></div>}
      <section><h4>Kata keluhan pemicu</h4>
        {k.kata_pemicu.length ? <div className="chips">{k.kata_pemicu.map((x) => <span key={x} className="tag t-abu">{x}</span>)}</div> : <p className="small muted">Belum ada.</p>}</section>
      <section><h4>Paket saran obat</h4>
        {k.paket.length
          ? k.paket.map((x) => <div key={x.obat_id} className="between"><NamaProfil jenis="obat" id={x.obat_id}>{x.nama}</NamaProfil><span>{x.jumlah} {x.satuan}</span></div>)
          : <p className="note">Belum ada paket. Perawat memilih obat sendiri.</p>}</section>
    </>
  );
}

function Pemasok({ p }: { p: Extract<IsiKabel, { jenis: "pemasok" }> }) {
  const jenisNama = NAMA_JENIS[p.jenis_pemasok as JenisPemasok] ?? p.jenis_pemasok;
  return (
    <>
      <h3 className="lk-judul">{p.nama}</h3>
      <div className="chips"><span className={`tag ${p.jenis_pemasok === "pbf" ? "t-kuning" : "t-biru"}`}>{jenisNama}</span>
        {p.lama_kirim_hari !== null && <span className="tag t-abu">kirim {p.lama_kirim_hari === 0 ? "hari itu" : `±${p.lama_kirim_hari} hari`}</span>}<Diarsipkan aktif={p.aktif} /></div>
      <section><h4>Kontak & alamat</h4><KontakPemasok telepon={p.telepon} />{p.alamat ? <p>{p.alamat}</p> : <p className="small muted">Alamat belum diisi.</p>}</section>
      <section><h4>Cara beli</h4>
        <div className="tbl"><table><tbody>
          <tr><td>NPWP</td><td className="r">{p.npwp ?? "Belum diisi"}</td></tr>
          {"min_order" in p && p.min_order ? <tr><td>Minimal belanja</td><td className="r">{rp(p.min_order)}</td></tr> : null}
          {p.termin_hari ? <tr><td>Tempo</td><td className="r">{p.termin_hari} hari</td></tr> : null}
          {p.hari_kirim ? <tr><td>Hari kirim</td><td className="r">{p.hari_kirim}</td></tr> : null}
        </tbody></table></div></section>
      <section><h4>Harga per obat</h4>
        {p.obat.length ? <div className="tbl"><table><tbody>{p.obat.map((h) => (
          <tr key={h.obat_id} className={h.termurah ? "kt-murah" : ""}>
            <td><NamaProfil jenis="obat" id={h.obat_id}>{h.nama}</NamaProfil></td>
            <td className="r">{"harga" in h ? harga(h.harga) : "Tersembunyi"}{h.termurah && <span className="small"> · termurah</span>}</td>
          </tr>))}</tbody></table></div> : <p className="small muted">Belum ada harga dari tempat ini.</p>}</section>
    </>
  );
}
