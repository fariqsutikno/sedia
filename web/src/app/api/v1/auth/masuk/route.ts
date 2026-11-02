import { bentukMe } from "../../../../../server/auth/me";
import { masuk, sesiDariToken } from "../../../../../server/auth/sesi";
import { GalatSedia } from "../../../../../server/galat";
import { bungkus, cookieSesi, json } from "../../../../../server/http";

export const POST = bungkus({ publik: true }, async ({ req, ip, device }) => {
  if (Number(req.headers.get("content-length") ?? 0) > 2048) throw new GalatSedia("DATA_TIDAK_SAH");
  const teks = await req.text();
  let b: unknown;
  try { b = teks.length <= 2048 ? JSON.parse(teks) : null; } catch { b = null; }
  const { username, sandi } = (b ?? {}) as Record<string, unknown>;
  if (typeof username !== "string" || typeof sandi !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const s = await masuk(username, sandi, device, ip);
  const sesi = (await sesiDariToken(s.token))!;
  return json(bentukMe(sesi), { cookies: cookieSesi(s.token, s.csrf) });
});
