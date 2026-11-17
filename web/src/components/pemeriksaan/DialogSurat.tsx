"use client";
import { useEffect, useState } from "react";
import type { SuratData } from "../../server/pemeriksaan/surat";
import { LembarSurat } from "./LembarSurat";

/** Pratinjau (data dari isian, belum bernomor) atau cetak ulang (surat terbit, diambil dari server lewat `kunjunganId`). */
export function DialogSurat({ pratinjau, kunjunganId, tutup }: { pratinjau?: SuratData; kunjunganId?: string; tutup: () => void }) {
  const [surat, setSurat] = useState<SuratData | null>(pratinjau ?? null);
  const [galat, setGalat] = useState(false);
  useEffect(() => {
    if (!kunjunganId) return;
    fetch(`/api/v1/pemeriksaan/surat/${kunjunganId}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => setSurat(j.surat)).catch(() => setGalat(true));
  }, [kunjunganId]);
  const istirahat = surat?.jenis === "SK";
  return (
    <div className="modal-bg"><div className="modal sj-dialog" role="dialog" aria-modal="true" aria-label={kunjunganId ? "Surat" : `Pratinjau surat ${istirahat ? "istirahat" : "rujukan"}`}>
      <h2>{kunjunganId ? "Surat" : `Pratinjau surat ${istirahat ? "istirahat" : "rujukan"}`}</h2>
      {galat && <p className="note n-bad">Surat tidak ditemukan.</p>}
      {surat && <LembarSurat s={surat} />}
      {surat && !surat.nomor && <p className="note">Nomor dan QR diberikan saat kunjungan selesai; cetak setelah itu dari tab Selesai.</p>}
      <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={tutup}>Tutup</button>
        <button type="button" className="btn pri" disabled={!surat?.nomor} onClick={() => window.print()}>Cetak</button></div>
    </div></div>
  );
}
