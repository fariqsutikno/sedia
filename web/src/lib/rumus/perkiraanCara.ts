// Lima cara menebak: kode model worker → nama awam, penjelasan, nama teknis (PRD perkiraan §3.8).
// Kode dan nama awam mirror worker tampilan.CARA_LAYAR; urutan = urutan kolom di layar.
export type Cara = { kode: string; nama: string; penjelasan: string; teknis: string };

export const CARA: readonly Cara[] = [
  { kode: "snaive", nama: "Cara lama", penjelasan: "Sama dengan pekan yang sama tahun lalu. Jadi pembanding.", teknis: "Seasonal naive" },
  { kode: "ma", nama: "Rata-rata", penjelasan: "Rata-rata beberapa pekan terakhir.", teknis: "Moving average" },
  { kode: "hw", nama: "Pola musiman", penjelasan: "Melihat naik-turun yang berulang tiap tahun, misalnya musim hujan.", teknis: "Holt-Winters" },
  { kode: "glm", nama: "Ikut kalender", penjelasan: "Memperhitungkan ujian, libur, Ramadan, dan musim hujan.", teknis: "Regresi Poisson + kalender" },
  { kode: "gbq", nama: "Belajar banyak faktor", penjelasan: "Belajar dari banyak tanda sekaligus. Butuh data banyak.", teknis: "LightGBM" },
];
export const KODE_CARA_LAMA = "snaive";
export const KODE_RATA_RATA = "ma";
