import { and, desc, eq, inArray } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { hargaBeli, nota } from "../../db/schema/belanja";
import { klinik } from "../../db/schema/klinik";
import { pemasok } from "../../db/schema/pengadaan";
import { formatNpwp } from "../../lib/pengaturan";

type Conn = Tx | typeof db;

export type TempatTerakhir = { pemasokId: string | null; nama: string };

/** Tempat terakhir tiap obat dibeli (nota terbaru), untuk tag "biasa dibeli di sini" di Catat nota. */
export async function tempatTerakhirPerObat(conn: Conn, klinikId: string): Promise<Record<string, TempatTerakhir>> {
  const rows = await conn.selectDistinctOn([hargaBeli.obatId], { obatId: hargaBeli.obatId, pemasokId: hargaBeli.pemasokId, nama: hargaBeli.tempatBeli })
    .from(hargaBeli).where(eq(hargaBeli.klinikId, klinikId)).orderBy(hargaBeli.obatId, desc(hargaBeli.mulai), desc(hargaBeli.createdAt));
  return Object.fromEntries(rows.map((r) => [r.obatId, { pemasokId: r.pemasokId, nama: r.nama }]));
}

export type InfoNotaTerima = {
  pembeli: { nama: string; npwp: string | null };
  nota: Record<string, { npwpPemasok: string | null; adaFoto: boolean }>;
};

/** Pembeli (UKK) dan, per nota berkas ini, NPWP pemasok serta apakah fotonya sudah ada. Klinik disaring dari sesi. */
export async function infoNotaTerima(conn: Conn, klinikId: string, berkasId: string): Promise<InfoNotaTerima> {
  const [[k], rows] = await Promise.all([
    conn.select({ nama: klinik.nama, npwp: klinik.npwp }).from(klinik).where(eq(klinik.id, klinikId)),
    conn.select({ id: nota.id, foto: nota.fotoKunci, pemasokId: nota.pemasokId }).from(nota).where(and(eq(nota.klinikId, klinikId), eq(nota.berkasId, berkasId))),
  ]);
  const idPemasok = rows.flatMap((r) => (r.pemasokId ? [r.pemasokId] : []));
  const npwp = idPemasok.length
    ? await conn.select({ id: pemasok.id, npwp: pemasok.npwp }).from(pemasok).where(and(eq(pemasok.klinikId, klinikId), inArray(pemasok.id, idPemasok)))
    : [];
  return {
    pembeli: { nama: k?.nama ?? "UKK", npwp: k?.npwp ? formatNpwp(k.npwp) : null },
    nota: Object.fromEntries(rows.map((r) => {
      const n = npwp.find((p) => p.id === r.pemasokId)?.npwp;
      return [r.id, { npwpPemasok: n ? formatNpwp(n) : null, adaFoto: !!r.foto }];
    })),
  };
}
