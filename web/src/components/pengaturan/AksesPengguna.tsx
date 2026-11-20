"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { galatNamaLengkap, galatUsername, rapikanUsername } from "../../lib/akses";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { kirim } from "../mahasiswi/kirim";
import { Isian, Modal } from "../mahasiswi/Modal";

export type OrangAkses = { id: string; nama: string; peran: string; paketId: string | null; aktif: boolean };
/** `pegang` = id hak yang dipegang peran ini; dihitung di server karena definisi hak berisi fungsi. */
export type PeranAkses = { id: string; nama: string; pegang: string[] };
export type HakBaris = { id: string; judul: string; juga?: string };
type Dialog = { jenis: "tambah" } | { jenis: "peran" | "sandi" | "aktif"; orang: OrangAkses } | { jenis: "sandiBaru"; nama: string; sandi: string; pimpinan: boolean } | null;

const API = "/api/v1/pengaturan/pengguna";

/** Pengguna & hak: kartu per orang, tabel hak per peran. Tanpa hak, semua kontrol mati tetapi tetap terlihat. Validasi sebenarnya di server. */
export function AksesPengguna({ orang, peran, hak, penggunaId, boleh }: { orang: OrangAkses[]; peran: PeranAkses[]; hak: HakBaris[]; penggunaId: string; boleh: boolean }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [sibuk, setSibuk] = useState(false);

  async function centang(p: PeranAkses, h: HakBaris, nyala: boolean) {
    setSibuk(true);
    const r = await kirim("POST", `${API}/hak`, { paket_id: p.id, hak: h.id, nyala: nyala ? "ya" : "tidak" });
    setSibuk(false);
    if (!r.ok) toast(r.pesan); else toast("Tersimpan. Tercatat di Riwayat versi dan Catatan aktivitas.");
    router.refresh();
  }
  return (
    <div className="pg-akses">
      <div className="pg-daftar">
        {orang.map((o) => (
          <div key={o.id} className="pg-baris">
            <span><b>{o.nama}</b>{o.id === penggunaId && <span className="small muted"> · Anda</span>}
              <div className="small muted">{o.peran}{o.aktif ? "" : " · nonaktif"}</div></span>
            {boleh && (
              <div className="row">
                <button type="button" className="btn sm" onClick={() => setDialog({ jenis: "peran", orang: o })} aria-label={`Ubah peran ${o.nama}`}>Ubah peran</button>
                {o.id !== penggunaId && <button type="button" className="btn sm" onClick={() => setDialog({ jenis: "sandi", orang: o })} aria-label={`Atur ulang sandi ${o.nama}`}>Atur ulang sandi</button>}
                {(o.id !== penggunaId || !o.aktif) && <button type="button" className="btn sm" onClick={() => setDialog({ jenis: "aktif", orang: o })} aria-label={`${o.aktif ? "Nonaktifkan" : "Aktifkan"} ${o.nama}`}>{o.aktif ? "Nonaktifkan" : "Aktifkan"}</button>}
              </div>)}
          </div>))}
        {boleh && <div><button type="button" className="btn sm" onClick={() => setDialog({ jenis: "tambah" })}>Tambah pengguna</button></div>}
      </div>

      <div className="tbl geser"><table>
        <thead><tr><th>Hak</th>{peran.map((p) => <th key={p.id} className="pg-tengah">{p.nama}</th>)}</tr></thead>
        <tbody>{hak.map((h) => (
          <tr key={h.id}><td>{h.judul}{h.juga && <div className="small muted">{h.juga}</div>}</td>
            {peran.map((p) => <td key={p.id} className="pg-tengah"><input type="checkbox" aria-label={`${h.judul} · ${p.nama}`} checked={p.pegang.includes(h.id)} disabled={!boleh || sibuk} onChange={(e) => centang(p, h, e.target.checked)} /></td>)}</tr>))}
        </tbody></table></div>
      <p className="small muted">Satu hak minimal dipegang satu orang. Menyetujui dan mengajukan sebaiknya tidak di orang yang sama.</p>
      <p className="small muted">Pengguna Pimpinan: sandi sementara diserahkan langsung dan penggunanya wajib masuk lalu menggantinya segera. Selama ada pengguna Pimpinan aktif, hanya mereka yang bisa mengubah batas persetujuan pimpinan.</p>
      <Toast />
      {dialog?.jenis === "tambah" && <FormTambah peran={peran} tutup={() => setDialog(null)} berhasil={(nama, sandi, pimpinan) => { setDialog({ jenis: "sandiBaru", nama, sandi, pimpinan }); router.refresh(); }} />}
      {(dialog?.jenis === "peran" || dialog?.jenis === "sandi" || dialog?.jenis === "aktif") && (
        <DialogAksi dialog={dialog} peran={peran} tutup={() => setDialog(null)} sandiBaru={(nama, sandi, pimpinan) => { setDialog({ jenis: "sandiBaru", nama, sandi, pimpinan }); router.refresh(); }} />)}
      {dialog?.jenis === "sandiBaru" && <SandiSekali nama={dialog.nama} sandi={dialog.sandi} pimpinan={dialog.pimpinan} tutup={() => setDialog(null)} />}
    </div>
  );
}

function FormTambah({ peran, tutup, berhasil }: { peran: PeranAkses[]; tutup: () => void; berhasil: (nama: string, sandi: string, pimpinan: boolean) => void }) {
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [paketId, setPaketId] = useState(""); // tanpa bawaan: peran menentukan hak, jadi dipilih sengaja
  const [galat, setGalat] = useState<{ nama?: string; username?: string; peran?: string; umum?: string }>({});
  const [sibuk, setSibuk] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    const nama1 = galatNamaLengkap(nama) ?? undefined, user1 = galatUsername(rapikanUsername(username)) ?? undefined;
    const peran1 = paketId ? undefined : "Pilih peran.";
    setGalat({ nama: nama1, username: user1, peran: peran1 });
    if (nama1 || user1 || peran1) return;
    setSibuk(true);
    const r = await kirim<{ sandi_sementara: string }>("POST", `${API}/tambah`, { nama, username, paket_id: paketId });
    setSibuk(false);
    if (!r.ok) return setGalat({ umum: r.pesan });
    berhasil(nama.trim(), r.isi.sandi_sementara, !!peran.find((p) => p.id === paketId)?.pegang.includes("pimpinan"));
  }
  return (
    <Modal judul="Tambah pengguna" tutup={tutup}>
      <form onSubmit={simpan} className="pg-form" noValidate>
        {galat.umum && <p className="note n-bad" role="alert">{galat.umum}</p>}
        <Isian label="Nama lengkap" untuk="pg-nama" galat={galat.nama}><input id="pg-nama" value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="off" aria-invalid={!!galat.nama} /></Isian>
        <Isian label="Nama pengguna (untuk masuk)" untuk="pg-user" galat={galat.username} bantu="Huruf kecil, angka, titik, strip. Tidak bisa diubah nanti.">
          <input id="pg-user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={!!galat.username} /></Isian>
        <Isian label="Peran" untuk="pg-peran" galat={galat.peran} bantu="Menentukan hak yang dipegang.">
          <select id="pg-peran" value={paketId} onChange={(e) => setPaketId(e.target.value)} aria-invalid={!!galat.peran}><option value="" disabled>Pilih peran…</option>{peran.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></Isian>
        <p className="small muted">SEDIA membuat sandi sementara dan menampilkannya sekali, setelah ini. Untuk peran Pimpinan, serahkan langsung dan minta penggunanya segera masuk dan menggantinya.</p>
        <div className="row pg-kanan"><button type="button" className="btn" onClick={tutup}>Batal</button><button className="btn pri" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Tambah pengguna"}</button></div>
      </form>
    </Modal>
  );
}

function DialogAksi({ dialog, peran, tutup, sandiBaru }: { dialog: Extract<NonNullable<Dialog>, { orang: OrangAkses }>; peran: PeranAkses[]; tutup: () => void; sandiBaru: (nama: string, sandi: string, pimpinan: boolean) => void }) {
  const router = useRouter();
  const { orang } = dialog;
  const [paketId, setPaketId] = useState(orang.paketId ?? peran[0]?.id ?? "");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const judul = dialog.jenis === "peran" ? `Ubah peran ${orang.nama}` : dialog.jenis === "sandi" ? `Atur ulang sandi ${orang.nama}` : `${orang.aktif ? "Nonaktifkan" : "Aktifkan"} ${orang.nama}`;
  const tombol = dialog.jenis === "peran" ? "Simpan peran" : dialog.jenis === "sandi" ? "Atur ulang sandi" : orang.aktif ? "Nonaktifkan" : "Aktifkan";

  async function jalankan() {
    setSibuk(true); setGalat("");
    if (dialog.jenis === "sandi") {
      const r = await kirim<{ sandi_sementara: string }>("POST", `${API}/sandi`, { id: orang.id });
      setSibuk(false);
      return r.ok ? sandiBaru(orang.nama, r.isi.sandi_sementara, !!peran.find((p) => p.id === orang.paketId)?.pegang.includes("pimpinan")) : setGalat(r.pesan);
    }
    const r = dialog.jenis === "peran" ? await kirim("POST", `${API}/peran`, { id: orang.id, paket_id: paketId }) : await kirim("POST", `${API}/aktif`, { id: orang.id, aktif: orang.aktif ? "tidak" : "ya" });
    setSibuk(false);
    if (!r.ok) return setGalat(r.pesan);
    toast("Tersimpan. Tercatat di Catatan aktivitas.");
    router.refresh();
    tutup();
  }
  return (
    <Modal judul={judul} tutup={tutup}>
      {galat && <p className="note n-bad" role="alert">{galat}</p>}
      {dialog.jenis === "peran" && <Isian label="Peran" untuk="pg-peran-baru" bantu="Berlaku seketika; hak mengikuti peran barunya."><select id="pg-peran-baru" value={paketId} onChange={(e) => setPaketId(e.target.value)}>{peran.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}</select></Isian>}
      {dialog.jenis === "sandi" && <p>Sandi lama tidak berlaku lagi dan {orang.nama} keluar dari semua perangkat. SEDIA membuat sandi sementara dan menampilkannya sekali.</p>}
      {dialog.jenis === "aktif" && <p>{orang.aktif ? `${orang.nama} tidak bisa masuk lagi dan keluar dari semua perangkat. Riwayat kerjanya tetap tersimpan atas namanya; akunnya tidak dihapus dan bisa diaktifkan lagi.` : `${orang.nama} bisa masuk lagi dengan sandi yang lama.`}</p>}
      <div className="row pg-kanan"><button type="button" className="btn" onClick={tutup}>Batal</button><button type="button" className="btn pri" disabled={sibuk} onClick={jalankan}>{sibuk ? "Menyimpan…" : tombol}</button></div>
    </Modal>
  );
}

/** Sandi sementara tampil sekali. Hanya ada di state ini; ditutup = hilang. */
function SandiSekali({ nama, sandi, pimpinan, tutup }: { nama: string; sandi: string; pimpinan: boolean; tutup: () => void }) {
  const [tersalin, setTersalin] = useState(false);
  async function salin() { try { await navigator.clipboard.writeText(sandi); setTersalin(true); } catch { setTersalin(false); } }
  return (
    <Modal judul={`Sandi sementara ${nama}`} tutup={tutup} tanpaTutup>
      <p>Berikan sandi ini ke {nama} secara langsung. <b>Sandi hanya tampil sekali</b> dan tidak bisa dilihat lagi; bila hilang, atur ulang sandinya.</p>
      <p className="small muted">{nama} wajib mengganti sandi ini sendiri saat pertama masuk; sesudah itu sandi sementara tidak berlaku.</p>
      {pimpinan && <p className="note n-warn" role="note"><b>Peran Pimpinan memegang persetujuan di atas batas.</b> Serahkan sandi ini langsung kepada {nama} dan minta {nama} masuk dan menggantinya SEGERA. Selama belum diganti, orang yang tahu sandi ini bisa bertindak atas nama {nama}. Pembuatan dan pengaturan ulang akun ini tercatat dan diperiksa di Perlu dicek.</p>}
      <div className="pg-sandi" role="status"><code>{sandi}</code><button type="button" className="btn sm" onClick={salin}>{tersalin ? "Tersalin" : "Salin"}</button></div>
      <div className="row pg-kanan"><button type="button" className="btn pri" onClick={tutup}>Sudah saya catat</button></div>
    </Modal>
  );
}
