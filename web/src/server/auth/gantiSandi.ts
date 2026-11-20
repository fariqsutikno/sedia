import { and, eq, ne, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { pengguna, sesi } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { cekSandi, hashSandi, PANJANG_SANDI_MAKS, verifikasiSandi } from "./sandi";
import { BATAS_GAGAL_AKUN, KUNCI_MENIT } from "./sesi";

type Conn = Tx | typeof db;

/**
 * Pemilik akun mengganti kata sandinya sendiri (kata sandi saat ini sebagai bukti): menghapus tanda sandi sementara, mengakhiri sesi LAIN,
 * dan tercatat. Salah berulang memakai kunci akun yang sama dengan masuk. Sandi sementara yang dikenal orang lain tidak lagi berlaku sesudahnya.
 */
export async function gantiSandiSendiri(conn: Conn, s: { klinikId: string; penggunaId: string; sesiId: string }, sandiLama: unknown, sandiBaru: unknown): Promise<void> {
  if (typeof sandiLama !== "string" || !sandiLama || sandiLama.length > PANJANG_SANDI_MAKS || typeof sandiBaru !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const dbx = conn as typeof db;
  const [p] = await dbx.select({ username: pengguna.username, hash: pengguna.passwordHash, terkunci: sql<boolean>`coalesce(${pengguna.terkunciSampai} > now(), false)` })
    .from(pengguna).where(and(eq(pengguna.id, s.penggunaId), eq(pengguna.klinikId, s.klinikId), eq(pengguna.aktif, true)));
  if (!p) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (p.terkunci) throw new GalatSedia("MASUK_TERKUNCI");
  const galatBaru = cekSandi(sandiBaru, p.username);
  if (galatBaru) throw new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan: galatBaru });
  if (sandiBaru === sandiLama) throw new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan: "Kata sandi baru harus berbeda dari yang sekarang." });
  if (!(await verifikasiSandi(p.hash, sandiLama))) {
    const [{ g }] = await dbx.update(pengguna).set({ gagalMasuk: sql`${pengguna.gagalMasuk} + 1`, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` })
      .where(eq(pengguna.id, s.penggunaId)).returning({ g: pengguna.gagalMasuk });
    if (g >= BATAS_GAGAL_AKUN) {
      await dbx.update(pengguna).set({ gagalMasuk: 0, terkunciSampai: sql`now() + make_interval(mins => ${KUNCI_MENIT}::int)` }).where(eq(pengguna.id, s.penggunaId));
      throw new GalatSedia("MASUK_TERKUNCI");
    }
    throw new GalatSedia("SANDI_LAMA_SALAH");
  }
  const hashBaru = await hashSandi(sandiBaru);
  await dbx.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const diganti = await tx.update(pengguna).set({ passwordHash: hashBaru, wajibGantiSandi: false, gagalMasuk: 0, terkunciSampai: null, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` })
      .where(and(eq(pengguna.id, s.penggunaId), eq(pengguna.passwordHash, p.hash))).returning({ id: pengguna.id });
    if (!diganti.length) throw new GalatSedia("SANDI_LAMA_SALAH"); // sandi berubah selama verifikasi: percobaan basi, tidak ada yang dicabut atau dicatat
    await tx.update(sesi).set({ revokedAt: sql`now()`, updatedAt: sql`now()`, version: sql`${sesi.version} + 1` })
      .where(and(eq(sesi.penggunaId, s.penggunaId), ne(sesi.id, s.sesiId), sql`${sesi.revokedAt} is null`));
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId: s.penggunaId, apa: "Kata sandi diganti sendiri; sesi lain berakhir", sesudah: { kejadian: "sandi_diganti_sendiri" } });
  });
}
