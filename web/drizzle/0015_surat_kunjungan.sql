CREATE TYPE "public"."jenis_surat" AS ENUM('SK', 'RJ');--> statement-breakpoint
CREATE TABLE "surat_kunjungan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunjungan_id" uuid NOT NULL,
	"jenis" "jenis_surat" NOT NULL,
	"nomor" text NOT NULL,
	"terbit" timestamp with time zone NOT NULL,
	CONSTRAINT "surat_kunjungan_uniq" UNIQUE("kunjungan_id","jenis"),
	CONSTRAINT "surat_nomor_uniq" UNIQUE("klinik_id","nomor")
);
--> statement-breakpoint
ALTER TABLE "surat_kunjungan" ADD CONSTRAINT "surat_kunjungan_kunjungan_id_kunjungan_id_fk" FOREIGN KEY ("kunjungan_id") REFERENCES "public"."kunjungan"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TRIGGER "surat_kunjungan_append_only" BEFORE UPDATE OR DELETE ON "surat_kunjungan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
