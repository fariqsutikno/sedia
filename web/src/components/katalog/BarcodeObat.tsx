"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tampilBarcode } from "../../lib/barcode";
import { kirim } from "../mahasiswi/kirim";
import { Isian } from "../mahasiswi/Modal";
import { KameraPindai } from "../shell/KameraPindai";

/** Barcode kemasan satu obat. Pemindai USB mengetik kode lalu Enter; kamera lewat KameraPindai. Server menormalkan kode. */
export function BarcodeObat({ obatId, kode, boleh }: { obatId: string; kode: string[]; boleh: boolean }) {
  const router = useRouter();
  const [isi, setIsi] = useState("");
  const [galat, setGalat] = useState("");
  const [kameraBuka, setKameraBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  async function ubah(aksi: "tambah" | "hapus", teks: string) {
    setSibuk(true); setGalat("");
    const r = await kirim("POST", `/api/v1/katalog/barcode/${aksi}`, { obat_id: obatId, kode: teks });
    setSibuk(false);
    if (!r.ok) { setGalat(r.pesan); return; }
    if (aksi === "tambah") { setIsi(""); setKameraBuka(false); }
    router.refresh();
  }
  const tambah = (e: React.FormEvent) => { e.preventDefault(); if (isi.trim()) void ubah("tambah", isi); };

  return (
    <div className="st">
      {kode.length ? (
        <div className="chips">{kode.map((k) => (
          <span key={k} className="tag t-abu"><span className="kode">{tampilBarcode(k)}</span>
            {boleh && <> <button type="button" className="btn sm" disabled={sibuk} aria-label={`Hapus barcode ${tampilBarcode(k)}`} onClick={() => void ubah("hapus", k)}>✕</button></>}</span>
        ))}</div>
      ) : <p className="small muted">Belum ada barcode. Pindai kemasan supaya obat ini dikenali di Stok dan Belanja.</p>}
      {boleh && (
        <form onSubmit={tambah} className="st">
          <Isian label="Ketik / pindai barcode" untuk={`barcode-${obatId}`} galat={galat}>
            <input id={`barcode-${obatId}`} type="text" autoComplete="off" value={isi} onChange={(e) => { setIsi(e.target.value); setGalat(""); }} />
          </Isian>
          <div className="row">
            <button className="btn pri sm" disabled={sibuk || !isi.trim()}>Tambah</button>
            <button type="button" className="btn sm" onClick={() => setKameraBuka(!kameraBuka)}>{kameraBuka ? "Tutup kamera" : "Pakai kamera"}</button>
          </div>
          {kameraBuka && <KameraPindai langsung petunjuk="Arahkan barcode kemasan obat ke kamera" pesanCadangan="ketik kode" saatTerbaca={(k) => void ubah("tambah", k)} />}
        </form>
      )}
    </div>
  );
}
