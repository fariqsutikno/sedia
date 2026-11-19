import { db } from "../../../../../../db";
import { GalatSedia } from "../../../../../../server/galat";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { aturAktif, aturHakPeran, aturUlangSandi, tambahPengguna, ubahPeran } from "../../../../../../server/pengaturan/aksesPengguna";

const MAKS_BADAN_BYTE = 2_048;

/** POST /pengaturan/pengguna/{tambah|sandi|peran|aktif|hak}: hanya pemegang hak mengatur pengguna. Sandi sementara hanya ada di balasan tambah/sandi. */
export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  const s = { klinikId: sesi!.klinikId, penggunaId: sesi!.penggunaId, izin: sesi!.izin };
  switch (params.aksi) {
    case "tambah": { const h = await tambahPengguna(db, s, badan); return json({ id: h.id, sandi_sementara: h.sandiSementara }); }
    case "sandi": { const h = await aturUlangSandi(db, s, badan); return json({ id: h.id, sandi_sementara: h.sandiSementara }); }
    case "peran": await ubahPeran(db, s, badan); return json({ ok: true });
    case "aktif": await aturAktif(db, s, badan); return json({ ok: true });
    case "hak": await aturHakPeran(db, s, badan, new Date()); return json({ ok: true });
    default: throw new GalatSedia("TIDAK_DITEMUKAN");
  }
});
