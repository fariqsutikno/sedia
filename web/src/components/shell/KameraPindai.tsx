"use client";
import { useEffect, useRef, useState } from "react";

const JEDA_BACA_MS = 250;
const PETUNJUK_BAWAAN = "Arahkan barcode atau QR pada KTM ke kamera";
const CADANGAN_IZIN_BAWAAN = "pakai pemindai USB / ketik NIM";
const CADANGAN_TIDAK_ADA_BAWAAN = "pakai pemindai USB atau ketik NIM";
const pesanIzin = (cadangan: string) => `Kamera belum diizinkan. Klik ikon kamera di bilah alamat peramban lalu pilih Izinkan, atau ${cadangan}.`;
const pesanTidakAda = (cadangan: string) => `Kamera tidak ditemukan di perangkat ini. ${cadangan.charAt(0).toUpperCase()}${cadangan.slice(1)}.`;

/**
 * Kotak kamera untuk memindai barcode atau QR pada KTM atau kartu berobat, di semua peramban (pembaca zxing dimuat saat dipakai).
 * GS1 diasumsikan (ASSUME_GS1) agar barcode kemasan obat terurai, tanpa membatasi format.
 * `petunjuk` mengganti teks arahan; `pesanCadangan` (frasa huruf kecil, mis. "ketik kode") mengganti anjuran pemindai USB / ketik NIM pada pesan galat.
 * Kamera baru menyala setelah tombol ditekan (izin diminta saat itu); gambar tidak direkam dan tidak dikirim ke mana pun.
 */
export function KameraPindai({ saatTerbaca, langsung = false, petunjuk = PETUNJUK_BAWAAN, pesanCadangan }: {
  saatTerbaca: (kode: string) => void; langsung?: boolean; petunjuk?: string; pesanCadangan?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [nyala, setNyala] = useState(langsung);
  const [pesan, setPesan] = useState("");
  const terbaca = useRef(saatTerbaca);
  useEffect(() => { terbaca.current = saatTerbaca; });

  useEffect(() => {
    if (!nyala) return;
    let selesai = false;
    let berhenti: (() => void) | undefined;
    (async () => {
      const [{ BrowserMultiFormatReader }, { DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
      if (selesai) return; // dibersihkan sebelum pembaca siap (mis. efek diputar ulang): jangan menyalakan kamera
      const pembaca = new BrowserMultiFormatReader(new Map([[DecodeHintType.ASSUME_GS1, true]]), { delayBetweenScanAttempts: JEDA_BACA_MS });
      const kendali = await pembaca.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (hasil, _galat, ctrl) => {
        if (!hasil || selesai) return;
        selesai = true; ctrl.stop(); setNyala(false); terbaca.current(hasil.getText());
      });
      if (selesai) kendali.stop(); else berhenti = () => kendali.stop();
    })().catch((e: unknown) => {
      setPesan(e instanceof DOMException && e.name === "NotFoundError"
        ? pesanTidakAda(pesanCadangan ?? CADANGAN_TIDAK_ADA_BAWAAN) : pesanIzin(pesanCadangan ?? CADANGAN_IZIN_BAWAAN));
      setNyala(false);
    });
    return () => { selesai = true; berhenti?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- pesanCadangan hanya teks galat; menyalakan ulang kamera karenanya tidak perlu
  }, [nyala]);

  return (
    <div className="kamera">
      {nyala ? <video ref={video} muted playsInline aria-label="Pratinjau kamera" /> : (
        <div className="kamera-isi">
          <span>{petunjuk}</span>
          <button type="button" className="btn sm" onClick={() => { setPesan(""); setNyala(true); }}>Nyalakan kamera</button>
          {pesan && <span className="small" role="alert">{pesan}</span>}
        </div>
      )}
    </div>
  );
}
