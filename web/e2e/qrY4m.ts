import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import QRCode from "qrcode";

const LEBAR = 320;
const TINGGI = 240;
const SKALA = 8;
const MARGIN = 4;
const FRAME = 5;
const HITAM = 16;
const PUTIH = 235;
const NETRAL = 128;

/** Video palsu untuk kamera Chromium (`--use-file-for-fake-video-capture`): QR tetap berisi `teks`, format Y4M I420. */
export function buatVideoQr(teks: string): string {
  const { modules } = QRCode.create(teks, { errorCorrectionLevel: "M" });
  const sisi = (modules.size + MARGIN * 2) * SKALA;
  const kiri = Math.floor((LEBAR - sisi) / 2);
  const atas = Math.floor((TINGGI - sisi) / 2);
  const y = Buffer.alloc(LEBAR * TINGGI, PUTIH);
  for (let py = 0; py < sisi; py++) for (let px = 0; px < sisi; px++) {
    const baris = Math.floor(py / SKALA) - MARGIN;
    const kolom = Math.floor(px / SKALA) - MARGIN;
    const gelap = baris >= 0 && kolom >= 0 && baris < modules.size && kolom < modules.size && modules.get(baris, kolom);
    y[(atas + py) * LEBAR + kiri + px] = gelap ? HITAM : PUTIH;
  }
  const warna = Buffer.alloc((LEBAR / 2) * (TINGGI / 2), NETRAL);
  const potongan = Buffer.concat([Buffer.from("FRAME\n"), y, warna, warna]);
  const berkas = join(mkdtempSync(join(tmpdir(), "sedia-qr-")), "kartu.y4m");
  writeFileSync(berkas, Buffer.concat([Buffer.from(`YUV4MPEG2 W${LEBAR} H${TINGGI} F10:1 Ip A1:1 C420jpeg\n`), ...Array.from({ length: FRAME }, () => potongan)]));
  return berkas;
}
