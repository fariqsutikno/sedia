import { levelCukup, type IzinPenuh, type KunciIzin, type Level } from "../auth/izin";
import { GalatSedia } from "../galat";
import type { Tahap } from "./dasar";

/** Hak yang memberi giliran pada tiap tahap. Peran ada di data paket; di sini hanya hak yang dibutuhkan aksi tahap itu. */
export const HAK_TAHAP: Record<Tahap, [KunciIzin, Level]> = {
  draf: ["pesanan", "kerjakan"],
  diajukan: ["persetujuan_pesanan", "setujui"],
  menunggu_pimpinan: ["persetujuan_pimpinan", "setujui"],
  disetujui: ["persetujuan_pesanan", "kerjakan"],
  dibelanjakan: ["terima", "kerjakan"],
  talangan: ["persetujuan_pesanan", "setujui"],
  selesai: ["pesanan", "setujui"], // tahap akhir: tidak ada yang punya giliran; tidak dipakai
  dibatalkan: ["pesanan", "setujui"],
};

const TAHAP_BERJALAN: Tahap[] = ["draf", "diajukan", "menunggu_pimpinan", "disetujui", "dibelanjakan", "talangan"];

export const punyaGiliran = (izin: IzinPenuh, tahap: Tahap): boolean =>
  tahap !== "selesai" && tahap !== "dibatalkan" && levelCukup(izin[HAK_TAHAP[tahap][0]], HAK_TAHAP[tahap][1]);

export const tahapGiliran = (izin: IzinPenuh): Tahap[] => TAHAP_BERJALAN.filter((t) => punyaGiliran(izin, t));

/** Boleh membuka halaman Belanja: ikut mengerjakan atau menyetujui salah satu tahap, atau punya hak lihat. */
export const bolehLihatBelanja = (izin: IzinPenuh): boolean =>
  levelCukup(izin.pesanan, "lihat") || levelCukup(izin.persetujuan_pesanan, "lihat") || levelCukup(izin.persetujuan_pimpinan, "lihat");

/** Boleh membuka Anggaran & kas: Keuangan (mengelola) atau pimpinan (hanya membaca). */
export const bolehLihatAnggaran = (izin: IzinPenuh): boolean =>
  levelCukup(izin.persetujuan_pesanan, "setujui") || levelCukup(izin.persetujuan_pimpinan, "lihat");

/** Hak diperiksa di server untuk setiap API Belanja; menyembunyikan tombol hanya kenyamanan. */
export function wajibLihatBelanja(sesi: { izin: IzinPenuh } | null): asserts sesi is { izin: IzinPenuh } {
  if (!sesi || !bolehLihatBelanja(sesi.izin)) throw new GalatSedia("TIDAK_ADA_IZIN");
}
