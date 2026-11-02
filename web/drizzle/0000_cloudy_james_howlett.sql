CREATE TYPE "public"."mode_data" AS ENUM('contoh', 'asli');--> statement-breakpoint
CREATE TYPE "public"."model_layanan" AS ENUM('umum', 'campuran', 'lembaga');--> statement-breakpoint
CREATE TYPE "public"."profil_fasilitas" AS ENUM('klinik_pratama', 'ukk', 'pos_perawat');--> statement-breakpoint
CREATE TYPE "public"."jenis_paket" AS ENUM('bawaan', 'klinik');--> statement-breakpoint
CREATE TYPE "public"."golongan" AS ENUM('biasa', 'oot', 'prekursor', 'psikotropika', 'narkotika');--> statement-breakpoint
CREATE TYPE "public"."golongan_obat" AS ENUM('bebas', 'bebas_terbatas', 'keras');--> statement-breakpoint
CREATE TYPE "public"."jenis_mutasi" AS ENUM('masuk', 'keluar_resep', 'keluar_ruang', 'retur_pasien', 'retur_pbf', 'karantina', 'pemusnahan', 'penyesuaian');--> statement-breakpoint
CREATE TYPE "public"."lokasi_batch" AS ENUM('gudang', 'ruang_periksa');--> statement-breakpoint
CREATE TYPE "public"."merek_flag" AS ENUM('generik', 'bermerek');--> statement-breakpoint
CREATE TYPE "public"."status_batch" AS ENUM('SIAP_PAKAI', 'PERLU_DIPAKAI_DULU', 'KARANTINA', 'KEDALUWARSA', 'HABIS', 'DITAHAN');--> statement-breakpoint
CREATE TYPE "public"."jenis_pemasok" AS ENUM('pbf', 'apotek_rekanan', 'program');--> statement-breakpoint
CREATE TABLE "klinik" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"nomor_izin" text,
	"alamat" text,
	"apoteker_pj_nama" text,
	"apoteker_pj_sipa" text,
	"jam_buka" time,
	"jam_tutup" time,
	"logo_url" text,
	"model_layanan" "model_layanan",
	"zona_waktu" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"profil_fasilitas" "profil_fasilitas" NOT NULL,
	"mode_data" "mode_data" DEFAULT 'contoh' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paket" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"jenis" "jenis_paket" NOT NULL,
	"dari_paket_id" uuid,
	"izin" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"diubah_dari_bawaan" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"pin_hash" text,
	"telepon" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"paket_id" uuid,
	"izin_override" jsonb,
	"lihat_rupiah" boolean DEFAULT false NOT NULL,
	"pins" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sidebar_mini" boolean DEFAULT false NOT NULL,
	"gagal_masuk" integer DEFAULT 0 NOT NULL,
	"terkunci_sampai" timestamp with time zone,
	"dokter" boolean DEFAULT false NOT NULL,
	"apoteker_pj" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pengguna_id" uuid NOT NULL,
	"device" text,
	"last_active_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "batch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"obat_id" uuid NOT NULL,
	"no_batch" text NOT NULL,
	"ed" date NOT NULL,
	"lokasi" "lokasi_batch" DEFAULT 'gudang' NOT NULL,
	"status" "status_batch" DEFAULT 'SIAP_PAKAI' NOT NULL,
	"harga_beli" bigint,
	"penerimaan_detail_id" uuid
);
--> statement-breakpoint
CREATE TABLE "kelompok_penyakit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"kode_icd10_prefixes" text[] DEFAULT '{}' NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mutasi_stok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"batch_id" uuid NOT NULL,
	"jenis" "jenis_mutasi" NOT NULL,
	"jumlah" numeric(12, 2) NOT NULL,
	"dokumen_jenis" text,
	"dokumen_id" uuid,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "obat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"kode_kfa" text,
	"golongan_obat" "golongan_obat" NOT NULL,
	"zat_aktif" text,
	"kekuatan" text,
	"bentuk" text,
	"kelas_terapi" text,
	"satuan_jual" text NOT NULL,
	"kemasan_beli" text,
	"isi_kemasan" numeric(12, 2),
	"golongan" "golongan" DEFAULT 'biasa' NOT NULL,
	"merek_flag" "merek_flag" DEFAULT 'generik' NOT NULL,
	"formularium" boolean DEFAULT false NOT NULL,
	"stok_minimum" numeric(12, 2) DEFAULT '0' NOT NULL,
	"rak" text,
	"kelompok_penyakit_id" uuid,
	"harga_beli_acuan" bigint,
	"pemasok_utama_id" uuid,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "katalog_pemasok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pemasok_id" uuid NOT NULL,
	"obat_id" uuid NOT NULL,
	"harga_terakhir" bigint,
	"faktur_terakhir_tgl" date,
	CONSTRAINT "katalog_pemasok_uniq" UNIQUE("pemasok_id","obat_id")
);
--> statement-breakpoint
CREATE TABLE "pemasok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"jenis" "jenis_pemasok" NOT NULL,
	"nomor_izin" text,
	"izin_berlaku_sampai" date,
	"apoteker_pj" text,
	"alamat" text,
	"kontak_sales" text,
	"telepon_wa" text,
	"min_order" bigint,
	"termin_hari" integer,
	"diskon" numeric(5, 2),
	"ongkir" bigint,
	"hari_kirim" text,
	"batas_jam" text,
	"lama_kirim_hari" integer,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catatan_aktivitas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"pengguna_id" uuid,
	"jenis" text NOT NULL,
	"objek_jenis" text NOT NULL,
	"objek_id" uuid,
	"apa" text NOT NULL,
	"alasan" text,
	"sebelum" jsonb,
	"sesudah" jsonb
);
--> statement-breakpoint
CREATE TABLE "nomor_dokumen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"jenis" text NOT NULL,
	"periode" text NOT NULL,
	"terakhir" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "nomor_dokumen_uniq" UNIQUE("klinik_id","jenis","periode")
);
--> statement-breakpoint
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_paket_id_paket_id_fk" FOREIGN KEY ("paket_id") REFERENCES "public"."paket"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch" ADD CONSTRAINT "batch_obat_id_obat_id_fk" FOREIGN KEY ("obat_id") REFERENCES "public"."obat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mutasi_stok" ADD CONSTRAINT "mutasi_stok_batch_id_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "obat" ADD CONSTRAINT "obat_kelompok_penyakit_id_kelompok_penyakit_id_fk" FOREIGN KEY ("kelompok_penyakit_id") REFERENCES "public"."kelompok_penyakit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "obat" ADD CONSTRAINT "obat_pemasok_utama_id_pemasok_id_fk" FOREIGN KEY ("pemasok_utama_id") REFERENCES "public"."pemasok"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "katalog_pemasok" ADD CONSTRAINT "katalog_pemasok_pemasok_id_pemasok_id_fk" FOREIGN KEY ("pemasok_id") REFERENCES "public"."pemasok"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "katalog_pemasok" ADD CONSTRAINT "katalog_pemasok_obat_id_obat_id_fk" FOREIGN KEY ("obat_id") REFERENCES "public"."obat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "batch_obat_idx" ON "batch" USING btree ("obat_id","status","ed");--> statement-breakpoint
CREATE INDEX "mutasi_batch_idx" ON "mutasi_stok" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "obat_klinik_nama_idx" ON "obat" USING btree ("klinik_id","nama");--> statement-breakpoint
CREATE INDEX "aktivitas_objek_idx" ON "catatan_aktivitas" USING btree ("objek_jenis","objek_id");