CREATE TRIGGER "antrean_tolak_hapus" BEFORE DELETE ON "antrean" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();--> statement-breakpoint
-- Obat kunjungan boleh diganti selama kunjungan belum selesai (Jeda menyimpan isian); sesudah selesai tercatat tetap.
CREATE FUNCTION "kunjungan_obat_tolak_setelah_selesai"() RETURNS trigger AS $$
BEGIN
	IF EXISTS (SELECT 1 FROM "kunjungan" WHERE "id" = OLD."kunjungan_id" AND "status" IN ('selesai', 'batal')) THEN
		RAISE EXCEPTION 'obat kunjungan yang sudah selesai tidak boleh diubah (append-only): % ditolak', TG_OP;
	END IF;
	IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "kunjungan_obat_tolak_setelah_selesai" BEFORE UPDATE OR DELETE ON "kunjungan_obat" FOR EACH ROW EXECUTE FUNCTION "kunjungan_obat_tolak_setelah_selesai"();
