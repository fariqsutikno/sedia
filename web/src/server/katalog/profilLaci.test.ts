import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { penyakit, penyakitPaket } from "../../db/schema/penyakit";
import { katalogPemasok } from "../../db/schema/pengadaan";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { bacaIsiLaci, type SesiLaci } from "./profilLaci";
import { kerjakanKatalog } from "./ubah";
import { pengguna } from "../../db/schema/orang";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const SEKARANG = new Date("2026-11-09T03:00:00Z");
const sesi = (klinikId: string, o: Partial<SesiLaci> = {}): SesiLaci => ({ klinikId, izin: izin({ stok: "lihat" }), modelLayanan: "umum", flags: { dokter: false, apotekerPj: false, lihatRupiah: true }, ...o });
const TANPA_RUPIAH = { modelLayanan: "lembaga", flags: { dokter: false, apotekerPj: false, lihatRupiah: false } } as const;
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const buat = (tx: Tx, k: string, u: string, jenis: string, badan: object) => kerjakanKatalog(tx as never, { klinikId: k, penggunaId: u, izin: izin({ stok: "kerjakan" }) }, jenis, "tambah", badan).then((r) => r.id);
const OBAT = { nama: "Parasetamol 500 mg", zat_aktif: "Parasetamol", kekuatan: "500 mg", bentuk: "tablet", satuan: "tablet", golongan: "bebas" };

describe("laci profil katalog", () => {
  it("obat_lengkap_dengan_tempat_beli_termurah_ditandai_dan_klinik_lain_404", () => dalamTx(async (tx, k, u) => {
    const obatId = await buat(tx, k, u, "obat", OBAT);
    const murah = await buat(tx, k, u, "pemasok", { nama: "Apotek Murah", jenis: "apotek_rekanan" });
    const mahal = await buat(tx, k, u, "pemasok", { nama: "Apotek Mahal", jenis: "apotek_rekanan" });
    await tx.insert(katalogPemasok).values([{ klinikId: k, pemasokId: murah, obatId, hargaTerakhir: 500 }, { klinikId: k, pemasokId: mahal, obatId, hargaTerakhir: 800 }]);
    const o = await bacaIsiLaci(tx, sesi(k), "obat", obatId, SEKARANG);
    expect(o).toMatchObject({ jenis: "obat", nama: "Parasetamol 500 mg", golongan: "bebas", stok: 0 });
    expect(o.jenis === "obat" && o.tempatBeli.map((t) => [t.pemasok, t.harga, t.termurah]).sort()).toEqual([["Apotek Mahal", 800, false], ["Apotek Murah", 500, true]]);
    await expect(bacaIsiLaci(tx, sesi(crypto.randomUUID()), "obat", obatId, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(bacaIsiLaci(tx, sesi(k), "obat", "bukan-uuid", SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(bacaIsiLaci(tx, sesi(k), "lain", obatId, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("rupiah_diredaksi_tanpa_hak_dan_hak_stok_wajib", () => dalamTx(async (tx, k, u) => {
    const obatId = await buat(tx, k, u, "obat", OBAT);
    const pemasokId = await buat(tx, k, u, "pemasok", { nama: "Apotek Uji", jenis: "apotek_rekanan", min_order: 100000 });
    await tx.insert(katalogPemasok).values({ klinikId: k, pemasokId, obatId, hargaTerakhir: 500 });
    const o = await bacaIsiLaci(tx, sesi(k, TANPA_RUPIAH), "obat", obatId, SEKARANG);
    expect(o).not.toHaveProperty("hargaTerakhir");
    expect(o.jenis === "obat" && o.tempatBeli[0]).not.toHaveProperty("harga");
    const p = await bacaIsiLaci(tx, sesi(k, TANPA_RUPIAH), "pemasok", pemasokId, SEKARANG);
    expect(p).not.toHaveProperty("minOrder");
    expect(p.jenis === "pemasok" && p.obat[0]).not.toHaveProperty("harga");
    expect(await bacaIsiLaci(tx, sesi(k), "pemasok", pemasokId, SEKARANG)).toMatchObject({ minOrder: 100000 });
    await expect(bacaIsiLaci(tx, sesi(k, { izin: izin({ pasien: "lihat" }) }), "obat", obatId, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));

  it("pemasok_telepon_dan_penyakit_tanpa_obat_keras", () => dalamTx(async (tx, k, u) => {
    const pemasokId = await buat(tx, k, u, "pemasok", { nama: "Apotek Uji", jenis: "pbf", telepon: "081234567890", npwp: "013579246801000", lama_kirim: 2 });
    const p = await bacaIsiLaci(tx, sesi(k), "pemasok", pemasokId, SEKARANG);
    expect(p).toMatchObject({ jenisPemasok: "pbf", telepon: "081234567890", npwp: "013579246801000", lamaKirimHari: 2, obat: [] });
    const tanpaHp = await buat(tx, k, u, "pemasok", { nama: "Tanpa HP", jenis: "apotek_rekanan" });
    expect(await bacaIsiLaci(tx, sesi(k), "pemasok", tanpaHp, SEKARANG)).toMatchObject({ telepon: null });

    const biasa = await buat(tx, k, u, "obat", OBAT);
    const keras = await buat(tx, k, u, "obat", { ...OBAT, nama: "Amoksisilin 500 mg", golongan: "keras" });
    const [py] = await tx.insert(penyakit).values({ klinikId: k, kode: "J06.9", nama: "Batuk pilek", medis: "ISPA", pemicu: "batuk pilek" }).returning();
    await tx.insert(penyakitPaket).values([{ klinikId: k, penyakitId: py.id, obatId: biasa, jumlah: 3 }, { klinikId: k, penyakitId: py.id, obatId: keras, jumlah: 3 }]);
    const k1 = await bacaIsiLaci(tx, sesi(k), "penyakit", "J06.9", SEKARANG);
    expect(k1).toMatchObject({ kode: "J06.9", medis: "ISPA", kataPemicu: ["batuk", "pilek"] });
    expect(k1.jenis === "penyakit" && k1.paket.map((x) => x.nama)).toEqual(["Parasetamol 500 mg"]);
    await expect(bacaIsiLaci(tx, sesi(crypto.randomUUID()), "penyakit", "J06.9", SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));
});
