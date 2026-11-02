import { db } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { hariIni } from "../../lib/rumus/stok";
import { perbaruiStatusBatch } from "./mutasi";

/** Runs the batch status sweep (KEDALUWARSA / PERLU_DIPAKAI_DULU) for every clinic, one transaction per clinic. */
export async function sapuSemuaKlinik(sekarang: Date, conn: typeof db = db): Promise<void> {
  const semua = await conn.select({ id: klinik.id }).from(klinik);
  for (const { id } of semua) await conn.transaction((tx) => perbaruiStatusBatch(tx, id, sekarang));
}

let hariTerakhir: string | undefined;
/** Sweeps only when the Jakarta calendar day differs from the last sweep of this process (so: at start, then once a day). */
export async function sapuBilaHariBerganti(sekarang: Date, conn: typeof db = db): Promise<boolean> {
  const hari = hariIni(sekarang);
  if (hari === hariTerakhir) return false;
  await sapuSemuaKlinik(sekarang, conn);
  hariTerakhir = hari; // set after success, so a failed sweep is retried at the next tick
  return true;
}

// ponytail: in-process timer; Python worker scheduler takes over in Rencana 2
export function mulaiSapuHarian(): void {
  const jalan = () => sapuBilaHariBerganti(new Date()).catch((e) => console.error("sapu harian gagal:", e instanceof Error ? e.message : e));
  void jalan();
  setInterval(jalan, 3600_000).unref();
}
