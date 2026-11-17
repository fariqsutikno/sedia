CREATE TYPE "public"."alasan_selisih" AS ENUM('rusak', 'kedaluwarsa', 'keluar_belum_dicatat', 'salah_hitung_lalu', 'lainnya');--> statement-breakpoint
CREATE TYPE "public"."lingkup_opname" AS ENUM('semua', 'gudang', 'ruang_periksa');--> statement-breakpoint
CREATE TYPE "public"."status_opname" AS ENUM('menunggu', 'disetujui', 'ditolak');--> statement-breakpoint
CREATE TABLE "opname" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"judul" text NOT NULL,
	"tanggal" date NOT NULL,
	"lingkup" "lingkup_opname" NOT NULL,
	"tambahan" integer DEFAULT 0 NOT NULL,
	"jumlah_batch" integer NOT NULL,
	"status" "status_opname" NOT NULL,
	"nilai_persediaan" bigint,
	"diputuskan_oleh" uuid,
	"diputuskan_pada" timestamp with time zone,
	"alasan_tolak" text,
	CONSTRAINT "opname_tambahan_valid" CHECK ("opname"."tambahan" in (0, 1))
);
--> statement-breakpoint
CREATE TABLE "opname_baris" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"opname_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"menurut_catatan" numeric(12, 2) NOT NULL,
	"di_lemari" numeric(12, 2) NOT NULL,
	"harga" bigint NOT NULL,
	"alasan" "alasan_selisih",
	"catatan" text,
	CONSTRAINT "opname_baris_uniq" UNIQUE("opname_id","batch_id"),
	CONSTRAINT "opname_baris_jumlah_valid" CHECK ("opname_baris"."menurut_catatan" >= 0 and "opname_baris"."di_lemari" >= 0),
	CONSTRAINT "opname_baris_selisih_beralasan" CHECK ("opname_baris"."di_lemari" = "opname_baris"."menurut_catatan" or "opname_baris"."alasan" is not null)
);
--> statement-breakpoint
ALTER TABLE "opname_baris" ADD CONSTRAINT "opname_baris_opname_id_opname_id_fk" FOREIGN KEY ("opname_id") REFERENCES "public"."opname"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opname_baris" ADD CONSTRAINT "opname_baris_batch_id_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "opname_klinik_tanggal_idx" ON "opname" USING btree ("klinik_id","tanggal");--> statement-breakpoint
CREATE TRIGGER "opname_baris_append_only" BEFORE UPDATE OR DELETE ON "opname_baris" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "opname_tanpa_hapus" BEFORE DELETE ON "opname" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
