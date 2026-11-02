import { bentukMe } from "../../../../../server/auth/me";
import { masuk, sesiDariToken } from "../../../../../server/auth/sesi";
import { GalatSedia } from "../../../../../server/galat";
import { bacaJson, bungkus, cookieSesi, json } from "../../../../../server/http";

export const POST = bungkus({ publik: true }, async ({ req, ip, device }) => {
  const b = await bacaJson(req, 2048);
  const { username, sandi } = (b ?? {}) as Record<string, unknown>;
  if (typeof username !== "string" || typeof sandi !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const s = await masuk(username, sandi, device, ip);
  const sesi = (await sesiDariToken(s.token))!;
  return json(bentukMe(sesi), { cookies: cookieSesi(s.token, s.csrf) });
});
