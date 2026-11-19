import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { kalenderKejadian } from "../../db/schema/ai";
import { klinik } from "../../db/schema/klinik";
import { pengguna } from "../../db/schema/orang";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { nilaiBerlakuPada } from "./baca";
import { bacaCapDokumen } from "./dokumen";
import { ubahKalender } from "./kalender";
import { bacaKop, gantiKop } from "./kop";
import { simpanBagian } from "./simpan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ pemeriksaan: "kerjakan" });
const KEUANGAN = izin({ persetujuan_pesanan: "setujui" });
class Rollback extends Error {}

let dirTes = "";
let dirAwal: string | undefined;
beforeAll(async () => { dirAwal = process.env.SEDIA_DATA_DIR; dirTes = await mkdtemp(join(tmpdir(), "sedia-kop-")); process.env.SEDIA_DATA_DIR = dirTes; });
afterAll(async () => {
  if (dirAwal === undefined) delete process.env.SEDIA_DATA_DIR; else process.env.SEDIA_DATA_DIR = dirAwal;
  await rm(dirTes, { recursive: true, force: true });
  await client.end();
});

async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const sesi = (k: string, u: string, i: IzinPenuh) => ({ klinikId: k, penggunaId: u, izin: i });
const simpan = (tx: Tx, k: string, u: string, kunci: string, badan: object, tanggal: string) => simpanBagian(tx as never, sesi(k, u, KEUANGAN), kunci, badan, new Date(`${tanggal}T03:00:00Z`));

/** PNG minimal: tanda awal + IHDR berisi lebar dan tinggi (cukup bagi pemeriksa ukuran). */
function png(lebar: number, tinggi: number, panjang = 64): Uint8Array {
  const b = Buffer.alloc(panjang);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
  b.writeUInt32BE(lebar, 16);
  b.writeUInt32BE(tinggi, 20);
  return b;
}

describe("Data UKK: penanda tangan dan kop", () => {
  it("penanda_tangan_disimpan_berversi_dan_dokumen_lama_memakai_versi_pada_tanggalnya", () => dalamTx(async (tx, k, u) => {
    await simpan(tx, k, u, "ukk", { nama: "UKK Baru", ttd_nama: "Ns. Sari", ttd_jabatan: "Kepala UKK", tahu_nama: "Pak Wisnu", tahu_jabatan: "Bendahara" }, "2026-11-10");
    expect((await nilaiBerlakuPada(tx, k, "ukk", "2026-11-09")).ttdNama).toBe("");
    expect(await bacaCapDokumen(tx, k, "2026-11-10")).toMatchObject({ ukk: { ttdNama: "Ns. Sari", ttdJabatan: "Kepala UKK", tahuNama: "Pak Wisnu", tahuJabatan: "Bendahara" } });
    await simpan(tx, k, u, "ukk", { ttd_nama: "" }, "2026-11-20");
    expect((await bacaCapDokumen(tx, k, "2026-11-15")).ukk.ttdNama).toBe("Ns. Sari");
    expect((await bacaCapDokumen(tx, k, "2026-11-20")).ukk.ttdNama).toBe("");
  }));

  it("kolom_yang_tidak_dikirim_tetap_dan_nama_kosong_ditolak", () => dalamTx(async (tx, k, u) => {
    await simpan(tx, k, u, "ukk", { nama: "UKK Baru", alamat: "Jl. A", npwp: "123456789012345" }, "2026-11-10");
    await simpan(tx, k, u, "ukk", { ttd_nama: "Ns. Sari" }, "2026-11-11");
    const [baris] = await tx.select().from(klinik).where(eq(klinik.id, k));
    expect([baris.nama, baris.alamat, baris.npwp]).toEqual(["UKK Baru", "Jl. A", "123456789012345"]);
    await expect(simpan(tx, k, u, "ukk", { nama: "  " }, "2026-11-12")).rejects.toThrow("Isi nama UKK.");
  }));

  it("kunci_kop_klinik_lain_ditolak", () => dalamTx(async (tx, k, u) => {
    await expect(simpan(tx, k, u, "ukk", { kop: `kop/${crypto.randomUUID()}/${crypto.randomUUID()}.png` }, "2026-11-10")).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("ganti_kop_menyimpan_berkas_memeriksa_isi_dan_bisa_kembali_ke_bawaan", () => dalamTx(async (tx, k, u) => {
    const s = sesi(k, u, KEUANGAN);
    const sekarang = new Date("2026-11-10T03:00:00Z");
    await expect(gantiKop(tx as never, sesi(k, u, PERAWAT), png(1414, 2000), sekarang)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(gantiKop(tx as never, s, Buffer.from("GIF89a-bukan-png-atau-jpg"), sekarang)).rejects.toThrow("bukan gambar PNG atau JPG");
    await expect(gantiKop(tx as never, s, png(300, 424), sekarang)).rejects.toThrow("terlalu kecil");
    await expect(gantiKop(tx as never, s, png(2000, 1000), sekarang)).rejects.toThrow("satu halaman A4");
    await expect(gantiKop(tx as never, s, new Uint8Array(3 * 1_048_576), sekarang)).rejects.toThrow("terlalu besar");
    expect(await bacaKop(tx as never, k)).toBeNull();

    await gantiKop(tx as never, s, png(1414, 2000), sekarang);
    const kop = await bacaKop(tx as never, k);
    expect(kop?.jenis).toBe("image/png");
    expect(kop?.kunci.startsWith(`kop/${k}/`)).toBe(true);

    await simpan(tx, k, u, "ukk", { kop: "" }, "2026-11-11");
    expect(await bacaKop(tx as never, k)).toBeNull();
  }));
});

describe("Kalender: kegiatan dan Hijriah", () => {
  it("tambah_ubah_hapus_kegiatan_dicatat_dan_divalidasi", () => dalamTx(async (tx, k, u) => {
    const s = sesi(k, u, KEUANGAN);
    await expect(ubahKalender(tx as never, sesi(k, u, PERAWAT), "tambah", { nama: "A", mulai: "2026-12-01", selesai: "2026-12-02" })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(ubahKalender(tx as never, s, "tambah", { nama: "A", mulai: "2026-12-05", selesai: "2026-12-02" })).rejects.toThrow("Tanggal selesai sebelum mulai.");
    await ubahKalender(tx as never, s, "tambah", { nama: "Ramadan", mulai: "2027-02-08", selesai: "2027-03-09" });
    const [kegiatan] = await tx.select().from(kalenderKejadian).where(eq(kalenderKejadian.klinikId, k));
    await ubahKalender(tx as never, s, "ubah", { id: kegiatan.id, nama: "Ramadan 1448", mulai: "2027-02-09", selesai: "2027-03-10" });
    const [sesudah] = await tx.select().from(kalenderKejadian).where(eq(kalenderKejadian.id, kegiatan.id));
    expect([sesudah.nama, sesudah.mulai, sesudah.selesai]).toEqual(["Ramadan 1448", "2027-02-09", "2027-03-10"]);
    await expect(ubahKalender(tx as never, s, "ubah", { id: kegiatan.id, nama: "X", mulai: "2027-03-10", selesai: "2027-03-01" })).rejects.toThrow("Tanggal selesai sebelum mulai.");
    await ubahKalender(tx as never, s, "hapus", { id: kegiatan.id });
    expect(await tx.select().from(kalenderKejadian).where(eq(kalenderKejadian.klinikId, k))).toHaveLength(0);
  }));

  it("hijriah_mati_secara_bawaan_lalu_tampil_dengan_geser_pada_tanggal_berlaku", () => dalamTx(async (tx, k, u) => {
    expect((await bacaCapDokumen(tx, k, "2026-11-18")).hijriah).toBeNull();
    await simpan(tx, k, u, "kalender", { tampil: true, geser: 1 }, "2026-11-10");
    expect((await bacaCapDokumen(tx, k, "2026-11-09")).hijriah).toBeNull();
    expect((await bacaCapDokumen(tx, k, "2026-11-18")).hijriah).toBe("9 Jumadil Akhir 1448 H");
    await expect(simpan(tx, k, u, "kalender", { tampil: true, geser: 5 }, "2026-11-11")).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(simpanBagian(tx as never, sesi(k, u, PERAWAT), "kalender", { tampil: false, geser: 0 }, new Date())).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));
});
