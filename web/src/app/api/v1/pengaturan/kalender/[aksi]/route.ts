import { db } from "../../../../../../db";
import { bacaJson, bungkus, json } from "../../../../../../server/http";
import { ubahKalender } from "../../../../../../server/pengaturan/kalender";

const MAKS_BADAN_BYTE = 4_096;

export const POST = bungkus({}, async ({ req, sesi, params }) => {
  const badan = await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined);
  await ubahKalender(db, sesi!, params.aksi ?? "", badan);
  return json({ ok: true });
});
