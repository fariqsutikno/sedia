// Rantai hitung pesan, docs/prd-ukk/02-rumus.md §3. Angka disamakan dengan worker/sedia_worker/simulasi.py
// (titik_pesan_dan_isi); bila PRD dan worker berbeda, worker yang diikuti.

export type KelasVen = "V" | "E" | "N";
export type KelasAbc = "A" | "B" | "C";

/** Peluang stok cukup selama menunggu barang, per kelas VEN. */
export const LAYANAN_VEN: Record<KelasVen, number> = { V: 0.99, E: 0.98, N: 0.95 };
export const KELAS_VEN_BAWAAN: KelasVen = "N";
// z = NormalDist().inv_cdf(LAYANAN_VEN), nilai persis dari worker (Python statistics.NormalDist).
export const Z_VEN: Record<KelasVen, number> = { V: 2.3263478740408408, E: 2.053748910631822, N: 1.6448536269514715 };

export const HARI_CEK_STOK = 1; // stok dicek sekali sehari: yang dilindungi = lama tunggu + jeda cek
export const HARI_SETUJU_BELANJA = 3; // PRD §3.2: lama tunggu awal = hari setuju + hari kirim
export const RASIO_SIGMA_LAMA = 0.5; // worker RASIO_SIGMA_L (PRD §3.2 menulis 0,3)
export const JARAK_BELANJA_HARI = 32; // T bawaan (Pengaturan, PRD §3.4)
export const BATAS_POISSON = 10; // kebutuhan selama (T + L) di bawah ini: sebaran normal tidak berlaku
export const KELIPATAN_KEMASAN = 10;
export const HARI_ED_BARU = 365; // batch baru ED 12 bulan
export const BIAYA_SIMPAN_TAHUNAN = 0.2; // PRD §3.4
const BATAS_KUMULATIF_A = 0.7;
const BATAS_KUMULATIF_B = 0.9;

export const lamaTungguAwal = (hariKirim: number): number => HARI_SETUJU_BELANJA + hariKirim;
export const sdLamaAwal = (lama: number): number => RASIO_SIGMA_LAMA * lama;

/** Kuantil Poisson: k terkecil dengan peluang kumulatif >= peluang. */
function kuantilPoisson(peluang: number, rata: number): number {
  let suku = Math.exp(-rata);
  let kumulatif = suku;
  let k = 0;
  while (kumulatif < peluang) {
    k += 1;
    suku *= rata / k;
    kumulatif += suku;
  }
  return k;
}

export type MasukanPesan = {
  d: number; // kebutuhan harian
  sd: number; // simpangan baku kebutuhan harian
  lama: number; // L, hari
  sdLama: number; // σL, hari
  jarak: number; // T, jarak belanja rutin, hari
  ven?: KelasVen;
  stokMinimum?: number; // lantai titik pesan
};

/** Titik pesan (ROP) dan isi-sampai (order-up-to) per obat. Persis titik_pesan_dan_isi di worker. */
export function titikPesanDanIsiSampai(m: MasukanPesan): { titikPesan: number; isiSampai: number } {
  const ven = m.ven ?? KELAS_VEN_BAWAAN;
  const lama = m.lama + HARI_CEK_STOK;
  let rop: number;
  let isi: number;
  if (m.d * (m.jarak + lama) < BATAS_POISSON) {
    rop = m.d > 0 ? kuantilPoisson(LAYANAN_VEN[ven], m.d * lama) : 0;
    isi = m.d > 0 ? kuantilPoisson(LAYANAN_VEN[ven], m.d * (m.jarak + lama)) : 0;
  } else {
    const cadangan = Z_VEN[ven] * Math.sqrt(lama * m.sd ** 2 + m.d ** 2 * m.sdLama ** 2);
    rop = m.d * lama + cadangan;
    isi = m.d * (m.jarak + lama) + cadangan;
  }
  rop = Math.max(rop, m.stokMinimum ?? 0);
  return { titikPesan: rop, isiSampai: Math.max(isi, rop) };
}

/** PRD §3.4: EOQ = √(2·D·B ÷ H); D unit/tahun, B biaya per pesan, H = harga × biaya simpan per tahun. */
export const eoq = (dTahunan: number, biayaPesan: number, harga: number, biayaSimpan = BIAYA_SIMPAN_TAHUNAN): number =>
  Math.sqrt((2 * dTahunan * biayaPesan) / (harga * biayaSimpan));

export type MasukanJumlah = {
  isiSampai: number;
  stokTersedia: number;
  sudahDipesan?: number; // dalam berkas yang belum Diterima
  d: number;
  kelas?: KelasAbc;
  eoq?: number; // dipakai hanya bila kelas A
};

/** Jumlah saran: isi-sampai dikurangi stok, naik ke EOQ (kelas A), kelipatan kemasan, lalu batas ED. */
export function jumlahSaran(m: MasukanJumlah): number {
  let jumlah = Math.max(0, m.isiSampai - m.stokTersedia - (m.sudahDipesan ?? 0));
  if (m.kelas === "A" && m.eoq !== undefined && jumlah > 0 && jumlah < m.eoq) jumlah = m.eoq;
  const kemasan = Math.ceil(jumlah / KELIPATAN_KEMASAN) * KELIPATAN_KEMASAN;
  const batasEd = Math.floor((m.d * HARI_ED_BARU) / KELIPATAN_KEMASAN) * KELIPATAN_KEMASAN;
  return Math.min(kemasan, batasEd);
}

/** PRD §3.6: hari paling lambat mengajukan sebelum stok menyentuh titik pesan. */
export const batasAjukanHari = (stokTersedia: number, titikPesan: number, d: number): number =>
  d > 0 ? Math.max(0, Math.floor((stokTersedia - titikPesan) / d)) : Infinity;

/** PRD §3.5: urut biaya obat keluar 12 bulan; kumulatif <= 70% A, <= 90% B, sisanya C. */
export function kelasAbc(biayaPerObat: { id: string; biaya: number }[]): Map<string, KelasAbc> {
  const total = biayaPerObat.reduce((s, o) => s + o.biaya, 0);
  const hasil = new Map<string, KelasAbc>();
  let kumulatif = 0;
  for (const o of [...biayaPerObat].sort((a, b) => b.biaya - a.biaya)) {
    kumulatif += o.biaya;
    const bagian = total > 0 ? kumulatif / total : 1;
    hasil.set(o.id, bagian <= BATAS_KUMULATIF_A ? "A" : bagian <= BATAS_KUMULATIF_B ? "B" : "C");
  }
  return hasil;
}
