CREATE TABLE "penyakit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kode" text NOT NULL,
	"nama" text NOT NULL,
	"medis" text NOT NULL,
	"pemicu" text DEFAULT '' NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "penyakit_kode_uniq" UNIQUE("klinik_id","kode"),
	CONSTRAINT "penyakit_klinik_id_uniq" UNIQUE("klinik_id","id")
);
--> statement-breakpoint
CREATE TABLE "penyakit_paket" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"penyakit_id" uuid NOT NULL,
	"obat_id" uuid NOT NULL,
	"jumlah" integer NOT NULL,
	CONSTRAINT "penyakit_paket_uniq" UNIQUE("penyakit_id","obat_id"),
	CONSTRAINT "penyakit_paket_jumlah_positif" CHECK ("penyakit_paket"."jumlah" > 0)
);
--> statement-breakpoint
ALTER TABLE "penyakit_paket" ADD CONSTRAINT "penyakit_paket_penyakit_fk" FOREIGN KEY ("klinik_id","penyakit_id") REFERENCES "public"."penyakit"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penyakit_paket" ADD CONSTRAINT "penyakit_paket_obat_fk" FOREIGN KEY ("klinik_id","obat_id") REFERENCES "public"."obat"("klinik_id","id") ON DELETE no action ON UPDATE no action;