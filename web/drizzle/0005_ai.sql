CREATE TYPE "public"."kode_kejadian" AS ENUM('musim_hujan', 'ujian', 'libur_akademik', 'orientasi', 'ramadan', 'libur_nasional', 'vaksinasi', 'lokal');--> statement-breakpoint
CREATE TYPE "public"."sumber_riwayat" AS ENUM('impor', 'contoh');--> statement-breakpoint
CREATE TABLE "agg_kunjungan_mingguan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kelompok_id" uuid NOT NULL,
	"minggu" date NOT NULL,
	"jumlah" integer,
	"hari_buka" integer NOT NULL,
	"outlier" boolean NOT NULL,
	CONSTRAINT "agg_kunjungan_mingguan_uniq" UNIQUE("klinik_id","kelompok_id","minggu")
);
--> statement-breakpoint
CREATE TABLE "agg_pemakaian_harian" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"obat_id" uuid NOT NULL,
	"tanggal" date NOT NULL,
	"keluar_pelayanan" numeric(12, 2) NOT NULL,
	"tak_terlayani" numeric(12, 2) NOT NULL,
	"keluar_sebagai_pengganti" numeric(12, 2) NOT NULL,
	"pengganti_untuk_ini" numeric(12, 2) NOT NULL,
	"kebutuhan_nyata" numeric(12, 2) NOT NULL,
	CONSTRAINT "agg_pemakaian_harian_uniq" UNIQUE("klinik_id","obat_id","tanggal")
);
--> statement-breakpoint
CREATE TABLE "backtest" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kelompok_id" uuid NOT NULL,
	"model" text NOT NULL,
	"wape" numeric(8, 4) NOT NULL,
	"cakupan_rentang" numeric(6, 4) NOT NULL,
	"pinball_10" numeric(12, 4) NOT NULL,
	"pinball_90" numeric(12, 4) NOT NULL,
	"wape_h1_12" numeric(8, 4) NOT NULL,
	"cakupan_h1_12" integer NOT NULL,
	"n_origin" integer NOT NULL,
	"periode" text NOT NULL,
	"dipilih" boolean NOT NULL,
	"run_date" date NOT NULL,
	CONSTRAINT "backtest_uniq" UNIQUE("klinik_id","kelompok_id","model","run_date")
);
--> statement-breakpoint
CREATE TABLE "faktor_kelompok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kelompok_id" uuid NOT NULL,
	"faktor" numeric(6, 3) NOT NULL,
	"alasan" text NOT NULL,
	"tahap" text NOT NULL,
	"dihitung_pada" timestamp with time zone NOT NULL,
	CONSTRAINT "faktor_kelompok_uniq" UNIQUE("klinik_id","kelompok_id")
);
--> statement-breakpoint
CREATE TABLE "job_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"job" text NOT NULL,
	"run_date" date NOT NULL,
	"status" text NOT NULL,
	"mulai" timestamp with time zone NOT NULL,
	"selesai" timestamp with time zone,
	"baris" integer,
	"galat" text,
	CONSTRAINT "job_run_uniq" UNIQUE("klinik_id","job","run_date")
);
--> statement-breakpoint
CREATE TABLE "kalender_kejadian" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"kode_jenis" "kode_kejadian" NOT NULL,
	"mulai" date NOT NULL,
	"selesai" date NOT NULL,
	"berulang" boolean NOT NULL,
	"tutup" boolean DEFAULT false NOT NULL,
	"pengaruh" jsonb
);
--> statement-breakpoint
CREATE TABLE "model_registry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kelompok_id" uuid NOT NULL,
	"model_kode" text NOT NULL,
	"params" jsonb NOT NULL,
	"trained_at" timestamp with time zone NOT NULL,
	"data_from" date NOT NULL,
	"data_to" date NOT NULL,
	"data_hash" text NOT NULL,
	"metrics" jsonb NOT NULL,
	"artifact_uri" text,
	"dipilih" boolean NOT NULL,
	"versi" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "perkiraan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"kelompok_id" uuid NOT NULL,
	"minggu" date NOT NULL,
	"h" integer NOT NULL,
	"angka" numeric(12, 2) NOT NULL,
	"batas_bawah" numeric(12, 2) NOT NULL,
	"batas_atas" numeric(12, 2) NOT NULL,
	"model" text NOT NULL,
	"model_versi" integer NOT NULL,
	"kasar" boolean NOT NULL,
	CONSTRAINT "perkiraan_uniq" UNIQUE("klinik_id","kelompok_id","minggu"),
	CONSTRAINT "perkiraan_h_chk" CHECK ("perkiraan"."h" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "riwayat_kunjungan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"tanggal" date NOT NULL,
	"kode_icd10" text NOT NULL,
	"penjamin" text,
	"sumber" "sumber_riwayat" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agg_kunjungan_mingguan" ADD CONSTRAINT "agg_kunjungan_mingguan_kelompok_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agg_pemakaian_harian" ADD CONSTRAINT "agg_pemakaian_harian_obat_id_obat_id_fk" FOREIGN KEY ("obat_id") REFERENCES "public"."obat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "backtest" ADD CONSTRAINT "backtest_kelompok_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "faktor_kelompok" ADD CONSTRAINT "faktor_kelompok_kelompok_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "model_registry" ADD CONSTRAINT "model_registry_kelompok_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "perkiraan" ADD CONSTRAINT "perkiraan_kelompok_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;