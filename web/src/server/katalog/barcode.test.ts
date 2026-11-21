import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { barcodePerObat, kerjakanBarcode } from "./barcode";
import { daftarObatKatalog, profilObat } from "./baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ stok: "kerjakan" });
const KEUANGAN = izin({ stok: "lihat" });
const KODE = "8991234567891";
const KODE_NORMAL = "08991234567891";
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx) => Promise<void>) {
  await tdb.transaction(async (trx) => { await fn(trx as unknown as Tx); throw new Rollback(); }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
async function klinikBaru(tx: Tx) {
  const k = crypto.randomUUID();
  await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
  const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: `l${k.slice(0, 8)}`, passwordHash: "x" }).returning();
  const [a, b] = await tx.insert(obat).values([{ klinikId: k, nama: "Parasetamol", satuanJual: "tablet", golonganObat: "bebas" }, { klinikId: k, nama: "Amoksisilin", satuanJual: "kapsul", golonganObat: "keras" }]).returning();
  return { k, u: u.id, a: a.id, b: b.id };
}
const lewat = (tx: Tx, k: string, u: string, i: IzinPenuh, aksi: string, badan: object) => kerjakanBarcode(tx as never, { klinikId: k, penggunaId: u, izin: i }, aksi, badan);

describe("barcode obat", () => {
  it("tautkan_tersimpan_normal_tercatat_dan_tampil_di_katalog", () => dalamTx(async (tx) => {
    const { k, u, a } = await klinikBaru(tx);
    expect(await lewat(tx, k, u, PERAWAT, "tambah", { obat_id: a, kode: KODE })).toEqual({ kode: KODE_NORMAL });
    expect((await barcodePerObat(tx, k)).get(a)).toEqual([KODE_NORMAL]);
    expect((await daftarObatKatalog(tx, k, new Date())).find((o) => o.id === a)?.barcode).toEqual([KODE_NORMAL]);
    expect((await profilObat(tx, k, a, new Date()))?.barcode).toEqual([KODE_NORMAL]);
    const [c] = await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.objekId, a));
    expect(c).toMatchObject({ apa: `Parasetamol: barcode ${KODE} ditautkan`, sesudah: { kode: KODE_NORMAL } });
  }));

  it("kode_sama_ke_obat_lain_ditolak_berpesan_nama", () => dalamTx(async (tx) => {
    const { k, u, a, b } = await klinikBaru(tx);
    await lewat(tx, k, u, PERAWAT, "tambah", { obat_id: a, kode: KODE });
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { obat_id: b, kode: KODE })).rejects.toThrow("Barcode ini sudah tertaut ke Parasetamol.");
  }));

  it("klinik_lain_boleh_kode_sama_dan_obat_klinik_lain_tidak_ditemukan", () => dalamTx(async (tx) => {
    const x = await klinikBaru(tx);
    const y = await klinikBaru(tx);
    await lewat(tx, x.k, x.u, PERAWAT, "tambah", { obat_id: x.a, kode: KODE });
    await lewat(tx, y.k, y.u, PERAWAT, "tambah", { obat_id: y.a, kode: KODE });
    await expect(lewat(tx, x.k, x.u, PERAWAT, "tambah", { obat_id: y.b, kode: "ABCD1234" })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("tanpa_hak_stok_kerjakan_dan_aksi_asing_ditolak", () => dalamTx(async (tx) => {
    const { k, u, a } = await klinikBaru(tx);
    await expect(lewat(tx, k, u, KEUANGAN, "tambah", { obat_id: a, kode: KODE })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(tx, k, u, PERAWAT, "ubah", { obat_id: a, kode: KODE })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("lepas_menghapus_dan_tercatat_kode_tak_sah_ditolak", () => dalamTx(async (tx) => {
    const { k, u, a } = await klinikBaru(tx);
    await expect(lewat(tx, k, u, PERAWAT, "tambah", { obat_id: a, kode: "12 " })).rejects.toThrow("Barcode tidak sah.");
    await lewat(tx, k, u, PERAWAT, "tambah", { obat_id: a, kode: KODE });
    await lewat(tx, k, u, PERAWAT, "hapus", { obat_id: a, kode: KODE_NORMAL });
    expect((await barcodePerObat(tx, k)).get(a)).toBeUndefined();
    const apa = (await tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.objekId, a))).map((c) => c.apa);
    expect(apa).toContain(`Parasetamol: barcode ${KODE} dilepas`);
    await expect(lewat(tx, k, u, PERAWAT, "hapus", { obat_id: a, kode: KODE_NORMAL })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));
});
