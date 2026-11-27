import { tokenCsrf } from "../belanja/kirim";

const SISI_MAKS_BINGKAI_PX = 1600;
const KUALITAS_JPEG_BINGKAI = 0.85;

/** Satu bingkai video dikirim ke /ktm/baca (OCR angka KTM). NIM yang terbaca, atau null bila belum ada. Melempar bila layanan menolak atau mati. */
export async function bacaNimDariBingkai(video: HTMLVideoElement): Promise<string | null> {
  const skala = Math.min(1, SISI_MAKS_BINGKAI_PX / Math.max(video.videoWidth, video.videoHeight));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(video.videoWidth * skala);
  kanvas.height = Math.round(video.videoHeight * skala);
  kanvas.getContext("2d")!.drawImage(video, 0, 0, kanvas.width, kanvas.height);
  const foto = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/jpeg", KUALITAS_JPEG_BINGKAI));
  if (!foto) return null;
  const r = await fetch("/api/v1/ktm/baca", { method: "POST", headers: { "Content-Type": "image/jpeg", "X-CSRF-Token": tokenCsrf() }, body: foto });
  if (!r.ok) throw new Error(`ktm/baca ${r.status}`);
  return ((await r.json()) as { nim: string | null }).nim;
}
