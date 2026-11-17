const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "Sen 9 Nov" dari tanggal kalender YYYY-MM-DD (tanpa zona: hari kalender klinik). */
export function tglPendek(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${BULAN[m - 1]}`;
}

/** Tambah hari kalender ke YYYY-MM-DD. */
export function tambahHari(iso: string, hari: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + hari)).toISOString().split("T")[0];
}

const BULAN_PENUH = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
/** "November 2026" dari YYYY-MM-DD. */
export const bulanTahun = (iso: string): string => {
  const [tahun, bulan] = iso.split("-");
  return `${BULAN_PENUH[Number(bulan) - 1]} ${tahun}`;
};

/** "12 Jan 2026" dari YYYY-MM-DD. */
export function tglLengkap(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
}
/** Nama bulan dari nomor 1-12. */
export const bulanPendek = (bulan: number): string => BULAN[bulan - 1];
export const bulanPenuh = (bulan: number): string => BULAN_PENUH[bulan - 1];

const HARI_PENUH = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
/** "Senin, 9 November 2026" dari YYYY-MM-DD. */
export function tglPanjang(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${HARI_PENUH[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${BULAN_PENUH[m - 1]} ${y}`;
}
