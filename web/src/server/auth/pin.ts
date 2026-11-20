import { and, eq, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { PANJANG_PIN } from "../../lib/aturanBelanja";
import { hashSandi, PANJANG_SANDI_MAKS, verifikasiSandi } from "./sandi";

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
  return catatGagal(conn, klinikId, penggunaId, sekarang);
}

/**
 * Pengguna tanpa PIN (mis. baru ditambah Keuangan) menetapkan PIN-nya sendiri, supaya tidak ada orang lain yang tahu.
 * Hanya bila belum ada PIN; harus membuktikan kata sandi akun, dan salah berulang memakai kunci PIN yang sama.
 */
export async function aturPinPertama(conn: Conn, klinikId: string, penggunaId: string, sandi: unknown, pinBaru: unknown, sekarang: Date): Promise<void> {
  if (typeof sandi !== "string" || !sandi || sandi.length > PANJANG_SANDI_MAKS || typeof pinBaru !== "string" || !BENTUK_PIN.test(pinBaru)) throw new GalatSedia("DATA_TIDAK_SAH");
  const [p] = await conn.select({ pinHash: pengguna.pinHash, sandiHash: pengguna.passwordHash, terkunciSampai: pengguna.pinTerkunciSampai })
    .from(pengguna).where(and(eq(pengguna.id, penggunaId), eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true))).for("update");
  if (!p) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (p.terkunciSampai && p.terkunciSampai > sekarang) throw new GalatSedia("PIN_TERKUNCI", { menit: Math.ceil((p.terkunciSampai.getTime() - sekarang.getTime()) / MS_PER_MENIT) });
  if (p.pinHash) throw new GalatSedia("PIN_SUDAH_ADA");
  if (!(await verifikasiSandi(p.sandiHash, sandi))) return catatGagal(conn, klinikId, penggunaId, sekarang, "SANDI_SALAH");
  const disimpan = await conn.update(pengguna).set({ pinHash: await hashSandi(pinBaru), pinGagal: 0, pinTerkunciSampai: null, updatedBy: penggunaId, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` })
    .where(and(eq(pengguna.id, penggunaId), sql`${pengguna.pinHash} is null`)).returning({ id: pengguna.id });
  if (!disimpan.length) throw new GalatSedia("PIN_SUDAH_ADA"); // permintaan paralel lain sudah menetapkannya
  await catatAktivitas(conn as Tx, { klinikId, penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId: penggunaId, apa: "PIN diatur sendiri" });
}

/** Satu percobaan PIN/sandi salah: hitung, kunci pada batasnya (tercatat), lalu lempar galatnya. Satu aturan untuk semua yang memakai kunci PIN. */
async function catatGagal(conn: Conn, klinikId: string, penggunaId: string, sekarang: Date, kode: "PIN_SALAH" | "SANDI_SALAH" = "PIN_SALAH"): Promise<never> {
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
  throw new GalatSedia(kode, { sisa: BATAS_GAGAL_PIN - gagal });
}


export async function punyaPin(conn: Conn, klinikId: string, penggunaId: string): Promise<boolean> {
  const [p] = await conn.select({ ada: sql<boolean>`${pengguna.pinHash} is not null` }).from(pengguna).where(and(eq(pengguna.id, penggunaId), eq(pengguna.klinikId, klinikId)));
  return p?.ada ?? false;
}
