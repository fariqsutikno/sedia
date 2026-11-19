"use client";
import QRCode from "qrcode";
import { Fragment, useEffect, useState } from "react";
import { Modal } from "./Modal";
import type { ProfilWire } from "./tipe";

const AWALAN_KARTU = "SEDIA:"; // dibaca pemindai kios dan DialogPindai

/** Kartu berobat ukuran KTP: kop STDI, profil singkat, QR berisi NIM saja (mahasiswi.md §5.2). Cetak: hanya muka kartu. */
export function KartuBerobat({ p, tutup }: { p: ProfilWire; tutup: () => void }) {
  const [qr, setQr] = useState("");
  useEffect(() => { void QRCode.toString(`${AWALAN_KARTU}${p.nomor}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }).then(setQr); }, [p.nomor]);
  const k = p.klinis;
  const mhs = p.jenis === "mahasiswi";
  const alergi = k?.alergi?.length ? <span className="alg">{k.alergi.join(", ")}</span> : "Tidak ada";
  const baris: [string, React.ReactNode][] = mhs
    ? [["NIM", p.nomor], ["Prodi", `${p.unit} · ${p.angkatan ?? "—"}`], ["Asrama", `${p.asrama ?? "—"} · ${p.kamar ?? "—"}`], ["Gol. darah", k?.golongan_darah || "—"], ["Alergi", alergi]]
    : [["NIP", p.nomor], ["Unit", p.unit], ["Gol. darah", k?.golongan_darah || "—"], ["Alergi", alergi]];
  return (
    <Modal judul="Kartu berobat" tutup={tutup} lebar={580}>
      <div className="kartu-b" aria-label={`Pratinjau kartu berobat ${p.nama}`}>
        <div className="logo" role="img" aria-label="STDI Imam Syafi'i Jember" />
        <div className="jdl">KARTU BEROBAT<small>Unit Kesehatan Kampus · Asrama Putri</small></div>
        <div className="isi">
          <div className="nama">{p.nama}</div>
          <div className="kv">{baris.map(([a, b]) => <Fragment key={a}><span>{a}</span><b>{b}</b></Fragment>)}</div>
        </div>
        <div className="qr" role="img" aria-label="Kode QR kartu" dangerouslySetInnerHTML={{ __html: qr }} />
        <div className="kaki"><span className="s">✦</span> SEDIA · pindai QR di kios untuk ambil nomor</div>
      </div>
      <div className="small muted">Ukuran KTP (85,6 × 54 mm). QR berisi NIM saja, tanpa data kesehatan.</div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn pri" onClick={() => window.print()}>Cetak kartu</button>
      </div>
    </Modal>
  );
}
