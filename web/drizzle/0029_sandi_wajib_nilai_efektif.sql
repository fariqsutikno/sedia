-- Sandi sementara wajib diganti sendiri (pengguna.wajib_ganti_sandi) dan nilai efektif berkas untuk batas pimpinan (nilai_disetujui, nilai_pimpinan, tahap_sebelum). Baris lama tetap sah: bendera false, kolom nilai kosong.
-- Cek memakai ::text supaya tidak memakai nilai enum baru 0028 di transaksi migrasi yang sama.
-- Jalur mundur: ALTER TABLE "berkas_belanja" DROP CONSTRAINT "berkas_belanja_tahap_sebelum_valid"; DROP COLUMN "tahap_sebelum"; DROP COLUMN "nilai_pimpinan"; DROP COLUMN "nilai_disetujui"; ALTER TABLE "pengguna" DROP COLUMN "wajib_ganti_sandi";
ALTER TABLE "pengguna" ADD COLUMN "wajib_ganti_sandi" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "nilai_disetujui" bigint;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "nilai_pimpinan" bigint;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD COLUMN "tahap_sebelum" "tahap_berkas_belanja";--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_tahap_sebelum_valid" CHECK ("berkas_belanja"."tahap_sebelum" is null or "berkas_belanja"."tahap"::text = 'menunggu_pimpinan');
--> statement-breakpoint
UPDATE "berkas_belanja" SET "nilai_pimpinan" = "nilai_menunggu" WHERE "pimpinan_oleh" IS NOT NULL AND "nilai_menunggu" IS NOT NULL;
