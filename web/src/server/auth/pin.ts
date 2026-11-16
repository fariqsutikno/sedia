import { and, eq, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { PANJANG_PIN } from "../../lib/aturanBelanja";
import { verifikasiSandi } from "./sandi";

type Conn = Tx | typeof db;

// 04-fitur-tambahan.md §2: PIN 6 digit; salah 5 kali mengunci 15 menit dan tercatat. PIN tidak pernah ditulis ke log.
export const BATAS_GAGAL_PIN = 5;
export const KUNCI_PIN_MENIT = 15;
const MS_PER_MENIT = 60_000;
const BENTUK_PIN = new RegExp(`^\\d{${PANJANG_PIN}}$`);

/**
 * Memeriksa PIN pelaku untuk aksi tingkat 2. Jalankan sebelum transaksi aksi dan lewat koneksi yang langsung commit:
 * hitungan salah harus tetap tersimpan walau aksinya batal.
 */
export async function wajibPin(conn: Conn, klinikId: string, penggunaId: string, pin: unknown, sekarang: Date): Promise<void> {
  if (typeof pin !== "string" || !BENTUK_PIN.test(pin)) throw new GalatSedia("PIN_DIPERLUKAN");
  const [p] = await conn.select({ pinHash: pengguna.pinHash, terkunciSampai: pengguna.pinTerkunciSampai })
    .from(pengguna).where(and(eq(pengguna.id, penggunaId), eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true))).for("update");
  if (!p) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (p.terkunciSampai && p.terkunciSampai > sekarang) {
    throw new GalatSedia("PIN_TERKUNCI", { menit: Math.ceil((p.terkunciSampai.getTime() - sekarang.getTime()) / MS_PER_MENIT) });
  }
  if (!p.pinHash) throw new GalatSedia("PIN_BELUM_DIATUR");
  if (await verifikasiSandi(p.pinHash, pin)) {
    await conn.update(pengguna).set({ pinGagal: 0, pinTerkunciSampai: null }).where(eq(pengguna.id, penggunaId));
    return;
  }
  const [{ gagal }] = await conn.update(pengguna).set({ pinGagal: sql`${pengguna.pinGagal} + 1` })
    .where(eq(pengguna.id, penggunaId)).returning({ gagal: pengguna.pinGagal });
  if (gagal >= BATAS_GAGAL_PIN) {
    await conn.update(pengguna).set({ pinGagal: 0, pinTerkunciSampai: new Date(sekarang.getTime() + KUNCI_PIN_MENIT * MS_PER_MENIT) })
      .where(eq(pengguna.id, penggunaId));
    await catatAktivitas(conn as Tx, {
      klinikId, penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId: penggunaId,
      apa: `PIN salah ${BATAS_GAGAL_PIN} kali: terkunci ${KUNCI_PIN_MENIT} menit`,
    });
    throw new GalatSedia("PIN_TERKUNCI", { menit: KUNCI_PIN_MENIT });
  }
  throw new GalatSedia("PIN_SALAH", { sisa: BATAS_GAGAL_PIN - gagal });
}
