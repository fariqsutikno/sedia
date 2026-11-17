import { pgEnum, pgTable, text, time } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";

export const profilFasilitas = pgEnum("profil_fasilitas", ["klinik_pratama", "ukk", "pos_perawat"]);
export const modeData = pgEnum("mode_data", ["contoh", "asli"]);
/** Status buka/istirahat/tutup UKK; dibaca Layar TV dan Kios, diubah dari Beranda. */
export const statusUkk = pgEnum("status_ukk", ["buka", "istirahat", "tutup"]);
export const modelLayanan = pgEnum("model_layanan", ["umum", "campuran", "lembaga"]);

// klinik_id of a klinik row = its own id (set by the app on insert).
export const klinik = pgTable("klinik", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  nomorIzin: text("nomor_izin"),
  alamat: text("alamat"),
  apotekerPjNama: text("apoteker_pj_nama"),
  apotekerPjSipa: text("apoteker_pj_sipa"),
  jamBuka: time("jam_buka"),
  jamTutup: time("jam_tutup"),
  logoUrl: text("logo_url"),
  modelLayanan: modelLayanan("model_layanan"),
  zonaWaktu: text("zona_waktu").notNull().default("Asia/Jakarta"),
  profilFasilitas: profilFasilitas("profil_fasilitas").notNull(),
  modeData: modeData("mode_data").notNull().default("contoh"),
  statusUkk: statusUkk("status_ukk").notNull().default("buka"),
  /** Hanya angka, 15 atau 16 digit (Pengaturan › Data UKK). */
  npwp: text("npwp"),
});
