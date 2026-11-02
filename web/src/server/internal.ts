import { timingSafeEqual } from "node:crypto";
import { GalatSedia } from "./galat";

/** Guards /api/internal/*: the Python worker proves itself with the shared secret. Unset secret = closed. */
export function wajibTokenWorker(req: Request): void {
  const sah = process.env.SEDIA_WORKER_TOKEN ?? "";
  const kiriman = req.headers.get("x-sedia-token") ?? "";
  const a = Buffer.from(sah), b = Buffer.from(kiriman);
  // §15.6 has no code for a machine caller; BELUM_MASUK (401) fits "not authenticated".
  if (!sah || a.length !== b.length || !timingSafeEqual(a, b)) throw new GalatSedia("BELUM_MASUK");
}
