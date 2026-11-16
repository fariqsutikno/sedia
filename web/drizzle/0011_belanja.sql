CREATE TYPE "public"."asal_baris_belanja" AS ENUM('sedia', 'perawat');--> statement-breakpoint
CREATE TYPE "public"."jenis_berkas_belanja" AS ENUM('rutin', 'mendesak', 'talangan');--> statement-breakpoint
CREATE TYPE "public"."putusan_baris_belanja" AS ENUM('setuju', 'kurang', 'tunda');--> statement-breakpoint
CREATE TYPE "public"."status_beli_belanja" AS ENUM('belum', 'dibeli', 'dipesan', 'tidak_tersedia');--> statement-breakpoint
CREATE TYPE "public"."sumber_nota" AS ENUM('dana_belanja', 'talangan', 'koreksi');--> statement-breakpoint
CREATE TYPE "public"."tahap_berkas_belanja" AS ENUM('draf', 'diajukan', 'disetujui', 'dibelanjakan', 'selesai', 'talangan');--> statement-breakpoint
CREATE TABLE "baris_belanja" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"berkas_id" uuid NOT NULL,
	"obat_id" uuid NOT NULL,
	"qty" integer NOT NULL,
	"qty_awal" integer NOT NULL,
	"asal" "asal_baris_belanja" NOT NULL,
	"alasan" text,
	"rinci" text,
	"dihapus" boolean DEFAULT false NOT NULL,
	"putusan" "putusan_baris_belanja" DEFAULT 'setuju' NOT NULL,
	"qty_disetujui" integer NOT NULL,
	"alasan_putusan" text,
	"status" "status_beli_belanja" DEFAULT 'belum' NOT NULL,
	"tempat_pesan" text,
	"nota_id" uuid,
	"qty_beli" integer,
	"harga_beli" bigint,
	"qty_diterima" integer,
	"ed" date,
	CONSTRAINT "baris_belanja_obat_uniq" UNIQUE("berkas_id","obat_id"),
	CONSTRAINT "baris_belanja_klinik_id_uniq" UNIQUE("klinik_id","id"),
	CONSTRAINT "baris_belanja_qty_valid" CHECK ("baris_belanja"."qty" >= 0 and "baris_belanja"."qty_awal" >= 0 and "baris_belanja"."qty_disetujui" between 0 and "baris_belanja"."qty"),
	CONSTRAINT "baris_belanja_beli_utuh" CHECK (("baris_belanja"."status" = 'dibeli') = ("baris_belanja"."nota_id" is not null and "baris_belanja"."qty_beli" is not null and "baris_belanja"."harga_beli" is not null)),
	CONSTRAINT "baris_belanja_terima_valid" CHECK ("baris_belanja"."qty_diterima" is null or ("baris_belanja"."status" = 'dibeli' and "baris_belanja"."qty_diterima" between 0 and "baris_belanja"."qty_beli"))
);
--> statement-breakpoint
CREATE TABLE "berkas_belanja" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"no" text NOT NULL,
	"jenis" "jenis_berkas_belanja" NOT NULL,
	"judul" text NOT NULL,
	"tahap" "tahap_berkas_belanja" DEFAULT 'draf' NOT NULL,
	"alasan_tolak" text,
	"tenggat" date,
	"diajukan_oleh" uuid,
	"diajukan_pada" timestamp with time zone,
	"diputus_oleh" uuid,
	"diputus_pada" timestamp with time zone,
	"disetujui_sendiri" boolean DEFAULT false NOT NULL,
	CONSTRAINT "berkas_belanja_no_uniq" UNIQUE("klinik_id","no"),
	CONSTRAINT "berkas_belanja_klinik_id_uniq" UNIQUE("klinik_id","id")
);
--> statement-breakpoint
CREATE TABLE "harga_beli" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"obat_id" uuid NOT NULL,
	"pemasok_id" uuid,
	"tempat_beli" text NOT NULL,
	"harga" bigint NOT NULL,
	"mulai" date NOT NULL,
	"oleh" uuid NOT NULL,
	"nota_id" uuid,
	CONSTRAINT "harga_beli_positif" CHECK ("harga_beli"."harga" > 0)
);
--> statement-breakpoint
CREATE TABLE "nota" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"no" text NOT NULL,
	"berkas_id" uuid NOT NULL,
	"pemasok_id" uuid,
	"tempat_beli" text NOT NULL,
	"tanggal" date NOT NULL,
	"nilai" bigint NOT NULL,
	"sumber" "sumber_nota" NOT NULL,
	"dicatat_oleh" uuid NOT NULL,
	"diterima_oleh" uuid,
	"diterima_pada" timestamp with time zone,
	"diterima_sendiri" boolean DEFAULT false NOT NULL,
	"koreksi_dari_id" uuid,
	"alasan_koreksi" text,
	"foto_kunci" text,
	"hasil_baca" jsonb,
	CONSTRAINT "nota_no_uniq" UNIQUE("klinik_id","no"),
	CONSTRAINT "nota_klinik_id_uniq" UNIQUE("klinik_id","id"),
	CONSTRAINT "nota_koreksi_utuh" CHECK (("nota"."sumber" = 'koreksi') = ("nota"."koreksi_dari_id" is not null and "nota"."alasan_koreksi" is not null)),
	CONSTRAINT "nota_nilai_valid" CHECK (("nota"."sumber" = 'koreksi' and "nota"."nilai" <> 0) or ("nota"."sumber" <> 'koreksi' and "nota"."nilai" > 0)),
	CONSTRAINT "nota_diterima_utuh" CHECK (("nota"."diterima_oleh" is null) = ("nota"."diterima_pada" is null))
);
--> statement-breakpoint
CREATE TABLE "pengaturan_uang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"batas_talangan" bigint,
	CONSTRAINT "pengaturan_uang_klinik_uniq" UNIQUE("klinik_id"),
	CONSTRAINT "pengaturan_uang_batas_positif" CHECK ("pengaturan_uang"."batas_talangan" is null or "pengaturan_uang"."batas_talangan" > 0)
);
--> statement-breakpoint
ALTER TABLE "obat" ADD CONSTRAINT "obat_klinik_id_uniq" UNIQUE("klinik_id","id");--> statement-breakpoint
ALTER TABLE "pengguna" ADD COLUMN "pin_gagal" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "pengguna" ADD COLUMN "pin_terkunci_sampai" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "baris_belanja" ADD CONSTRAINT "baris_belanja_berkas_fk" FOREIGN KEY ("klinik_id","berkas_id") REFERENCES "public"."berkas_belanja"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_belanja" ADD CONSTRAINT "baris_belanja_obat_fk" FOREIGN KEY ("klinik_id","obat_id") REFERENCES "public"."obat"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_belanja" ADD CONSTRAINT "baris_belanja_nota_fk" FOREIGN KEY ("klinik_id","nota_id") REFERENCES "public"."nota"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_diajukan_oleh_fk" FOREIGN KEY ("klinik_id","diajukan_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "berkas_belanja" ADD CONSTRAINT "berkas_belanja_diputus_oleh_fk" FOREIGN KEY ("klinik_id","diputus_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_beli" ADD CONSTRAINT "harga_beli_obat_fk" FOREIGN KEY ("klinik_id","obat_id") REFERENCES "public"."obat"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_beli" ADD CONSTRAINT "harga_beli_pemasok_fk" FOREIGN KEY ("klinik_id","pemasok_id") REFERENCES "public"."pemasok"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_beli" ADD CONSTRAINT "harga_beli_oleh_fk" FOREIGN KEY ("klinik_id","oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "harga_beli" ADD CONSTRAINT "harga_beli_nota_fk" FOREIGN KEY ("klinik_id","nota_id") REFERENCES "public"."nota"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nota" ADD CONSTRAINT "nota_berkas_fk" FOREIGN KEY ("klinik_id","berkas_id") REFERENCES "public"."berkas_belanja"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nota" ADD CONSTRAINT "nota_pemasok_fk" FOREIGN KEY ("klinik_id","pemasok_id") REFERENCES "public"."pemasok"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nota" ADD CONSTRAINT "nota_dicatat_oleh_fk" FOREIGN KEY ("klinik_id","dicatat_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nota" ADD CONSTRAINT "nota_diterima_oleh_fk" FOREIGN KEY ("klinik_id","diterima_oleh") REFERENCES "public"."pengguna"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nota" ADD CONSTRAINT "nota_koreksi_dari_fk" FOREIGN KEY ("klinik_id","koreksi_dari_id") REFERENCES "public"."nota"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talangan" ADD CONSTRAINT "talangan_nota_fk" FOREIGN KEY ("klinik_id","nota_id") REFERENCES "public"."nota"("klinik_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Tidak ada hapus (docs/prd-ukk/01-data.md): berkas, baris, dan pengaturan hanya boleh diubah; nota dan riwayat harga tambah-saja.
CREATE TRIGGER "berkas_belanja_tolak_hapus" BEFORE DELETE ON "berkas_belanja" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "baris_belanja_tolak_hapus" BEFORE DELETE ON "baris_belanja" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "pengaturan_uang_tolak_hapus" BEFORE DELETE ON "pengaturan_uang" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "harga_beli_append_only" BEFORE UPDATE OR DELETE ON "harga_beli" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "nota_tolak_hapus" BEFORE DELETE ON "nota" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
-- Nota: nilai dan identitasnya tidak pernah berubah (salah ketik = baris koreksi); hanya penerimaan barang yang diisi kemudian.
CREATE FUNCTION "nota_tolak_ubah_inti"() RETURNS trigger AS $$
BEGIN
	IF NEW.no IS DISTINCT FROM OLD.no OR NEW.berkas_id IS DISTINCT FROM OLD.berkas_id OR NEW.pemasok_id IS DISTINCT FROM OLD.pemasok_id
		OR NEW.tempat_beli IS DISTINCT FROM OLD.tempat_beli OR NEW.tanggal IS DISTINCT FROM OLD.tanggal OR NEW.nilai IS DISTINCT FROM OLD.nilai
		OR NEW.sumber IS DISTINCT FROM OLD.sumber OR NEW.dicatat_oleh IS DISTINCT FROM OLD.dicatat_oleh
		OR NEW.koreksi_dari_id IS DISTINCT FROM OLD.koreksi_dari_id OR NEW.alasan_koreksi IS DISTINCT FROM OLD.alasan_koreksi THEN
		RAISE EXCEPTION 'data inti nota tidak boleh diubah; buat koreksi';
	END IF;
	IF OLD.diterima_pada IS NOT NULL AND (NEW.diterima_pada IS DISTINCT FROM OLD.diterima_pada OR NEW.diterima_oleh IS DISTINCT FROM OLD.diterima_oleh) THEN
		RAISE EXCEPTION 'nota sudah diterima, tidak boleh diubah';
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "nota_tolak_ubah_inti" BEFORE UPDATE ON "nota" FOR EACH ROW EXECUTE FUNCTION "nota_tolak_ubah_inti"();
--> statement-breakpoint
-- Hak peran bawaan untuk Belanja pada klinik yang sudah punya data (seed baru sudah memuatnya): Perawat mengusulkan dan menerima, Keuangan melihat.
UPDATE "paket" SET "izin" = "izin" || '{"pesanan":"kerjakan","terima":"kerjakan"}'::jsonb WHERE "kunci" = 'perawat' AND NOT ("izin" ? 'pesanan');
--> statement-breakpoint
UPDATE "paket" SET "izin" = "izin" || '{"pesanan":"lihat"}'::jsonb WHERE "kunci" = 'keuangan' AND NOT ("izin" ? 'pesanan');
