"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LEBAR_KOP_CONTOH_PX, MAKS_BYTE_KOP, MAKS_MB_KOP, TINGGI_KOP_CONTOH_PX } from "../../lib/aturanKop";
import { formatNpwp, npwpSah, type Ukk } from "../../lib/pengaturan";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { PESAN_GAGAL, tokenCsrf, usePenyimpan } from "./FormPengaturan";

const URL_UKK = "/api/v1/pengaturan/ukk";
const URL_KOP = "/api/v1/pengaturan/kop";
const MAKS_NAMA = 120;
const MAKS_ALAMAT = 200;
const KOP_LEBAR_TAMPIL = 640;
const KOP_TINGGI_TAMPIL = Math.round((KOP_LEBAR_TAMPIL * TINGGI_KOP_CONTOH_PX) / LEBAR_KOP_CONTOH_PX);
const NPWP_TIDAK_SAH = "NPWP harus 15 atau 16 angka.";
const JENIS_KOP = ["image/png", "image/jpeg"];

type Isian = Pick<Ukk, "nama" | "alamat" | "npwp" | "ttdNama" | "ttdJabatan" | "tahuNama" | "tahuJabatan">;
const isianDari = (u: Ukk): Isian => ({ nama: u.nama, alamat: u.alamat, npwp: formatNpwp(u.npwp), ttdNama: u.ttdNama, ttdJabatan: u.ttdJabatan, tahuNama: u.tahuNama, tahuJabatan: u.tahuJabatan });

/** Kop surat: pratinjau, ganti gambar (unggah sungguhan), kembali ke bawaan. */
function KopSurat({ kop, boleh }: { kop: string; boleh: boolean }) {
  const router = useRouter();
  const simpan = usePenyimpan();
  const pilih = useRef<HTMLInputElement>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function unggah(berkas: File) {
    setGalat(null);
    if (!JENIS_KOP.includes(berkas.type)) return setGalat("Pilih gambar PNG atau JPG.");
    if (berkas.size > MAKS_BYTE_KOP) return setGalat(`Gambar terlalu besar (maksimal ${MAKS_MB_KOP} MB).`);
    setSibuk(true);
    const badan = new FormData();
    badan.set("kop", berkas);
    try {
      const r = await fetch(URL_KOP, { method: "POST", headers: { "X-CSRF-Token": tokenCsrf() }, body: badan });
      if (!r.ok) setGalat((await r.json().catch(() => null))?.error?.pesan ?? PESAN_GAGAL);
      else { toast("Kop surat diganti. Tercatat di Catatan aktivitas."); router.refresh(); }
    } catch { setGalat(PESAN_GAGAL); }
    setSibuk(false);
  }

  return (
    <div className="pg-st8">
      <div className="pg-judul-kecil">Kop surat</div>
      <Image src={`${URL_KOP}?v=${kop ? kop.slice(kop.lastIndexOf("/") + 1) : "bawaan"}`} alt="Kop surat" width={KOP_LEBAR_TAMPIL} height={KOP_TINGGI_TAMPIL} className="pg-kop" unoptimized />
      {boleh && (
        <div className="pg-st8">
          <div className="row">
            <button type="button" className="btn sm" disabled={sibuk} onClick={() => pilih.current?.click()}>{sibuk ? "Mengunggah…" : "Ganti gambar kop"}</button>
            {kop && <button type="button" className="btn sm" disabled={sibuk} onClick={() => simpan(URL_UKK, { kop: "" })}>Pakai kop bawaan</button>}
            <input ref={pilih} type="file" accept={JENIS_KOP.join(",")} hidden aria-label="Berkas gambar kop" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void unggah(f); }} />
          </div>
          <p className="small muted">PNG atau JPG satu halaman A4 utuh dengan kop di bagian atas (mis. {LEBAR_KOP_CONTOH_PX} × {TINGGI_KOP_CONTOH_PX} piksel), maksimal {MAKS_MB_KOP} MB. Dipakai di surat dan laporan.</p>
          {galat && <p className="pg-galat" role="alert">{galat}</p>}
        </div>
      )}
    </div>
  );
}

/** Nama, alamat, NPWP, penanda tangan, dan kop. Surat lama tidak berubah: tiap dokumen memakai versi yang berlaku pada tanggalnya. */
export function FormUkk({ ukk, boleh }: { ukk: Ukk; boleh: boolean }) {
  const simpan = usePenyimpan();
  const awal = isianDari(ukk);
  const [f, setF] = useState(awal);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const berubah = JSON.stringify(f) !== JSON.stringify(awal);
  const isi = (kunci: keyof Isian) => ({ value: f[kunci], disabled: !boleh, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [kunci]: kunci === "npwp" ? formatNpwp(e.target.value) : e.target.value }) });

  async function kirimForm(e: React.FormEvent) {
    e.preventDefault();
    const npwp = f.npwp.replace(/\D/g, "");
    if (npwp && !npwpSah(npwp)) return setGalat(NPWP_TIDAK_SAH);
    setGalat(null);
    setSibuk(true);
    const ok = await simpan(URL_UKK, { nama: f.nama, alamat: f.alamat, npwp, ttd_nama: f.ttdNama, ttd_jabatan: f.ttdJabatan, tahu_nama: f.tahuNama, tahu_jabatan: f.tahuJabatan });
    setSibuk(false);
    if (!ok) setF(awal);
  }

  return (
    <div className="pg-st">
      <form className="pg-st" onSubmit={kirimForm}>
        <div className="pg-g2">
          <label className="pg-f">Nama UKK<input {...isi("nama")} maxLength={MAKS_NAMA} required /></label>
          <label className="pg-f">Alamat<input {...isi("alamat")} maxLength={MAKS_ALAMAT} /></label>
        </div>
        <label className="pg-f">NPWP lembaga<input {...isi("npwp")} inputMode="numeric" placeholder="15 atau 16 angka" aria-invalid={galat === NPWP_TIDAK_SAH || undefined} />
          <span className="pg-bantu">Tampil di LPJ dan sebagai pembeli di nota. {!ukk.npwp && <><b className="pg-kuning">Belum diisi.</b> Tanyakan ke bagian keuangan kampus.</>}</span></label>
        <div className="pg-g2">
          <div className="pg-f">Penanda tangan surat & laporan
            <input {...isi("ttdNama")} maxLength={MAKS_NAMA} aria-label="Nama penanda tangan surat dan laporan" placeholder="Kosong = perawat yang memeriksa" />
            <input {...isi("ttdJabatan")} maxLength={MAKS_NAMA} aria-label="Jabatan penanda tangan surat dan laporan" placeholder="Jabatan (kosong = Perawat UKK)" /></div>
          <div className="pg-f">Mengetahui (LPJ)
            <input {...isi("tahuNama")} maxLength={MAKS_NAMA} aria-label="Nama yang mengetahui LPJ" placeholder="Kosong = nama yang tercatat di sistem" />
            <input {...isi("tahuJabatan")} maxLength={MAKS_NAMA} aria-label="Jabatan yang mengetahui LPJ" placeholder="Jabatan (kosong = bawaan tiap dokumen)" /></div>
        </div>
        <p className="small muted">Surat lama tidak berubah; hanya surat baru yang memakai data ini.</p>
        {galat && <p className="pg-galat" role="alert">{galat}</p>}
        {boleh && <div><button className="btn pri sm" disabled={!berubah || sibuk}>Simpan</button></div>}
      </form>
      <KopSurat kop={ukk.kop} boleh={boleh} />
      <Toast />
    </div>
  );
}
