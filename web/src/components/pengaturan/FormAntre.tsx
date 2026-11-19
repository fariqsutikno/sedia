"use client";
import { useState } from "react";
import { MAKS_TEKS_JALAN, type Antre } from "../../lib/pengaturan";
import { Toast } from "../belanja/Toast";
import { usePenyimpan } from "./FormPengaturan";

const MAKS_JUDUL_TV = 120;
const CARA = [
  { nilai: "masuk", judul: "Langsung masuk", bawaan: false, ket: "Perawat memindai KTM saat pasien masuk. Tidak ada nomor dipanggil." },
  { nilai: "nomor", judul: "Ambil nomor di depan", bawaan: true, ket: "Pasien memindai KTM di kios, dapat nomor A-08. Dipanggil lewat TV." },
] as const;

/** Cara antre, judul TV, apa yang tampil saat dipanggil, teks berjalan. Simpan saat tombol ditekan. */
export function FormAntre({ nilai, boleh }: { nilai: Antre; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [f, setF] = useState(nilai);
  const [sibuk, setSibuk] = useState(false);
  const berubah = JSON.stringify(f) !== JSON.stringify(nilai);
  async function kirimForm(e: React.FormEvent) {
    e.preventDefault();
    setSibuk(true);
    await simpan("/api/v1/pengaturan/antre", { cara: f.cara, judul_tv: f.judulTv, tampil: f.tampil, teks_jalan: f.teksJalan });
    setSibuk(false);
  }
  return (
    <form className="pg-st" onSubmit={kirimForm}>
      <fieldset disabled={!boleh} className="pg-st8 pg-kosong"><legend className="pg-sr">Cara antre</legend>
        {CARA.map((c) => (
          <label key={c.nilai} className={`pg-opsi${f.cara === c.nilai ? " on" : ""}`}>
            <input type="radio" name="ca" checked={f.cara === c.nilai} onChange={() => setF({ ...f, cara: c.nilai })} />
            <span><b>{c.judul}</b>{c.bawaan && <> <span className="tag t-abu">bawaan</span></>}<br /><span className="small muted">{c.ket}</span></span>
          </label>
        ))}
      </fieldset>
      <div className="pg-g2">
        <label className="pg-f">Judul di TV<input value={f.judulTv} disabled={!boleh} maxLength={MAKS_JUDUL_TV} placeholder="Kosong = nama UKK" onChange={(e) => setF({ ...f, judulTv: e.target.value })} /></label>
        <label className="pg-f">Yang tampil saat dipanggil
          <select value={f.tampil} disabled={!boleh} onChange={(e) => setF({ ...f, tampil: e.target.value as Antre["tampil"] })}><option value="nomor">Nomor saja</option><option value="inisial">Nomor + inisial</option></select></label>
      </div>
      <label className="pg-f">Teks berjalan<textarea rows={2} value={f.teksJalan} disabled={!boleh} maxLength={MAKS_TEKS_JALAN} onChange={(e) => setF({ ...f, teksJalan: e.target.value })} /></label>
      <p className="small muted">Nama lengkap dan keluhan tidak pernah tampil di TV.</p>
      {boleh && <div><button className="btn pri sm" disabled={!berubah || sibuk}>Simpan</button></div>}<Toast />
    </form>
  );
}
