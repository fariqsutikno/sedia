"use client";
import { useState } from "react";
import { rp, rpJt } from "../../lib/format";
import { PILIHAN_BATAS_PIMPINAN, PILIHAN_BATAS_TALANGAN } from "../../lib/rumus/anggaran";
import type { BatasUang } from "../../server/belanja/batas";
import { DialogAksi, TombolDialog } from "../belanja/DialogAksi";
import { kirimAksi } from "../belanja/kirim";

type Pilihan = { nilai: number | null; label: string };

/** Pilihan cepat dari prototipe; nilai tersimpan di luar pilihan (mis. dari Pengaturan) tetap tampil agar tidak hilang diam-diam. */
const susunPilihan = (kosong: string, daftar: readonly number[], label: (n: number) => string, sekarang: number | null): Pilihan[] =>
  [null, ...daftar, ...(sekarang !== null && !daftar.includes(sekarang) ? [sekarang] : [])].map((nilai) => ({ nilai, label: nilai === null ? kosong : label(nilai) }));

function Kelompok({ judul, ket, pilihan, nilai, onUbah, nama }: { judul: string; ket: string; pilihan: Pilihan[]; nilai: number | null; onUbah: (n: number | null) => void; nama: string }) {
  return (
    <div className="st8" role="radiogroup" aria-label={judul}>
      <b>{judul}</b>
      {pilihan.map((p) => (
        <label key={p.label} className={`opt${nilai === p.nilai ? " on" : ""}`}><input type="radio" name={nama} checked={nilai === p.nilai} onChange={() => onUbah(p.nilai)} /><span>{p.label}</span></label>
      ))}
      <span className="small muted">{ket}</span>
    </div>
  );
}

/** Dialog "Batas persetujuan" (anggaran.md §5.4): tiga batas sekaligus, satu PIN, satu catatan. */
export function BatasPersetujuan({ batas }: { batas: BatasUang }) {
  const [talangan, setTalangan] = useState(batas.talangan);
  const [pimpinan, setPimpinan] = useState(batas.pimpinan);
  const [ambang, setAmbang] = useState(String(batas.ambangSisa));
  const angkaAmbang = Math.max(0, Number.parseInt(ambang, 10) || 0);
  return (
    <TombolDialog kecil label="Ubah" dialog={(tutup) => (
      <DialogAksi kelas="ag-dialog" fokusAwal={false} judul="Batas persetujuan" perluPin onTutup={tutup}
        tombol={[{ label: "Simpan", sukses: "Batas disimpan.",
          kirim: (pin) => kirimAksi("baru", "batas", { batas: talangan, batas_pimpinan: pimpinan, ambang_sisa: angkaAmbang, pin }) }]}>
        <Kelompok nama="batas-talangan" judul="Talangan perawat tanpa persetujuan dulu" ket="Di atas batas, perawat minta persetujuan dulu sebelum membeli."
          pilihan={susunPilihan("Tidak dibatasi", PILIHAN_BATAS_TALANGAN, rp, batas.talangan)} nilai={talangan} onUbah={setTalangan} />
        <Kelompok nama="batas-pimpinan" judul="Belanja perlu persetujuan pimpinan di atas" ket="Usulan di atas nilai ini menunggu pimpinan setelah keuangan."
          pilihan={susunPilihan("Tidak ada", PILIHAN_BATAS_PIMPINAN, rpJt, batas.pimpinan)} nilai={pimpinan} onUbah={setPimpinan} />
        <div className="field"><label htmlFor="ag-ambang">Peringatan bila sisa anggaran di bawah (Rp)</label>
          <input id="ag-ambang" type="number" min={0} inputMode="numeric" value={ambang} onChange={(e) => setAmbang(e.target.value)} /></div>
      </DialogAksi>
    )} />
  );
}
