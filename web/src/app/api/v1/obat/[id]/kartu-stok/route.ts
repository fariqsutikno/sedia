import { GalatSedia } from "../../../../../../server/galat";
import { bungkus, json, wajibIzin } from "../../../../../../server/http";
import { kartuStok } from "../../../../../../server/stok/kartu";
import { kartuKeWire } from "../../../../../../server/stok/wire";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TGL = /^\d{4}-\d{2}-\d{2}$/;
/** Dates are Asia/Jakarta calendar days (+07:00, no DST; ZONA_KLINIK in lib/zona.ts); `sampai` includes the whole day. */
const waktu = (tgl: string | null, akhir: boolean) => {
  if (tgl === null) return undefined;
  const [y, m, h] = tgl.split("-").map(Number);
  const nyata = TGL.test(tgl) && new Date(Date.UTC(y, m - 1, h)).toISOString().startsWith(tgl); // rejects 2026-02-31
  if (!nyata) throw new GalatSedia("DATA_TIDAK_SAH");
  return new Date(`${tgl}T${akhir ? "23:59:59.999" : "00:00:00"}+07:00`);
};

export const GET = bungkus({}, async ({ req, sesi, params }) => {
  wajibIzin(sesi, "stok", "lihat");
  const url = new URL(req.url);
  const id = params.id ?? "";
  const batchId = url.searchParams.get("batch_id");
  if (!UUID.test(id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (batchId !== null && !UUID.test(batchId)) throw new GalatSedia("DATA_TIDAK_SAH");
  // `lokasi` (ruang periksa) is accepted but ignored: that tab only exists when the setting is on ([P]).
  const kartu = await kartuStok(sesi!.klinikId, id, {
    batchId: batchId ?? undefined, dari: waktu(url.searchParams.get("dari"), false), sampai: waktu(url.searchParams.get("sampai"), true),
  });
  return json(kartuKeWire(kartu));
});
