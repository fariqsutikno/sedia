import { keluar } from "../../../../../server/auth/sesi";
import { bungkus, cookieHapus, json } from "../../../../../server/http";

export const POST = bungkus({ tanpaGantiSandi: true }, async ({ sesi, ip, device }) => {
  await keluar(sesi!, ip, device);
  return json({ ok: true }, { cookies: cookieHapus() });
});
