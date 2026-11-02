CREATE TABLE "notifikasi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"pengguna_id" uuid NOT NULL,
	"jenis" text NOT NULL,
	"judul" text NOT NULL,
	"link" text,
	"dibaca" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "percobaan_masuk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"ip" text NOT NULL,
	"username" text NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"berhasil" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sesi" ADD COLUMN "ip" text;--> statement-breakpoint
ALTER TABLE "sesi" ADD COLUMN "token_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "sesi" ADD COLUMN "csrf_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "sesi" ADD COLUMN "expires_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifikasi_pengguna_idx" ON "notifikasi" USING btree ("pengguna_id","dibaca");--> statement-breakpoint
CREATE INDEX "percobaan_ip_idx" ON "percobaan_masuk" USING btree ("ip","waktu");--> statement-breakpoint
CREATE INDEX "percobaan_username_idx" ON "percobaan_masuk" USING btree ("username","waktu");--> statement-breakpoint
CREATE INDEX "sesi_pengguna_idx" ON "sesi" USING btree ("pengguna_id");--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_token_hash_uniq" UNIQUE("token_hash");