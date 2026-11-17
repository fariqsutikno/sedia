CREATE TYPE "public"."status_ukk" AS ENUM('buka', 'istirahat', 'tutup');--> statement-breakpoint
ALTER TABLE "klinik" ADD COLUMN "status_ukk" "status_ukk" DEFAULT 'buka' NOT NULL;