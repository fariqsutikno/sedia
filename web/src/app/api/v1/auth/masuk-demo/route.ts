import { bentukMe } from "../../../../../server/auth/me";
import { masukDemo } from "../../../../../server/auth/akunDemo";
import { sesiDariToken } from "../../../../../server/auth/sesi";
import { GalatSedia } from "../../../../../server/galat";
import { bacaJson, bungkus, cookieSesi, json } from "../../../../../server/http";

const BADAN_MAKS_BYTE = 512;

/** Hanya hidup bila SEDIA_DEMO_LOGIN=1; selain itu 404. Browser mengirim nama pengguna saja. */
export const POST = bungkus({ publik: true }, async ({ req, ip, device }) => {
  const { username } = ((await bacaJson(req, BADAN_MAKS_BYTE)) ?? {}) as Record<string, unknown>;
  if (typeof username !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const s = await masukDemo(username, device, ip);
  const sesi = (await sesiDariToken(s.token))!;
  return json(bentukMe(sesi), { cookies: cookieSesi(s.token, s.csrf) });
});
