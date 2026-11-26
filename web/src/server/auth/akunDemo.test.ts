import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { db } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { paket, pengguna } from "../../db/schema/orang";
import { GalatSedia } from "../galat";
import { daftarAkunDemo, masukDemo } from "./akunDemo";
import { hashSandi } from "./sandi";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
afterEach(() => { delete process.env.SEDIA_DEMO_LOGIN; delete process.env.SEDIA_DEMO_PASSWORD; });

class Rollback extends Error {}
async function dalamTx(fn: (tx: typeof db) => Promise<void>) {
  await tdb.transaction(async (tx) => {
    const k = crypto.randomUUID();
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "Klinik Uji", profilFasilitas: "klinik_pratama" });
    const [pk] = await tx.insert(paket).values({ klinikId: k, nama: "Paket Uji", jenis: "bawaan", izin: { stok: "lihat" } }).returning();
    await tx.insert(pengguna).values({ klinikId: k, paketId: pk.id, nama: "Rina Uji", username: "rina-demo", passwordHash: await hashSandi("sandi-env-uji"), jabatan: "Perawat" });
    await fn(tx as unknown as typeof db);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const nyalakan = (sandi?: string) => { process.env.SEDIA_DEMO_LOGIN = "1"; if (sandi) process.env.SEDIA_DEMO_PASSWORD = sandi; };

describe("login demo", () => {
  it("mati tanpa env: tanpa daftar akun, masuk-demo ditolak", () => dalamTx(async (tx) => {
    expect(await daftarAkunDemo(tx)).toEqual([]);
    process.env.SEDIA_DEMO_PASSWORD = "sandi-env-uji"; // sandi saja tidak cukup
    expect(await daftarAkunDemo(tx)).toEqual([]);
    expect(() => masukDemo("rina-demo", "uji", "10.0.0.9", tx)).toThrow(GalatSedia);
  }));

  it("nyala tanpa sandi: tetap mati", () => dalamTx(async (tx) => {
    nyalakan();
    expect(await daftarAkunDemo(tx)).toEqual([]);
  }));

  it("nyala: daftar akun tanpa sandi, masuk memakai sandi dari env, sandi env salah ditolak", () => dalamTx(async (tx) => {
    nyalakan("sandi-env-uji");
    const daftar = await daftarAkunDemo(tx);
    expect(daftar).toContainEqual({ username: "rina-demo", nama: "Rina Uji", jabatan: "Perawat" });
    expect(JSON.stringify(daftar)).not.toContain("sandi-env-uji");
    expect((await masukDemo("rina-demo", "uji", "10.0.0.9", tx)).token).toBeTruthy();
    nyalakan("sandi-lain");
    await expect(masukDemo("rina-demo", "uji", "10.0.0.9", tx)).rejects.toMatchObject({ kode: "MASUK_GAGAL" });
  }));
});
