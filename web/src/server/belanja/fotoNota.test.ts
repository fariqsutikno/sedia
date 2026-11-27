import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { db as dbAsli, Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { seed } from "../../db/seed";
import { barisBelanja, nota } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { paket, pengguna } from "../../db/schema/orang";
import { MAKS_BYTE_FOTO } from "../../lib/aturanFotoNota";
import { GalatSedia } from "../galat";
import { bersihkanIzin, izinEfektif } from "../auth/izin";
import { bacaNota, bacaNotaTersedia, type NotaDibaca } from "../layananLuar/bacaNota";
import type { PermintaanModel } from "../layananLuar/modelTeks";
import { bacaBerkas } from "../penyimpanan/berkas";
import { kerjakanAksi, type SesiAksi } from "./aksi";
import { bacaFotoUntukNota } from "./bacaFotoNota";
import { bacaFotoNota, fotoDariNota, jenisDariIsi, simpanFotoNota } from "./fotoNota";
import { infoNotaTerima, tempatTerakhirPerObat } from "./infoNota";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
const SEKARANG = new Date("2026-11-02T03:00:00Z");
const PIN = "123456";
class Rollback extends Error {}

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 "), Buffer.alloc(16)]);

let dirTes = "";
let dirAwal: string | undefined;
beforeAll(async () => { dirAwal = process.env.SEDIA_DATA_DIR; dirTes = await mkdtemp(join(tmpdir(), "sedia-foto-")); process.env.SEDIA_DATA_DIR = dirTes; });
afterAll(async () => {
  if (dirAwal === undefined) delete process.env.SEDIA_DATA_DIR; else process.env.SEDIA_DATA_DIR = dirAwal;
  await rm(dirTes, { recursive: true, force: true });
  await client.end();
});

const galat = (kode: string) => expect.objectContaining({ kode });

describe("unggah foto nota: jenis dan ukuran", () => {
  const klinik = crypto.randomUUID();
  it("menerima JPEG, PNG, WebP berdasarkan isi dan memberi nama acak", async () => {
    const a = await simpanFotoNota(klinik, JPEG), b = await simpanFotoNota(klinik, PNG), c = await simpanFotoNota(klinik, WEBP);
    expect([a.jenis, b.jenis, c.jenis]).toEqual(["image/jpeg", "image/png", "image/webp"]);
    expect(a.kunci).toMatch(new RegExp(`^nota/${klinik}/[0-9a-f-]{36}\\.jpg$`));
    expect(a.kunci).not.toBe((await simpanFotoNota(klinik, JPEG)).kunci);
    expect((await bacaFotoNota(klinik, a.kunci))?.isi.equals(JPEG)).toBe(true);
  });
  it("menolak berkas yang bukan gambar walau pura-pura JPEG, kosong, dan terlalu besar", async () => {
    await expect(simpanFotoNota(klinik, Buffer.from("<html>bukan foto.jpg</html>"))).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    await expect(simpanFotoNota(klinik, Buffer.from("GIF89a....."))).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    await expect(simpanFotoNota(klinik, Buffer.alloc(0))).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    const besar = Buffer.concat([JPEG, Buffer.alloc(MAKS_BYTE_FOTO)]);
    await expect(simpanFotoNota(klinik, besar)).rejects.toThrow(/terlalu besar/);
  });
  it("jenisDariIsi tidak tertipu isi pendek", () => {
    expect(jenisDariIsi(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(jenisDariIsi(new Uint8Array())).toBeNull();
  });
  it("klinik lain tidak bisa membaca foto dan kunci berbahaya ditolak", async () => {
    const { kunci } = await simpanFotoNota(klinik, JPEG);
    expect(await bacaFotoNota(crypto.randomUUID(), kunci)).toBeNull();
    expect(await bacaFotoNota(klinik, `nota/${klinik}/../${klinik}/x.jpg`)).toBeNull();
    expect(await bacaFotoNota(klinik, `${kunci}.baca.json`)).toBeNull();
    await expect(bacaBerkas("../../etc/passwd")).rejects.toThrow();
  });
});

type Konteks = { tx: Tx; k: string; laila: SesiAksi; wisnu: SesiAksi; jalankan: (s: SesiAksi, aksi: string, id: string, badan?: unknown) => ReturnType<typeof kerjakanAksi> };
async function sesiDari(tx: Tx, klinikId: string, username: string): Promise<SesiAksi> {
  const [u] = await tx.select({ id: pengguna.id, izin: paket.izin }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId)).where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.username, username)));
  return { klinikId, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(u.izin)], {}) };
}
async function dalamKlinik(fn: (c: Konteks) => Promise<void>) {
  await tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const { klinikId: k } = await seed(tx, SEKARANG);
    await fn({
      tx, k, laila: await sesiDari(tx, k, "laila"), wisnu: await sesiDari(tx, k, "wisnu"),
      jalankan: (s, aksi, id, badan = {}) => kerjakanAksi(tx as unknown as typeof dbAsli, s, aksi, id, badan, SEKARANG),
    });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const idObat = async (c: Konteks, awal: string) => (await c.tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, c.k), sql`${obat.nama} like ${awal + "%"}`)))[0].id;

/** Berkas disetujui berisi Ambroksol dan Setirizin, siap dicatat notanya. */
async function berkasDisetujui(c: Konteks) {
  const { id } = await c.jalankan(c.laila, "rutin", "baru");
  const a = await idObat(c, "Ambroksol"), o = await idObat(c, "Setirizin");
  await c.jalankan(c.laila, "tambah", id, { obat_id: a, qty: 100 });
  await c.jalankan(c.laila, "tambah", id, { obat_id: o, qty: 60 });
  await c.jalankan(c.laila, "ajukan", id);
  const baris = await c.tx.select().from(barisBelanja).where(eq(barisBelanja.berkasId, id));
  await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: baris.map((b) => ({ baris_id: b.id, putusan: "setuju" })) });
  return { id, a, o, barisA: baris.find((b) => b.obatId === a)!.id, barisO: baris.find((b) => b.obatId === o)!.id };
}

describe("Catat nota menyimpan foto", () => {
  it("foto menempel ke nota, hasil baca ikut tersimpan, dan hanya klinik pemilik yang bisa membukanya", () => dalamKlinik(async (c) => {
    const { id, barisA, a } = await berkasDisetujui(c);
    const foto = await simpanFotoNota(c.k, JPEG);
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", foto_kunci: foto.kunci, baris: [{ baris_id: barisA, jumlah: 100, harga: 260 }] });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect(n.fotoKunci).toBe(foto.kunci);
    expect((await fotoDariNota(c.tx, c.k, n.id))?.isi.equals(JPEG)).toBe(true);
    expect(await fotoDariNota(c.tx, crypto.randomUUID(), n.id)).toBeNull(); // klinik lain
    expect((await infoNotaTerima(c.tx, c.k, id)).nota[n.id]).toEqual({ npwpPemasok: null, adaFoto: true });
    expect((await tempatTerakhirPerObat(c.tx, c.k))[a]).toEqual({ pemasokId: null, nama: "Apotek Sejahtera" });
  }));

  it("foto klinik lain atau yang hilang ditolak; nota tanpa foto tetap sah dan tidak punya foto", () => dalamKlinik(async (c) => {
    const { id, barisA, barisO } = await berkasDisetujui(c);
    const milikLain = await simpanFotoNota(crypto.randomUUID(), JPEG);
    const badan = (kunci: string, baris: string) => ({ tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", foto_kunci: kunci, baris: [{ baris_id: baris, jumlah: 1, harga: 100 }] });
    await expect(c.jalankan(c.wisnu, "nota", id, badan(milikLain.kunci, barisA))).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    await expect(c.jalankan(c.wisnu, "nota", id, badan(`nota/${c.k}/${crypto.randomUUID()}.jpg`, barisA))).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", baris: [{ baris_id: barisO, jumlah: 1, harga: 100 }] });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect(n.fotoKunci).toBeNull();
    expect(await fotoDariNota(c.tx, c.k, n.id)).toBeNull();
    expect((await infoNotaTerima(c.tx, c.k, id)).pembeli.npwp).toBeNull();
  }));

  it("Perawat tidak boleh mencatat nota walau membawa foto", () => dalamKlinik(async (c) => {
    const { id, barisA } = await berkasDisetujui(c);
    const foto = await simpanFotoNota(c.k, JPEG);
    await expect(c.jalankan(c.laila, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", foto_kunci: foto.kunci, baris: [{ baris_id: barisA, jumlah: 1, harga: 100 }] })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }));
});

describe("✦ baca foto nota (layanan dipalsukan di batas modul)", () => {
  const BACAAN: NotaDibaca = {
    tempat: "KIMIA RAYA PBF",
    baris: [
      { nama: "AMBROXOL 30MG TAB", jumlah: 90, harga: 280 },
      { nama: "Vitamin Z Super", jumlah: 5, harga: 1000 },
    ],
  };

  it("menandai baris yang cocok, mencocokkan tempat ke pemasok, dan menyimpan hasil mentah ke nota", () => dalamKlinik(async (c) => {
    const { id, barisA, a } = await berkasDisetujui(c);
    const foto = await simpanFotoNota(c.k, JPEG);
    const hasil = await bacaFotoUntukNota(c.tx, c.k, id, foto.kunci, async () => BACAAN);
    expect(hasil.tempat).toMatchObject({ nama: "PBF Kimia Raya" });
    expect(hasil.tempat?.pemasokId).toBeTruthy();
    expect(hasil.baris).toEqual([{ barisId: barisA, obatId: a, namaDiNota: "AMBROXOL 30MG TAB", jumlah: 90, harga: 280 }]);
    expect(hasil.tidakCocok).toEqual(["Vitamin Z Super"]);
    expect(hasil.catatanHarga).toMatch(/^Harga Ambroksol .* (naik|turun) \d+% dari nota terakhir\.$/);

    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "PBF Kimia Raya", pemasok_id: hasil.tempat!.pemasokId, sumber: "dana_belanja", foto_kunci: foto.kunci, baris: [{ baris_id: barisA, jumlah: 90, harga: 280 }] });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect(n.hasilBaca).toEqual(BACAAN);
  }));

  it("tempat yang tidak dikenal tetap dikembalikan sebagai nama; foto klinik lain tidak bisa dibaca", () => dalamKlinik(async (c) => {
    const { id } = await berkasDisetujui(c);
    const foto = await simpanFotoNota(c.k, JPEG);
    const hasil = await bacaFotoUntukNota(c.tx, c.k, id, foto.kunci, async () => ({ tempat: "Toko Obat Baru", baris: [] }));
    expect(hasil).toMatchObject({ tempat: { nama: "Toko Obat Baru" }, baris: [], tidakCocok: [] });
    expect(hasil.tempat?.pemasokId).toBeUndefined();
    await expect(bacaFotoUntukNota(c.tx, crypto.randomUUID(), id, foto.kunci, async () => BACAAN)).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
  }));

  it("layanan gagal: galat diteruskan apa adanya dan foto tetap bisa dipakai untuk isi manual", () => dalamKlinik(async (c) => {
    const { id, barisA } = await berkasDisetujui(c);
    const foto = await simpanFotoNota(c.k, JPEG);
    await expect(bacaFotoUntukNota(c.tx, c.k, id, foto.kunci, async () => { throw new GalatSedia("BACA_FOTO_GAGAL", { pesan: "Foto belum bisa dibaca." }); })).rejects.toEqual(galat("BACA_FOTO_GAGAL"));
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", foto_kunci: foto.kunci, baris: [{ baris_id: barisA, jumlah: 1, harga: 100 }] });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect(n).toMatchObject({ fotoKunci: foto.kunci, hasilBaca: null });
  }));
});

describe("batas layanan luar bacaNota", () => {
  const foto = { isi: JPEG, jenis: "image/jpeg" as const };
  const ocr = async () => ["APOTEK A", "Ambroxol 30mg | 10 | 250"];
  const model = (v: unknown) => async () => (typeof v === "string" ? v : JSON.stringify(v));

  it("model teks hanya menerima teks OCR dan nama obat katalog, lalu keluaran JSON dirapikan", async () => {
    let dikirim: PermintaanModel | undefined;
    const hasil = await bacaNota(foto, ["Ambroksol 30 mg"], {
      ocr,
      model: async (p) => { dikirim = p; return 'Ini hasilnya:\n```json\n' + JSON.stringify({ tempat: " Apotek A ", baris: [{ nama: "Ambroxol", jumlah: 10, harga: 250 }, { nama: "", jumlah: 1, harga: 1 }, { nama: "Setirizin", jumlah: -3, harga: 1.6 }] }) + "\n```"; },
    });
    expect(hasil).toEqual({ tempat: "Apotek A", baris: [{ nama: "Ambroxol", jumlah: 10, harga: 250 }, { nama: "Setirizin", jumlah: 0, harga: 2 }] });
    expect(dikirim?.user).toContain("Ambroksol 30 mg");
    expect(dikirim?.user).toContain("Ambroxol 30mg | 10 | 250");
    expect(JSON.stringify(dikirim)).not.toMatch(/NIM|laila|wisnu/i);
  });
  it("OCR kosong, JSON tidak bisa dipahami, dan layanan putus jadi galat berpesan awam", async () => {
    await expect(bacaNota(foto, [], { ocr: async () => [], model: model({}) })).rejects.toThrow(/Tidak ada tulisan/);
    await expect(bacaNota(foto, [], { ocr, model: model("bukan json") })).rejects.toEqual(galat("BACA_FOTO_GAGAL"));
    await expect(bacaNota(foto, [], { ocr, model: model({ lain: 1 }) })).rejects.toEqual(galat("BACA_FOTO_GAGAL"));
    await expect(bacaNota(foto, [], { ocr: async () => { throw new Error("worker mati"); }, model: model({}) })).rejects.toThrow(/isi nota manual/i);
  });
  it("tanpa OCR dan model teks: nonaktif dengan alasan terbaca dan tidak menghubungi layanan", async () => {
    vi.stubEnv("SEDIA_WORKER_URL", ""); vi.stubEnv("SEDIA_LLM_URL", ""); vi.stubEnv("SEDIA_LLM_MODEL", "");
    expect(bacaNotaTersedia()).toMatchObject({ siap: false, alasan: expect.stringContaining("worker OCR") });
    await expect(bacaNota(foto, [])).rejects.toThrow(/worker OCR/);
    vi.stubEnv("SEDIA_WORKER_URL", "http://x"); vi.stubEnv("SEDIA_WORKER_TOKEN", "t"); vi.stubEnv("SEDIA_LLM_URL", "http://y/v1"); vi.stubEnv("SEDIA_LLM_MODEL", "m");
    expect(bacaNotaTersedia()).toEqual({ siap: true });
    vi.unstubAllEnvs();
  });
});
