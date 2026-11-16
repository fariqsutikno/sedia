CREATE TYPE "public"."status_antrean" AS ENUM('menunggu', 'dipanggil', 'dilewati', 'selesai', 'batal');--> statement-breakpoint
CREATE TABLE "antrean" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"tanggal" date NOT NULL,
	"seri" text NOT NULL,
	"urut" integer NOT NULL,
	"pasien_id" uuid NOT NULL,
	"keperluan" text NOT NULL,
	"jam_daftar" timestamp with time zone NOT NULL,
	"status" "status_antrean" DEFAULT 'menunggu' NOT NULL,
	"kali_panggil" integer DEFAULT 0 NOT NULL,
	"posisi" integer NOT NULL,
	CONSTRAINT "antrean_nomor_uniq" UNIQUE("klinik_id","tanggal","seri","urut"),
	CONSTRAINT "antrean_klinik_id_uniq" UNIQUE("klinik_id","id"),
	CONSTRAINT "antrean_urut_positif" CHECK ("antrean"."urut" >= 1)
);
--> statement-breakpoint
CREATE TABLE "kunjungan_obat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kunjungan_id" uuid NOT NULL,
	"obat_id" uuid NOT NULL,
	"jumlah" numeric(12, 2) NOT NULL,
	"aturan" text NOT NULL,
	CONSTRAINT "kunjungan_obat_uniq" UNIQUE("kunjungan_id","obat_id"),
	CONSTRAINT "kunjungan_obat_jumlah_positif" CHECK ("kunjungan_obat"."jumlah" > 0)
);
--> statement-breakpoint
ALTER TABLE "kunjungan" ADD COLUMN "antrean_id" uuid;--> statement-breakpoint
ALTER TABLE "antrean" ADD CONSTRAINT "antrean_pasien_fk" FOREIGN KEY ("klinik_id","pasien_id") REFERENCES "public"."pasien"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan_obat" ADD CONSTRAINT "kunjungan_obat_kunjungan_id_kunjungan_id_fk" FOREIGN KEY ("kunjungan_id") REFERENCES "public"."kunjungan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kunjungan_obat" ADD CONSTRAINT "kunjungan_obat_obat_id_obat_id_fk" FOREIGN KEY ("obat_id") REFERENCES "public"."obat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "antrean_hari_idx" ON "antrean" USING btree ("klinik_id","tanggal","status","posisi");