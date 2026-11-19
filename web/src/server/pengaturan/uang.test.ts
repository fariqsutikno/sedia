import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { pengguna } from "../../db/schema/orang";
import { KUNCI_IZIN, type IzinPenuh } from "../auth/izin";
import { bacaBatasTalangan, setBatasTalangan } from "../belanja/nota";
import { bacaJejak, bacaNilai, bacaVersi } from "./baca";
import { simpanBagian } from "./simpan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const PERAWAT = { ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), pemeriksaan: "kerjakan" } as unknown as IzinPenuh;
const KEUANGAN = { ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), persetujuan_pesanan: "setujui" } as unknown as IzinPenuh;
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Wisnu", username: "wisnu", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const SAAT = new Date("2026-11-09T03:00:00Z");

describe("pengaturan uang", () => {
  it("periode_bawaan_januari_hanya_keuangan_mengubah_dan_tercatat", () => dalamTx(async (tx, k, u) => {
    expect((await bacaNilai(tx, k)).periode.bulanMulai).toBe(1);
    await expect(simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: PERAWAT }, "periode", { bulan_mulai: 7 }, SAAT)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", { bulan_mulai: 13 }, SAAT)).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    expect(await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", { bulan_mulai: 7 }, SAAT)).toBe(true);
    expect((await bacaNilai(tx, k)).periode.bulanMulai).toBe(7);
    expect((await bacaVersi(tx, k)).periode[0]).toMatchObject({ nomor: 1, apa: "Januari → Juli" });
    expect((await bacaJejak(tx, k)).periode.apa).toBe("Periode anggaran · Ubah bulan mulai: Januari → Juli");
  }));

  it("batas_talangan_tercatat_di_riwayat_versi_dan_jejak_nilai_sama_tidak_menulis", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    await setBatasTalangan(tx, p, 500_000, SAAT);
    await setBatasTalangan(tx, p, 500_000, SAAT);
    await setBatasTalangan(tx, p, null, SAAT);
    expect(await bacaBatasTalangan(tx, k)).toBeNull();
    const versi = (await bacaVersi(tx, k)).batas;
    expect(versi.map((v) => [v.nomor, v.apa])).toEqual([[2, "Rp 500.000 → Tidak dibatasi"], [1, "Tidak dibatasi → Rp 500.000"]]);
    // satu transaksi uji = satu `now()`, jadi urutan jejak tidak diuji; cukup bahwa bagian ini punya jejak.
    expect((await bacaJejak(tx, k)).batas.apa).toContain("Batas persetujuan belanja · Ubah batas: ");
  }));
});
