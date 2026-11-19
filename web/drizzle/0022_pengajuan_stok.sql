CREATE TYPE "public"."jenis_pengajuan_stok" AS ENUM('rusak', 'koreksi');--> statement-breakpoint
CREATE TABLE "pengajuan_stok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"jenis" "jenis_pengajuan_stok" NOT NULL,
	"batch_id" uuid NOT NULL,
	"menurut_catatan" numeric(12, 2) NOT NULL,
	"jumlah" numeric(12, 2) NOT NULL,
	"harga" bigint NOT NULL,
	"alasan" "alasan_selisih" NOT NULL,
	"catatan" text,
	"status" "status_opname" DEFAULT 'menunggu' NOT NULL,
	"diputuskan_oleh" uuid,
	"diputuskan_pada" timestamp with time zone,
	"alasan_tolak" text,
	CONSTRAINT "pengajuan_stok_jumlah_valid" CHECK ("pengajuan_stok"."menurut_catatan" >= 0 and "pengajuan_stok"."jumlah" >= 0),
	CONSTRAINT "pengajuan_stok_rusak_positif" CHECK ("pengajuan_stok"."jenis" <> 'rusak' or "pengajuan_stok"."jumlah" > 0),
	CONSTRAINT "pengajuan_stok_koreksi_beda" CHECK ("pengajuan_stok"."jenis" <> 'koreksi' or "pengajuan_stok"."jumlah" <> "pengajuan_stok"."menurut_catatan")
);
--> statement-breakpoint
ALTER TABLE "pengajuan_stok" ADD CONSTRAINT "pengajuan_stok_batch_id_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pengajuan_stok_klinik_status_idx" ON "pengajuan_stok" USING btree ("klinik_id","status");--> statement-breakpoint
CREATE TRIGGER "pengajuan_stok_tanpa_hapus" BEFORE DELETE ON "pengajuan_stok" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
