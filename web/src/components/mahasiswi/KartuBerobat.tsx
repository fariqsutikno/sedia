"use client";
import QRCode from "qrcode";
import { Fragment, useEffect, useState } from "react";
import { AWALAN_KARTU, barisKartu, unduhKartuPdf } from "./kartuBerobat";
import { Modal } from "./Modal";
import type { ProfilWire } from "./tipe";

/** Kartu berobat ukuran KTP: kop STDI, profil singkat, QR berisi NIM saja (mahasiswi.md §5.2). Cetak: hanya muka kartu. */
export function KartuBerobat({ p, tutup }: { p: ProfilWire; tutup: () => void }) {
  const [qr, setQr] = useState("");
  const [sedangUnduh, setSedangUnduh] = useState(false);
  const [galat, setGalat] = useState("");
  const unduh = () => { setSedangUnduh(true); setGalat(""); unduhKartuPdf(p).catch(() => setGalat("PDF gagal dibuat. Coba lagi, atau pakai Cetak kartu.")).finally(() => setSedangUnduh(false)); };
  useEffect(() => { void QRCode.toString(`${AWALAN_KARTU}${p.nomor}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }).then(setQr); }, [p.nomor]);
  return (
    <Modal judul="Kartu berobat" tutup={tutup} lebar={580}>
      <div className="kartu-b" aria-label={`Pratinjau kartu berobat ${p.nama}`}>
        <div className="logo" role="img" aria-label="STDI Imam Syafi'i Jember" />
        <div className="jdl">KARTU BEROBAT<small>Unit Kesehatan Kampus · Asrama Putri</small></div>
        <div className="isi">
          <div className="nama">{p.nama}</div>
          <div className="kv">{barisKartu(p).map((b) => <Fragment key={b.label}><span>{b.label}</span><b>{b.alergi ? <span className="alg">{b.nilai}</span> : b.nilai}</b></Fragment>)}</div>
        </div>
        <div className="qr" role="img" aria-label="Kode QR kartu" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="kaki"><span className="s">✦</span> SEDIA · pindai QR di kios untuk ambil nomor</div>
      </div>
      <div className="small muted">Ukuran KTP (85,6 × 54 mm). QR berisi NIM saja, tanpa data kesehatan.</div>
      {galat && <p className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat}</p>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn" disabled={sedangUnduh} onClick={unduh}>{sedangUnduh ? "Membuat PDF…" : "Unduh PDF"}</button>
        <button className="btn pri" onClick={() => window.print()}>Cetak kartu</button>
      </div>
    </Modal>
  );
}
