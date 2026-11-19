"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const JEDA_BACA_MS = 250;

// Belum ada di lib.dom TypeScript; hanya Chromium dan Android yang punya (peramban lain: tetap bisa pemindai USB / ketik).
type Pembaca = { detect: (sumber: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type PembacaBaru = new () => Pembaca;
const pembacaBawaan = () => (typeof window === "undefined" ? undefined : (window as unknown as { BarcodeDetector?: PembacaBaru }).BarcodeDetector);

/**
 * Kotak kamera untuk memindai barcode/QR KTM atau kartu berobat. Kamera baru dinyalakan saat tombol ditekan
 * (izin diminta saat itu, bukan saat dialog terbuka); gambar tidak direkam dan tidak dikirim ke mana pun.
 */
export function KameraPindai({ saatTerbaca }: { saatTerbaca: (kode: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [nyala, setNyala] = useState(false);
  const [pesan, setPesan] = useState("");
  const didukung = useSyncExternalStore(() => () => {}, () => !!pembacaBawaan() && !!navigator.mediaDevices?.getUserMedia, () => false);
  const terbaca = useRef(saatTerbaca);
  useEffect(() => { terbaca.current = saatTerbaca; });

  useEffect(() => {
    if (!nyala) return;
    let selesai = false;
    let aliran: MediaStream | undefined;
    let pewaktu: ReturnType<typeof setInterval> | undefined;
    const Pembaca = pembacaBawaan()!;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(async (s) => {
      if (selesai) { s.getTracks().forEach((t) => t.stop()); return; }
      aliran = s;
      video.current!.srcObject = s;
      await video.current!.play();
      const pembaca = new Pembaca();
      pewaktu = setInterval(async () => {
        const temu = await pembaca.detect(video.current!).catch(() => []);
        if (temu[0] && !selesai) { selesai = true; setNyala(false); terbaca.current(temu[0].rawValue); }
      }, JEDA_BACA_MS);
    }).catch(() => { setPesan("Kamera tidak bisa dipakai. Izinkan kamera di peramban, atau pakai pemindai USB / ketik NIM."); setNyala(false); });
    return () => { selesai = true; clearInterval(pewaktu); aliran?.getTracks().forEach((t) => t.stop()); };
  }, [nyala]);

  return (
    <div className="kamera">
      {nyala ? <video ref={video} muted playsInline aria-label="Pratinjau kamera" /> : (
        <div className="kamera-isi">
          <span>{didukung ? "Arahkan barcode KTM ke kamera" : "Kamera tidak tersedia di peramban ini. Pakai pemindai USB atau ketik NIM."}</span>
          {didukung && <button type="button" className="btn sm" onClick={() => { setPesan(""); setNyala(true); }}>Nyalakan kamera</button>}
          {pesan && <span className="small" role="alert">{pesan}</span>}
        </div>
      )}
    </div>
  );
}
