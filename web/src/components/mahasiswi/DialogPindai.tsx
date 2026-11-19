"use client";
import { useState } from "react";
import { KameraPindai } from "../shell/KameraPindai";
import { useBukaLaci } from "../shell/LaciProfil";
import { formatNim } from "../../lib/mahasiswi/identitas";
import { AWALAN_KARTU } from "./kartuBerobat";
import { kirim } from "./kirim";
import { Isian, Modal } from "./Modal";

export const PESAN_TIDAK_KETEMU = "Tidak ditemukan. Coba NIM, nomor kamar (mis. B-12), atau pindai KTM.";

/**
 * Pindai KTM lewat pemindai USB, yang bekerja sebagai papan ketik: kode masuk ke kolom ini lalu Enter.
 * Kartu berobat berisi `SEDIA:NIM`; KTM berisi NIM (mahasiswi.md §13.14 belum memastikan). Kamera: KameraPindai (BarcodeDetector).
 */
export function DialogPindai({ tutup }: { tutup: () => void }) {
  const buka = useBukaLaci();
  const [kode, setKode] = useState("");
  const [galat, setGalat] = useState("");
  async function cariKode(masuk: string) {
    const nim = formatNim(masuk.trim().replace(new RegExp(`^${AWALAN_KARTU}`, "i"), ""));
    const r = await kirim<{ nomor: string; nama: string }>("GET", `/api/v1/mahasiswi/${encodeURIComponent(nim)}`);
    if (!r.ok) { setGalat(PESAN_TIDAK_KETEMU); return; }
    tutup();
    buka?.({ jenis: "orang", id: r.isi.nomor, nama: r.isi.nama });
  }
  const cari = (e: React.FormEvent) => { e.preventDefault(); void cariKode(kode); };
  return (
    <Modal judul="Pindai KTM" tutup={tutup} tanpaTutup>
      <form onSubmit={cari} className="st">
        <KameraPindai saatTerbaca={(k) => void cariKode(k)} />
        <Isian label="Arahkan pemindai ke KTM atau kartu berobat, atau ketik NIM" untuk="pindai-kode" galat={galat}>
          <input id="pindai-kode" type="text" autoComplete="off" value={kode} onChange={(e) => { setKode(e.target.value); setGalat(""); }} />
        </Isian>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={tutup}>Batal</button>
          <button className="btn pri" disabled={!kode.trim()}>Buka profil</button>
        </div>
      </form>
    </Modal>
  );
}
