"use client";
import { useState } from "react";
import { kirim } from "./kirim";
import { keWire } from "../../lib/mahasiswi/wire";
import type { Blok } from "../../lib/mahasiswi/validasi";
import type { Galat } from "./tipe";

/** Kerangka satu blok profil: judul, pensil/Simpan, galat umum. Isi tampil dan isi ubah diberikan pemanggil. */
export function BlokProfil({ judul, blok, nomor, bolehUbah, sedangUbah, bukaUbah, batal, selesai, ambilNilai, setGalat, children }: {
  judul: string; blok: Blok; nomor: string; bolehUbah: boolean; sedangUbah: boolean; bukaUbah: () => void; batal: () => void;
  selesai: (pesan: string) => void; ambilNilai: () => unknown; setGalat: (g: Galat) => void; children: React.ReactNode;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  async function simpan() {
    setSibuk(true); setPesan(""); setGalat({});
    const r = await kirim<{ berubah: boolean }>("POST", `/api/v1/mahasiswi/${encodeURIComponent(nomor)}`, { blok, nilai: keWire(ambilNilai()) });
    setSibuk(false);
    if (r.ok) selesai(r.isi.berubah ? "Tersimpan sebagai versi baru. Nilai lama tetap di riwayat." : "Tidak ada perubahan.");
    else if (r.isian) { setGalat(r.isian); setPesan("Periksa isian yang ditandai."); }
    else setPesan(r.pesan);
  }
  return (
    <section className="card" style={{ padding: 14, marginTop: 12 }} aria-label={judul}>
      <div className="between" style={{ marginBottom: 8 }}>
        <h4 style={{ margin: 0 }}>{judul}</h4>
        {bolehUbah && !sedangUbah && <button className="btn sm" onClick={bukaUbah} aria-label={`Ubah ${judul}`}>✎ Ubah</button>}
      </div>
      {pesan && <p className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{pesan}</p>}
      {children}
      {bolehUbah && sedangUbah && <div className="fm-aksi-blok"><button className="btn" onClick={batal} disabled={sibuk}>Batal</button><button className="btn pri" onClick={simpan} disabled={sibuk}>✓ Simpan</button></div>}
    </section>
  );
}
