"use client";
import { formatNpwp } from "../../lib/pengaturan";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angkaHp, formatHp, GOLONGAN_OBAT, JENIS_PEMASOK, NAMA_GOLONGAN, NAMA_JENIS, SATUAN_UMUM } from "../../lib/katalog";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
const PESAN_GAGAL = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";
const TOAST_SIMPAN = "Tersimpan & dicatat.";

async function kirim(jenis: string, aksi: string, badan: object): Promise<string | null> {
  try {
    const r = await fetch(`/api/v1/katalog/${jenis}/${aksi}`, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    const isi = await r.json().catch(() => null);
    if (!r.ok) { toast(isi?.error?.pesan ?? PESAN_GAGAL); return null; }
    return isi.id as string;
  } catch { toast(PESAN_GAGAL); return null; }
}
function useSimpan(jenis: "obat" | "pemasok" | "penyakit", tab: string) {
  const router = useRouter();
  /** `keProfil`: pindah ke profil item baru; penyakit dibuka menurut kodenya, yang lain menurut id. */
  return async (aksi: string, badan: object, keProfil: boolean | string = false) => {
    const id = await kirim(jenis, aksi, badan);
    if (!id) return false;
    toast(TOAST_SIMPAN);
    if (keProfil) router.push(`/katalog?tab=${tab}&pilih=${typeof keProfil === "string" ? keProfil : id}`); else router.refresh();
    return true;
  };
}

type Awal = { id?: string; nama: string; zat: string; kekuatan: string; bentuk: string; satuan: string; golongan: string };
/** Data obat: nama, isi zat (zat aktif, kekuatan, bentuk), satuan, golongan. Mengubah golongan langsung memengaruhi aturan Pemeriksaan. */
export function FormObat({ awal, baru }: { awal: Awal; baru?: boolean }) {
  const simpan = useSimpan("obat", "obat");
  const [f, setF] = useState(awal);
  const ubah = (k: keyof Awal, v: string) => setF({ ...f, [k]: v });
  return (
    <form className="kt-form" onSubmit={(e) => { e.preventDefault(); void simpan(baru ? "tambah" : "ubah", { id: f.id, nama: f.nama, zat_aktif: f.zat, kekuatan: f.kekuatan, bentuk: f.bentuk, satuan: f.satuan, golongan: f.golongan }, !!baru); }}>
      <div className="field"><label htmlFor="kt-nama">Nama</label><input id="kt-nama" value={f.nama} onChange={(e) => ubah("nama", e.target.value)} placeholder="mis. Parasetamol 500 mg" required />
        <p className="small muted">Tulis seperti di kemasan, dengan kekuatan. Nama dagang boleh.</p></div>
      <div className="kt-dua"><div className="field"><label htmlFor="kt-zat">Zat aktif</label><input id="kt-zat" value={f.zat} onChange={(e) => ubah("zat", e.target.value)} placeholder="mis. Setirizin" /></div>
        <div className="field"><label htmlFor="kt-kuat">Kekuatan</label><input id="kt-kuat" value={f.kekuatan} onChange={(e) => ubah("kekuatan", e.target.value)} placeholder="mis. 10 mg" /></div></div>
      <p className="small muted">Isi zat sama = obat bisa saling ganti.</p>
      <div className="kt-dua"><div className="field"><label htmlFor="kt-bentuk">Bentuk</label><input id="kt-bentuk" value={f.bentuk} onChange={(e) => ubah("bentuk", e.target.value)} placeholder="mis. tablet" /></div>
        <div className="field"><label htmlFor="kt-satuan">Satuan</label><input id="kt-satuan" list="kt-satuan-daftar" value={f.satuan} onChange={(e) => ubah("satuan", e.target.value)} required />
          <datalist id="kt-satuan-daftar">{SATUAN_UMUM.map((s) => <option key={s} value={s} />)}</datalist></div></div>
      <div className="field"><label htmlFor="kt-gol">Golongan</label>
        <select id="kt-gol" value={f.golongan} onChange={(e) => ubah("golongan", e.target.value)}>{GOLONGAN_OBAT.map((g) => <option key={g} value={g}>{NAMA_GOLONGAN[g]}</option>)}</select>
        <p className="small muted">Lihat lingkaran di kemasan: hijau = bebas, biru = bebas terbatas, merah huruf K = keras. Obat keras tidak bisa diberikan di Pemeriksaan.</p></div>
      <button className="btn pri sm">{baru ? "Tambah obat" : "Simpan"}</button><Toast />
    </form>
  );
}

type AwalPemasok = { id?: string; nama: string; jenis: string; telepon: string; alamat: string; minOrder: string; lamaKirim: string; npwp: string };
export function FormPemasok({ awal, baru }: { awal: AwalPemasok; baru?: boolean }) {
  const simpan = useSimpan("pemasok", "pemasok");
  const [f, setF] = useState({ ...awal, telepon: formatHp(awal.telepon), npwp: formatNpwp(awal.npwp) });
  const ubah = (k: keyof AwalPemasok, v: string) => setF({ ...f, [k]: v });
  const angka = (v: string) => (v.trim() === "" ? undefined : Number(v));
  return (
    <form className="kt-form" onSubmit={(e) => { e.preventDefault(); void simpan(baru ? "tambah" : "ubah", { id: f.id, nama: f.nama, jenis: f.jenis, telepon: angkaHp(f.telepon), alamat: f.alamat, min_order: angka(f.minOrder), lama_kirim: angka(f.lamaKirim), npwp: f.npwp.replace(/\D/g, "") }, !!baru); }}>
      <div className="field"><label htmlFor="kt-pnama">Nama</label><input id="kt-pnama" value={f.nama} onChange={(e) => ubah("nama", e.target.value)} placeholder="mis. Apotek Sejahtera" required /></div>
      <div className="field"><label htmlFor="kt-jenis">Jenis</label>
        <select id="kt-jenis" value={f.jenis} onChange={(e) => ubah("jenis", e.target.value)}>{JENIS_PEMASOK.map((j) => <option key={j} value={j}>{NAMA_JENIS[j]}</option>)}</select>
        <p className="small muted">PBF = pedagang besar farmasi; biasanya perlu surat pesanan.</p></div>
      <div className="field"><label htmlFor="kt-hp">No. HP / WhatsApp</label><input id="kt-hp" inputMode="tel" value={f.telepon} onChange={(e) => ubah("telepon", formatHp(angkaHp(e.target.value)))} placeholder="0812-3456-7890" /></div>
      <div className="field"><label htmlFor="kt-alamat">Alamat</label><input id="kt-alamat" value={f.alamat} onChange={(e) => ubah("alamat", e.target.value)} placeholder="Jalan, nomor, kecamatan" /></div>
      <div className="kt-dua"><div className="field"><label htmlFor="kt-min">Minimal belanja (Rp)</label><input id="kt-min" type="number" min={0} step={10000} value={f.minOrder} onChange={(e) => ubah("minOrder", e.target.value)} /></div>
        <div className="field"><label htmlFor="kt-kirim">Lama kirim (hari)</label><input id="kt-kirim" type="number" min={0} value={f.lamaKirim} onChange={(e) => ubah("lamaKirim", e.target.value)} /></div></div>
      <div className="field"><label htmlFor="kt-npwp">NPWP tempat beli (opsional)</label><input id="kt-npwp" inputMode="numeric" value={f.npwp} onChange={(e) => ubah("npwp", formatNpwp(e.target.value))} placeholder="15 atau 16 angka" />
        <p className="small muted">Tercetak di kartu nota saat barang diterima. Boleh dikosongkan.</p></div>
      <button className="btn pri sm">{baru ? "Tambah tempat beli" : "Simpan"}</button><Toast />
    </form>
  );
}

export function TombolArsip({ jenis, id, aktif }: { jenis: "obat" | "pemasok" | "penyakit"; id: string; aktif: boolean }) {
  const simpan = useSimpan(jenis, jenis);
  return (
    <div className="kt-arsip"><button type="button" className="btn sm" onClick={() => simpan(aktif ? "arsip" : "pulihkan", { id })}>{aktif ? "Arsipkan" : "Pulihkan dari arsip"}</button>
      <p className="small muted">Tidak dihapus supaya riwayat kunjungan & belanja lama tetap terbaca.</p><Toast /></div>
  );
}

export type ObatPaket = { id: string; nama: string; satuan: string };
type AwalPenyakit = { id?: string; kode: string; nama: string; medis: string; pemicu: string; paket: { obatId: string; jumlah: number }[] };
const JUMLAH_BAWAAN_PAKET = 6;
/** Nama, kata keluhan pemicu, dan paket saran obat. Obat keras tidak ada di pilihan (aturan tetap). Kode tidak bisa diubah sesudah dibuat. */
export function FormPenyakit({ awal, baru, obat }: { awal: AwalPenyakit; baru?: boolean; obat: ObatPaket[] }) {
  const simpan = useSimpan("penyakit", "penyakit");
  const [f, setF] = useState(awal);
  const nama = (id: string) => obat.find((o) => o.id === id);
  const ubahJumlah = (id: string, n: number) => setF({ ...f, paket: f.paket.map((p) => (p.obatId === id ? { ...p, jumlah: Math.max(1, Math.floor(n) || 1) } : p)) });
  const sisa = obat.filter((o) => !f.paket.some((p) => p.obatId === o.id));
  return (
    <form className="kt-form" onSubmit={(e) => { e.preventDefault(); void simpan(baru ? "tambah" : "ubah", { id: f.id, kode: f.kode, nama: f.nama, medis: f.medis, pemicu: f.pemicu, paket: f.paket.map((p) => ({ obat_id: p.obatId, jumlah: p.jumlah })) }, baru ? f.kode.trim().toUpperCase() : false); }}>
      {baru && <div className="field"><label htmlFor="kt-kode">Kode ICD-10</label><input id="kt-kode" value={f.kode} onChange={(e) => setF({ ...f, kode: e.target.value.toUpperCase() })} placeholder="mis. J06.9" required pattern="[A-Za-z]\d{2}(\.\d{1,2})?" autoComplete="off" />
        <p className="small muted">Satu huruf, dua angka, boleh titik dan 1–2 angka. Ragu? Pakai R69 Belum pasti. Kode tidak bisa diubah sesudah dibuat.</p></div>}
      <div className="kt-dua"><div className="field"><label htmlFor="kt-pnm">Nama di UKK</label><input id="kt-pnm" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="mis. Batuk pilek" required /></div>
        <div className="field"><label htmlFor="kt-pmd">Nama medis</label><input id="kt-pmd" value={f.medis} onChange={(e) => setF({ ...f, medis: e.target.value })} placeholder="mis. ISPA" required /></div></div>
      <div className="field"><label htmlFor="kt-pmc">✦ Kata keluhan pemicu</label><input id="kt-pmc" value={f.pemicu} onChange={(e) => setF({ ...f, pemicu: e.target.value })} placeholder="mis. batuk pilek meler" />
        <p className="small muted">Kata yang biasa diucapkan pasien, dipisah spasi. Kalau keluhan memuat kata ini, penyakit ini disarankan paling depan di Pemeriksaan. Hindari kata umum seperti “sakit”.</p></div>
      <div className="field"><b>Paket saran obat</b><p className="small muted">Muncul sebagai saran SEDIA ✦ di Pemeriksaan. Diatur di sini saja.</p>
        {f.paket.length ? f.paket.map((p) => (
          <div key={p.obatId} className="between kt-paket"><span>{nama(p.obatId)?.nama ?? "Obat"}</span>
            <span className="row"><input type="number" min={1} value={p.jumlah} aria-label={`Jumlah ${nama(p.obatId)?.nama ?? ""}`} onChange={(e) => ubahJumlah(p.obatId, Number(e.target.value))} /><span className="small muted">{nama(p.obatId)?.satuan}</span>
              <button type="button" className="btn sm" aria-label={`Hapus ${nama(p.obatId)?.nama ?? "obat"}`} onClick={() => setF({ ...f, paket: f.paket.filter((x) => x.obatId !== p.obatId) })}>Hapus</button></span></div>
        )) : <p className="small muted">Belum ada paket. Perawat memilih obat sendiri.</p>}
        <select aria-label="Tambah obat ke paket" value="" onChange={(e) => { if (e.target.value) setF({ ...f, paket: [...f.paket, { obatId: e.target.value, jumlah: JUMLAH_BAWAAN_PAKET }] }); }}>
          <option value="">+ Tambah obat…</option>{sisa.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select>
        <p className="small muted">Obat keras tidak bisa masuk paket saran.</p></div>
      <button className="btn pri sm">{baru ? "Tambah penyakit" : "Simpan"}</button><Toast />
    </form>
  );
}
