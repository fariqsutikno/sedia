import { db } from "../../../../../db";
import { MAKS_BYTE_KOP } from "../../../../../lib/aturanKop";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, json } from "../../../../../server/http";
import { bacaKop, gantiKop } from "../../../../../server/pengaturan/kop";

const BYTE_BUNGKUS_FORM = 65_536; // batas kasar bagian multipart selain isi gambar
const KOP_BAWAAN = "/kop-stdi.png";

/** GET /pengaturan/kop: kop surat klinik sesi (unggahan, atau bawaan). Latar kertas surat dan laporan memakai alamat ini. */
export const GET = bungkus({}, async ({ req, sesi }) => {
  const kop = await bacaKop(db, sesi!.klinikId);
  if (!kop) return new Response(null, { status: 307, headers: { Location: KOP_BAWAAN, "Cache-Control": "private, no-cache" } });
  const etag = `"${kop.kunci.slice(kop.kunci.lastIndexOf("/") + 1)}"`;
  const dasar = { "Cache-Control": "private, no-cache", ETag: etag };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: dasar });
  return new Response(new Uint8Array(kop.isi), { headers: { ...dasar, "Content-Type": kop.jenis, "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" } });
});

/** POST /pengaturan/kop (multipart, bidang `kop`): pemilik Data UKK saja; isi divalidasi di server. */
export const POST = bungkus({}, async ({ req, sesi }) => {
  const panjang = Number(req.headers.get("content-length"));
  if (!Number.isFinite(panjang) || panjang <= 0 || panjang > MAKS_BYTE_KOP + BYTE_BUNGKUS_FORM) {
    throw new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan: "Gambar terlalu besar atau tidak terkirim utuh." });
  }
  const form = await req.formData().catch(() => null);
  const kop = form?.get("kop");
  if (!(kop instanceof File)) throw new GalatSedia("DATA_TIDAK_SAH");
  await gantiKop(db, sesi!, new Uint8Array(await kop.arrayBuffer()), new Date());
  return json({ ok: true });
});
