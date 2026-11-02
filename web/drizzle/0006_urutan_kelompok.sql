ALTER TABLE "kelompok_penyakit" ADD COLUMN "urutan" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "kelompok_penyakit" SET "urutan" = CASE "nama" WHEN 'Batuk pilek (ISPA)' THEN 0 WHEN 'Lambung' THEN 1 WHEN 'Diare' THEN 2 WHEN 'Kulit' THEN 3 WHEN 'Nyeri & demam' THEN 4 WHEN 'Penyakit kronis' THEN 5 ELSE 0 END;
