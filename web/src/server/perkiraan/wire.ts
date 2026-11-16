import type { Perkiraan } from "./baca";

export const AI_DISCLAIMER = "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan.";

export const perkiraanKeWire = (p: Perkiraan) => ({
  kelompok: p.kelompok, dipilih: p.dipilih, tahap: p.tahap, mode: p.mode, bulan_data: p.bulanData,
  nyata: p.nyata, ramalan: p.ramalan.map((r) => ({ minggu: r.minggu, angka: r.angka, bawah: r.bawah, atas: r.atas })),
  kasar: p.kasar, faktor: p.faktor, alasan: p.alasan, kalimat_rentang: p.kalimatRentang,
  akurasi: p.akurasi && { meleset: p.akurasi.meleset, cara_lama: p.akurasi.caraLama, di_dalam: p.akurasi.diDalam, dari: p.akurasi.dari },
  ai_disclaimer: AI_DISCLAIMER,
});
