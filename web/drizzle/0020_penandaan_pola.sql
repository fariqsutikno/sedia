CREATE TYPE "public"."hasil_penandaan" AS ENUM('wajar', 'ditindak');--> statement-breakpoint
CREATE TABLE "penandaan_pola" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pola" text NOT NULL,
	"kunci" text NOT NULL,
	"judul" text NOT NULL,
	"obyek" text NOT NULL,
	"hasil" "hasil_penandaan" NOT NULL,
	CONSTRAINT "penandaan_pola_uniq" UNIQUE("klinik_id","pola","kunci")
);
--> statement-breakpoint
CREATE TRIGGER "penandaan_pola_append_only" BEFORE UPDATE OR DELETE ON "penandaan_pola" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
