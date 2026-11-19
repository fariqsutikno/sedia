-- Tahun anggaran bisa dimulai di bulan mana pun (Pengaturan > Periode anggaran). Baris lama tetap sah tanpa diubah:
-- "mulai" kosong = 1 Januari "tahun" (perilaku sebelumnya), jadi tabel tambah-saja ini tidak disentuh baris-barisnya.
-- Kunci tunggal berpindah dari (tahun, nomor) ke (awal tahun anggaran, nomor) karena tahun peralihan bisa mulai di tahun kalender yang sama dengan tahun sesudahnya.
-- Jalur mundur: DROP INDEX "anggaran_versi_uniq"; ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_uniq" UNIQUE("klinik_id","tahun","nomor"); ALTER TABLE "anggaran_versi" DROP COLUMN "mulai";
ALTER TABLE "anggaran_versi" DROP CONSTRAINT "anggaran_versi_uniq";--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD COLUMN "mulai" date;--> statement-breakpoint
CREATE UNIQUE INDEX "anggaran_versi_uniq" ON "anggaran_versi" USING btree ("klinik_id",coalesce("mulai", make_date("tahun", 1, 1)),"nomor");
