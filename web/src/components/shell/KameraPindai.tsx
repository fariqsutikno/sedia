"use client";
import { useEffect, useRef, useState } from "react";
import { bacaNimDariBingkai } from "./bacaNimKamera";

const JEDA_BACA_MS = 250;
const JEDA_OCR_MS = 3000; // OCR ±2 detik per bingkai di worker; jeda ini juga memberi barcode/QR kesempatan lebih dulu
// Tanpa ini ponsel sering memberi 640x480: barcode EAN-13 di kemasan kecil terlalu kasar untuk dibaca.
const RESOLUSI_VIDEO = { width: { ideal: 1920 }, height: { ideal: 1080 } };
// Fokus otomatis terus-menerus (bila kamera punya): kartu yang didekatkan sering buram karena fokus terkunci jauh. focusMode belum ada di tipe TS.
const FOKUS_TERUS = { advanced: [{ focusMode: "continuous" }] } as unknown as MediaTrackConstraints;
const PETUNJUK_BAWAAN = "Arahkan barcode atau QR pada KTM ke kamera";
const CADANGAN_IZIN_BAWAAN = "pakai pemindai USB / ketik NIM";
const CADANGAN_TIDAK_ADA_BAWAAN = "pakai pemindai USB atau ketik NIM";
const pesanIzin = (cadangan: string) => `Kamera belum diizinkan. Klik ikon kamera di bilah alamat peramban lalu pilih Izinkan, atau ${cadangan}.`;
const pesanTidakAda = (cadangan: string) => `Kamera tidak ditemukan di perangkat ini. ${cadangan.charAt(0).toUpperCase()}${cadangan.slice(1)}.`;


// Pembaca bawaan peramban (Chrome Android, macOS) jauh lebih tahan terhadap QR padat, buram, atau berkilap daripada zxing.
// Hanya untuk kode kotak; barcode garis tetap lewat zxing agar GS1 kemasan obat terurai seperti sebelumnya.
type DetektorKode = { detect: (sumber: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const FORMAT_KOTAK = ["qr_code", "data_matrix", "aztec", "pdf417"];
async function buatDetektorKotak(): Promise<DetektorKode | null> {
  const Kelas = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): DetektorKode; getSupportedFormats: () => Promise<string[]> } }).BarcodeDetector;
  if (!Kelas) return null;
  const formats = (await Kelas.getSupportedFormats()).filter((f) => FORMAT_KOTAK.includes(f));
  return formats.length ? new Kelas({ formats }) : null;
}

/**
 * Kotak kamera untuk memindai barcode atau QR pada KTM atau kartu berobat, di semua peramban (pembaca zxing dimuat saat dipakai).
 * GS1 diasumsikan (ASSUME_GS1) agar barcode kemasan obat terurai, tanpa membatasi format.
 * `petunjuk` mengganti teks arahan; `pesanCadangan` (frasa huruf kecil, mis. "ketik kode") mengganti anjuran pemindai USB / ketik NIM pada pesan galat.
 * Kamera baru menyala setelah tombol ditekan (izin diminta saat itu); gambar tidak direkam dan tidak dikirim ke mana pun.
 */
export function KameraPindai({ saatTerbaca, langsung = false, petunjuk = PETUNJUK_BAWAAN, pesanCadangan, bacaAngkaKtm = false }: {
  saatTerbaca: (kode: string) => void; langsung?: boolean; petunjuk?: string; pesanCadangan?: string;
  /** KTM tanpa barcode/QR yang terbaca: angka NIM yang tercetak dibaca lewat OCR di server, hasilnya dikirim ke saatTerbaca sebagai NIM. */
  bacaAngkaKtm?: boolean;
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
      const pembaca = new BrowserMultiFormatReader(new Map([[DecodeHintType.ASSUME_GS1, true], [DecodeHintType.TRY_HARDER, true]]), { delayBetweenScanAttempts: JEDA_BACA_MS });
      const kendali = await pembaca.decodeFromConstraints({ video: { facingMode: "environment", ...RESOLUSI_VIDEO, ...FOKUS_TERUS } }, video.current!, (hasil, _galat, ctrl) => {
        if (!hasil || selesai) return;
        selesai = true; ctrl.stop(); setNyala(false); terbaca.current(hasil.getText());
      });
      const detektor = await buatDetektorKotak().catch(() => null);
      const putar = detektor && setInterval(() => {
        if (selesai || !video.current) return;
        detektor.detect(video.current).then(([kode]) => {
          if (!kode?.rawValue || selesai) return;
          selesai = true; kendali.stop(); setNyala(false); terbaca.current(kode.rawValue);
        }).catch(() => undefined); // satu bingkai gagal dibaca: coba lagi di putaran berikut
      }, JEDA_BACA_MS);
      let ocrJalan = false;
      let ocrMati = false;
      const putarOcr = bacaAngkaKtm && setInterval(() => {
        if (selesai || ocrJalan || ocrMati || !video.current?.videoWidth) return;
        ocrJalan = true;
        bacaNimDariBingkai(video.current).then((nim) => {
          if (!nim || selesai) return;
          selesai = true; kendali.stop(); setNyala(false); terbaca.current(nim);
        }).catch(() => { ocrMati = true; }) // layanan baca foto mati atau menolak: berhenti mencoba, barcode/QR tetap jalan
          .finally(() => { ocrJalan = false; });
      }, JEDA_OCR_MS);
      const hentikan = () => { if (putar) clearInterval(putar); if (putarOcr) clearInterval(putarOcr); kendali.stop(); };
      if (selesai) hentikan(); else berhenti = hentikan;
    })().catch((e: unknown) => {
      setPesan(e instanceof DOMException && e.name === "NotFoundError"
        ? pesanTidakAda(pesanCadangan ?? CADANGAN_TIDAK_ADA_BAWAAN) : pesanIzin(pesanCadangan ?? CADANGAN_IZIN_BAWAAN));
      setNyala(false);
    });
    return () => { selesai = true; berhenti?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- pesanCadangan dan bacaAngkaKtm tetap selama kamera hidup; menyalakan ulang kamera karenanya tidak perlu
  }, [nyala]);

  return (
    <div className="kamera">
      {nyala ? <><video ref={video} muted playsInline aria-label="Pratinjau kamera" /><span className="small muted">{bacaAngkaKtm ? "Arahkan barcode/QR, atau angka NIM di KTM, ke kamera. Jarak sekitar 15–25 cm, hindari pantulan lampu." : "Jarak sekitar 15–25 cm, kode memenuhi sepertiga layar, hindari pantulan lampu."}</span></> : (
        <div className="kamera-isi">
          <span>{petunjuk}</span>
          <button type="button" className="btn sm" onClick={() => { setPesan(""); setNyala(true); }}>Nyalakan kamera</button>
          {pesan && <span className="small" role="alert">{pesan}</span>}
        </div>
      )}
    </div>
  );
}
