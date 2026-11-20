"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { NAMA_BULAN, type TahunAnggaran } from "../../lib/rumus/periode";
import { tglLengkap } from "../../lib/tanggal";
import { DialogAksi, TombolDialog } from "../belanja/DialogAksi";
import { kirimAksi } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { usePenyimpan } from "./FormPengaturan";

const LANGKAH_BATAS_RP = 10_000;

/** Dua kartu pilihan: tanpa batas, atau perlu persetujuan di atas nominal. Menyimpan lewat PIN (aksi tingkat 2 yang sama dengan Belanja). */
export function FormBatas({ batas, boleh }: { batas: number | null; boleh: boolean }) {
  const [dibatasi, setDibatasi] = useState(batas !== null);
  const [nilai, setNilai] = useState(batas === null ? "" : String(batas));
  const nominal = Number.parseInt(nilai, 10);
  const nominalSah = Number.isInteger(nominal) && nominal > 0;
  const baru = dibatasi ? (nominalSah ? nominal : null) : null;
  const siapSimpan = boleh && baru !== batas && (!dibatasi || nominalSah);
  return (
    <div className="pg-isi-bagian">
      <label className={`pg-opsi${dibatasi ? "" : " on"}`}>
        <input type="radio" name="batas" checked={!dibatasi} disabled={!boleh} onChange={() => setDibatasi(false)} />
        <span><b>Tidak dibatasi</b> <span className="tag t-abu">bawaan</span><br /><span className="small muted">Perawat boleh menalangi berapa pun; keuangan tetap mengganti setelah melihat nota.</span></span>
      </label>
      <label className={`pg-opsi${dibatasi ? " on" : ""}`}>
        <input type="radio" name="batas" checked={dibatasi} disabled={!boleh} onChange={() => setDibatasi(true)} />
        <span className="pg-opsi-isi"><b>Perlu persetujuan di atas</b><br /><span className="small muted">Di atas batas, tombol talangan mati dan perawat minta persetujuan dulu.</span>
          {dibatasi && (
            <span className="pg-nominal"><b>Rp</b>
              <input type="number" min={1} step={LANGKAH_BATAS_RP} inputMode="numeric" placeholder="Belum ditentukan" aria-label="Batas persetujuan (Rp)" value={nilai} disabled={!boleh} onChange={(e) => setNilai(e.target.value)} /></span>
          )}
        </span>
      </label>
      {dibatasi && !nominalSah && <p className="small pg-kuning">Nilai belum diisi. Sampai diisi dan disimpan, talangan tetap tidak dibatasi.</p>}
      {boleh && (
        <div className="row"><TombolDialog label="Simpan" kelas="pri" kecil nonaktif={!siapSimpan} dialog={(tutup) => (
          <DialogAksi judul="Simpan batas persetujuan belanja" perluPin onTutup={tutup}
            akibat={baru === null ? "Perawat boleh menalangi berapa pun; keuangan tetap mengganti setelah melihat nota." : `Talangan di atas ${rp(baru)} tidak bisa dibayar perawat sebelum disetujui. Perubahan tercatat di Riwayat versi.`}
            tombol={[{ label: "Simpan", sukses: "Tersimpan. Tercatat di Catatan aktivitas.", kirim: (pin) => kirimAksi("baru", "batas", { batas: baru, pin }) }]} />
        )} /></div>
      )}
    </div>
  );
}

/**
 * Bulan pertama tahun anggaran. Tersimpan begitu dipilih, tetapi berlaku mulai tahun anggaran berikutnya:
 * "Periode berjalan" tidak berubah sebelum itu dan baris "Mulai …" menunjukkan awal yang baru.
 */
export function FormPeriode({ bulanMulai, berjalan, berikut, bolehSekarang, boleh }: { bulanMulai: number; berjalan: TahunAnggaran; berikut: TahunAnggaran | null; bolehSekarang: boolean; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [pilih, setPilih] = useState(bulanMulai);
  const [sekarang, setSekarang] = useState(false);
  async function ubah(bulan: number) {
    setPilih(bulan);
    if (!(await simpan("/api/v1/pengaturan/periode", { bulan_mulai: bulan, sekarang: sekarang && bolehSekarang }))) setPilih(bulanMulai);
  }
  return (
    <div className="pg-isi-bagian">
      <div className="pg-dua">
        <div className="field"><label htmlFor="pg-mulai-bulan">Mulai bulan</label>
          <select id="pg-mulai-bulan" value={pilih} disabled={!boleh} onChange={(e) => ubah(Number(e.target.value))}>
            {NAMA_BULAN.map((nama, i) => <option key={nama} value={i + 1}>{nama}</option>)}</select></div>
        <div className="field"><span className="pg-label">Periode berjalan · {berjalan.nama}</span><div className="pg-kunci pg-periode">{berjalan.teks}</div>
          {berikut && <span className="small muted">Mulai {tglLengkap(berjalan.sampai)}: {berikut.teks} ({berikut.nama})</span>}</div>
      </div>
      <label className="pg-cek"><input type="checkbox" checked={sekarang && bolehSekarang} disabled={!boleh || !bolehSekarang} onChange={(e) => setSekarang(e.target.checked)} /> Berlaku mulai sekarang
        <span className="small muted">{bolehSekarang ? " (centang sebelum memilih bulan)" : " — tersedia hanya bila tahun anggaran berjalan belum berisi anggaran, nota, atau pencairan"}</span></label>
      <p className="small muted">Mengubah periode tidak memindah nota lama; berlaku mulai tahun anggaran berikutnya kecuali dicentang di atas. Tahun anggaran dinamai tahun mulainya, atau dua tahun bila melewati pergantian tahun (mis. 2026/2027).</p><Toast />
    </div>
  );
}
