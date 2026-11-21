import { bigint, boolean, date, foreignKey, index, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { kolomJejak } from "../kolom";
import { pemasok } from "./pengadaan";

export const golonganObat = pgEnum("golongan_obat", ["bebas", "bebas_terbatas", "keras"]);
export const golongan = pgEnum("golongan", ["biasa", "oot", "prekursor", "psikotropika", "narkotika"]);
export const merekFlag = pgEnum("merek_flag", ["generik", "bermerek"]);
export const lokasiBatch = pgEnum("lokasi_batch", ["gudang", "ruang_periksa"]);
export const statusBatch = pgEnum("status_batch", [
  "SIAP_PAKAI", "PERLU_DIPAKAI_DULU", "KARANTINA", "KEDALUWARSA", "HABIS", "DITAHAN",
]);
export const jenisMutasi = pgEnum("jenis_mutasi", [
  "masuk", "keluar_resep", "keluar_ruang", "retur_pasien", "retur_pbf", "karantina", "pemusnahan", "penyesuaian",
]);

export const kelompokPenyakit = pgTable("kelompok_penyakit", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  kodeIcd10Prefixes: text("kode_icd10_prefixes").array().notNull().default([]),
  aktif: boolean("aktif").notNull().default(true),
  // §14.2: table order is meaningful (first matching prefix wins), so it is stored, not inferred from created_at.
  urutan: integer("urutan").notNull().default(0),
});

export const obat = pgTable("obat", {
  ...kolomJejak(),
  nama: text("nama").notNull(),
  kodeKfa: text("kode_kfa"),
  golonganObat: golonganObat("golongan_obat").notNull(),
  zatAktif: text("zat_aktif"),
  kekuatan: text("kekuatan"),
  bentuk: text("bentuk"),
  kelasTerapi: text("kelas_terapi"),
  satuanJual: text("satuan_jual").notNull(),
  kemasanBeli: text("kemasan_beli"),
  isiKemasan: numeric("isi_kemasan", { precision: 12, scale: 2 }),
  golongan: golongan("golongan").notNull().default("biasa"),
  merekFlag: merekFlag("merek_flag").notNull().default("generik"),
  formularium: boolean("formularium").notNull().default(false),
  stokMinimum: numeric("stok_minimum", { precision: 12, scale: 2 }).notNull().default("0"),
  rak: text("rak"),
  kelompokPenyakitId: uuid("kelompok_penyakit_id").references(() => kelompokPenyakit.id),
  // [ASUMSI] Q29: fallback price only; stock value uses batch.harga_beli.
  hargaBeliAcuan: bigint("harga_beli_acuan", { mode: "number" }),
  pemasokUtamaId: uuid("pemasok_utama_id").references(() => pemasok.id),
  aktif: boolean("aktif").notNull().default(true),
}, (t) => [index("obat_klinik_nama_idx").on(t.klinikId, t.nama), unique("obat_klinik_id_uniq").on(t.klinikId, t.id)]); // sasaran FK komposit

// Satu obat boleh punya banyak kode kemasan (generik banyak pabrik, strip/dus); kode sudah dinormalkan (src/lib/barcode.ts).
export const barcodeObat = pgTable("barcode_obat", {
  ...kolomJejak(),
  obatId: uuid("obat_id").notNull(),
  kode: text("kode").notNull(),
}, (t) => [
  unique("barcode_obat_klinik_kode_uniq").on(t.klinikId, t.kode),
  index("barcode_obat_obat_idx").on(t.obatId),
  foreignKey({ name: "barcode_obat_obat_fk", columns: [t.klinikId, t.obatId], foreignColumns: [obat.klinikId, obat.id] }),
]);

export const batch = pgTable("batch", {
  ...kolomJejak(),
  obatId: uuid("obat_id").notNull().references(() => obat.id),
  noBatch: text("no_batch").notNull(),
  ed: date("ed").notNull(),
  lokasi: lokasiBatch("lokasi").notNull().default("gudang"),
  status: statusBatch("status").notNull().default("SIAP_PAKAI"),
  hargaBeli: bigint("harga_beli", { mode: "number" }),
  penerimaanDetailId: uuid("penerimaan_detail_id"), // FK added with penerimaan_detail (Rencana 7)
}, (t) => [
  index("batch_obat_idx").on(t.obatId, t.status, t.ed),
  unique("batch_no_batch_uniq").on(t.klinikId, t.obatId, t.noBatch),
]);

export const mutasiStok = pgTable("mutasi_stok", {
  ...kolomJejak(),
  batchId: uuid("batch_id").notNull().references(() => batch.id),
  jenis: jenisMutasi("jenis").notNull(),
  jumlah: numeric("jumlah", { precision: 12, scale: 2 }).notNull(), // signed
  dokumenJenis: text("dokumen_jenis"),
  dokumenId: uuid("dokumen_id"),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("mutasi_batch_idx").on(t.batchId), index("mutasi_klinik_waktu_idx").on(t.klinikId, t.waktu)]);
