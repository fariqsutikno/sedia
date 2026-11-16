"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import type { HalamanAnggaran } from "../../server/uang/halaman";
import { DialogAksi, TombolDialog } from "../belanja/DialogAksi";
import { kirimKe } from "../belanja/kirim";
import { keteranganPencairan } from "../../lib/rumus/anggaran";
import { tglLengkap } from "../../lib/tanggal";

const kirimUang = (aksi: string, badan: object) => kirimKe(`/api/v1/anggaran/${aksi}`, badan);

/** Atur anggaran (anggaran.md §5.2): versi baru, yang lama tetap tersimpan; revisi wajib beralasan; PIN. */
export function AturAnggaran({ tahun, versi }: { tahun: number; versi: HalamanAnggaran["versi"] }) {
  const berlaku = versi[0];
  const [nilai, setNilai] = useState(String(berlaku?.nilai ?? ""));
  const [pembagian, setPembagian] = useState<"pola" | "rata">(berlaku?.pembagian ?? "pola");
  const [alasan, setAlasan] = useState("");
  const angka = Number.parseInt(nilai, 10) || 0;
  return (
    <TombolDialog kecil label="Atur anggaran" dialog={(tutup) => (
      <DialogAksi judul={`Anggaran obat ${tahun}`} perluPin onTutup={tutup} akibat="Ditetapkan keuangan kampus di awal tahun. Pencairan dari pusat dicatat terpisah."
        tombol={[{ label: "Simpan", nonaktif: angka <= 0, sukses: "Anggaran disimpan.", kirim: (pin) => kirimUang("atur", { nilai: angka, pembagian, alasan, pin }) }]}>
        {versi.length > 0 && (
          <details className="small"><summary>Riwayat anggaran ({versi.length})</summary>
            <ul className="ag-riwayat">{versi.map((v, i) => (
              <li key={v.nomor}><b>{v.nomor === 0 ? "Penetapan awal" : `Revisi ${v.nomor}`}</b> · {rp(v.nilai)} · {v.pembagian === "rata" ? "dibagi rata" : "ikut pola"}{i === 0 && <span className="chip c-ok"> berlaku</span>}
                <div className="muted">{tglLengkap(v.tanggal)} · {v.oleh} · {v.alasan}</div></li>
            ))}</ul>
          </details>
        )}
        <div className="field"><label htmlFor="ag-total">Total setahun (Rp)</label><input id="ag-total" type="number" min={1} value={nilai} onChange={(e) => setNilai(e.target.value)} /></div>
        {berlaku && <div className="field"><label htmlFor="ag-alasan">Alasan revisi (wajib; anggaran lama tetap tersimpan)</label>
          <input id="ag-alasan" type="text" placeholder="mis. tambahan dari yayasan untuk musim hujan" value={alasan} onChange={(e) => setAlasan(e.target.value)} /></div>}
        <div className="ag-pilih" role="radiogroup" aria-label="Dibagi per bulan">
          <label><input type="radio" name="bagi" checked={pembagian === "pola"} onChange={() => setPembagian("pola")} /> <b>Ikut pola bulan ✦</b> <span className="small muted">Musim hujan, UAS, Ramadan dapat lebih; libur lebih sedikit</span></label>
          <label><input type="radio" name="bagi" checked={pembagian === "rata"} onChange={() => setPembagian("rata")} /> <b>Rata tiap bulan</b></label>
        </div>
      </DialogAksi>
    )} />
  );
}

/** Catat pencairan dari pusat (anggaran.md §5.3). */
export function CatatPencairan({ hari, sudahAda, label = "+ Catat", kelas = "", kecil }: { hari: string; sudahAda: number; label?: string; kelas?: string; kecil?: boolean }) {
  const [tanggal, setTanggal] = useState(hari);
  const [keterangan, setKeterangan] = useState(keteranganPencairan(sudahAda));
  const [jumlah, setJumlah] = useState("");
  const angka = Number.parseInt(jumlah, 10) || 0;
  return (
    <TombolDialog kecil={kecil} kelas={kelas} label={label} dialog={(tutup) => (
      <DialogAksi judul="Catat pencairan dari pusat" perluPin={false} onTutup={tutup}
        tombol={[{ label: "Simpan", nonaktif: angka <= 0, sukses: "Pencairan tercatat.", kirim: () => kirimUang("cair", { tanggal, keterangan, jumlah: angka }) }]}>
        <div className="field"><label htmlFor="ag-tgl">Tanggal</label><input id="ag-tgl" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></div>
        <div className="field"><label htmlFor="ag-ket">Keterangan</label><input id="ag-ket" type="text" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} /></div>
        <div className="field"><label htmlFor="ag-jml">Jumlah (Rp)</label><input id="ag-jml" type="number" min={1} placeholder="contoh 1000000" value={jumlah} onChange={(e) => setJumlah(e.target.value)} /></div>
      </DialogAksi>
    )} />
  );
}

/** Dikirim lembar LPJ: tandai bulan itu sudah diserahkan. */
export const serahkanLpj = (bulan: number, tanggal: string, kepada: string) => kirimUang("lpj", { bulan, tanggal, kepada });
