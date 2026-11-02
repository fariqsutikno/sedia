-- Append-only (docs/04-data-rules.md): stock movements and the activity log are never changed or removed.
CREATE FUNCTION "tolak_ubah_hapus"() RETURNS trigger AS $$
BEGIN
	RAISE EXCEPTION 'tabel % hanya boleh ditambah (append-only): % ditolak', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "mutasi_stok_append_only" BEFORE UPDATE OR DELETE ON "mutasi_stok" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
--> statement-breakpoint
CREATE TRIGGER "catatan_aktivitas_append_only" BEFORE UPDATE OR DELETE ON "catatan_aktivitas" FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_hapus"();
