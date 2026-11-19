export type Baris = (string | number)[];
const SKALA = 2; // gambar tajam di layar rapat
const WARNA = { latar: "#FFFFFF", teks: "#14233A", redup: "#516178", biru: "#1F6FEB", abu: "#9DB0C8", garis: "#D6E4F8" } as const;
const FONT = '"Manrope", system-ui, sans-serif';
const HURUF = { judul: `800 22px ${FONT}`, sub: `500 13px ${FONT}`, isi: `600 13px ${FONT}`, kecil: `600 12px ${FONT}`, kaki: `500 11px ${FONT}` } as const;
// Semua ukuran gambar (piksel) di satu tabel supaya tiap angka bernama.
const TATA = {
  lebar: 900, tepi: 32, judulY: 44, subY: 70, atas: 96, barisTinggi: 34, namaLebar: 230, nilaiLebar: 130, batang: 18, batangGeser: 2, batangMin: 2, teksGeser: 14,
  kolomTinggi: 260, kolomKiri: 48, kolomRuang: 20, kolomLebarMaks: 28, kolomJarak: 12, kolomCelah: 2, labelGeser: 18, legendaGeser: 34, legendaTeks: 44, legendaLebar: 120, legendaKotak: 12, legendaIsi: 18,
  tambahanKolom: 60, kaki: 44, kakiGeser: 16,
} as const;

/** Menggambar batang mendatar (nama, nilai) atau kolom berkelompok (label, beberapa seri) dari tabel hasil, lalu mengunduhnya sebagai PNG. Dibuat di peramban; tidak ada yang dikirim keluar. */
export function gambarGrafik(bentuk: "batang" | "kolom", judul: string, sub: string, kepala: string[], baris: Baris[]): HTMLCanvasElement {
  const { lebar, tepi, atas, barisTinggi } = TATA;
  const tinggi = bentuk === "batang" ? atas + baris.length * barisTinggi + TATA.kaki : atas + TATA.kolomTinggi + TATA.tambahanKolom + TATA.kaki;
  const kanvas = document.createElement("canvas");
  kanvas.width = lebar * SKALA; kanvas.height = tinggi * SKALA;
  const c = kanvas.getContext("2d")!;
  c.scale(SKALA, SKALA);
  c.fillStyle = WARNA.latar; c.fillRect(0, 0, lebar, tinggi);
  c.fillStyle = WARNA.teks; c.font = HURUF.judul; c.fillText(judul, tepi, TATA.judulY);
  c.fillStyle = WARNA.redup; c.font = HURUF.sub; c.fillText(sub, tepi, TATA.subY);
  if (bentuk === "batang") {
    const nilaiKolom = kepala.findIndex((k, i) => i > 0 && baris.every((b) => typeof b[i] === "number"));
    const namaKolom = nilaiKolom > 0 && typeof baris[0]?.[nilaiKolom - 1] === "string" ? nilaiKolom - 1 : 0;
    const maks = Math.max(1, ...baris.map((b) => Number(b[nilaiKolom])));
    const lebarBatang = lebar - tepi * 2 - TATA.namaLebar - TATA.nilaiLebar;
    baris.forEach((b, i) => {
      const y = atas + i * barisTinggi;
      c.fillStyle = WARNA.teks; c.font = HURUF.isi; c.fillText(String(b[namaKolom]), tepi, y + TATA.teksGeser);
      c.fillStyle = WARNA.biru; c.fillRect(tepi + TATA.namaLebar, y + TATA.batangGeser, Math.max(TATA.batangMin, (Number(b[nilaiKolom]) / maks) * lebarBatang), TATA.batang);
      c.fillStyle = WARNA.redup; c.textAlign = "right"; c.fillText(Number(b[nilaiKolom]).toLocaleString("id-ID"), lebar - tepi, y + TATA.teksGeser); c.textAlign = "left";
    });
  } else {
    const seri = kepala.slice(1);
    const maks = Math.max(1, ...baris.flatMap((b) => b.slice(1).map(Number)));
    const lebarKel = (lebar - tepi * 2 - TATA.kolomKiri) / baris.length;
    const dasar = atas + TATA.kolomTinggi;
    const kiri = tepi + TATA.kolomKiri;
    c.strokeStyle = WARNA.garis; c.beginPath(); c.moveTo(kiri, dasar); c.lineTo(lebar - tepi, dasar); c.stroke();
    baris.forEach((b, i) => {
      const lebarBar = Math.min(TATA.kolomLebarMaks, (lebarKel - TATA.kolomJarak) / seri.length);
      seri.forEach((_, s) => {
        const tinggiBar = (Number(b[s + 1]) / maks) * (TATA.kolomTinggi - TATA.kolomRuang);
        c.fillStyle = s === 0 ? WARNA.biru : WARNA.abu;
        c.fillRect(kiri + i * lebarKel + (lebarKel - seri.length * lebarBar) / 2 + s * lebarBar, dasar - tinggiBar, lebarBar - TATA.kolomCelah, tinggiBar);
      });
      c.fillStyle = WARNA.redup; c.font = HURUF.kecil; c.textAlign = "center"; c.fillText(String(b[0]), kiri + i * lebarKel + lebarKel / 2, dasar + TATA.labelGeser); c.textAlign = "left";
    });
    seri.forEach((nama, s) => {
      const x = kiri + s * TATA.legendaLebar;
      c.fillStyle = s === 0 ? WARNA.biru : WARNA.abu; c.fillRect(x, dasar + TATA.legendaGeser, TATA.legendaKotak, TATA.legendaKotak);
      c.fillStyle = WARNA.teks; c.font = HURUF.kecil; c.fillText(nama, x + TATA.legendaIsi, dasar + TATA.legendaTeks);
    });
  }
  c.fillStyle = WARNA.redup; c.font = HURUF.kaki; c.fillText("SEDIA · dihitung di server UKK; tanpa nama dan kamar pasien.", tepi, tinggi - TATA.kakiGeser);
  return kanvas;
}

