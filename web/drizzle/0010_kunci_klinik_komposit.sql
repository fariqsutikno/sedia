ALTER TABLE "kunjungan" DROP CONSTRAINT "kunjungan_hari_surat_1_3";--> statement-breakpoint
ALTER TABLE "anggaran_versi" DROP CONSTRAINT "anggaran_versi_oleh_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "dana_masuk" DROP CONSTRAINT "dana_masuk_dicatat_oleh_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "lpj_bulanan" DROP CONSTRAINT "lpj_bulanan_dicatat_oleh_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "talangan" DROP CONSTRAINT "talangan_dibayar_oleh_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "talangan" DROP CONSTRAINT "talangan_pemasok_id_pemasok_id_fk";
--> statement-breakpoint
ALTER TABLE "talangan" DROP CONSTRAINT "talangan_diganti_oleh_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "kunjungan" DROP CONSTRAINT "kunjungan_pasien_id_pasien_id_fk";
--> statement-breakpoint
ALTER TABLE "kunjungan" DROP CONSTRAINT "kunjungan_perawat_id_pengguna_id_fk";
--> statement-breakpoint
ALTER TABLE "wali" DROP CONSTRAINT "wali_pasien_id_pasien_id_fk";
--> statement-breakpoint
ALTER TABLE "talangan" ALTER COLUMN "pemasok_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "talangan" ADD COLUMN "tempat_beli" text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "talangan" SET "tempat_beli" = (SELECT "nama" FROM "pemasok" WHERE "pemasok"."id" = "talangan"."pemasok_id");--> statement-breakpoint
ALTER TABLE "talangan" ALTER COLUMN "tempat_beli" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_klinik_id_uniq" UNIQUE("klinik_id","id");--> statement-breakpoint
ALTER TABLE "pemasok" ADD CONSTRAINT "pemasok_klinik_id_uniq" UNIQUE("klinik_id","id");--> statement-breakpoint
ALTER TABLE "pasien" ADD CONSTRAINT "pasien_klinik_id_uniq" UNIQUE("klinik_id","id");--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_oleh_fk" FOREIGN KEY ("klinik_id","oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dana_masuk" ADD CONSTRAINT "dana_masuk_dicatat_oleh_fk" FOREIGN KEY ("klinik_id","dicatat_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lpj_bulanan" ADD CONSTRAINT "lpj_bulanan_dicatat_oleh_fk" FOREIGN KEY ("klinik_id","dicatat_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_dibayar_oleh_fk" FOREIGN KEY ("klinik_id","dibayar_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_diganti_oleh_fk" FOREIGN KEY ("klinik_id","diganti_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_pemasok_fk" FOREIGN KEY ("klinik_id","pemasok_id") REFERENCES "public"."pemasok"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_pasien_fk" FOREIGN KEY ("klinik_id","pasien_id") REFERENCES "public"."pasien"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_perawat_fk" FOREIGN KEY ("klinik_id","perawat_id") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wali" ADD CONSTRAINT "wali_pasien_fk" FOREIGN KEY ("klinik_id","pasien_id") REFERENCES "public"."pasien"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_nilai_nonnegatif" CHECK ("anggaran_versi"."nilai" >= 0);--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_nomor_nonnegatif" CHECK ("anggaran_versi"."nomor" >= 0);--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_alasan_terisi" CHECK ("anggaran_versi"."alasan" <> '');--> statement-breakpoint
ALTER TABLE "lpj_bulanan" ADD CONSTRAINT "lpj_diserahkan_utuh" CHECK (("lpj_bulanan"."diserahkan_pada" is null and "lpj_bulanan"."diserahkan_kepada" is null and "lpj_bulanan"."dicatat_oleh" is null) or ("lpj_bulanan"."diserahkan_pada" is not null and "lpj_bulanan"."diserahkan_kepada" is not null and "lpj_bulanan"."dicatat_oleh" is not null));--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_hari_surat_valid" CHECK ("kunjungan"."hari_surat" is null or "kunjungan"."hari_surat" between 1 and 3);--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_selesai_setelah_mulai" CHECK ("kunjungan"."selesai" is null or "kunjungan"."selesai" >= "kunjungan"."mulai");--> statement-breakpoint
ALTER TABLE "wali" ADD CONSTRAINT "wali_urutan_positif" CHECK ("wali"."urutan" >= 1);
--> statement-breakpoint
-- Satu arah: talangan yang sudah diganti beku; data inti tidak pernah berubah (hanya diganti_* yang diisi).
CREATE FUNCTION "talangan_tolak_ubah"() RETURNS trigger AS $$
BEGIN
	IF OLD.diganti_cara IS NOT NULL THEN
		RAISE EXCEPTION 'talangan sudah diganti, tidak boleh diubah';
	END IF;
	IF NEW.nilai IS DISTINCT FROM OLD.nilai OR NEW.pemasok_id IS DISTINCT FROM OLD.pemasok_id
		OR NEW.tempat_beli IS DISTINCT FROM OLD.tempat_beli OR NEW.dibayar_oleh IS DISTINCT FROM OLD.dibayar_oleh
		OR NEW.dibayar_pada IS DISTINCT FROM OLD.dibayar_pada THEN
		RAISE EXCEPTION 'data inti talangan tidak boleh diubah';
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "talangan_tolak_ubah" BEFORE UPDATE ON "talangan" FOR EACH ROW EXECUTE FUNCTION "talangan_tolak_ubah"();
--> statement-breakpoint
CREATE FUNCTION "lpj_tolak_ubah_setelah_diserahkan"() RETURNS trigger AS $$
BEGIN
	IF OLD.diserahkan_pada IS NOT NULL THEN
		RAISE EXCEPTION 'LPJ sudah diserahkan, tidak boleh diubah';
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "lpj_tolak_ubah_setelah_diserahkan" BEFORE UPDATE ON "lpj_bulanan" FOR EACH ROW EXECUTE FUNCTION "lpj_tolak_ubah_setelah_diserahkan"();
