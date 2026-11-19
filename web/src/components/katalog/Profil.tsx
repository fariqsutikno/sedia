import { formatNpwp } from "../../lib/pengaturan";
import Link from "next/link";
import { rp } from "../../lib/format";
import { edBulanTahun, formatHp, NAMA_GOLONGAN, NAMA_JENIS, tautanWa, type GolonganObat, type JenisPemasok } from "../../lib/katalog";
import { hariCukupTeks } from "../../lib/rumus/beranda";
import { tglLengkap } from "../../lib/tanggal";
import type { KartuPenyakit, Perubahan, ProfilObat, ProfilPemasok } from "../../server/katalog/baca";
import { FormObat, FormPemasok, FormPenyakit, TombolArsip, type ObatPaket } from "./FormKatalog";

const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const TAG_GOLONGAN: Record<GolonganObat, string> = { bebas: "t-ok", bebas_terbatas: "t-biru", keras: "t-merah" };

function Riwayat({ daftar }: { daftar: Perubahan[] }) {
  return (
    <section><h3>Riwayat perubahan</h3>
      {daftar.length ? daftar.map((r, i) => <div key={i} className="kt-rw"><b>{WAKTU.format(r.waktu).replace(",", "")} · {r.oleh ?? "—"}</b><div className="small muted">{r.apa}</div></div>)
        : <p className="small muted">Belum ada perubahan sejak dibuat.</p>}
    </section>
  );
}

export function ProfilObatView({ p, boleh }: { p: ProfilObat; boleh: boolean }) {
  const o = p.obat;
  const termurah = Math.min(...p.harga.map((h) => h.harga ?? Infinity));
  return (
    <section className="card" aria-label={`Profil ${o.nama}`}>
      <h2>{o.nama}</h2>
      <div className="chips"><span className={`tag ${TAG_GOLONGAN[o.golonganObat]}`}>{o.golonganObat === "keras" ? "🔒 " : ""}{NAMA_GOLONGAN[o.golonganObat]}</span>{p.isi && <span className="tag t-abu">{p.isi}</span>}{!o.aktif && <span className="tag t-kuning">Diarsipkan</span>}</div>
      {o.golonganObat === "keras" && <p className="note">🔒 Terkunci: belum ada pelimpahan dokter, jadi tidak bisa diberikan di Pemeriksaan dan tidak masuk saran.</p>}
      <section><h3>Data obat</h3>
        <div className="tbl"><table><tbody><tr><td>Isi zat</td><td>{p.isi || "—"}</td></tr><tr><td>Satuan</td><td>{o.satuanJual}</td></tr><tr><td>Golongan</td><td>{NAMA_GOLONGAN[o.golonganObat]}</td></tr></tbody></table></div>
        {boleh && <details><summary>Ubah data obat</summary><FormObat awal={{ id: o.id, nama: o.nama, zat: o.zatAktif ?? "", kekuatan: o.kekuatan ?? "", bentuk: o.bentuk ?? "", satuan: o.satuanJual, golongan: o.golonganObat }} /></details>}</section>
      <section><h3>Penyakit terkait</h3><p className="small muted">Penyakit yang paket sarannya memuat obat ini.</p>
        {p.penyakit.length ? <div className="chips">{p.penyakit.map((k) => <Link key={k.kode} className="tag t-biru" href={`/katalog?tab=penyakit&pilih=${k.kode}`}>{k.nama} · {k.kode}</Link>)}</div> : <p className="small muted">Belum masuk paket penyakit mana pun.</p>}</section>
      <section><h3>Isi sama & pengganti</h3>
        {p.isiSama.length + p.pengganti.length ? <div className="chips">{p.isiSama.map((x) => <Link key={x.id} className="tag t-ok" href={`/katalog?tab=obat&pilih=${x.id}`}>{x.nama} · isi sama</Link>)}{p.pengganti.map((x) => <Link key={x.id} className="tag t-biru" href={`/katalog?tab=obat&pilih=${x.id}`}>{x.nama} · pengganti</Link>)}</div> : <p className="small muted">Belum ada.</p>}</section>
      <section><h3>Stok & harga</h3>
        <p>Stok sekarang <b>{p.stok?.stok ?? 0}</b> {o.satuanJual}{p.stok && p.stok.harian > 0 ? ` · ${hariCukupTeks(p.stok.hariCukup)}` : ""}</p>
        {p.stok?.batches.length ? <div>{p.stok.batches.map((b) => <div key={b.id} className="small">ED {edBulanTahun(b.ed)} · {b.jumlah}</div>)}</div> : <p className="small muted">Belum ada batch.</p>}
        <Link className="btn sm" href="/stok">Buka di Stok →</Link><p className="small muted">Stok berubah lewat Belanja (barang diterima) dan Opname, bukan di sini.</p></section>
      <section><h3>Harga per tempat beli</h3>
        {p.harga.length ? <div className="tbl"><table><tbody>{p.harga.map((h) => <tr key={h.pemasokId} className={h.harga === termurah ? "kt-murah" : ""}><td>{h.pemasok}</td><td className="r">{h.harga ? rp(h.harga) : "—"}</td></tr>)}</tbody></table></div> : <p className="small muted">Belum pernah dibeli. Isi harga dari nota atau tanya apotek.</p>}</section>
      <Riwayat daftar={p.riwayat} />
      {boleh && <TombolArsip jenis="obat" id={o.id} aktif={o.aktif} />}
    </section>
  );
}

export function ProfilPemasokView({ p, boleh }: { p: ProfilPemasok; boleh: boolean }) {
  const s = p.pemasok;
  const hp = s.teleponWa ?? "";
  return (
    <section className="card" aria-label={`Profil ${s.nama}`}>
      <h2>{s.nama}</h2>
      <div className="chips"><span className={`tag ${s.jenis === "pbf" ? "t-kuning" : "t-biru"}`}>{NAMA_JENIS[s.jenis as JenisPemasok]}</span>{s.lamaKirimHari !== null && <span className="tag t-abu">kirim {s.lamaKirimHari === 0 ? "hari itu" : `±${s.lamaKirimHari} hari`}</span>}{!s.aktif && <span className="tag t-kuning">Diarsipkan</span>}</div>
      <section><h3>Kontak & alamat</h3>
        {hp ? <div className="row"><a className="btn sm" href={`tel:${hp}`}>{formatHp(hp)}</a><a className="btn sm" href={tautanWa(hp)} target="_blank" rel="noopener noreferrer">WhatsApp</a></div> : <p className="small muted">No. HP belum diisi.</p>}
        {s.alamat && <p>{s.alamat}</p>}</section>
      <section><h3>Cara beli</h3>
        <div className="tbl"><table><tbody>{s.minOrder ? <tr><td>Minimal belanja</td><td>{rp(s.minOrder)}</td></tr> : null}{s.npwp ? <tr><td>NPWP</td><td>{formatNpwp(s.npwp)}</td></tr> : null}{s.lamaKirimHari !== null && <tr><td>Barang sampai di UKK</td><td>±{s.lamaKirimHari} hari sesudah keuangan menyetujui belanja (dipakai SEDIA menghitung kapan harus memesan)</td></tr>}
          {s.terminHari ? <tr><td>Tempo</td><td>{s.terminHari} hari</td></tr> : null}{s.hariKirim ? <tr><td>Hari kirim</td><td>{s.hariKirim}</td></tr> : null}</tbody></table></div>
        {boleh && <details><summary>Ubah data tempat beli</summary><FormPemasok awal={{ id: s.id, nama: s.nama, jenis: s.jenis, telepon: hp, alamat: s.alamat ?? "", minOrder: s.minOrder?.toString() ?? "", lamaKirim: s.lamaKirimHari?.toString() ?? "", npwp: s.npwp ?? "" }} /></details>}</section>
      <section><h3>Harga per obat</h3>
        {p.obat.length ? <div className="tbl"><table><tbody>{p.obat.map((h) => <tr key={h.obatId} className={h.termurah ? "kt-murah" : ""}><td><Link href={`/katalog?tab=obat&pilih=${h.obatId}`}>{h.nama}</Link></td><td className="r">{h.harga ? rp(h.harga) : "—"}{h.termurah && <span className="small"> · termurah</span>}</td></tr>)}</tbody></table></div> : <p className="small muted">Belum ada harga dari tempat ini.</p>}</section>
      <section><h3>Riwayat belanja</h3>
        {p.belanja.length ? p.belanja.map((b) => <Link key={b.berkasId} href="/belanja" className="between kt-rw"><span><b>{tglLengkap(b.tanggal)}</b> <span className="small muted">{b.no}</span></span><span>{rp(b.total)}</span></Link>) : <p className="small muted">Belum pernah belanja di sini.</p>}
        <Link className="btn sm" href="/belanja">Semua di Belanja →</Link></section>
      <Riwayat daftar={p.riwayat} />
      {boleh && <TombolArsip jenis="pemasok" id={s.id} aktif={s.aktif} />}
    </section>
  );
}

export function ProfilPenyakitView({ k, boleh, obat, riwayat }: { k: KartuPenyakit; boleh: boolean; obat: ObatPaket[]; riwayat: Perubahan[] }) {
  const kata = k.pemicu.split(" ").filter(Boolean);
  return (
    <section className="card" aria-label={`Profil ${k.nama}`}>
      <h2>{k.nama}</h2><p className="small muted">{k.kode} · {k.medis}</p>
      {!k.aktif && <div className="chips"><span className="tag t-kuning">Diarsipkan</span></div>}
      <section><h3>✦ SEDIA Kata keluhan pemicu</h3><p className="small muted">Kalau keluhan memuat kata ini, penyakit ini disarankan paling depan di Pemeriksaan.</p>
        {kata.length ? <div className="chips">{kata.map((x) => <span key={x} className="tag t-abu">{x}</span>)}</div> : <p className="small muted">Belum ada.</p>}</section>
      <section><h3>Paket saran obat</h3><p className="small muted">Muncul sebagai saran SEDIA ✦ di Pemeriksaan. Diatur di sini saja.</p>
        {k.paket.length ? k.paket.map((x) => <div key={x.obatId} className="between"><Link href={`/katalog?tab=obat&pilih=${x.obatId}`}>{x.nama}</Link><span>{x.jumlah} {x.satuan}{x.golongan === "keras" ? " 🔒 tidak disarankan" : ""}</span></div>) : <p className="note">Belum ada paket. Perawat memilih obat sendiri.</p>}</section>
      <section><h3>Kunjungan</h3><div className="chips"><span className="tag t-biru">±{k.perBulan} kunjungan/bulan</span></div></section>
      {boleh && k.aktif && <details><summary>Ubah penyakit</summary><FormPenyakit obat={obat} awal={{ id: k.id, kode: k.kode, nama: k.nama, medis: k.medis, pemicu: k.pemicu, paket: k.paket.map((x) => ({ obatId: x.obatId, jumlah: x.jumlah })) }} /></details>}
      <Riwayat daftar={riwayat} />
      {boleh && <TombolArsip jenis="penyakit" id={k.id} aktif={k.aktif} />}
    </section>
  );
}
