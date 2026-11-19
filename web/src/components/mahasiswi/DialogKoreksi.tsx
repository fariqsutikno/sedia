"use client";
import { useState } from "react";
import { labelHasil, MAKS_TEKS_HASIL, MAKS_TEKS_OBAT, teksObat } from "../../lib/mahasiswi/riwayat";
import { kirim } from "./kirim";
import { Isian, Modal } from "./Modal";
import type { RiwayatWire } from "./tipe";

const tgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

/** Koreksi kunjungan (mahasiswi.md §5.7). Hanya catatan klinis; stok, biaya, dan surat tidak berubah (server/mahasiswi/koreksi.ts). */
export function DialogKoreksi({ nomor, r, daftarPenyakit, tutup, diubah }: { nomor: string; r: RiwayatWire; daftarPenyakit: { kode: string; nama: string }[]; tutup: () => void; diubah: (pesan: string) => void }) {
  const awal = { kode: r.kode_penyakit?.[0] ?? "", obat: r.obat_koreksi ?? teksObat(r.obat), hasil: r.hasil_koreksi ?? labelHasil(r.hasil, r.hari_surat, r.rujuk_tujuan).teks };
  const [kode, setKode] = useState(awal.kode);
  const [obat, setObat] = useState(awal.obat);
  const [hasil, setHasil] = useState(awal.hasil);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [sibuk, setSibuk] = useState(false);
  const adaUbah = kode !== awal.kode || obat.trim() !== awal.obat || hasil.trim() !== awal.hasil;
  const sebab = !alasan.trim() ? "Isi alasan koreksi dulu." : !adaUbah ? "Ubah penyakit, obat, atau hasil dulu." : "";
  const pilihan = daftarPenyakit.some((p) => p.kode === awal.kode) || !awal.kode ? daftarPenyakit : [{ kode: awal.kode, nama: r.nama_penyakit[0] ?? awal.kode }, ...daftarPenyakit];

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (sebab || sibuk) return;
    setSibuk(true);
    const j = await kirim("POST", `/api/v1/mahasiswi/${encodeURIComponent(nomor)}/kunjungan/${r.id}/koreksi`, { kode_penyakit: kode, obat, hasil, alasan });
    setSibuk(false);
    if (j.ok) { diubah("Koreksi tersimpan. Isi lama tetap tercatat."); tutup(); return; }
    setGalat(j.isian ?? { form: j.pesan });
  }
  const ubah = (f: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { f(e.target.value); setGalat({}); };

  return (
    <Modal judul={`Koreksi kunjungan ${tgl.format(new Date(r.mulai))}`} tutup={tutup} lebar={480} tanpaTutup>
      <form className="fm-edit" onSubmit={simpan} noValidate>
        <div className="ket">Isi lama tidak dihapus: tetap tampil dicoret di riwayat, dengan alasan dan nama yang mengoreksi. Yang berubah hanya catatan di riwayat ini; stok obat, biaya, dan surat tidak ikut berubah.</div>
        <Isian label="Penyakit" untuk="kk-penyakit" galat={galat.kodePenyakit}>
          <select id="kk-penyakit" value={kode} onChange={ubah(setKode)}>{pilihan.map((p) => <option key={p.kode} value={p.kode}>{p.nama} ({p.kode})</option>)}</select>
        </Isian>
        <Isian label="Obat yang diberikan" untuk="kk-obat" galat={galat.obat}><input id="kk-obat" value={obat} maxLength={MAKS_TEKS_OBAT} onChange={ubah(setObat)} /></Isian>
        <Isian label="Hasil" untuk="kk-hasil" galat={galat.hasil}><input id="kk-hasil" value={hasil} maxLength={MAKS_TEKS_HASIL} onChange={ubah(setHasil)} /></Isian>
        <Isian label="Alasan koreksi (wajib)" untuk="kk-alasan" galat={galat.alasan}>
          <textarea id="kk-alasan" value={alasan} placeholder="mis. salah pilih kode penyakit" onChange={ubah(setAlasan)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        </Isian>
        {galat.form && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat.form}</span>}
        {sebab && <div className="small muted" id="kk-sebab">{sebab}</div>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={tutup}>Batal</button>
          <button type="submit" className="btn pri" disabled={!!sebab || sibuk} aria-describedby={sebab ? "kk-sebab" : undefined}>Simpan koreksi</button>
        </div>
      </form>
    </Modal>
  );
}
