"use client";
import { useEffect, useRef, useState } from "react";

const JEDA_BACA_MS = 250;
const PESAN_IZIN = "Kamera belum diizinkan. Klik ikon kamera di bilah alamat peramban lalu pilih Izinkan, atau pakai pemindai USB / ketik NIM.";
const PESAN_TIDAK_ADA = "Kamera tidak ditemukan di perangkat ini. Pakai pemindai USB atau ketik NIM.";

/**
 * Kotak kamera untuk memindai barcode atau QR pada KTM atau kartu berobat, di semua peramban (pembaca zxing dimuat saat dipakai).
 * Kamera baru menyala setelah tombol ditekan (izin diminta saat itu); gambar tidak direkam dan tidak dikirim ke mana pun.
 */
export function KameraPindai({ saatTerbaca, langsung = false }: { saatTerbaca: (kode: string) => void; langsung?: boolean }) {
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
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      if (selesai) return; // dibersihkan sebelum pembaca siap (mis. efek diputar ulang): jangan menyalakan kamera
      const pembaca = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: JEDA_BACA_MS });
      const kendali = await pembaca.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (hasil, _galat, ctrl) => {
        if (!hasil || selesai) return;
        selesai = true; ctrl.stop(); setNyala(false); terbaca.current(hasil.getText());
      });
      if (selesai) kendali.stop(); else berhenti = () => kendali.stop();
    })().catch((e: unknown) => {
      setPesan(e instanceof DOMException && e.name === "NotFoundError" ? PESAN_TIDAK_ADA : PESAN_IZIN);
      setNyala(false);
    });
    return () => { selesai = true; berhenti?.(); };
  }, [nyala]);

  return (
    <div className="kamera">
      {nyala ? <video ref={video} muted playsInline aria-label="Pratinjau kamera" /> : (
        <div className="kamera-isi">
          <span>Arahkan barcode atau QR pada KTM ke kamera</span>
          <button type="button" className="btn sm" onClick={() => { setPesan(""); setNyala(true); }}>Nyalakan kamera</button>
          {pesan && <span className="small" role="alert">{pesan}</span>}
        </div>
      )}
    </div>
  );
}
