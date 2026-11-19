import { db } from "../../../../../../db";
import { wajibLihatBelanja } from "../../../../../../server/belanja/giliran";
import { fotoDariNota } from "../../../../../../server/belanja/fotoNota";
import { GalatSedia } from "../../../../../../server/galat";
import { bungkus } from "../../../../../../server/http";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET /nota/{id}/foto: foto nota milik klinik sesi, hanya untuk yang boleh melihat Belanja. Bukan URL publik. */
export const GET = bungkus({}, async ({ sesi, params }) => {
  wajibLihatBelanja(sesi);
  const id = params.id ?? "";
  if (!UUID.test(id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const foto = await fotoDariNota(db, sesi.klinikId, id);
  if (!foto) throw new GalatSedia("TIDAK_DITEMUKAN");
  return new Response(new Uint8Array(foto.isi), {
    headers: { "Content-Type": foto.jenis, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
  });
});
