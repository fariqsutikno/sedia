import { galatBody, json } from "../../../../server/http";
import { GalatSedia } from "../../../../server/galat";
import { wajibTokenWorker } from "../../../../server/internal";
import { sapuSemuaKlinik } from "../../../../server/stok/sapu";

/** Called nightly by the Python worker, which owns the schedule; the §7.3 rule stays here. */
export async function POST(req: Request): Promise<Response> {
  try {
    wajibTokenWorker(req);
    await sapuSemuaKlinik(new Date());
    return json({ ok: true });
  } catch (e) {
    if (e instanceof GalatSedia) return json(galatBody(e.kode, e.message), { status: e.status });
    console.error("sapu batch gagal:", e instanceof Error ? e.message : e);
    return json(galatBody("GALAT_SERVER", "Terjadi masalah di sistem."), { status: 500 });
  }
}
