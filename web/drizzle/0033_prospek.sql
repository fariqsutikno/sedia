-- Pendaftar daftar tunggu landing (sisi operator, tanpa klinik_id). Jalur mundur: DROP TABLE "prospek";
CREATE TABLE "prospek" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"wa" text NOT NULL,
	"fasilitas" text NOT NULL,
	"jenis_layanan" text NOT NULL,
	"kota" text NOT NULL,
	"sumber" text DEFAULT 'langsung' NOT NULL,
	"status" text DEFAULT 'Baru' NOT NULL,
	"jumlah_pengajuan" integer DEFAULT 1 NOT NULL,
	"izin_dihubungi_pada" timestamp with time zone NOT NULL,
	"pertama_mengajukan_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"terakhir_mengajukan_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prospek_wa_unique" UNIQUE("wa")
);
--> statement-breakpoint
CREATE INDEX "prospek_terakhir_idx" ON "prospek" USING btree ("terakhir_mengajukan_pada");