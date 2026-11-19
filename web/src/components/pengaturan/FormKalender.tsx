"use client";
import { useState } from "react";
import type { PengaturanHijriah } from "../../lib/pengaturan";
import { GESER_HIJRIAH, teksHijriah, type GeserHijriah } from "../../lib/rumus/hijriah";
import { tglLengkap } from "../../lib/tanggal";
import { Toast } from "../belanja/Toast";
import { usePenyimpan } from "./FormPengaturan";

export type Kegiatan = { id: string; nama: string; mulai: string; selesai: string };
type Isian = { nama: string; mulai: string; selesai: string };

const MAKS_NAMA_KEGIATAN = 120;
const URL_KALENDER = "/api/v1/pengaturan/kalender";
const PILIHAN_GESER: Record<GeserHijriah, string> = { [-1]: "Mundur 1 hari", 0: "Sesuai hitungan", 1: "Maju 1 hari" };
const KOSONG: Isian = { nama: "", mulai: "", selesai: "" };

/** Pesan bila isian belum bisa dikirim; sama dengan pemeriksaan server. */
function galatIsian(i: Isian): string | null {
  if (!i.nama.trim() || !i.mulai || !i.selesai) return "Isi nama, tanggal mulai, dan selesai.";
  return i.selesai < i.mulai ? "Tanggal selesai sebelum mulai." : null;
}

/** Tabel kegiatan; tiap baris bisa diubah di tempat (bila boleh). */
function TabelKegiatan({ daftar, boleh, kosong, ubah, hapus }: {
  daftar: Kegiatan[]; boleh: boolean; kosong: string; ubah: (id: string, i: Isian) => Promise<boolean>; hapus: (k: Kegiatan) => void;
}) {
  const [sunting, setSunting] = useState<string | null>(null);
  const [isi, setIsi] = useState<Isian>(KOSONG);
  const [galat, setGalat] = useState<string | null>(null);
  const mulaiSunting = (k: Kegiatan) => { setSunting(k.id); setIsi({ nama: k.nama, mulai: k.mulai, selesai: k.selesai }); setGalat(null); };
  async function simpanSunting(id: string) {
    const g = galatIsian(isi);
    setGalat(g);
    if (!g && (await ubah(id, isi))) setSunting(null);
  }
  return (
    <div className="tbl"><table className="rtable"><thead><tr><th>Kegiatan</th><th>Mulai</th><th>Selesai</th><th /></tr></thead>
      <tbody>
        {daftar.map((k) => sunting === k.id ? (
          <tr key={k.id}>
            <td data-label="Kegiatan"><input value={isi.nama} maxLength={MAKS_NAMA_KEGIATAN} aria-label={`Kegiatan ${k.nama}`} onChange={(e) => setIsi({ ...isi, nama: e.target.value })} /></td>
            <td data-label="Mulai"><input type="date" value={isi.mulai} aria-label={`Mulai ${k.nama}`} onChange={(e) => setIsi({ ...isi, mulai: e.target.value })} /></td>
            <td data-label="Selesai"><input type="date" value={isi.selesai} aria-label={`Selesai ${k.nama}`} onChange={(e) => setIsi({ ...isi, selesai: e.target.value })} /></td>
            <td className="r pg-aksi-baris"><button type="button" className="btn pri sm" onClick={() => simpanSunting(k.id)}>Simpan</button> <button type="button" className="btn sm" onClick={() => setSunting(null)}>Batal</button>
              {galat && <p className="pg-galat" role="alert">{galat}</p>}</td>
          </tr>
        ) : (
          <tr key={k.id}><td data-label="Kegiatan"><b>{k.nama}</b></td><td data-label="Mulai">{tglLengkap(k.mulai)}</td><td data-label="Selesai">{tglLengkap(k.selesai)}</td>
            <td className="r pg-aksi-baris">{boleh && <><button type="button" className="btn sm" aria-label={`Ubah ${k.nama}`} onClick={() => mulaiSunting(k)}>Ubah</button> <button type="button" className="btn sm" aria-label={`Hapus ${k.nama}`} onClick={() => hapus(k)}>Hapus</button></>}</td></tr>
        ))}
        {!daftar.length && <tr><td colSpan={4} className="muted">{kosong}</td></tr>}
      </tbody></table></div>
  );
}

/** Kalender akademik (tambah, ubah, hapus kegiatan) dan pengaturan tanggal Hijriah. Yang sudah lewat tetap tersimpan, dilipat di bawah. */
export function FormKalender({ kegiatan, hari, hijri, boleh }: { kegiatan: Kegiatan[]; hari: string; hijri: PengaturanHijriah; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [baru, setBaru] = useState<Isian>(KOSONG);
  const [galat, setGalat] = useState<string | null>(null);
  const [h, setH] = useState(hijri);
  const [menyimpanHijri, setMenyimpanHijri] = useState(false);
  const berlaku = kegiatan.filter((k) => k.selesai >= hari);
  const lewat = kegiatan.filter((k) => k.selesai < hari);

  const ubahKegiatan = (id: string, isi: Isian) => simpan(`${URL_KALENDER}/ubah`, { id, ...isi });
  const hapusKegiatan = (k: Kegiatan) => { void simpan(`${URL_KALENDER}/hapus`, { id: k.id }); };
  async function tambah() {
    const g = galatIsian(baru);
    setGalat(g);
    if (!g && (await simpan(`${URL_KALENDER}/tambah`, baru))) setBaru(KOSONG);
  }
  async function simpanHijri(depan: PengaturanHijriah) {
    const sebelum = h;
    setH(depan);
    setMenyimpanHijri(true); // satu simpanan dalam satu waktu: dua yang bersamaan bisa berebut membuat baris pertama
    if (!(await simpan(URL_KALENDER, { tampil: depan.tampil, geser: depan.geser }))) setH(sebelum);
    setMenyimpanHijri(false);
  }

  return (
    <div className="pg-st">
      <TabelKegiatan daftar={berlaku} boleh={boleh} kosong="Belum ada kegiatan yang berlaku atau akan datang." ubah={ubahKegiatan} hapus={hapusKegiatan} />
      {boleh && (
        <div className="pg-st8">
          <div className="pg-g2">
            <label className="pg-f">Kegiatan<input value={baru.nama} maxLength={MAKS_NAMA_KEGIATAN} placeholder="Kegiatan (mis. Ramadan)" onChange={(e) => setBaru({ ...baru, nama: e.target.value })} /></label>
            <div className="pg-tanggal">
              <label className="pg-f">Mulai<input type="date" value={baru.mulai} onChange={(e) => setBaru({ ...baru, mulai: e.target.value })} /></label>
              <label className="pg-f">Selesai<input type="date" value={baru.selesai} min={baru.mulai || undefined} onChange={(e) => setBaru({ ...baru, selesai: e.target.value })} /></label>
              <button type="button" className="btn pri" onClick={tambah}>Tambah</button>
            </div>
          </div>
          {galat && <p className="pg-galat" role="alert">{galat}</p>}
        </div>
      )}
      {lewat.length > 0 && (
        <details className="pg-lewat"><summary>Sudah lewat ({lewat.length})</summary>
          <TabelKegiatan daftar={lewat} boleh={boleh} kosong="" ubah={ubahKegiatan} hapus={hapusKegiatan} /></details>
      )}
      <fieldset disabled={!boleh || menyimpanHijri} className="pg-g2 pg-kosong">
        <label className={`pg-opsi${h.tampil ? " on" : ""}`}>
          <input type="checkbox" checked={h.tampil} onChange={(e) => simpanHijri({ ...h, tampil: e.target.checked })} />
          <span><b>Tampilkan tanggal Hijriah</b><br /><span className="small muted">Di surat dan laporan, mis. {teksHijriah(hari, h.geser)}.</span></span>
        </label>
        <label className="pg-f">Penyesuaian Hijriah
          <select value={h.geser} onChange={(e) => simpanHijri({ ...h, geser: Number(e.target.value) as GeserHijriah })}>
            {GESER_HIJRIAH.map((g) => <option key={g} value={g}>{PILIHAN_GESER[g]}</option>)}</select>
          <span className="pg-bantu">Ikuti ketetapan awal bulan yang dipakai kampus.</span></label>
      </fieldset>
      <Toast />
    </div>
  );
}
