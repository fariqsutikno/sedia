import { boolean, integer, bigint, pgEnum, pgTable, text, uuid, date, numeric, unique } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";
import { obat } from "./obat";

export const jenisPemasok = pgEnum("jenis_pemasok", ["pbf", "apotek_rekanan", "program"]);

export const pemasok = pgTable("pemasok", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  jenis: jenisPemasok("jenis").notNull(),
  nomorIzin: text("nomor_izin"),
  izinBerlakuSampai: date("izin_berlaku_sampai"),
  apotekerPj: text("apoteker_pj"),
  /** Hanya angka, 15 atau 16 digit; tampil di kartu nota saat terima barang (Katalog › Pemasok mengisinya). */
  npwp: text("npwp"),
  alamat: text("alamat"),
  kontakSales: text("kontak_sales"),
  teleponWa: text("telepon_wa"),
  minOrder: bigint("min_order", { mode: "number" }),
  terminHari: integer("termin_hari"),
  diskon: numeric("diskon", { precision: 5, scale: 2 }),
  ongkir: bigint("ongkir", { mode: "number" }),
  hariKirim: text("hari_kirim"),
  batasJam: text("batas_jam"),
  // Seeded; auto-calculated from receipts arrives in Rencana 7.
  lamaKirimHari: integer("lama_kirim_hari"),
  aktif: boolean("aktif").notNull().default(true),
}, (t) => [unique("pemasok_klinik_id_uniq").on(t.klinikId, t.id)]); // sasaran FK komposit

export const katalogPemasok = pgTable("katalog_pemasok", {
  ...kolomJejak(),
  pemasokId: uuid("pemasok_id").notNull().references(() => pemasok.id),
  obatId: uuid("obat_id").notNull().references(() => obat.id),
  hargaTerakhir: bigint("harga_terakhir", { mode: "number" }),
  fakturTerakhirTgl: date("faktur_terakhir_tgl"),
}, (t) => [unique("katalog_pemasok_uniq").on(t.pemasokId, t.obatId)]);
