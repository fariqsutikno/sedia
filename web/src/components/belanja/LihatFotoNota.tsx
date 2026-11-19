"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { adaFotoNota, urlFotoNota } from "./notaApi";
import "../../styles/notaFoto.css";

function DialogFoto({ notaId, judul, onTutup }: { notaId: string; judul: string; onTutup: () => void }) {
  const [zoom, setZoom] = useState(false);
  const [rusak, setRusak] = useState(false);
  const tutup = useRef<HTMLButtonElement>(null);
  useEffect(() => tutup.current?.focus(), []);
  return createPortal(
    <div className="modal-bg">
      <div className="modal bl-dialog bl-lebar" role="dialog" aria-modal="true" aria-label={judul} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onTutup(); } }}>
        <h2>{judul}</h2>
        <div className="bl-dialog-isi bl-foto-kotak">
          {rusak
            ? <p className="note n-bad" role="alert">Foto tidak bisa dimuat. Muat ulang halaman lalu coba lagi.</p>
            // eslint-disable-next-line @next/next/no-img-element -- foto pribadi di balik sesi; tidak lewat pengoptimal gambar
            : <img src={urlFotoNota(notaId)} alt="Foto nota" className={zoom ? "zoom" : ""} onClick={() => setZoom((z) => !z)} onError={() => setRusak(true)} />}
        </div>
        <div className="bl-dialog-bawah">
          <div className="row bl-dialog-aksi">
            <button type="button" className="btn" onClick={() => setZoom((z) => !z)} disabled={rusak}>{zoom ? "Perkecil" : "Perbesar"}</button>
            <a className="btn" href={urlFotoNota(notaId)} target="_blank" rel="noopener noreferrer">Buka di tab baru</a>
            <button ref={tutup} type="button" className="btn pri" onClick={onTutup}>Tutup</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Tombol "Lihat foto nota": membuka foto tersimpan. Nota tanpa foto menampilkan "Belum ada foto" (bukan tombol mati yang tak jelas).
 * `ada` diberikan bila sudah diketahui dari server; selain itu ditanyakan sekali ke API.
 */
export function LihatFotoNota({ notaId, no, ada }: { notaId: string; no?: string; ada?: boolean }) {
  const [diketahui, setDiketahui] = useState<boolean | undefined>(ada);
  const [buka, setBuka] = useState(false);
  useEffect(() => {
    if (ada !== undefined) return;
    let batal = false;
    void adaFotoNota(notaId).then((a) => { if (!batal) setDiketahui(a); });
    return () => { batal = true; };
  }, [ada, notaId]);
  if (diketahui === false) return <span className="tag t-abu" title="Nota ini dicatat tanpa foto">Belum ada foto</span>;
  return (
    <>
      <button type="button" className="btn sm" disabled={diketahui === undefined} onClick={() => setBuka(true)}>Lihat foto nota</button>
      {buka && <DialogFoto notaId={notaId} judul={no ? `Foto nota ${no}` : "Foto nota"} onTutup={() => setBuka(false)} />}
    </>
  );
}
