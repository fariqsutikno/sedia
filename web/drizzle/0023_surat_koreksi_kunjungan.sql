CREATE TYPE "public"."aksi_surat" AS ENUM('batal', 'revisi');--> statement-breakpoint
CREATE TABLE "jejak_surat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"surat_id" uuid NOT NULL,
	"aksi" "aksi_surat" NOT NULL,
	"revisi" integer NOT NULL,
	"alasan" text NOT NULL,
	CONSTRAINT "jejak_surat_uniq" UNIQUE("surat_id","aksi","revisi"),
	CONSTRAINT "jejak_surat_alasan_isi" CHECK (length(trim("jejak_surat"."alasan")) > 0)
);
--> statement-breakpoint
CREATE TABLE "koreksi_kunjungan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunjungan_id" uuid NOT NULL,
	"sebelum" jsonb NOT NULL,
	"sesudah" jsonb NOT NULL,
	"alasan" text NOT NULL,
	CONSTRAINT "koreksi_kunjungan_alasan_isi" CHECK (length(trim("koreksi_kunjungan"."alasan")) > 0)
);
--> statement-breakpoint
ALTER TABLE "jejak_surat" ADD CONSTRAINT "jejak_surat_surat_id_surat_kunjungan_id_fk" FOREIGN KEY ("surat_id") REFERENCES "public"."surat_kunjungan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "koreksi_kunjungan" ADD CONSTRAINT "koreksi_kunjungan_kunjungan_id_kunjungan_id_fk" FOREIGN KEY ("kunjungan_id") REFERENCES "public"."kunjungan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jejak_surat_idx" ON "jejak_surat" USING btree ("klinik_id","surat_id");--> statement-breakpoint
CREATE INDEX "koreksi_kunjungan_idx" ON "koreksi_kunjungan" USING btree ("klinik_id","kunjungan_id","created_at");--> statement-breakpoint
CREATE TRIGGER "jejak_surat_append_only" BEFORE UPDATE OR DELETE ON "jejak_surat" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "koreksi_kunjungan_append_only" BEFORE UPDATE OR DELETE ON "koreksi_kunjungan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
