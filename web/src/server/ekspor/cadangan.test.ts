import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { inflateRawSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { tambahPasien } from "../pasien/pasien";
import { bacaRiwayatCadangan, buatCadangan } from "./cadangan";
import { buatZip } from "./zip";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const PERAWAT = izin({ pasien: "kerjakan", laporan: "lihat" });
const KEUANGAN = izin({ laporan: "lihat", persetujuan_pesanan: "setujui" });

/** Membaca ZIP buatan buatZip: daftar pusat → isi tiap berkas (cukup untuk pemeriksaan; bukan pembaca ZIP umum). */
function bacaZip(zip: Buffer): Record<string, string> {
  const akhir = zip.length - 22;
  expect(zip.readUInt32LE(akhir)).toBe(0x06054b50);
  const jumlah = zip.readUInt16LE(akhir + 10);
  let at = zip.readUInt32LE(akhir + 16);
  const hasil: Record<string, string> = {};
  for (let i = 0; i < jumlah; i++) {
    const [ukuranPadat, panjangNama, posisi] = [zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt32LE(at + 42)];
    const nama = zip.subarray(at + 46, at + 46 + panjangNama).toString("utf8");
    const mulai = posisi + 30 + zip.readUInt16LE(posisi + 26) + zip.readUInt16LE(posisi + 28);
    hasil[nama] = inflateRawSync(zip.subarray(mulai, mulai + ukuranPadat)).toString("utf8");
    at += 46 + panjangNama;
  }
  return hasil;
}

async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

describe("cadangan", () => {
  it("zip_dibaca_kembali_dengan_isi_dan_nama_utf8", () => {
    const zip = buatZip([{ nama: "a.csv", isi: "x;y\r\n1;2" }, { nama: "ö-ü.txt", isi: "halo ★".repeat(500) }], new Date("2026-11-09T03:00:00Z"));
    expect(bacaZip(zip)).toEqual({ "a.csv": "x;y\r\n1;2", "ö-ü.txt": "halo ★".repeat(500) });
  });

  it("cadangan_hanya_berisi_data_yang_boleh_dilihat_dan_tercatat", () => dalamTx(async (tx, k, u) => {
    await tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: "1", nama: "Mhs Rahasia", unit: "Prodi", sumber: "manual" }, [], u, tx);
    const sekarang = new Date("2026-11-09T03:00:00Z");
    const penuh = bacaZip((await buatCadangan(tx as never, { klinikId: k, penggunaId: u, izin: PERAWAT, bolehLihatRupiah: false }, sekarang)).zip);
    expect(Object.keys(penuh)).toContain("mahasiswi-pegawai.csv");
    expect(penuh["mahasiswi-pegawai.csv"]).toContain("Mhs Rahasia");
    expect(penuh["BACA-SAYA.txt"]).toContain("Belanja & nota");
    const tanpaKesehatan = await buatCadangan(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN, bolehLihatRupiah: true }, sekarang);
    const isi = bacaZip(tanpaKesehatan.zip);
    expect(tanpaKesehatan.lengkap).toBe(false);
    expect(Object.keys(isi)).not.toContain("mahasiswi-pegawai.csv");
    expect(Object.keys(isi)).not.toContain("kunjungan.csv");
    expect(Object.keys(isi)).toContain("nota-belanja.csv");
    expect(JSON.stringify(isi)).not.toContain("Mhs Rahasia");
    expect(isi["BACA-SAYA.txt"]).toContain("Pasien (mahasiswi & pegawai)");
    const riwayat = await bacaRiwayatCadangan(tx, k);
    expect(riwayat).toHaveLength(2);
    expect(riwayat[0].oleh).toBe("Ns. Laila");
    expect((await tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, k), eq(catatanAktivitas.jenis, "Ekspor data")))).length).toBe(2);
  }));

  it("tanpa_hak_laporan_ditolak_dan_dibatasi_per_pengguna", () => dalamTx(async (tx, k, u) => {
    await expect(buatCadangan(tx as never, { klinikId: k, penggunaId: u, izin: izin({}), bolehLihatRupiah: true }, new Date())).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    const s = { klinikId: k, penggunaId: u, izin: PERAWAT, bolehLihatRupiah: false };
    for (let i = 0; i < 3; i++) await buatCadangan(tx as never, s, new Date());
    await expect(buatCadangan(tx as never, s, new Date())).rejects.toMatchObject({ kode: "TERLALU_SERING" });
  }));
});
