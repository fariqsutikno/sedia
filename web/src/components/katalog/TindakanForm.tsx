"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { rp } from "../../lib/format";
import { BOLEH_OLEH, FORMAT_ICD9, KATEGORI_TINDAKAN, MAKS_NAMA_TINDAKAN, NAMA_BOLEH_OLEH, type TindakanKlinik } from "../../lib/tindakan";
import { PESAN_GAGAL, toast, tokenCsrf } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

const URL_DAFTAR = "/katalog?tab=tindakan";
const TOAST_SIMPAN = "Tersimpan & dicatat.";

/** POST ke /katalog/tindakan/{aksi}; mengembalikan id, atau pesan galat dari server. */
async function kirim(aksi: string, badan: object): Promise<{ id: string } | { pesan: string }> {
  try {
    const r = await fetch(`/api/v1/katalog/tindakan/${aksi}`, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    const isi = await r.json().catch(() => null);
    return r.ok ? { id: isi.id as string } : { pesan: isi?.error?.pesan ?? PESAN_GAGAL };
  } catch { return { pesan: PESAN_GAGAL }; }
}

/** Panah naik/turun di tabel: menukar urutan dengan tetangga yang aktif. */
export function TombolGeser({ id, nama, arah, mati }: { id: string; nama: string; arah: "naik" | "turun"; mati: boolean }) {
  const router = useRouter();
  return <button type="button" className="btn tdk-panah" disabled={mati} aria-label={`${arah === "naik" ? "Naikkan" : "Turunkan"} ${nama}`}
    onClick={async () => { const h = await kirim("geser", { id, arah }); if ("pesan" in h) toast(h.pesan); else router.refresh(); }}>{arah === "naik" ? "↑" : "↓"}</button>;
}

type Tarif = { bhp: number; jasa: number };
type Isian = { nama: string; icd9: string; kategori: string; bolehOleh: string; perluVital: boolean; tombolCepat: boolean };

/** Editor satu tindakan (tambah atau ubah). Nama tidak bisa diubah sesudah dibuat; tarif hanya ditampilkan, diatur di Pengaturan. */
export function FormTindakan({ awal, semuaNama, tarif }: { awal?: TindakanKlinik; semuaNama: string[]; tarif?: Tarif }) {
  const router = useRouter();
  const baru = !awal;
  const [semula] = useState<Isian>(() => ({ nama: awal?.nama ?? "", icd9: awal?.icd9 ?? "", kategori: awal?.kategori ?? KATEGORI_TINDAKAN[0], bolehOleh: awal?.bolehOleh ?? BOLEH_OLEH[0], perluVital: awal?.perluVital ?? false, tombolCepat: awal?.tombolCepat ?? true }));
  const [f, setF] = useState<Isian>(semula);
  const [galatServer, setGalatServer] = useState("");
  const [sentuh, setSentuh] = useState(false);
  const [konfirmArsip, setKonfirmArsip] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const ubah = <K extends keyof Isian>(k: K, v: Isian[K]) => { setF({ ...f, [k]: v }); setGalatServer(""); };

  const nama = f.nama.trim().replace(/\s+/g, " ");
  const galatNama = !baru ? "" : !nama ? "Nama tindakan wajib diisi." : nama.length > MAKS_NAMA_TINDAKAN ? `Nama terlalu panjang. Paling banyak ${MAKS_NAMA_TINDAKAN} huruf.`
    : semuaNama.some((n) => n.toLowerCase() === nama.toLowerCase()) ? "Nama ini sudah ada di daftar (termasuk yang diarsipkan)." : "";
  const tampilNama = galatNama && (sentuh || !!f.nama);
  const icd9 = f.icd9.trim();
  const galatIcd = icd9 && !FORMAT_ICD9.test(icd9) ? "Kode tidak sah. Contoh: 86.28 atau 93.94. Boleh dikosongkan." : "";
  const adaUbah = baru || JSON.stringify(f) !== JSON.stringify(semula);
  const alasanMati = galatNama || galatIcd || (!adaUbah ? "Belum ada yang diubah." : "");

  const formRef = useRef<HTMLFormElement>(null);
  // Di HP editor ada di bawah tabel: bawa ke layar supaya ketukan pada baris terasa membuka sesuatu.
  useEffect(() => { if (window.matchMedia("(max-width: 1000px)").matches) formRef.current?.scrollIntoView({ block: "start" }); }, []);
  // Alasan tombol mati yang belum punya galat inline di bawah kolomnya.
  const alasanTambahan = !adaUbah ? "Belum ada yang diubah." : baru && !f.nama ? "Isi nama dulu untuk menambah." : "";
  const tutup = () => router.push(URL_DAFTAR);
  const simpan = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSentuh(true);
    if (alasanMati || sibuk) return;
    setSibuk(true);
    const h = await kirim(baru ? "tambah" : "ubah", { id: awal?.id, nama, icd9, kategori: f.kategori, boleh_oleh: f.bolehOleh, perlu_vital: f.perluVital, tombol_cepat: f.tombolCepat });
    setSibuk(false);
    if ("pesan" in h) { setGalatServer(h.pesan); return; }
    toast(TOAST_SIMPAN);
    router.push(baru ? `${URL_DAFTAR}&pilih=${h.id}` : URL_DAFTAR);
    router.refresh();
  };
  const ubahStatus = async (aksi: "arsip" | "pulihkan") => {
    const h = await kirim(aksi, { id: awal!.id });
    if ("pesan" in h) { setGalatServer(h.pesan); return; }
    toast(TOAST_SIMPAN);
    router.push(URL_DAFTAR);
    router.refresh();
  };

  return (
    <form ref={formRef} className="kt-form" onSubmit={simpan} onKeyDown={(e) => { if (e.key === "Escape") tutup(); }}>
      <div className="field"><label htmlFor="td-nama">Nama tindakan</label>
        <input id="td-nama" value={f.nama} onChange={(e) => ubah("nama", e.target.value)} readOnly={!baru} autoFocus={baru} placeholder="mis. Suntik vitamin" aria-invalid={!!tampilNama} aria-describedby="td-nama-b" autoComplete="off" />
        <p id="td-nama-b" className={tampilNama ? "tdk-galat" : "small muted"} role={tampilNama ? "alert" : undefined}>{tampilNama ? galatNama : baru ? "Nama ini yang tercatat di kunjungan dan dipakai tarif. Tidak bisa diubah sesudah dibuat." : "Nama tidak bisa diubah karena dipakai riwayat kunjungan dan tarif. Salah tulis? Arsipkan lalu buat yang baru."}</p></div>
      <div className="kt-dua">
        <div className="field"><label htmlFor="td-icd">Kode ICD-9-CM (boleh kosong)</label>
          <input id="td-icd" value={f.icd9} onChange={(e) => ubah("icd9", e.target.value)} autoFocus={!baru} placeholder="mis. 86.28" inputMode="decimal" aria-invalid={!!galatIcd} aria-describedby="td-icd-b" autoComplete="off" />
          <p id="td-icd-b" className={galatIcd ? "tdk-galat" : "small muted"} role={galatIcd ? "alert" : undefined}>{galatIcd || "Kode prosedur, bukan kode penyakit."}</p></div>
        <div className="field"><label htmlFor="td-kat">Kategori</label>
          <select id="td-kat" value={f.kategori} onChange={(e) => ubah("kategori", e.target.value)}>{KATEGORI_TINDAKAN.map((k) => <option key={k}>{k}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="td-boleh">Boleh dikerjakan oleh</label>
        <select id="td-boleh" value={f.bolehOleh} onChange={(e) => ubah("bolehOleh", e.target.value)}>{BOLEH_OLEH.map((b) => <option key={b} value={b}>{NAMA_BOLEH_OLEH[b]}</option>)}</select>
        <p className="small muted">Tombol cepat di Pemeriksaan hanya untuk tindakan yang boleh dikerjakan perawat.</p></div>
      <label className="tdk-cek"><input type="checkbox" checked={f.perluVital} onChange={(e) => ubah("perluVital", e.target.checked)} /> <span><b>Perlu tanda vital</b><span className="small muted"> · tindakan ini meminta tanda vital dicatat</span></span></label>
      <label className="tdk-cek"><input type="checkbox" checked={f.tombolCepat} onChange={(e) => ubah("tombolCepat", e.target.checked)} /> <span><b>Tampil sebagai tombol cepat</b><span className="small muted"> · di kartu kunjungan; urutannya diatur dengan panah di tabel</span></span></label>
      {awal && tarif && (
        <div className="tdk-tarif"><div className="small muted">Tarif berlaku sekarang</div>
          <div className="between"><span>Biaya bahan habis pakai</span><b>{rp(tarif.bhp)}</b></div>
          <div className="between"><span>Tarif acuan jasa</span><b>{rp(tarif.jasa)}</b></div>
          <p className="small muted">Tarif diatur di Pengaturan, bukan di sini. <Link href="/pengaturan?bagian=bhp">Bahan habis pakai</Link> · <Link href="/pengaturan?bagian=jasa">Tarif jasa</Link></p></div>
      )}
      {galatServer && <p className="tdk-galat" role="alert">{galatServer}</p>}
      <div className="tdk-aksi">
        <button type="submit" className="btn pri" disabled={!!alasanMati || sibuk}>{baru ? "Tambah tindakan" : "Simpan"}</button>
        <button type="button" className="btn" onClick={tutup}>Batal</button>
      </div>
      {alasanTambahan && <p className="small muted" role="status">{alasanTambahan}</p>}
      {awal && (konfirmArsip ? (
        <div className="note tdk-arsip" role="alertdialog" aria-label="Konfirmasi arsip">
          <b>Arsipkan {awal.nama}?</b>
          <p className="small">Tidak muncul lagi sebagai tombol di Pemeriksaan dan tabel tarif. Kunjungan, Biaya, dan Laporan lama tetap menampilkannya. Bisa dipulihkan.</p>
          <div className="tdk-aksi"><button type="button" className="btn pri" onClick={() => ubahStatus("arsip")}>Ya, arsipkan</button><button type="button" className="btn" onClick={() => setKonfirmArsip(false)}>Batal</button></div>
        </div>
      ) : (
        <div className="kt-arsip">
          <button type="button" className="btn" onClick={() => (awal.aktif ? setKonfirmArsip(true) : ubahStatus("pulihkan"))}>{awal.aktif ? "Arsipkan" : "Pulihkan dari arsip"}</button>
          <p className="small muted">Tidak ada Hapus: nama tindakan dipakai kunjungan dan tarif lama.</p>
        </div>
      ))}
      <Toast />
    </form>
  );
}
