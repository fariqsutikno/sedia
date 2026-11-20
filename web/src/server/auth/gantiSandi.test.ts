import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import type { Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { paket, pengguna, sesi } from "../../db/schema/orang";
import { PAKET_BAWAAN } from "../../db/seed/data";
import { aturUlangSandi, tambahPengguna } from "../pengaturan/aksesPengguna";
import { bersihkanIzin, izinEfektif } from "./izin";
import { gantiSandiSendiri } from "./gantiSandi";
import { BATAS_GAGAL_AKUN } from "./sesi";
import { verifikasiSandi } from "./sandi";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}

async function dalamDunia(fn: (d: { tx: Tx; k: string; keuangan: { klinikId: string; penggunaId: string; izin: ReturnType<typeof izinEfektif> }; pimpinanPaket: string }) => Promise<void>) {
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const k = crypto.randomUUID();
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const ids: Record<string, string> = {};
    for (const [kunci, b] of Object.entries(PAKET_BAWAAN)) ids[kunci] = (await tx.insert(paket).values({ klinikId: k, nama: b.nama, jenis: "bawaan", kunci, izin: b.izin, halaman: b.halaman, menuHp: b.menuHp }).returning())[0].id;
    const [w] = await tx.insert(pengguna).values({ klinikId: k, nama: "Keuangan Uji", username: `kw-${k.slice(0, 6)}`, passwordHash: "x", paketId: ids.keuangan }).returning();
    await fn({ tx, k, keuangan: { klinikId: k, penggunaId: w.id, izin: izinEfektif([bersihkanIzin(PAKET_BAWAAN.keuangan.izin)], {}) }, pimpinanPaket: ids.pimpinan });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

const galat = (kode: string) => expect.objectContaining({ kode });
const ambil = async (tx: Tx, id: string) => (await tx.select().from(pengguna).where(eq(pengguna.id, id)))[0];

describe("ganti sandi sementara wajib", () => {
  it("akun_baru_dan_akun_yang_diatur_ulang_orang_lain_wajib_ganti_sandi", () => dalamDunia(async (d) => {
    const { id, sandiSementara } = await tambahPengguna(d.tx as never, d.keuangan, { nama: "Bu Rahma", username: `rahma-${d.k.slice(0, 6)}`, paket_id: d.pimpinanPaket });
    expect(await ambil(d.tx, id)).toMatchObject({ wajibGantiSandi: true });
    await gantiSandiSendiri(d.tx, { klinikId: d.k, penggunaId: id, sesiId: crypto.randomUUID() }, sandiSementara, "sandi-baru-panjang-1");
    expect(await ambil(d.tx, id)).toMatchObject({ wajibGantiSandi: false });
    await aturUlangSandi(d.tx as never, d.keuangan, { id });
    expect(await ambil(d.tx, id)).toMatchObject({ wajibGantiSandi: true });
    const catatan = await d.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, d.k), eq(catatanAktivitas.objekId, id)));
    expect(catatan.map((c) => (c.sesudah as { kejadian?: string } | null)?.kejadian)).toEqual(expect.arrayContaining(["akun_dibuat", "sandi_diganti_sendiri", "sandi_diatur_ulang"]));
  }));

  it("ganti_berhasil_membuang_sandi_sementara_mengakhiri_sesi_lain_dan_mempertahankan_sesi_ini", () => dalamDunia(async (d) => {
    const { id, sandiSementara } = await tambahPengguna(d.tx as never, d.keuangan, { nama: "Bu Rahma", username: `rahma-${d.k.slice(0, 6)}`, paket_id: d.pimpinanPaket });
    const baru = (hashKe: string) => ({ klinikId: d.k, penggunaId: id, tokenHash: hashKe, csrfHash: "c", expiresAt: new Date(Date.now() + 3_600_000) });
    const [ini] = await d.tx.insert(sesi).values(baru(`a-${d.k}`)).returning();
    const [lain] = await d.tx.insert(sesi).values(baru(`b-${d.k}`)).returning();
    await gantiSandiSendiri(d.tx, { klinikId: d.k, penggunaId: id, sesiId: ini.id }, sandiSementara, "sandi-baru-panjang-1");
    const p = await ambil(d.tx, id);
    expect(await verifikasiSandi(p.passwordHash, sandiSementara)).toBe(false); // yang dikenal pembuat akun tak berlaku lagi
    expect(await verifikasiSandi(p.passwordHash, "sandi-baru-panjang-1")).toBe(true);
    expect((await d.tx.select().from(sesi).where(eq(sesi.id, ini.id)))[0].revokedAt).toBeNull();
    expect((await d.tx.select().from(sesi).where(eq(sesi.id, lain.id)))[0].revokedAt).not.toBeNull();
  }));

  it("sandi_lama_salah_baru_lemah_atau_sama_ditolak_dan_salah_berulang_mengunci", () => dalamDunia(async (d) => {
    const { id, sandiSementara } = await tambahPengguna(d.tx as never, d.keuangan, { nama: "Bu Rahma", username: `rahma-${d.k.slice(0, 6)}`, paket_id: d.pimpinanPaket });
    const s = { klinikId: d.k, penggunaId: id, sesiId: crypto.randomUUID() };
    await expect(gantiSandiSendiri(d.tx, s, sandiSementara, "pendek")).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await expect(gantiSandiSendiri(d.tx, s, sandiSementara, sandiSementara)).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await expect(gantiSandiSendiri(d.tx, s, "", "sandi-baru-panjang-1")).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(gantiSandiSendiri(d.tx, s, sandiSementara, 123)).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    for (let i = 1; i < BATAS_GAGAL_AKUN; i++) await expect(gantiSandiSendiri(d.tx, s, "salah-salah-salah", "sandi-baru-panjang-1")).rejects.toEqual(galat("SANDI_LAMA_SALAH"));
    await expect(gantiSandiSendiri(d.tx, s, "salah-salah-salah", "sandi-baru-panjang-1")).rejects.toEqual(galat("MASUK_TERKUNCI"));
    await expect(gantiSandiSendiri(d.tx, s, sandiSementara, "sandi-baru-panjang-1")).rejects.toEqual(galat("MASUK_TERKUNCI")); // yang benar pun ditolak selama terkunci
    expect(await ambil(d.tx, id)).toMatchObject({ wajibGantiSandi: true });
  }));

  it("akun_nonaktif_atau_klinik_lain_tak_bisa_mengganti", () => dalamDunia(async (d) => {
    const { id, sandiSementara } = await tambahPengguna(d.tx as never, d.keuangan, { nama: "Bu Rahma", username: `rahma-${d.k.slice(0, 6)}`, paket_id: d.pimpinanPaket });
    await expect(gantiSandiSendiri(d.tx, { klinikId: crypto.randomUUID(), penggunaId: id, sesiId: "x" }, sandiSementara, "sandi-baru-panjang-1")).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await d.tx.update(pengguna).set({ aktif: false }).where(eq(pengguna.id, id));
    await expect(gantiSandiSendiri(d.tx, { klinikId: d.k, penggunaId: id, sesiId: "x" }, sandiSementara, "sandi-baru-panjang-1")).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }));
});
