// Periode (tahun) anggaran: satu-satunya tempat bulan mulai dan rentang periode dihitung. Tanpa akses data; bulan 1-12.

export const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"] as const;
const BULAN_PER_TAHUN = NAMA_BULAN.length;
export const BULAN_MULAI_AWAL = 1;

export const bulanMulaiSah = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= BULAN_PER_TAHUN;

export type PeriodeAnggaran = {
  /** Tahun kalender bulan pertama; dipakai sebagai nama tahun anggaran. */
  tahun: number;
  /** Tanggal pertama periode dan tanggal pertama periode berikutnya (batas atas tidak ikut). */
  dari: string; sampai: string;
  /** "Juli 2026 – Juni 2027". */
  teks: string;
};

const awalBulan = (tahun: number, bulan: number): string => `${tahun}-${String(bulan).padStart(2, "0")}-01`;

/** Periode anggaran yang memuat `hari` (YYYY-MM-DD), untuk bulan pertama `bulanMulai`. */
export function periodeBerjalan(hari: string, bulanMulai: number): PeriodeAnggaran {
  const [teksTahun, teksBulan] = hari.split("-");
  const tahunHari = Number(teksTahun);
  const bulanHari = Number(teksBulan);
  const tahun = bulanHari >= bulanMulai ? tahunHari : tahunHari - 1;
  const bulanAkhir = (bulanMulai + BULAN_PER_TAHUN - 2) % BULAN_PER_TAHUN + 1;
  const tahunAkhir = bulanMulai === BULAN_MULAI_AWAL ? tahun : tahun + 1;
  return {
    tahun, dari: awalBulan(tahun, bulanMulai), sampai: awalBulan(tahun + 1, bulanMulai),
    teks: `${NAMA_BULAN[bulanMulai - 1]} ${tahun} – ${NAMA_BULAN[bulanAkhir - 1]} ${tahunAkhir}`,
  };
}
