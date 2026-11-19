import QRCode from "qrcode";
import type { ProfilWire } from "./tipe";

export const AWALAN_KARTU = "SEDIA:"; // dibaca pemindai kios dan DialogPindai
export type BarisKartu = { label: string; nilai: string; alergi?: boolean };

/** Isi kartu, satu sumber untuk pratinjau layar dan berkas PDF. */
export function barisKartu(p: ProfilWire): BarisKartu[] {
  const k = p.klinis;
  const adaAlergi = !!k?.alergi?.length;
  const alergi: BarisKartu = { label: "Alergi", nilai: adaAlergi ? k!.alergi!.join(", ") : "Tidak ada", alergi: adaAlergi };
  const darah: BarisKartu = { label: "Gol. darah", nilai: k?.golongan_darah || "—" };
  return p.jenis === "mahasiswi"
    ? [{ label: "NIM", nilai: p.nomor }, { label: "Prodi", nilai: `${p.unit} · ${p.angkatan ?? "—"}` }, { label: "Asrama", nilai: `${p.asrama ?? "—"} · ${p.kamar ?? "—"}` }, darah, alergi]
    : [{ label: "NIP", nilai: p.nomor }, { label: "Unit", nilai: p.unit }, darah, alergi];
}

// Ukuran kartu KTP. Jarak dalam satuan "cqw" prototipe (1 cqw = 1% lebar kartu), warna RGB, semuanya satu tabel supaya tiap angka bernama.
const TATA = {
  lebarMm: 85.6, tinggiMm: 54, garisMm: 0.2, radiusCqw: 3.5,
  kop: { lebarSumber: 83.6, x: 5.03, y: 4.14, lebar: 34, tinggi: 8, kiri: 5, atas: 4.5 },
  judul: { kanan: 95, y: 7.4, ukuran: 2.6, jarakHuruf: 0.3 },
  unit: { y: 10.6, ukuran: 2.2 },
  nama: { x: 5, y: 22, ukuran: 4.6, lebarMaks: 65 },
  baris: { y: 28.2, jarak: 4.6, ukuran: 2.5, nilaiX: 23.4, nilaiLebarMaks: 45 },
  qr: { x: 73, y: 18, sisi: 22, pikselSisi: 600 },
  kaki: { tinggi: 7.5, batasEmas: 42, ukuran: 2.3, turunMm: 0.8 },
  warna: { biru: "#1553B8", emas: "#B8913F", teks: "#14233A", abu: "#516178", merah: "#B3261E", garis: "#D6E4F8", kakiEmas: "#A97F35", kakiBiru: "#0E47B8", putih: "#FFFFFF" },
} as const;
const { warna: W } = TATA;
const CQW_PER_LEBAR = 100;
const TITIK_PER_INCI = 72, MM_PER_INCI = 25.4;
const PT_PER_MM = TITIK_PER_INCI / MM_PER_INCI;
const cqwKeMm = (cqw: number) => (cqw * TATA.lebarMm) / CQW_PER_LEBAR;
const mm = cqwKeMm;
const pt = (cqw: number) => cqwKeMm(cqw) * PT_PER_MM;

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, gagal) => { const g = new Image(); g.onload = () => ok(g); g.onerror = () => gagal(new Error(`gagal memuat ${src}`)); g.src = src; });
}

/** Potongan kop STDI (logo kiri atas) dari berkas kop surat, sama dengan yang dipakai pratinjau layar. */
async function logoKop(): Promise<string> {
  const { lebarSumber, x, y, lebar, tinggi } = TATA.kop;
  const kop = await muatGambar("/kop-stdi.png");
  const skala = kop.naturalWidth / lebarSumber;
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(lebar * skala); kanvas.height = Math.round(tinggi * skala);
  kanvas.getContext("2d")!.drawImage(kop, x * skala, y * skala, kanvas.width, kanvas.height, 0, 0, kanvas.width, kanvas.height);
  return kanvas.toDataURL("image/png");
}

/** Membuat dan mengunduh berkas PDF kartu berobat (85,6 × 54 mm). Pustaka PDF dimuat saat dipakai. */
export async function unduhKartuPdf(p: ProfilWire): Promise<void> {
  const { lebarMm, tinggiMm, kop, judul, unit, nama, baris, qr: tataQr, kaki } = TATA;
  const [{ jsPDF }, logo, gambarQr] = await Promise.all([
    import("jspdf"), logoKop(),
    QRCode.toDataURL(`${AWALAN_KARTU}${p.nomor}`, { margin: 0, width: tataQr.pikselSisi, errorCorrectionLevel: "M" }),
  ]);
  const d = new jsPDF({ unit: "mm", format: [lebarMm, tinggiMm], orientation: "landscape" });
  d.setDrawColor(W.garis); d.setLineWidth(TATA.garisMm);
  d.roundedRect(TATA.garisMm / 2, TATA.garisMm / 2, lebarMm - TATA.garisMm, tinggiMm - TATA.garisMm, mm(TATA.radiusCqw), mm(TATA.radiusCqw));
  d.addImage(logo, "PNG", mm(kop.kiri), mm(kop.atas), mm(kop.lebar), mm(kop.tinggi));
  d.setFont("helvetica", "bold"); d.setFontSize(pt(judul.ukuran)); d.setTextColor(W.biru);
  d.text("KARTU BEROBAT", mm(judul.kanan), mm(judul.y), { align: "right", charSpace: judul.jarakHuruf });
  d.setFont("helvetica", "normal"); d.setFontSize(pt(unit.ukuran)); d.setTextColor(W.emas);
  d.text("Unit Kesehatan Kampus · Asrama Putri", mm(judul.kanan), mm(unit.y), { align: "right" });
  d.setFont("helvetica", "bold"); d.setFontSize(pt(nama.ukuran)); d.setTextColor(W.teks);
  d.text(p.nama, mm(nama.x), mm(nama.y), { maxWidth: mm(nama.lebarMaks) });
  d.setFontSize(pt(baris.ukuran));
  barisKartu(p).forEach((b, i) => {
    const y = mm(baris.y + i * baris.jarak);
    d.setFont("helvetica", "normal"); d.setTextColor(W.abu); d.text(b.label, mm(nama.x), y);
    d.setFont("helvetica", "bold"); d.setTextColor(b.alergi ? W.merah : W.teks); d.text(b.nilai, mm(baris.nilaiX), y, { maxWidth: mm(baris.nilaiLebarMaks) });
  });
  d.addImage(gambarQr, "PNG", mm(tataQr.x), mm(tataQr.y), mm(tataQr.sisi), mm(tataQr.sisi));
  const tinggiKaki = mm(kaki.tinggi), yKaki = tinggiMm - tinggiKaki;
  d.setFillColor(W.kakiEmas); d.rect(0, yKaki, mm(kaki.batasEmas), tinggiKaki, "F");
  d.setFillColor(W.kakiBiru); d.rect(mm(kaki.batasEmas), yKaki, lebarMm - mm(kaki.batasEmas), tinggiKaki, "F");
  d.setFont("helvetica", "bold"); d.setFontSize(pt(kaki.ukuran)); d.setTextColor(W.putih);
  d.text("SEDIA · pindai QR di kios untuk ambil nomor", mm(judul.kanan), yKaki + tinggiKaki / 2 + kaki.turunMm, { align: "right" });
  d.save(`kartu-berobat-${p.nomor}.pdf`);
}
