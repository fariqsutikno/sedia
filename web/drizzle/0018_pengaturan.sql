CREATE TABLE "pengaturan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunci" text NOT NULL,
	"isi" jsonb NOT NULL,
	"nomor_versi" integer NOT NULL,
	CONSTRAINT "pengaturan_kunci_uniq" UNIQUE("klinik_id","kunci"),
	CONSTRAINT "pengaturan_kunci_terisi" CHECK ("pengaturan"."kunci" <> '')
);
--> statement-breakpoint
CREATE TABLE "pengaturan_versi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunci" text NOT NULL,
	"nomor" integer NOT NULL,
	"berlaku_mulai" date NOT NULL,
	"isi" jsonb NOT NULL,
	"apa" text NOT NULL,
	"oleh" uuid NOT NULL,
	CONSTRAINT "pengaturan_versi_uniq" UNIQUE("klinik_id","kunci","nomor")
);
--> statement-breakpoint
ALTER TABLE "klinik" ADD COLUMN "npwp" text;--> statement-breakpoint
ALTER TABLE "pengaturan_versi" ADD CONSTRAINT "pengaturan_versi_oleh_fk" FOREIGN KEY ("klinik_id","oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TRIGGER "pengaturan_versi_append_only" BEFORE UPDATE OR DELETE ON "pengaturan_versi" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();--> statement-breakpoint
ALTER TABLE "klinik" ADD CONSTRAINT "klinik_npwp_sah" CHECK ("npwp" IS NULL OR "npwp" ~ '^[0-9]{15,16}$');
