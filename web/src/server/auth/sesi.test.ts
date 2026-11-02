import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hash } from "@node-rs/argon2";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { notifikasi, paket, pengguna, percobaanMasuk, sesi } from "../../db/schema/orang";
import { GalatSedia } from "../galat";
import * as sandiModul from "./sandi";
import { hashSandi } from "./sandi";
import { ambilSesi, bersihkanPercobaanMasuk, ipKlien, keluar, masuk, samaAman, sesiDariToken, sha256Hex } from "./sesi";

process.env.DATABASE_URL = DATABASE_URL_TEST; // the lazy global db (used by ambilSesi and route handlers) points at the test DB
const cookieJar = vi.hoisted(() => ({ nilai: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookieJar.nilai ? { value: cookieJar.nilai } : undefined) }) }));

vi.mock("./sandi", async (asli) => {
  const m = await asli<typeof import("./sandi")>();
  return { ...m, verifikasiSandi: vi.fn(m.verifikasiSandi) };
});

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SANDI = "kata-sandi-uji-1";
let hashBenar: string;
beforeAll(async () => { hashBenar = await hashSandi(SANDI); });

class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    const k = crypto.randomUUID();
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "Klinik Uji", profilFasilitas: "klinik_pratama" });
    await fn(tx as unknown as Tx, k);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
async function siapkan(tx: Tx, k: string) {
  const [pk] = await tx.insert(paket).values({ klinikId: k, nama: "Paket Apoteker", jenis: "bawaan", izin: { resep: "kerjakan", stok: "kerjakan" } }).returning();
  const [pm] = await tx.insert(paket).values({ klinikId: k, nama: "Paket Pemilik", jenis: "bawaan", izin: { persetujuan_pesanan: "setujui" } }).returning();
  const buat = async (username: string, o: Partial<typeof pengguna.$inferInsert> = {}) =>
    (await tx.insert(pengguna).values({ klinikId: k, nama: username, username, passwordHash: hashBenar, paketId: pk.id, ...o }).returning())[0];
  return {
    rina: await buat("rina"),
    sari: await buat("sari", { paketId: pm.id }),
    fajar: await buat("fajar", { paketId: null }),
    mati: await buat("mati", { aktif: false }),
  };
}
const gagal = (p: Promise<unknown>): Promise<GalatSedia> =>
  p.then(() => { throw new Error("seharusnya gagal"); }, (e) => e as GalatSedia);
const masukRina = (tx: Tx, sandi = SANDI, ip = "10.0.0.1") => masuk("rina", sandi, "uji", ip, tx);

describe("sesi", () => {
  it("sesi_tidak_valid", async () => {
    expect(await sesiDariToken("x".repeat(43), tdb as unknown as Tx)).toBeNull();
    expect(await sesiDariToken("pendek", tdb as unknown as Tx)).toBeNull();
    expect(await sesiDariToken(undefined, tdb as unknown as Tx)).toBeNull();
    cookieJar.nilai = "A".repeat(43);
    expect(await ambilSesi()).toBeNull(); // forged token through the cookie reader
    cookieJar.nilai = undefined;
    expect(await ambilSesi()).toBeNull();
  });

  it("sesi_sah_lalu_idle_16_menit_habis", () => dalamTx(async (tx, k) => {
    const { rina } = await siapkan(tx, k);
    const { token } = await masukRina(tx);
    const s = await sesiDariToken(token, tx);
    expect(s).toMatchObject({ penggunaId: rina.id, klinikId: k, paketNama: "Paket Apoteker", profil: "klinik_pratama", modeData: "contoh" });
    expect(s!.izin.resep).toBe("kerjakan");
    expect(s!.izin.kasir).toBe("none");
    await tx.execute(sql`update sesi set last_active_at = now() - interval '14 minutes'`);
    expect(await sesiDariToken(token, tx)).not.toBeNull();
    await tx.execute(sql`update sesi set last_active_at = now() - interval '16 minutes'`);
    expect(await sesiDariToken(token, tx)).toBeNull();
  }));

  it("sesi_habis_setelah_12_jam_mutlak", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const { token } = await masukRina(tx);
    await tx.execute(sql`update sesi set expires_at = now() - interval '1 second'`);
    expect(await sesiDariToken(token, tx)).toBeNull();
  }));

  it("token_tersimpan_hanya_sebagai_hash", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const { token, csrf } = await masukRina(tx);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const [row] = await tx.select().from(sesi);
    expect(row.tokenHash).toBe(sha256Hex(token));
    expect(row.csrfHash).toBe(sha256Hex(csrf));
    expect(JSON.stringify(row)).not.toContain(token);
    expect(row.expiresAt.getTime() - Date.now()).toBeGreaterThan(11.9 * 3600_000);
  }));

  it("token_baru_tiap_masuk", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const a = await masukRina(tx);
    const b = await masukRina(tx);
    expect(a.token).not.toBe(b.token);
    expect(a.csrf).not.toBe(b.csrf);
    expect(await sesiDariToken(a.token, tx)).toBeNull();
    expect(await sesiDariToken(b.token, tx)).not.toBeNull();
  }));

  it("keluar_mencabut_sesi_dan_tercatat", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const { token } = await masukRina(tx);
    const s = (await sesiDariToken(token, tx))!;
    await keluar(s, "10.0.0.1", "uji", tx);
    expect(await sesiDariToken(token, tx)).toBeNull();
    const rows = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.apa, "Keluar"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ jenis: "Masuk/keluar", penggunaId: s.penggunaId });
  }));

  it("csrf_terikat_pada_sesi", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const { token, csrf } = await masukRina(tx);
    const s = (await sesiDariToken(token, tx))!;
    expect(samaAman(sha256Hex(csrf), s.csrfHash)).toBe(true);
    expect(samaAman(sha256Hex("x".repeat(43)), s.csrfHash)).toBe(false);
  }));
});

describe("masuk", () => {
  it("masuk_lima_kali_gagal", () => dalamTx(async (tx, k) => {
    const { sari, rina } = await siapkan(tx, k);
    for (let i = 1; i <= 4; i++) expect((await gagal(masukRina(tx, "salah"))).kode).toBe("MASUK_GAGAL");
    const kelima = await gagal(masukRina(tx, "salah"));
    expect(kelima).toMatchObject({ kode: "MASUK_TERKUNCI", status: 423, message: "Terlalu banyak percobaan. Coba lagi dalam 5 menit." });
    expect(await gagal(masukRina(tx))).toMatchObject({ kode: "MASUK_TERKUNCI" }); // 6th, correct password
    const [u] = await tx.select().from(pengguna).where(eq(pengguna.id, rina.id));
    expect(u.terkunciSampai).not.toBeNull();
    // owner notified once; the locked clinician is not an owner
    const n = await tx.select().from(notifikasi);
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ penggunaId: sari.id, jenis: "akun_terkunci", dibaca: false });
    // lock ends -> correct password works again
    await tx.execute(sql`update pengguna set terkunci_sampai = now() - interval '1 second' where username = 'rina'`);
    expect((await masukRina(tx)).token).toBeTruthy();
  }));

  it("keberhasilan_mengatur_ulang_hitungan_gagal", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    for (let i = 0; i < 4; i++) await gagal(masukRina(tx, "salah"));
    await masukRina(tx);
    for (let i = 0; i < 4; i++) expect((await gagal(masukRina(tx, "salah"))).kode).toBe("MASUK_GAGAL");
  }));

  it("pesan_sama_untuk_pengguna_tak_ada", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const a = await gagal(masuk("tidak-ada", SANDI, "uji", "10.0.0.2", tx));
    const b = await gagal(masukRina(tx, "salah"));
    const c = await gagal(masuk("mati", SANDI, "uji", "10.0.0.3", tx)); // inactive, right password
    for (const e of [a, b, c]) expect(e).toBeInstanceOf(GalatSedia);
    expect([a.kode, a.message, a.status]).toEqual([b.kode, b.message, b.status]);
    expect([c.kode, c.message, c.status]).toEqual([b.kode, b.message, b.status]);
    expect(a.message).toBe("Nama pengguna atau kata sandi salah.");
  }));

  it("nama_tak_dikenal_ikut_terkunci_agar_tak_membocorkan", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const kode: string[] = [];
    for (let i = 0; i < 6; i++) kode.push((await gagal(masuk("hantu", "x", "uji", "10.0.0.4", tx))).kode);
    expect(kode).toEqual(["MASUK_GAGAL", "MASUK_GAGAL", "MASUK_GAGAL", "MASUK_GAGAL", "MASUK_TERKUNCI", "MASUK_TERKUNCI"]);
  }));

  it("huruf_besar_dan_spasi_diabaikan_pada_username", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    expect((await masuk("  RINA ", SANDI, "uji", "10.0.0.1", tx)).token).toBeTruthy();
  }));

  it("username_ganda_antar_klinik_ditolak", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const k2 = crypto.randomUUID();
    await tx.insert(klinik).values({ id: k2, klinikId: k2, nama: "Klinik Lain", profilFasilitas: "ukk" });
    await tx.insert(pengguna).values({ klinikId: k2, nama: "Rina 2", username: "rina", passwordHash: hashBenar });
    expect((await gagal(masukRina(tx))).kode).toBe("MASUK_GAGAL");
  }));

  it("fajar_tanpa_paket", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    const e = await gagal(masuk("fajar", SANDI, "uji", "10.0.0.5", tx));
    expect(e).toMatchObject({ kode: "BELUM_PUNYA_AKSES", status: 403, message: "Akun Anda belum punya hak akses. Hubungi admin klinik." });
    expect(await tx.select().from(sesi)).toHaveLength(0);
  }));

  it("batas_ip", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    for (let i = 0; i < 20; i++) expect((await gagal(masuk(`orang${i}`, "x", "uji", "9.9.9.9", tx))).kode).toBe("MASUK_GAGAL");
    const e = await gagal(masuk("orang21", "x", "uji", "9.9.9.9", tx));
    expect(e).toMatchObject({ kode: "TERLALU_SERING", status: 429 });
    expect((await gagal(masukRina(tx, SANDI, "9.9.9.9"))).kode).toBe("TERLALU_SERING"); // even the right password
    expect((await masukRina(tx, SANDI, "9.9.9.10")).token).toBeTruthy(); // another address is unaffected
  }));

  it("catatan_masuk", () => dalamTx(async (tx, k) => {
    const { rina } = await siapkan(tx, k);
    await masuk("rina", "sandi-salah-rahasia", "Peramban Uji", "10.0.0.1", tx).catch(() => {});
    await masuk("rina", SANDI, "Peramban Uji", "10.0.0.1", tx);
    const rows = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.jenis, "Masuk/keluar"));
    expect(rows.map((r) => r.apa).sort()).toEqual(["Masuk berhasil", "Masuk gagal: nama pengguna atau kata sandi salah"]);
    for (const r of rows) {
      const teks = JSON.stringify(r);
      expect(teks).not.toContain(SANDI);
      expect(teks).not.toContain("sandi-salah-rahasia");
      expect(r.sesudah).toEqual({ ip: "10.0.0.1", device: "Peramban Uji" });
      expect(r.penggunaId).toBe(rina.id);
    }
  }));

  it("hash_lama_diperbarui_saat_masuk", () => dalamTx(async (tx, k) => {
    const { rina } = await siapkan(tx, k);
    const lama = await hash(SANDI, { memoryCost: 8192, timeCost: 2, parallelism: 1, algorithm: 2 });
    await tx.update(pengguna).set({ passwordHash: lama }).where(eq(pengguna.id, rina.id));
    await masukRina(tx);
    const [u] = await tx.select().from(pengguna).where(eq(pengguna.id, rina.id));
    expect(u.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect((await masukRina(tx)).token).toBeTruthy();
  }));

  it("sandi_berubah_saat_verifikasi_dianggap_gagal", () => dalamTx(async (tx, k) => {
    const { rina } = await siapkan(tx, k);
    const asli = await vi.importActual<typeof import("./sandi")>("./sandi");
    vi.mocked(sandiModul.verifikasiSandi).mockImplementationOnce(async (h, p) => {
      const ok = await asli.verifikasiSandi(h, p); // correct password...
      await tx.update(pengguna).set({ passwordHash: await asli.hashSandi("sandi-baru-123") }).where(eq(pengguna.id, rina.id)); // ...changed meanwhile
      return ok;
    });
    expect(await gagal(masukRina(tx))).toMatchObject({ kode: "MASUK_GAGAL" });
    expect(await tx.select().from(sesi)).toHaveLength(0);
    const [u] = await tx.select().from(pengguna).where(eq(pengguna.id, rina.id));
    expect(u.gagalMasuk).toBe(1);
  }));

  it("masukan_aneh_hanya_catat_percobaan", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    expect((await gagal(masuk("", SANDI, "uji", "1.1.1.1", tx))).kode).toBe("MASUK_GAGAL");
    expect((await gagal(masuk("rina", "x".repeat(5000), "uji", "1.1.1.1", tx))).kode).toBe("MASUK_GAGAL");
    expect(await tx.select().from(percobaanMasuk)).toHaveLength(2);
    expect(await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.jenis, "Masuk/keluar"))).toHaveLength(0);
  }));

  it("ip_tak_dikenal_tanpa_batas_per_ip", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    for (let i = 0; i < 25; i++) expect((await gagal(masuk(`orang${i}`, "x", "uji", "unknown", tx))).kode).toBe("MASUK_GAGAL");
    expect((await masuk("rina", SANDI, "uji", "unknown", tx)).token).toBeTruthy();
  }));

  it("batas_global_saat_ip_tak_dikenal", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    await tx.execute(sql`insert into percobaan_masuk (klinik_id, ip, username, berhasil)
      select ${k}::uuid, 'unknown', 'u' || g, false from generate_series(1, 301) g`);
    expect(await gagal(masuk("rina", SANDI, "uji", "unknown", tx))).toMatchObject({ kode: "TERLALU_SERING", status: 429 });
    expect((await masuk("rina", SANDI, "uji", "7.7.7.7", tx)).token).toBeTruthy(); // a known address is not hit by the global cap
  }));

  it("tolak_429_dan_saat_terkunci_tidak_menulis_baris_baru", () => dalamTx(async (tx, k) => {
    await siapkan(tx, k);
    for (let i = 0; i < 5; i++) await gagal(masukRina(tx, "salah"));
    const hitung = async () => [(await tx.select().from(catatanAktivitas)).length, (await tx.select().from(percobaanMasuk)).length];
    const sebelum = await hitung();
    await gagal(masukRina(tx)); // blocked by the lock
    await gagal(masukRina(tx, "salah"));
    expect(await hitung()).toEqual(sebelum);
    for (let i = 0; i < 20; i++) await gagal(masuk(`o${i}`, "x", "uji", "6.6.6.6", tx));
    const sebelum2 = await hitung();
    expect((await gagal(masuk("o99", "x", "uji", "6.6.6.6", tx))).kode).toBe("TERLALU_SERING");
    expect(await hitung()).toEqual(sebelum2);
  }));

  it("bersihkan_percobaan_masuk_24_jam", () => dalamTx(async (tx, k) => {
    await tx.execute(sql`insert into percobaan_masuk (klinik_id, ip, username, berhasil, waktu) values
      (${k}::uuid, '1.1.1.1', 'lama', false, now() - interval '25 hours'),
      (${k}::uuid, '1.1.1.1', 'baru', false, now() - interval '23 hours')`);
    expect(await bersihkanPercobaanMasuk(tx)).toBeGreaterThanOrEqual(1);
    const sisa = await tx.select().from(percobaanMasuk).where(eq(percobaanMasuk.klinikId, k));
    expect(sisa.map((r) => r.username)).toEqual(["baru"]);
  }));
});

describe("ipKlien", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("header_diabaikan_tanpa_trust_proxy", () => {
    vi.stubEnv("SEDIA_TRUST_PROXY", "");
    expect(ipKlien(h({ "x-forwarded-for": "1.1.1.1, 9.9.9.9", "x-real-ip": "8.8.8.8" }))).toBe("unknown");
  });
  it("kanan_x_forwarded_for_dan_x_real_ip", () => {
    vi.stubEnv("SEDIA_TRUST_PROXY", "1");
    expect(ipKlien(h({ "x-forwarded-for": "1.1.1.1, 9.9.9.9" }))).toBe("9.9.9.9");
    expect(ipKlien(h({ "x-forwarded-for": "1.1.1.1, 9.9.9.9", "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
    expect(ipKlien(h({ "x-forwarded-for": "bukan-ip" }))).toBe("unknown");
    expect(ipKlien(h({}))).toBe("unknown");
    vi.unstubAllEnvs();
  });
});

describe("rute /api/v1", () => {
  const url = "http://localhost:3000/api/v1/auth/keluar";
  const token = "T".repeat(43);
  const panggil = async (h: Record<string, string>) => {
    const { POST } = await import("../../app/api/v1/auth/keluar/route");
    return POST(new Request(url, { method: "POST", headers: h }));
  };

  it("csrf_wajib", async () => {
    const asal = { origin: "http://localhost:3000", host: "localhost:3000" };
    const tanpaToken = await panggil({ ...asal, cookie: `sedia_sesi=${token}; sedia_csrf=abc` });
    expect(tanpaToken.status).toBe(403);
    expect((await tanpaToken.json()).error.kode).toBe("PERMINTAAN_DITOLAK");
    expect((await panggil({ ...asal, cookie: `sedia_sesi=${token}; sedia_csrf=abc`, "x-csrf-token": "lain" })).status).toBe(403);
    expect((await panggil({ ...asal, cookie: `sedia_sesi=${token}`, "x-csrf-token": "abc" })).status).toBe(403);
  });

  it("tubuh_masuk_terlalu_besar_ditolak_sebelum_dibaca", async () => {
    const { POST } = await import("../../app/api/v1/auth/masuk/route");
    const r = await POST(new Request("http://localhost:3000/api/v1/auth/masuk", {
      method: "POST", headers: { origin: "http://localhost:3000", host: "localhost:3000", "content-length": "5000" }, body: "{}",
    }));
    expect(r.status).toBe(400);
    expect((await r.json()).error.kode).toBe("DATA_TIDAK_SAH");
  });

  it("asal_lain_ditolak", async () => {
    const r = await panggil({ origin: "https://jahat.example", host: "localhost:3000", cookie: `sedia_sesi=${token}; sedia_csrf=abc`, "x-csrf-token": "abc" });
    expect(r.status).toBe(403);
    expect((await panggil({ host: "localhost:3000", cookie: `sedia_sesi=${token}; sedia_csrf=abc`, "x-csrf-token": "abc" })).status).toBe(403); // no Origin
  });

  it("tanpa_sesi_401_dengan_tubuh_galat", async () => {
    const r = await panggil({ origin: "http://localhost:3000", host: "localhost:3000", cookie: `sedia_sesi=${token}; sedia_csrf=abc`, "x-csrf-token": "abc" });
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ error: { kode: "BELUM_MASUK", pesan: "Sesi Anda berakhir. Silakan masuk lagi.", field: null, detail: {} } });
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it("me_tanpa_sesi_401", async () => {
    const { GET } = await import("../../app/api/v1/me/route");
    expect((await GET(new Request("http://localhost:3000/api/v1/me"))).status).toBe(401);
  });

  it("setiap_rute_dibungkus_dan_tanpa_delete", () => {
    // /api/internal is token-protected and tested in internal.test.ts, so it is not scanned here.
    const akar = join(__dirname, "../../app/api/v1");
    const rute: string[] = [];
    const jelajah = (d: string) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) jelajah(p); else if (f === "route.ts") rute.push(p); });
    jelajah(akar);
    expect(rute.length).toBeGreaterThanOrEqual(3);
    for (const r of rute) {
      const src = readFileSync(r, "utf8");
      expect(src, r).toMatch(/= bungkus\(/);
      expect(src, r).not.toMatch(/export\s+(const|async function|function)\s+(DELETE|PUT|PATCH)\b/);
    }
  });
});
