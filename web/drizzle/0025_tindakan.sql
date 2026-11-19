CREATE TABLE "tindakan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klinik_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"icd9" text,
	"kategori" text NOT NULL,
	"boleh_oleh" text NOT NULL,
	"perlu_vital" boolean DEFAULT false NOT NULL,
	"tombol_cepat" boolean DEFAULT true NOT NULL,
	"urutan" integer NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "tindakan_boleh_oleh_sah" CHECK ("tindakan"."boleh_oleh" in ('perawat_dokter', 'dokter', 'dokter_gigi')),
	CONSTRAINT "tindakan_nama_terisi" CHECK ("tindakan"."nama" <> '')
);
--> statement-breakpoint
CREATE UNIQUE INDEX "tindakan_nama_uniq" ON "tindakan" USING btree ("klinik_id",lower("nama"));
--> statement-breakpoint
-- Tindakan hanya diarsipkan: nama dipakai kunjungan lama (teks) dan tarif berversi.
CREATE TRIGGER "tindakan_tanpa_hapus" BEFORE DELETE ON "tindakan" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
-- Pindahkan daftar pilihan teks lama ke tabel baru: tiap klinik memakai daftar "tindakan" di Pengaturan, atau daftar baku bila belum pernah diubah.
-- Keterangan (ICD-9, kategori, tanda vital) mengikuti AWAL_TINDAKAN di src/lib/tindakan.ts; semua tombol cepat, urutan = urutan daftar lama.
INSERT INTO "tindakan" ("klinik_id", "nama", "icd9", "kategori", "boleh_oleh", "perlu_vital", "tombol_cepat", "urutan")
SELECT k."id", x."nama",
  CASE x."nama" WHEN 'Rawat luka' THEN '86.28' WHEN 'Nebulizer' THEN '93.94' WHEN 'Cek gula darah' THEN '89.52' WHEN 'Cek tensi ulang' THEN '89.52' END,
  CASE x."nama" WHEN 'Cek gula darah' THEN 'Pemeriksaan penunjang' ELSE 'Umum' END,
  'perawat_dokter',
  x."nama" IN ('Nebulizer', 'Cek tensi ulang'),
  true,
  x."n"
FROM "klinik" k
CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(
  (SELECT p."isi" FROM "pengaturan" p WHERE p."klinik_id" = k."id" AND p."kunci" = 'tindakan'),
  '["Kompres","Rawat luka","Nebulizer","Cek gula darah","Cek tensi ulang","Istirahat di ruang UKK","Edukasi"]'::jsonb
)) WITH ORDINALITY AS x("nama", "n")
ON CONFLICT DO NOTHING;
