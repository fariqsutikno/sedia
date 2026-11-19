import type { db, Tx } from "../../db";
import { ALASAN_SELISIH, JENIS_PENGAJUAN } from "../../lib/opname";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import { kembalikanKarantina, pindahKarantina } from "./karantina";
import { ajukanPengajuan, putuskanPengajuan } from "./pengajuan";

export type SesiStok = Pelaku & { izin: IzinPenuh };

/** Pintu tunggal POST /api/v1/stok/{ajukan|putuskan|karantina|kembalikan}: hak dicek sebelum isi dibaca, satu transaksi. */
export async function kerjakanAksiStok(conn: typeof db, s: SesiStok, nama: string, badan: unknown, sekarang: Date): Promise<{ id: string; status: string }> {
  if (!["ajukan", "putuskan", "karantina", "kembalikan"].includes(nama)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const boleh = nama === "putuskan" ? levelCukup(s.izin.selisih_stok, "setujui") : levelCukup(s.izin.stok, "kerjakan");
  if (!boleh) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  const p: Pelaku = { klinikId: s.klinikId, penggunaId: s.penggunaId };
  const catatan = () => m.teksOpsional("catatan")?.trim() || null;
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    if (nama === "ajukan") {
      const { id } = await ajukanPengajuan(tx, p, {
        jenis: m.pilihan("jenis", JENIS_PENGAJUAN), batchId: m.uuid("batch_id"), jumlah: m.bulat("jumlah"), alasan: m.pilihan("alasan", ALASAN_SELISIH), catatan: catatan(),
      });
      return { id, status: "menunggu" };
    }
    if (nama === "putuskan") {
      const setuju = m.pilihan("putusan", ["setujui", "tolak"] as const) === "setujui";
      const id = m.uuid("pengajuan_id");
      await putuskanPengajuan(tx, p, id, { setuju, alasan: m.teksOpsional("alasan") });
      return { id, status: setuju ? "disetujui" : "ditolak" };
    }
    const batchId = m.uuid("batch_id");
    if (nama === "karantina") await pindahKarantina(tx, p, { batchId, alasan: m.pilihan("alasan", ALASAN_SELISIH), catatan: catatan() });
    else await kembalikanKarantina(tx, p, batchId, sekarang);
    return { id: batchId, status: nama === "karantina" ? "KARANTINA" : "dikembalikan" };
  });
}
