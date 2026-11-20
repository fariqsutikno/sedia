-- Peran Pimpinan: tahap "menunggu_pimpinan" di berkas belanja dan paket bawaan Pimpinan untuk tiap klinik. Baris lama tetap sah: kolom baru kosong, tahap lama tidak berubah.
-- Tidak ada pengguna Pimpinan otomatis; Keuangan menambahkannya di Pengaturan > Pengguna & hak. Isi paket HARUS sama dengan PAKET_BAWAAN.pimpinan di src/db/seed/data.ts (dijaga tes).
-- Jalur mundur: nilai enum tidak bisa dibuang; berkas di tahap menunggu_pimpinan lebih dulu dikembalikan ke diajukan (UPDATE berkas_belanja SET tahap = 'diajukan' WHERE tahap = 'menunggu_pimpinan'), lalu:
--   UPDATE pengguna SET aktif = false WHERE paket_id IN (SELECT id FROM paket WHERE kunci = 'pimpinan'); DELETE FROM paket WHERE kunci = 'pimpinan' AND NOT EXISTS (SELECT 1 FROM pengguna WHERE paket_id = paket.id);
--   ALTER TABLE "berkas_belanja" DROP CONSTRAINT "berkas_belanja_nilai_menunggu_valid"; DROP CONSTRAINT "berkas_belanja_pimpinan_utuh"; DROP CONSTRAINT "berkas_belanja_pimpinan_oleh_fk"; DROP COLUMN "pimpinan_pada"; DROP COLUMN "pimpinan_oleh"; DROP COLUMN "alasan_pimpinan"; DROP COLUMN "nilai_menunggu";
ALTER TYPE "public"."tahap_berkas_belanja" ADD VALUE 'menunggu_pimpinan' BEFORE 'disetujui';--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "nilai_menunggu" bigint;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "alasan_pimpinan" text;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "pimpinan_oleh" uuid;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "pimpinan_pada" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_pimpinan_oleh_fk" FOREIGN KEY ("klinik_id","pimpinan_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_pimpinan_utuh" CHECK (("berkas_belanja"."pimpinan_oleh" is null) = ("berkas_belanja"."pimpinan_pada" is null));--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_nilai_menunggu_valid" CHECK ("berkas_belanja"."nilai_menunggu" is null or "berkas_belanja"."nilai_menunggu" > 0);
--> statement-breakpoint
INSERT INTO "paket" ("klinik_id", "nama", "jenis", "kunci", "izin", "halaman", "menu_hp")
SELECT k."id", 'Pimpinan', 'bawaan', 'pimpinan',
  '{"persetujuan_pimpinan":"setujui","laporan":"lihat"}'::jsonb,
  '["beranda","belanja","anggaran","laporan","aktivitas"]'::jsonb,
  '["beranda","belanja","anggaran","laporan"]'::jsonb
FROM "klinik" k
ON CONFLICT ("klinik_id", "kunci") DO NOTHING;
