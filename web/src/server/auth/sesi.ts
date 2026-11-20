import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { cache } from "react";
import { and, count, eq, getTableColumns, gt, isNull, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { notifikasi, paket, pengguna, percobaanMasuk, sesi } from "../../db/schema/orang";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { bersihkanHalaman } from "../../lib/halaman";
import { bersihkanIzin, izinEfektif, type IzinPenuh, type ProfilFasilitas } from "./izin";
import { hashSandi, PANJANG_SANDI_MAKS, perluHashUlang, verifikasiSandi } from "./sandi";

type Conn = Tx | typeof db;

const PROD = process.env.NODE_ENV === "production";
// `__Host-` needs Secure + Path=/ + no Domain, so it is only usable over HTTPS (production).
export const NAMA_COOKIE_SESI = PROD ? "__Host-sedia_sesi" : "sedia_sesi";
export const NAMA_COOKIE_CSRF = PROD ? "__Host-sedia_csrf" : "sedia_csrf";
export const IDLE_MENIT = 15;
export const MASA_JAM = 12;
export const BATAS_GAGAL_AKUN = 5;
export const KUNCI_MENIT = 5;
export const BATAS_GAGAL_IP = 20;
export const JENDELA_IP_MENIT = 15;
/** Written when the clinic cannot be determined (unknown username and several clinics). */
export const KLINIK_TAK_DIKENAL = "00000000-0000-0000-0000-000000000000";

export type SesiAktif = {
  sesiId: string; csrfHash: string; penggunaId: string; klinikId: string; nama: string; paketNama: string;
  izin: IzinPenuh; flags: { dokter: boolean; apotekerPj: boolean; lihatRupiah: boolean };
  profil: ProfilFasilitas; modeData: "contoh" | "asli";
  modelLayanan: "umum" | "campuran" | "lembaga" | null;
  klinikNama: string; namaPendek: string; jabatan: string;
  /** Id halaman menu yang boleh dibuka (data paket), dan empat jalan pintas menu bawah HP. */
  halaman: string[]; menuHp: string[];
  /** Sandi sementara belum diganti sendiri: tidak boleh memakai apa pun selain halaman Ganti sandi (dijaga `bungkus` dan `wajibSesi`). */
  wajibGantiSandi: boolean;
};

export const sha256Hex = (s: string) => createHash("sha256").update(s).digest("hex");
const tokenAcak = () => randomBytes(32).toString("base64url"); // 256 bits, 43 chars
const BENTUK_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Constant-time string compare (false on length mismatch, which leaks only the length). */
export function samaAman(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * [ASUMSI] Q36 Client IP. Only with SEDIA_TRUST_PROXY=1: `x-real-ip` if present, else the RIGHTMOST `x-forwarded-for`
 * entry (the address our single trusted proxy saw; leftmost entries are client-controlled). The proxy must set or
 * overwrite these headers. Otherwise they are ignored and Next route handlers expose no remote address: "unknown".
 */
export function ipKlien(h: Headers): string {
  if (process.env.SEDIA_TRUST_PROXY === "1") {
    const nyata = h.get("x-real-ip")?.trim();
    if (nyata && isIP(nyata)) return nyata;
    const kanan = h.get("x-forwarded-for")?.split(",").pop()?.trim();
    if (kanan && isIP(kanan)) return kanan;
  }
  return "unknown";
}

export const deviceDari = (h: Headers) => (h.get("user-agent") ?? "").slice(0, 200) || "tidak diketahui";

// One dummy hash so an unknown username still costs one argon2 verify (same response time).
let hashPalsu: Promise<string> | undefined;
const ambilHashPalsu = () => (hashPalsu ??= hashSandi(randomBytes(16).toString("hex")));

export type SesiBaru = { token: string; csrf: string; sesiId: string; penggunaId: string };

type Hasil = { galat: string } | { ok: SesiBaru };
type Pengguna = typeof pengguna.$inferSelect;

export const BATAS_GAGAL_GLOBAL = 300;
const MAKS_ARGON_BERSAMAAN = 4;

// ponytail: in-process semaphore; per-instance only (several instances each allow 4)
let argonAktif = 0;
const antreanArgon: (() => void)[] = [];
async function denganArgon<T>(fn: () => Promise<T>): Promise<T> {
  // a waiter receives the releasing caller's slot directly, so the count never exceeds the cap
  if (argonAktif >= MAKS_ARGON_BERSAMAAN) await new Promise<void>((r) => antreanArgon.push(r));
  else argonAktif++;
  try { return await fn(); } finally { const w = antreanArgon.shift(); if (w) w(); else argonAktif--; }
}

const gagalSejak = (menit: number) => and(eq(percobaanMasuk.berhasil, false),
  gt(percobaanMasuk.waktu, sql`now() - make_interval(mins => ${menit}::int)`));

/**
 * The percobaan_masuk table is a technical security log, not business or transaction data, so purging old rows is
 * allowed (the "no physical delete" rule is for business data). Keeps the last 24 h; returns the rows removed.
 */
export async function bersihkanPercobaanMasuk(conn: Conn = db): Promise<number> {
  const r = await conn.delete(percobaanMasuk).where(sql`${percobaanMasuk.waktu} < now() - interval '24 hours'`).returning({ id: percobaanMasuk.id });
  return r.length;
}
let terakhirBersih = 0;
async function bersihkanBilaPerlu(conn: Conn) {
  if (Date.now() - terakhirBersih < 3600_000) return;
  terakhirBersih = Date.now();
  await bersihkanPercobaanMasuk(conn).catch(() => {}); // best effort; retried next hour
}

/**
 * Sign in in three phases so argon2 never runs inside a transaction:
 *  (a) short tx: limits and lock state, no hashing; (b) argon2 verify outside any tx (capped at 4 at once);
 *  (c) short tx with the user row locked FOR UPDATE: lock state re-checked, then the outcome is recorded.
 * Failures are committed and only then thrown as GalatSedia. One generic MASUK_GAGAL for unknown / inactive / wrong password.
 * [ASUMSI] Q37: 429 responses write no rows; locked attempts write no rows (one audit row at lock time).
 */
export async function masuk(usernameMentah: string, sandi: string, device: string, ip: string, conn: Conn = db): Promise<SesiBaru> {
  const dbx = conn as typeof db;
  const username = usernameMentah.trim().toLowerCase().slice(0, 64);
  if (!username || !sandi || sandi.length > PANJANG_SANDI_MAKS) {
    // pre-validation rejection: attempt row only (counts toward the limits), no audit row, no hashing
    await dbx.insert(percobaanMasuk).values({ klinikId: KLINIK_TAK_DIKENAL, ip, username, berhasil: false });
    throw new GalatSedia("MASUK_GAGAL");
  }
  await bersihkanBilaPerlu(conn);

  // (a)
  const awal = await dbx.transaction(async (tx): Promise<{ galat: string } | { user: Pengguna | null; klinikId: string }> => {
    if (ip !== "unknown") {
      const [{ n }] = await tx.select({ n: count() }).from(percobaanMasuk).where(and(eq(percobaanMasuk.ip, ip), gagalSejak(JENDELA_IP_MENIT)));
      if (n >= BATAS_GAGAL_IP) return { galat: "TERLALU_SERING" };
    } else {
      // [ASUMSI] Q36: unknown address = one shared bucket, so no per-IP limit; a global cap instead.
      const [{ n }] = await tx.select({ n: count() }).from(percobaanMasuk).where(gagalSejak(JENDELA_IP_MENIT));
      if (n > BATAS_GAGAL_GLOBAL) return { galat: "TERLALU_SERING" };
    }
    // [ASUMSI] Q35: usernames are unique per clinic only; sign-in needs exactly one active match across clinics.
    const kandidat = await tx.select({ ...getTableColumns(pengguna), terkunci: sql<boolean>`coalesce(${pengguna.terkunciSampai} > now(), false)` })
      .from(pengguna).where(and(sql`lower(${pengguna.username}) = ${username}`, eq(pengguna.aktif, true)));
    const user = kandidat.length === 1 ? kandidat[0] : null;
    let klinikId = user?.klinikId ?? KLINIK_TAK_DIKENAL;
    if (!user) {
      const k = await tx.select({ id: klinik.id }).from(klinik).limit(2);
      if (k.length === 1) klinikId = k[0].id;
    }
    const terkunci = user ? user.terkunci
      // unknown name: same rule from the attempt log, so a lock reveals nothing about which accounts exist
      : (await tx.select({ n: count() }).from(percobaanMasuk).where(and(eq(percobaanMasuk.username, username), gagalSejak(KUNCI_MENIT))))[0].n >= BATAS_GAGAL_AKUN;
    return terkunci ? { galat: "MASUK_TERKUNCI" } : { user, klinikId };
  });
  if ("galat" in awal) throw new GalatSedia(awal.galat);

  // (b)
  const { user: u0, klinikId } = awal;
  const cocok = await denganArgon(async () => verifikasiSandi(u0?.passwordHash ?? (await ambilHashPalsu()), sandi));
  const hashBaru = u0 && cocok && perluHashUlang(u0.passwordHash) ? await denganArgon(() => hashSandi(sandi)) : null;

  // (c)
  const hasil = await dbx.transaction(async (tx): Promise<Hasil> => {
    const jejak = { ip, device };
    const catat = async (user: Pengguna | null, berhasil: boolean, apa: string, rekam = true) => {
      if (rekam) await tx.insert(percobaanMasuk).values({ klinikId, ip, username, berhasil });
      await catatAktivitas(tx, {
        klinikId, penggunaId: user?.id ?? null, jenis: "Masuk/keluar", objekJenis: "pengguna",
        objekId: user?.id ?? null, apa, sesudah: jejak,
      });
    };
    let user: Pengguna | null = null;
    if (u0) {
      const [k] = await tx.select({ ...getTableColumns(pengguna), terkunci: sql<boolean>`coalesce(${pengguna.terkunciSampai} > now(), false)` })
        .from(pengguna).where(eq(pengguna.id, u0.id)).for("update");
      if (k?.aktif) user = k;
      if (k?.terkunci) return { galat: "MASUK_TERKUNCI" }; // locked by a concurrent attempt while we were hashing
    }

    // a password changed while we were hashing makes the verification stale: a normal failure
    const sahVerifikasi = cocok && user?.passwordHash === u0?.passwordHash;
    if (!user || !sahVerifikasi) {
      await catat(user, false, "Masuk gagal: nama pengguna atau kata sandi salah");
      if (!user) {
        const [{ n }] = await tx.select({ n: count() }).from(percobaanMasuk).where(and(eq(percobaanMasuk.username, username), gagalSejak(KUNCI_MENIT)));
        return { galat: n >= BATAS_GAGAL_AKUN ? "MASUK_TERKUNCI" : "MASUK_GAGAL" };
      }
      const [{ g }] = await tx.update(pengguna).set({
        gagalMasuk: sql`${pengguna.gagalMasuk} + 1`, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1`,
      }).where(eq(pengguna.id, user.id)).returning({ g: pengguna.gagalMasuk });
      if (g < BATAS_GAGAL_AKUN) return { galat: "MASUK_GAGAL" };
      await tx.update(pengguna).set({
        gagalMasuk: 0, terkunciSampai: sql`now() + make_interval(mins => ${KUNCI_MENIT}::int)`,
        updatedAt: sql`now()`, version: sql`${pengguna.version} + 1`,
      }).where(eq(pengguna.id, user.id));
      await catat(user, false, `Akun terkunci ${KUNCI_MENIT} menit setelah ${BATAS_GAGAL_AKUN} kali gagal masuk`, false);
      await beritahuPemilik(tx, user.klinikId, user.nama);
      return { galat: "MASUK_TERKUNCI" };
    }

    // Correct credentials from here on.
    const [pkt] = user.paketId ? await tx.select({ id: paket.id }).from(paket).where(eq(paket.id, user.paketId)) : [];
    await tx.update(pengguna).set({
      gagalMasuk: 0, terkunciSampai: null, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1`,
      ...(hashBaru ? { passwordHash: hashBaru } : {}),
    }).where(eq(pengguna.id, user.id));
    if (!pkt) {
      await catat(user, false, "Masuk ditolak: akun belum punya hak akses");
      return { galat: "BELUM_PUNYA_AKSES" };
    }

    // Fresh token every sign-in (no fixation); older sessions of the account end (one active session per account, §5.20).
    await tx.update(sesi).set({ revokedAt: sql`now()`, updatedAt: sql`now()`, version: sql`${sesi.version} + 1` })
      .where(and(eq(sesi.penggunaId, user.id), isNull(sesi.revokedAt)));
    const token = tokenAcak(), csrf = tokenAcak();
    const [s] = await tx.insert(sesi).values({
      klinikId: user.klinikId, createdBy: user.id, penggunaId: user.id, device, ip,
      tokenHash: sha256Hex(token), csrfHash: sha256Hex(csrf),
      expiresAt: sql`now() + make_interval(hours => ${MASA_JAM}::int)`,
    }).returning({ id: sesi.id });
    await catat(user, true, "Masuk berhasil");
    return { ok: { token, csrf, sesiId: s.id, penggunaId: user.id } };
  });

  if ("galat" in hasil) throw new GalatSedia(hasil.galat);
  return hasil.ok;
}

/** In-app notice to every active user of the clinic who may approve orders (persetujuan_pesanan = setujui). */
async function beritahuPemilik(tx: Tx, klinikId: string, namaTerkunci: string) {
  const orang = await tx.select({ id: pengguna.id, izin: paket.izin, override: pengguna.izinOverride })
    .from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId))
    .where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true)));
  const penerima = orang.filter((o) =>
    izinEfektif([bersihkanIzin(o.izin)], bersihkanIzin(o.override)).persetujuan_pesanan === "setujui");
  if (!penerima.length) return;
  await tx.insert(notifikasi).values(penerima.map((p) => ({
    klinikId, penggunaId: p.id, jenis: "akun_terkunci", link: "/catatan",
    judul: `Akun ${namaTerkunci} terkunci ${KUNCI_MENIT} menit karena terlalu banyak percobaan masuk.`,
  })));
}

/** Resolves a cookie token to the active session, or null (unknown, revoked, idle > 15 min, past 12 h, user inactive). */
export async function sesiDariToken(token: string | undefined | null, conn: Conn = db): Promise<SesiAktif | null> {
  if (!token || !BENTUK_TOKEN.test(token)) return null;
  const [r] = await conn.select({
    sesiId: sesi.id, csrfHash: sesi.csrfHash, penggunaId: pengguna.id, klinikId: pengguna.klinikId, nama: pengguna.nama,
    override: pengguna.izinOverride, dokter: pengguna.dokter, apotekerPj: pengguna.apotekerPj, lihatRupiah: pengguna.lihatRupiah, wajibGantiSandi: pengguna.wajibGantiSandi,
    paketNama: paket.nama, paketIzin: paket.izin, paketHalaman: paket.halaman, paketMenuHp: paket.menuHp,
    namaPendek: pengguna.namaPendek, jabatan: pengguna.jabatan, klinikNama: klinik.nama, profil: klinik.profilFasilitas, modeData: klinik.modeData, modelLayanan: klinik.modelLayanan,
  }).from(sesi)
    .innerJoin(pengguna, eq(pengguna.id, sesi.penggunaId))
    .innerJoin(paket, eq(paket.id, pengguna.paketId))
    .innerJoin(klinik, eq(klinik.id, pengguna.klinikId))
    .where(and(
      eq(sesi.tokenHash, sha256Hex(token)), isNull(sesi.revokedAt), eq(pengguna.aktif, true),
      gt(sesi.expiresAt, sql`now()`),
      gt(sesi.lastActiveAt, sql`now() - make_interval(mins => ${IDLE_MENIT}::int)`)));
  if (!r) return null;
  // Touch at most every 30 s to keep writes low.
  await conn.update(sesi).set({ lastActiveAt: sql`now()` })
    .where(and(eq(sesi.id, r.sesiId), sql`${sesi.lastActiveAt} < now() - interval '30 seconds'`));
  return {
    sesiId: r.sesiId, csrfHash: r.csrfHash, penggunaId: r.penggunaId, klinikId: r.klinikId, nama: r.nama,
    paketNama: r.paketNama, izin: izinEfektif([bersihkanIzin(r.paketIzin)], bersihkanIzin(r.override)),
    flags: { dokter: r.dokter, apotekerPj: r.apotekerPj, lihatRupiah: r.lihatRupiah },
    profil: r.profil, modeData: r.modeData, modelLayanan: r.modelLayanan,
    klinikNama: r.klinikNama, namaPendek: r.namaPendek ?? r.nama, jabatan: r.jabatan ?? r.paketNama,
    halaman: bersihkanHalaman(r.paketHalaman), menuHp: bersihkanHalaman(r.paketMenuHp), wajibGantiSandi: r.wajibGantiSandi,
  };
}

/** For server components and actions: reads the session cookie via next/headers. React cache(): layout and page share one lookup per request. */
export const ambilSesi = cache(async (): Promise<SesiAktif | null> => {
  const { cookies } = await import("next/headers");
  return sesiDariToken((await cookies()).get(NAMA_COOKIE_SESI)?.value);
});

/** Server components: no session means back to the sign-in page (redirect throws; it never returns null). */
export async function wajibSesi(): Promise<SesiAktif> {
  const s = await ambilSesi();
  const { redirect } = await import("next/navigation");
  if (!s) redirect("/masuk");
  if (s!.wajibGantiSandi) redirect("/ganti-sandi");
  return s!;
}

/** Sign out: ends this session and writes the audit row. */
export async function keluar(s: SesiAktif, ip: string, device: string, conn: Conn = db): Promise<void> {
  await (conn as typeof db).transaction(async (tx) => {
    await tx.update(sesi).set({ revokedAt: sql`now()`, updatedAt: sql`now()`, updatedBy: s.penggunaId, version: sql`${sesi.version} + 1` })
      .where(eq(sesi.id, s.sesiId));
    await catatAktivitas(tx, {
      klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Masuk/keluar", objekJenis: "pengguna", objekId: s.penggunaId,
      apa: "Keluar", sesudah: { ip, device },
    });
  });
}
