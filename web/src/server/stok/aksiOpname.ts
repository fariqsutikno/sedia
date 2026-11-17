import type { db, Tx } from "../../db";
import { LINGKUP_OPNAME } from "../../lib/opname";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import { ajukanOpname, bacaHitungan, putuskanOpname } from "./opname";

export type SesiOpname = Pelaku & { izin: IzinPenuh };

/** Pintu tunggal POST /api/v1/opname/{ajukan|putuskan}: hak dicek sebelum isi dibaca, satu transaksi. */
export async function kerjakanAksiOpname(conn: typeof db, s: SesiOpname, nama: string, badan: unknown, sekarang: Date): Promise<{ id: string; status: string; selisih: number }> {
  if (nama !== "ajukan" && nama !== "putuskan") throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(nama === "ajukan" ? s.izin.opname : s.izin.selisih_stok, nama === "ajukan" ? "kerjakan" : "setujui")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  const p: Pelaku = { klinikId: s.klinikId, penggunaId: s.penggunaId };
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    if (nama === "ajukan") {
      const h = await ajukanOpname(tx, p, {
        lingkup: m.pilihan("lingkup", LINGKUP_OPNAME), tambahan: m.pilihan("tambahan", ["ya", "tidak"] as const) === "ya", hitungan: bacaHitungan(m),
      }, sekarang);
      return h;
    }
    const setuju = m.pilihan("putusan", ["setujui", "tolak"] as const) === "setujui";
    await putuskanOpname(tx, p, m.uuid("opname_id"), { setuju, alasan: m.teksOpsional("alasan") }, sekarang);
    return { id: m.uuid("opname_id"), status: setuju ? "disetujui" : "ditolak", selisih: 0 };
  });
}
