"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAKS_TEKS_JALAN, formatNpwp, nilaiTarif, type Antre, tambahPilihan, buangPilihan, WAKIL_MAKS, WAKIL_MIN } from "../../lib/pengaturan";
import { tglLengkap } from "../../lib/tanggal";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
const PESAN_GAGAL = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";
const TOAST_SIMPAN = "Tersimpan. Tercatat di Catatan aktivitas.";
const LANGKAH_TARIF = 500;

/** POST ke API pengaturan. Mengembalikan true bila berhasil; galat server jadi toast. */
async function kirim(url: string, badan: object): Promise<{ ok: boolean; berubah: boolean }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    const isi = await r.json().catch(() => null);
    if (!r.ok) { toast(isi?.error?.pesan ?? PESAN_GAGAL); return { ok: false, berubah: false }; }
    return { ok: true, berubah: isi?.berubah ?? true };
  } catch { toast(PESAN_GAGAL); return { ok: false, berubah: false }; }
}
function usePenyimpan() {
  const router = useRouter();
  return async (url: string, badan: object) => {
    const h = await kirim(url, badan);
    if (h.ok && h.berubah) toast(TOAST_SIMPAN);
    if (h.ok) router.refresh();
    return h.ok;
  };
}

/** Daftar pilihan (rujukan, aturan pakai, tindakan): pil dengan ✕, baris Tambah. Duplikat dan kosong diabaikan tanpa pesan. */
export function DaftarPilihan({ kunci, daftar, boleh, label }: { kunci: string; daftar: string[]; boleh: boolean; label: string }) {
  const simpan = usePenyimpan();
  const [baru, setBaru] = useState("");
  const ubah = (d: string[]) => simpan(`/api/v1/pengaturan/${kunci}`, { daftar: d });
  return (
    <div>
      <div className="pg-pil">{daftar.map((t) => (
        <span key={t} className="pg-pilitem">{t}{boleh && <button type="button" aria-label={`Hapus ${t}`} onClick={() => ubah(buangPilihan(daftar, t))}>✕</button>}</span>
      ))}</div>
      {boleh && (
        <div className="row"><input value={baru} onChange={(e) => setBaru(e.target.value)} aria-label={label} placeholder={`${label}…`}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ubah(tambahPilihan(daftar, baru)).then(() => setBaru("")); } }} />
          <button type="button" className="btn sm" onClick={() => ubah(tambahPilihan(daftar, baru)).then(() => setBaru(""))}>Tambah</button></div>
      )}
      <Toast />
    </div>
  );
}

export function FormWakil({ maks, boleh }: { maks: number; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [nilai, setNilai] = useState(String(maks));
  async function simpanNilai() { if (!(await simpan("/api/v1/pengaturan/wakil", { maks: Number(nilai) }))) setNilai(String(maks)); }
  return (
    <div className="field pg-sempit"><label htmlFor="pg-maks">Paling banyak per obat</label>
      <input id="pg-maks" type="number" min={WAKIL_MIN} max={WAKIL_MAKS} value={nilai} disabled={!boleh} onChange={(e) => setNilai(e.target.value)} onBlur={simpanNilai} />
      <p className="small muted">Hanya obat bebas yang boleh diambilkan. Obat keras tidak pernah bisa: tidak ada pelimpahan dokter.</p><Toast /></div>
  );
}

/** Tabel tarif per tindakan (BHP, atau jasa dengan baris "Setiap kunjungan"). Simpan saat fokus lepas bila beda; nilai tak sah jadi 0. */
export function FormTarif({ kunci, tindakan, nilai, dasar, boleh }: { kunci: "bhp" | "jasa"; tindakan: string[]; nilai: Record<string, number>; dasar?: number; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [isi, setIsi] = useState<Record<string, string>>(Object.fromEntries(tindakan.map((t) => [t, String(nilai[t] ?? 0)])));
  const [pokok, setPokok] = useState(String(dasar ?? 0));
  const petaBaru = () => Object.fromEntries(tindakan.map((t) => [t, nilaiTarif(isi[t])]));
  const kirimTarif = (peta: Record<string, number>, pokokBaru: number) => simpan(`/api/v1/pengaturan/${kunci}`, kunci === "bhp" ? { bhp: peta } : { dasar: pokokBaru, tindakan: peta });
  return (
    <div className="tbl"><table><thead><tr><th>{kunci === "bhp" ? "Tindakan" : "Untuk"}</th><th className="r">{kunci === "bhp" ? "BHP per tindakan" : "Tarif acuan"}</th></tr></thead>
      <tbody>
        {kunci === "jasa" && <tr><td>Setiap kunjungan</td><td className="r"><input type="number" min={0} step={LANGKAH_TARIF} className="pg-angka" aria-label="Tarif per kunjungan" value={pokok} disabled={!boleh}
          onChange={(e) => setPokok(e.target.value)} onBlur={() => kirimTarif(petaBaru(), nilaiTarif(pokok))} /></td></tr>}
        {tindakan.map((t) => (
          <tr key={t}><td>{kunci === "jasa" ? "+ " : ""}{t}</td><td className="r"><input type="number" min={0} step={LANGKAH_TARIF} className="pg-angka" aria-label={`${kunci === "bhp" ? "BHP" : "Tarif"} ${t}`} value={isi[t]} disabled={!boleh}
            onChange={(e) => setIsi({ ...isi, [t]: e.target.value })} onBlur={() => kirimTarif(petaBaru(), nilaiTarif(pokok))} /></td></tr>
        ))}
      </tbody></table><Toast /></div>
  );
}

export function FormUkk({ nama, alamat, npwp, boleh }: { nama: string; alamat: string; npwp: string; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [n, setN] = useState(nama);
  const [a, setA] = useState(alamat);
  const [p, setP] = useState(formatNpwp(npwp));
  async function simpanSemua() {
    const ok = await simpan("/api/v1/pengaturan/ukk", { nama: n, alamat: a, npwp: p });
    if (!ok) setP(formatNpwp(npwp));
  }
  return (
    <div className="pg-form">
      <div className="field"><label htmlFor="pg-nama">Nama UKK</label><input id="pg-nama" value={n} disabled={!boleh} onChange={(e) => setN(e.target.value)} onBlur={simpanSemua} /></div>
      <div className="field"><label htmlFor="pg-alamat">Alamat</label><input id="pg-alamat" value={a} disabled={!boleh} onChange={(e) => setA(e.target.value)} onBlur={simpanSemua} /></div>
      <div className="field"><label htmlFor="pg-npwp">NPWP lembaga</label>
        <input id="pg-npwp" inputMode="numeric" placeholder="15 atau 16 angka" value={p} disabled={!boleh} onChange={(e) => setP(formatNpwp(e.target.value))} onBlur={simpanSemua} />
        <p className="small muted">Tampil di LPJ dan sebagai pembeli di nota. {!npwp && <b className="pg-kuning">Belum diisi.</b>} {!npwp && "Tanyakan ke bagian keuangan kampus."}</p></div>
      <p className="small muted">Surat lama tidak berubah; hanya surat baru yang memakai data ini.</p><Toast />
    </div>
  );
}

export function FormKalender({ kegiatan, boleh }: { kegiatan: { id: string; nama: string; mulai: string; selesai: string }[]; boleh: boolean }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [mulai, setMulai] = useState("");
  const [selesai, setSelesai] = useState("");
  async function jalankan(aksi: string, badan: object): Promise<boolean> {
    const h = await kirim(`/api/v1/pengaturan/kalender/${aksi}`, badan);
    if (h.ok) { toast(TOAST_SIMPAN); router.refresh(); }
    return h.ok;
  }
  return (
    <div>
      <div className="tbl"><table><thead><tr><th>Kegiatan</th><th>Mulai</th><th>Selesai</th><th /></tr></thead>
        <tbody>{kegiatan.map((k) => (
          <tr key={k.id}><td><b>{k.nama}</b></td><td>{tglLengkap(k.mulai)}</td><td>{tglLengkap(k.selesai)}</td>
            <td>{boleh && <button type="button" className="btn sm" onClick={() => jalankan("hapus", { id: k.id })}>Hapus</button>}</td></tr>
        ))}</tbody></table></div>
      {boleh && (
        <div className="row pg-tambah"><input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Kegiatan (mis. Ramadan)" aria-label="Kegiatan" />
          <input type="date" value={mulai} onChange={(e) => setMulai(e.target.value)} aria-label="Mulai" /><input type="date" value={selesai} onChange={(e) => setSelesai(e.target.value)} aria-label="Selesai" />
          <button type="button" className="btn sm" onClick={async () => { if (await jalankan("tambah", { nama, mulai, selesai })) { setNama(""); setMulai(""); setSelesai(""); } }}>Tambah</button></div>
      )}
      <Toast />
    </div>
  );
}

/** Cara antre, judul TV, apa yang tampil saat dipanggil, teks berjalan. Simpan saat tombol ditekan. */
export function FormAntre({ nilai, boleh }: { nilai: Antre; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [f, setF] = useState(nilai);
  return (
    <form className="pg-form" onSubmit={(e) => { e.preventDefault(); void simpan("/api/v1/pengaturan/antre", { cara: f.cara, judul_tv: f.judulTv, tampil: f.tampil, teks_jalan: f.teksJalan }); }}>
      <fieldset disabled={!boleh} className="pg-cara"><legend><b>Cara antre</b></legend>
        <label><input type="radio" name="ca" checked={f.cara === "masuk"} onChange={() => setF({ ...f, cara: "masuk" })} /> <b>Langsung masuk</b> <span className="small muted">Perawat memindai KTM saat mahasiswi masuk. Tidak ada nomor dipanggil.</span></label>
        <label><input type="radio" name="ca" checked={f.cara === "nomor"} onChange={() => setF({ ...f, cara: "nomor" })} /> <b>Ambil nomor di depan</b> <span className="small muted">Mahasiswi memindai KTM di kios, dapat nomor A-08. Dipanggil lewat TV.</span></label></fieldset>
      <div className="field"><label htmlFor="pg-judul-tv">Judul di TV</label><input id="pg-judul-tv" value={f.judulTv} disabled={!boleh} maxLength={120} placeholder="Kosong = nama UKK" onChange={(e) => setF({ ...f, judulTv: e.target.value })} /></div>
      <div className="field"><label htmlFor="pg-tampil">Yang tampil saat dipanggil</label>
        <select id="pg-tampil" value={f.tampil} disabled={!boleh} onChange={(e) => setF({ ...f, tampil: e.target.value as Antre["tampil"] })}><option value="nomor">Nomor saja</option><option value="inisial">Nomor + inisial</option></select></div>
      <div className="field"><label htmlFor="pg-teks">Teks berjalan</label><textarea id="pg-teks" rows={2} value={f.teksJalan} disabled={!boleh} maxLength={MAKS_TEKS_JALAN} onChange={(e) => setF({ ...f, teksJalan: e.target.value })} /></div>
      <p className="small muted">Nama lengkap dan keluhan tidak pernah tampil di TV. Inisial hanya dua huruf dan hanya bila dipilih.</p>
      {boleh && <button className="btn pri sm">Simpan</button>}<Toast />
    </form>
  );
}
