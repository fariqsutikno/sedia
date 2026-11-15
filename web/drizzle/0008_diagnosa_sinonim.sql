CREATE TYPE "public"."status_sinonim" AS ENUM('bawaan', 'dikonfirmasi', 'usulan');--> statement-breakpoint
CREATE TABLE "diagnosa_sinonim" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunci" text NOT NULL,
	"kode_icd10" text,
	"status" "status_sinonim" NOT NULL,
	CONSTRAINT "diagnosa_sinonim_uniq" UNIQUE("klinik_id","kunci")
);
--> statement-breakpoint
ALTER TABLE "riwayat_kunjungan" ADD COLUMN "teks_asli" text;--> statement-breakpoint
ALTER TABLE "riwayat_kunjungan" ADD COLUMN "kategori_pasien" text;