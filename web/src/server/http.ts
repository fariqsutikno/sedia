import { levelCukup, type KunciIzin, type Level } from "./auth/izin";
import { GalatSedia, KATALOG_GALAT } from "./galat";
import { NAMA_COOKIE_CSRF, NAMA_COOKIE_SESI, MASA_JAM, deviceDari, ipKlien, samaAman, sesiDariToken, sha256Hex, type SesiAktif } from "./auth/sesi";

/** Body shape of docs/07-api-spec.md §15.1. */
export function galatBody(kode: string, pesan: string) {
  return { error: { kode, pesan, field: null, detail: {} } };
}

const PROD = process.env.NODE_ENV === "production";
export function cookieTulis(nama: string, nilai: string, o: { httpOnly: boolean; detik: number }): string {
  return `${nama}=${nilai}; Path=/; SameSite=Lax; Max-Age=${o.detik}${o.httpOnly ? "; HttpOnly" : ""}${PROD ? "; Secure" : ""}`;
}
export const cookieSesi = (token: string, csrf: string) => [
  cookieTulis(NAMA_COOKIE_SESI, token, { httpOnly: true, detik: MASA_JAM * 3600 }),
  cookieTulis(NAMA_COOKIE_CSRF, csrf, { httpOnly: false, detik: MASA_JAM * 3600 }), // JS must read it to echo it in the header
];
export const cookieHapus = () => [
  cookieTulis(NAMA_COOKIE_SESI, "", { httpOnly: true, detik: 0 }),
  cookieTulis(NAMA_COOKIE_CSRF, "", { httpOnly: false, detik: 0 }),
];

export function json(data: unknown, o: { status?: number; cookies?: string[] } = {}): Response {
  const h = new Headers({ "Cache-Control": "no-store" });
  for (const c of o.cookies ?? []) h.append("Set-Cookie", c);
  return Response.json(data, { status: o.status ?? 200, headers: h });
}

export function bacaCookie(req: Request, nama: string): string | undefined {
  for (const bagian of (req.headers.get("cookie") ?? "").split(";")) {
    const i = bagian.indexOf("=");
    if (i > 0 && bagian.slice(0, i).trim() === nama) return bagian.slice(i + 1).trim();
  }
  return undefined;
}

/** Same-origin check for state-changing calls: `Origin` must name this app's own host (or SEDIA_ORIGIN when set). */
function asalSah(req: Request): boolean {
  const asal = req.headers.get("origin");
  if (!asal) return false;
  if (process.env.SEDIA_ORIGIN) return asal === process.env.SEDIA_ORIGIN;
  const host = (process.env.SEDIA_TRUST_PROXY === "1" ? req.headers.get("x-forwarded-host") : null) ?? req.headers.get("host");
  try { return !!host && new URL(asal).host === host; } catch { return false; }
}

export type Konteks = { req: Request; sesi: SesiAktif | null; ip: string; device: string; params: Record<string, string> };

/** Reads a JSON body with a hard size cap (Content-Length first, then while streaming). Too big or not JSON: DATA_TIDAK_SAH. */
export async function bacaJson(req: Request, maksByte: number): Promise<unknown> {
  const len = req.headers.get("content-length");
  if (len !== null && Number(len) > maksByte) throw new GalatSedia("DATA_TIDAK_SAH");
  const bagian: Uint8Array[] = [];
  let total = 0;
  const pembaca = req.body?.getReader();
  for (;;) {
    const r = await pembaca?.read();
    if (!r || r.done) break;
    total += r.value.byteLength;
    if (total > maksByte) { await pembaca!.cancel().catch(() => {}); throw new GalatSedia("DATA_TIDAK_SAH"); }
    bagian.push(r.value);
  }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(bagian))); } catch { throw new GalatSedia("DATA_TIDAK_SAH"); }
}

/**
 * Wraps every /api/v1 route handler: error body per §15.1, no-store, and for non-GET calls the Origin check plus the
 * double-submit CSRF token (header == cookie, and bound to the session via its stored sha256).
 * `publik` = no session needed (sign-in): Origin is still checked, the token is not (none exists yet).
 * `params` = the dynamic route segments (Next 16 hands them over as a promise; resolved here).
 * Next hooks from §15.1, not implemented yet: the `Idempotency-Key` header on POSTs that create records (replay returns
 * the first result) and `If-Match` (row `version`) on updates (mismatch = 409). Both belong in this wrapper.
 */
export function bungkus(
  opsi: { publik?: boolean; /** Hanya untuk ganti sandi, /me, dan keluar: selain itu akun bersandi sementara ditolak di sini. */ tanpaGantiSandi?: boolean }, fn: (k: Konteks) => Promise<Response>,
): (req: Request, ctx?: { params: Promise<Record<string, string>> }) => Promise<Response> {
  return async (req, ctx) => {
    try {
      const ubah = !["GET", "HEAD", "OPTIONS"].includes(req.method);
      if (ubah && !asalSah(req)) throw new GalatSedia("PERMINTAAN_DITOLAK");
      const header = req.headers.get("x-csrf-token");
      if (ubah && !opsi.publik) {
        const kuki = bacaCookie(req, NAMA_COOKIE_CSRF);
        if (!header || !kuki || !samaAman(header, kuki)) throw new GalatSedia("PERMINTAAN_DITOLAK");
      }
      const sesi = await sesiDariToken(bacaCookie(req, NAMA_COOKIE_SESI));
      if (!opsi.publik) {
        if (!sesi) throw new GalatSedia("BELUM_MASUK");
        if (ubah && !samaAman(sha256Hex(header!), sesi.csrfHash)) throw new GalatSedia("PERMINTAAN_DITOLAK");
        if (sesi.wajibGantiSandi && !opsi.tanpaGantiSandi) throw new GalatSedia("WAJIB_GANTI_SANDI");
      }
      return await fn({ req, sesi, ip: ipKlien(req.headers), device: deviceDari(req.headers), params: (await ctx?.params) ?? {} });
    } catch (e) {
      if (e instanceof GalatSedia) {
        const clear = e.kode === "BELUM_MASUK" ? cookieHapus() : [];
        return json(galatBody(e.kode, e.message), { status: e.status, cookies: clear });
      }
      console.error("galat tak terduga:", e instanceof Error ? e.message : e);
      const g = KATALOG_GALAT.GALAT_SERVER;
      return json(galatBody("GALAT_SERVER", g.pesan), { status: g.status });
    }
  };
}

/** Endpoint minimum from §15.2: throws 403 TIDAK_ADA_IZIN unless the session holds at least `minimal` on `kunci`. */
export function wajibIzin(sesi: SesiAktif | null, kunci: KunciIzin, minimal: Level): void {
  if (!sesi || !levelCukup(sesi.izin[kunci], minimal)) throw new GalatSedia("TIDAK_ADA_IZIN");
}
