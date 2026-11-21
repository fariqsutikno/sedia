-- Kode barcode kemasan obat: banyak kode per obat (generik banyak pabrik, strip/dus), unik per klinik. Kode sudah dinormalkan aplikasi.
-- Jalur mundur: DROP TABLE "barcode_obat";
CREATE TABLE "barcode_obat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"obat_id" uuid NOT NULL,
	"kode" text NOT NULL,
	CONSTRAINT "barcode_obat_klinik_kode_uniq" UNIQUE("klinik_id","kode")
);
--> statement-breakpoint
ALTER TABLE "barcode_obat" ADD CONSTRAINT "barcode_obat_obat_fk" FOREIGN KEY ("klinik_id","obat_id") REFERENCES "public"."obat"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "barcode_obat_obat_idx" ON "barcode_obat" USING btree ("obat_id");