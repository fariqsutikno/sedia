import type { db, Tx } from "../../db";
import type { Ukk } from "../../lib/pengaturan";
import { teksHijriah } from "../../lib/rumus/hijriah";
import { nilaiBerlakuPada } from "./baca";

type Conn = Tx | typeof db;
/** Yang dipakai surat, laporan, dan LPJ dari pengaturan: penanda tangan dan tanggal Hijriah, seperti berlaku pada tanggal dokumennya. */
export type CapDokumen = { ukk: Ukk; hijriah: string | null };

export async function bacaCapDokumen(conn: Conn, klinikId: string, tanggal: string): Promise<CapDokumen> {
  const [ukk, kalender] = await Promise.all([nilaiBerlakuPada(conn, klinikId, "ukk", tanggal), nilaiBerlakuPada(conn, klinikId, "kalender", tanggal)]);
  return { ukk, hijriah: kalender.tampil ? teksHijriah(tanggal, kalender.geser) : null };
}
