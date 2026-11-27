import { bigint, boolean, check, date, foreignKey, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { AMBANG_PERINGATAN_BAWAAN } from "../../lib/rumus/anggaran";
import { kolomJejak } from "../kolom";
import { obat } from "./obat";
import { pengguna } from "./orang";
import { pemasok } from "./pengadaan";

export const jenisBerkas = pgEnum("jenis_berkas_belanja", ["rutin", "mendesak", "talangan"]);
// Rutin/mendesak: draf → diajukan → [menunggu_pimpinan, hanya bila nilai di atas batas pimpinan] → disetujui → dibelanjakan → selesai. Talangan: talangan → selesai.
// Perawat boleh membatalkan selama draf atau diajukan (→ dibatalkan, akhir). Tidak ada jalan mundur selain Kembalikan (ke draf, oleh Keuangan; ke diajukan, oleh pimpinan atau Keuangan menarik kembali).
export const tahapBerkas = pgEnum("tahap_berkas_belanja", ["draf", "diajukan", "menunggu_pimpinan", "disetujui", "dibelanjakan", "selesai", "talangan", "dibatalkan"]);
export const asalBaris = pgEnum("asal_baris_belanja", ["sedia", "perawat"]);
export const putusanBaris = pgEnum("putusan_baris_belanja", ["setuju", "kurang", "tunda"]);
export const statusBeli = pgEnum("status_beli_belanja", ["belum", "dibeli", "dipesan", "tidak_tersedia"]);
export const sumberNota = pgEnum("sumber_nota", ["dana_belanja", "talangan", "koreksi"]);

export const berkasBelanja = pgTable("berkas_belanja", {
  ...kolomJejak(),
  no: text("no").notNull(), // PB-{yymm}-{urut}
  jenis: jenisBerkas("jenis").notNull(),
  judul: text("judul").notNull(),
  tahap: tahapBerkas("tahap").notNull().default("draf"),
  alasanTolak: text("alasan_tolak"),
  tenggat: date("tenggat"), // batas ajukan, hanya saat draf
  diajukanOleh: uuid("diajukan_oleh"),
  diajukanPada: timestamp("diajukan_pada", { withTimezone: true }),
  diputusOleh: uuid("diputus_oleh"),
  diputusPada: timestamp("diputus_pada", { withTimezone: true }),
  disetujuiSendiri: boolean("disetujui_sendiri").notNull().default(false), // 04-fitur-tambahan §1.4: fasilitas satu pengguna
  // Tahap pimpinan: nilai yang diputus Keuangan (dibekukan selama menunggu), alasan terakhir pimpinan mengembalikan, dan pimpinan yang menyetujui (dari akun).
  nilaiMenunggu: bigint("nilai_menunggu", { mode: "number" }),
  nilaiDisetujui: bigint("nilai_disetujui", { mode: "number" }), // nilai saat Keuangan menyetujui (dibekukan); kosong pada berkas lama dan talangan
  nilaiPimpinan: bigint("nilai_pimpinan", { mode: "number" }), // nilai tertinggi yang sudah disetujui pimpinan; kosong = belum pernah
  tahapSebelum: tahapBerkas("tahap_sebelum"), // hanya saat menunggu_pimpinan karena kelebihan nota/talangan: tahap yang dipulihkan sesudah diputus
  alasanPimpinan: text("alasan_pimpinan"),
  pimpinanOleh: uuid("pimpinan_oleh"),
  pimpinanPada: timestamp("pimpinan_pada", { withTimezone: true }),
}, (t) => [
  unique("berkas_belanja_no_uniq").on(t.klinikId, t.no),
  unique("berkas_belanja_klinik_id_uniq").on(t.klinikId, t.id),
  foreignKey({ name: "berkas_belanja_diajukan_oleh_fk", columns: [t.klinikId, t.diajukanOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "berkas_belanja_diputus_oleh_fk", columns: [t.klinikId, t.diputusOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "berkas_belanja_pimpinan_oleh_fk", columns: [t.klinikId, t.pimpinanOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  check("berkas_belanja_pimpinan_utuh", sql`(${t.pimpinanOleh} is null) = (${t.pimpinanPada} is null)`),
  check("berkas_belanja_tahap_sebelum_valid", sql`${t.tahapSebelum} is null or ${t.tahap} = 'menunggu_pimpinan'`),
  check("berkas_belanja_nilai_menunggu_valid", sql`${t.nilaiMenunggu} is null or ${t.nilaiMenunggu} > 0`),
]);

export const nota = pgTable("nota", {
  ...kolomJejak(),
  no: text("no").notNull(), // NT-{yymm}-{urut}; koreksi: {no nota asal}-K{n}
  berkasId: uuid("berkas_id").notNull(),
  pemasokId: uuid("pemasok_id"), // null = tempat beli di luar katalog pemasok
  tempatBeli: text("tempat_beli").notNull(),
  tanggal: date("tanggal").notNull(),
  nilai: bigint("nilai", { mode: "number" }).notNull(), // koreksi: selisih bertanda terhadap nilai efektif sebelumnya
  sumber: sumberNota("sumber").notNull(),
  dicatatOleh: uuid("dicatat_oleh").notNull(),
  diterimaOleh: uuid("diterima_oleh"),
  diterimaPada: timestamp("diterima_pada", { withTimezone: true }),
  diterimaSendiri: boolean("diterima_sendiri").notNull().default(false),
  koreksiDariId: uuid("koreksi_dari_id"),
  alasanKoreksi: text("alasan_koreksi"),
  fotoKunci: text("foto_kunci"), // kunci berkas di penyimpanan; belum dipakai sampai modul foto ada
  hasilBaca: jsonb("hasil_baca"), // keluaran mentah baca foto ✦ (src/server/layananLuar/bacaNota.ts)
}, (t) => [
  unique("nota_no_uniq").on(t.klinikId, t.no),
  unique("nota_klinik_id_uniq").on(t.klinikId, t.id),
  foreignKey({ name: "nota_berkas_fk", columns: [t.klinikId, t.berkasId], foreignColumns: [berkasBelanja.klinikId, berkasBelanja.id] }),
  foreignKey({ name: "nota_pemasok_fk", columns: [t.klinikId, t.pemasokId], foreignColumns: [pemasok.klinikId, pemasok.id] }),
  foreignKey({ name: "nota_dicatat_oleh_fk", columns: [t.klinikId, t.dicatatOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "nota_diterima_oleh_fk", columns: [t.klinikId, t.diterimaOleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "nota_koreksi_dari_fk", columns: [t.klinikId, t.koreksiDariId], foreignColumns: [t.klinikId, t.id] }),
  check("nota_koreksi_utuh", sql`(${t.sumber} = 'koreksi') = (${t.koreksiDariId} is not null and ${t.alasanKoreksi} is not null)`),
  check("nota_nilai_valid", sql`(${t.sumber} = 'koreksi' and ${t.nilai} <> 0) or (${t.sumber} <> 'koreksi' and ${t.nilai} > 0)`),
  check("nota_diterima_utuh", sql`(${t.diterimaOleh} is null) = (${t.diterimaPada} is null)`),
]);

export const barisBelanja = pgTable("baris_belanja", {
  ...kolomJejak(),
  berkasId: uuid("berkas_id").notNull(),
  obatId: uuid("obat_id").notNull(),
  qty: integer("qty").notNull(), // jumlah diusulkan perawat
  qtyAwal: integer("qty_awal").notNull(), // saran SEDIA ✦ saat baris dibuat; pembanding "diubah dari"
  asal: asalBaris("asal").notNull(),
  alasan: text("alasan"),
  rinci: text("rinci"), // kalimat hitungan saran, ditulis sekali dari rumus
  dihapus: boolean("dihapus").notNull().default(false), // tidak ada hapus: baris dibuang perawat tetap ada untuk Reset
  putusan: putusanBaris("putusan").notNull().default("setuju"),
  qtyDisetujui: integer("qty_disetujui").notNull(),
  alasanPutusan: text("alasan_putusan"),
  status: statusBeli("status").notNull().default("belum"),
  tempatPesan: text("tempat_pesan"),
  notaId: uuid("nota_id"),
  qtyBeli: integer("qty_beli"),
  hargaBeli: bigint("harga_beli", { mode: "number" }),
  qtyDiterima: integer("qty_diterima"),
  ed: date("ed"), // hari terakhir bulan ED
}, (t) => [
  unique("baris_belanja_obat_uniq").on(t.berkasId, t.obatId),
  unique("baris_belanja_klinik_id_uniq").on(t.klinikId, t.id),
  foreignKey({ name: "baris_belanja_berkas_fk", columns: [t.klinikId, t.berkasId], foreignColumns: [berkasBelanja.klinikId, berkasBelanja.id] }),
  foreignKey({ name: "baris_belanja_obat_fk", columns: [t.klinikId, t.obatId], foreignColumns: [obat.klinikId, obat.id] }),
  foreignKey({ name: "baris_belanja_nota_fk", columns: [t.klinikId, t.notaId], foreignColumns: [nota.klinikId, nota.id] }),
  check("baris_belanja_qty_valid", sql`${t.qty} >= 0 and ${t.qtyAwal} >= 0 and ${t.qtyDisetujui} between 0 and ${t.qty}`),
  check("baris_belanja_beli_utuh", sql`(${t.status} = 'dibeli') = (${t.notaId} is not null and ${t.qtyBeli} is not null and ${t.hargaBeli} is not null)`),
  check("baris_belanja_terima_valid", sql`${t.qtyDiterima} is null or (${t.status} = 'dibeli' and ${t.qtyDiterima} between 0 and ${t.qtyBeli})`),
]);

// Riwayat harga beli per obat dan tempat beli; harga terakhir = baris terbaru (satu sumber untuk komitmen dan saran).
export const hargaBeli = pgTable("harga_beli", {
  ...kolomJejak(),
  obatId: uuid("obat_id").notNull(),
  pemasokId: uuid("pemasok_id"),
  tempatBeli: text("tempat_beli").notNull(),
  harga: bigint("harga", { mode: "number" }).notNull(),
  mulai: date("mulai").notNull(),
  oleh: uuid("oleh").notNull(),
  notaId: uuid("nota_id"),
}, (t) => [
  foreignKey({ name: "harga_beli_obat_fk", columns: [t.klinikId, t.obatId], foreignColumns: [obat.klinikId, obat.id] }),
  foreignKey({ name: "harga_beli_pemasok_fk", columns: [t.klinikId, t.pemasokId], foreignColumns: [pemasok.klinikId, pemasok.id] }),
  foreignKey({ name: "harga_beli_oleh_fk", columns: [t.klinikId, t.oleh], foreignColumns: [pengguna.klinikId, pengguna.id] }),
  foreignKey({ name: "harga_beli_nota_fk", columns: [t.klinikId, t.notaId], foreignColumns: [nota.klinikId, nota.id] }),
  check("harga_beli_positif", sql`${t.harga} > 0`),
]);

// Satu baris per klinik, dibuat saat pertama diubah. batas_talangan null = tidak dibatasi; batas_pimpinan null = tidak ada.
export const pengaturanUang = pgTable("pengaturan_uang", {
  ...kolomJejak(),
  batasTalangan: bigint("batas_talangan", { mode: "number" }),
  batasPimpinan: bigint("batas_pimpinan", { mode: "number" }),
  ambangPeringatanSisa: bigint("ambang_peringatan_sisa", { mode: "number" }).notNull().default(AMBANG_PERINGATAN_BAWAAN),
}, (t) => [
  unique("pengaturan_uang_klinik_uniq").on(t.klinikId),
  check("pengaturan_uang_batas_positif", sql`${t.batasTalangan} is null or ${t.batasTalangan} > 0`),
  check("pengaturan_uang_pimpinan_positif", sql`${t.batasPimpinan} is null or ${t.batasPimpinan} > 0`),
  check("pengaturan_uang_ambang_tak_negatif", sql`${t.ambangPeringatanSisa} >= 0`),
]);
