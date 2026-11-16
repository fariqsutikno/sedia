CREATE TYPE "public"."cara_ganti_talangan" AS ENUM('transfer', 'tunai');--> statement-breakpoint
CREATE TYPE "public"."pembagian_anggaran" AS ENUM('pola', 'rata');--> statement-breakpoint
CREATE TYPE "public"."hasil_kunjungan" AS ENUM('kembali', 'istirahat', 'rujuk', 'cukup', 'datang');--> statement-breakpoint
CREATE TYPE "public"."jenis_kelamin" AS ENUM('p', 'l');--> statement-breakpoint
CREATE TYPE "public"."jenis_pasien" AS ENUM('mahasiswi', 'pegawai', 'tamu');--> statement-breakpoint
CREATE TYPE "public"."status_kunjungan" AS ENUM('berjalan', 'jeda', 'selesai', 'batal');--> statement-breakpoint
CREATE TYPE "public"."status_pasien" AS ENUM('aktif', 'alumni', 'nonaktif');--> statement-breakpoint
CREATE TYPE "public"."sumber_pasien" AS ENUM('impor', 'manual');--> statement-breakpoint
CREATE TABLE "anggaran_versi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"tahun" integer NOT NULL,
	"nomor" integer NOT NULL,
	"nilai" bigint NOT NULL,
	"pembagian" "pembagian_anggaran" NOT NULL,
	"tanggal" date NOT NULL,
	"oleh" uuid NOT NULL,
	"alasan" text NOT NULL,
	CONSTRAINT "anggaran_versi_uniq" UNIQUE("klinik_id","tahun","nomor")
);
--> statement-breakpoint
CREATE TABLE "dana_masuk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"tanggal" date NOT NULL,
	"keterangan" text NOT NULL,
	"jumlah" bigint NOT NULL,
	"dicatat_oleh" uuid NOT NULL,
	CONSTRAINT "dana_masuk_jumlah_positif" CHECK ("dana_masuk"."jumlah" > 0)
);
--> statement-breakpoint
CREATE TABLE "lpj_bulanan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"tahun" integer NOT NULL,
	"bulan" integer NOT NULL,
	"diserahkan_pada" date,
	"diserahkan_kepada" text,
	"dicatat_oleh" uuid,
	CONSTRAINT "lpj_bulanan_uniq" UNIQUE("klinik_id","tahun","bulan"),
	CONSTRAINT "lpj_bulan_1_12" CHECK ("lpj_bulanan"."bulan" between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "talangan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"dibayar_oleh" uuid NOT NULL,
	"dibayar_pada" timestamp with time zone NOT NULL,
	"nilai" bigint NOT NULL,
	"pemasok_id" uuid NOT NULL,
	"nomor_nota" text,
	"nota_id" uuid,
	"diganti_cara" "cara_ganti_talangan",
	"diganti_pada" date,
	"diganti_oleh" uuid,
	CONSTRAINT "talangan_nilai_positif" CHECK ("talangan"."nilai" > 0),
	CONSTRAINT "talangan_diganti_utuh" CHECK (("talangan"."diganti_cara" is null and "talangan"."diganti_pada" is null and "talangan"."diganti_oleh" is null) or ("talangan"."diganti_cara" is not null and "talangan"."diganti_pada" is not null and "talangan"."diganti_oleh" is not null))
);
--> statement-breakpoint
CREATE TABLE "kunjungan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pasien_id" uuid NOT NULL,
	"nomor_antrean" text,
	"mulai" timestamp with time zone NOT NULL,
	"selesai" timestamp with time zone,
	"vital" jsonb,
	"keluhan" text,
	"kode_penyakit" text[],
	"catatan" text,
	"tindakan" text[],
	"hasil" "hasil_kunjungan",
	"hari_surat" integer,
	"rujuk_tujuan" text,
	"alasan_rujuk" text,
	"kabari_wali" boolean,
	"status" "status_kunjungan" NOT NULL,
	"alasan_batal" text,
	"darurat" boolean DEFAULT false NOT NULL,
	"alasan_darurat" text,
	"perawat_id" uuid,
	CONSTRAINT "kunjungan_hari_surat_1_3" CHECK ("kunjungan"."hari_surat" is null or "kunjungan"."hari_surat" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "pasien" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"jenis" "jenis_pasien" NOT NULL,
	"nomor_identitas" text NOT NULL,
	"nama" text NOT NULL,
	"unit" text NOT NULL,
	"angkatan" integer,
	"asrama" text,
	"kamar" text,
	"jenis_kelamin" "jenis_kelamin",
	"tanggal_lahir" date,
	"tempat_lahir" text,
	"alamat" text,
	"hp" text,
	"golongan_darah" text,
	"alergi" text[],
	"kondisi_kronis" text[],
	"status" "status_pasien" DEFAULT 'aktif' NOT NULL,
	"sumber" "sumber_pasien" NOT NULL,
	"terakhir_diimpor" timestamp with time zone,
	CONSTRAINT "pasien_identitas_uniq" UNIQUE("klinik_id","nomor_identitas")
);
--> statement-breakpoint
CREATE TABLE "wali" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pasien_id" uuid NOT NULL,
	"urutan" integer NOT NULL,
	"hubungan" text NOT NULL,
	"nama" text NOT NULL,
	"hp" text NOT NULL,
	"setuju_dikabari" boolean NOT NULL,
	CONSTRAINT "wali_urutan_uniq" UNIQUE("pasien_id","urutan")
);
--> statement-breakpoint
ALTER TABLE "paket" ADD COLUMN "kunci" text;--> statement-breakpoint
ALTER TABLE "paket" ADD COLUMN "halaman" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "paket" ADD COLUMN "menu_hp" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "pengguna" ADD COLUMN "nama_pendek" text;--> statement-breakpoint
ALTER TABLE "pengguna" ADD COLUMN "jabatan" text;--> statement-breakpoint
ALTER TABLE "catatan_aktivitas" ADD COLUMN "isi_klinis" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "anggaran_versi" ADD CONSTRAINT "anggaran_versi_oleh_pengguna_id_fk" FOREIGN KEY ("oleh") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dana_masuk" ADD CONSTRAINT "dana_masuk_dicatat_oleh_pengguna_id_fk" FOREIGN KEY ("dicatat_oleh") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lpj_bulanan" ADD CONSTRAINT "lpj_bulanan_dicatat_oleh_pengguna_id_fk" FOREIGN KEY ("dicatat_oleh") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_dibayar_oleh_pengguna_id_fk" FOREIGN KEY ("dibayar_oleh") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_pemasok_id_pemasok_id_fk" FOREIGN KEY ("pemasok_id") REFERENCES "public"."pemasok"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_diganti_oleh_pengguna_id_fk" FOREIGN KEY ("diganti_oleh") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_pasien_id_pasien_id_fk" FOREIGN KEY ("pasien_id") REFERENCES "public"."pasien"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan" ADD CONSTRAINT "kunjungan_perawat_id_pengguna_id_fk" FOREIGN KEY ("perawat_id") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wali" ADD CONSTRAINT "wali_pasien_id_pasien_id_fk" FOREIGN KEY ("pasien_id") REFERENCES "public"."pasien"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kunjungan_pasien_idx" ON "kunjungan" USING btree ("klinik_id","pasien_id","mulai");--> statement-breakpoint
ALTER TABLE "paket" ADD CONSTRAINT "paket_kunci_uniq" UNIQUE("klinik_id","kunci");
--> statement-breakpoint
-- Tidak ada hapus (docs/prd-ukk/01-data.md): versi anggaran dan dana masuk juga tidak boleh diubah; sisanya hanya tolak DELETE.
--> statement-breakpoint
CREATE TRIGGER "anggaran_versi_append_only" BEFORE UPDATE OR DELETE ON "anggaran_versi" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "dana_masuk_append_only" BEFORE UPDATE OR DELETE ON "dana_masuk" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "talangan_tolak_hapus" BEFORE DELETE ON "talangan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "lpj_bulanan_tolak_hapus" BEFORE DELETE ON "lpj_bulanan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "pasien_tolak_hapus" BEFORE DELETE ON "pasien" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "wali_tolak_hapus" BEFORE DELETE ON "wali" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "kunjungan_tolak_hapus" BEFORE DELETE ON "kunjungan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
