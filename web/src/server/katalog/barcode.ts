import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { barcodeObat, obat } from "../../db/schema/obat";
import { normalkanBarcode, tampilBarcode } from "../../lib/barcode";
import { catatAktivitas } from "../audit/catat";
import { levelCukup } from "../auth/izin";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import type { SesiKatalog } from "./ubah";

type Conn = Tx | typeof db;
const AKSI = ["tambah", "hapus"] as const;
const tolak = (pesan: string) => new GalatSedia("KATALOG_TIDAK_SAH", { pesan });

/** Kode kemasan tiap obat klinik, bentuk simpan; obat tanpa barcode tidak ada di peta. */
export async function barcodePerObat(conn: Conn, klinikId: string): Promise<Map<string, string[]>> {
  const rows = await conn.select({ obatId: barcodeObat.obatId, kode: barcodeObat.kode }).from(barcodeObat).where(eq(barcodeObat.klinikId, klinikId)).orderBy(barcodeObat.createdAt, barcodeObat.kode);
  const peta = new Map<string, string[]>();
  for (const { obatId, kode } of rows) peta.set(obatId, [...(peta.get(obatId) ?? []), kode]);
  return peta;
}

const catat = (tx: Tx, s: SesiKatalog, obatId: string, apa: string, sesudah?: unknown) =>
  catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Katalog", objekJenis: "obat", objekId: obatId, apa, sesudah, waktu: sql`clock_timestamp()` });

async function namaObatKlinik(tx: Tx, klinikId: string, obatId: string): Promise<string> {
  const [o] = await tx.select({ nama: obat.nama }).from(obat).where(and(eq(obat.id, obatId), eq(obat.klinikId, klinikId))).for("update");
  if (!o) throw new GalatSedia("TIDAK_DITEMUKAN");
  return o.nama;
}

/** Satu kode hanya milik satu obat per klinik; tidak dipindahkan diam-diam. */
export async function tautkanBarcode(tx: Tx, s: SesiKatalog, obatId: string, mentah: string): Promise<{ kode: string }> {
  const kode = normalkanBarcode(mentah);
  if (!kode) throw tolak("Barcode tidak sah.");
  const nama = await namaObatKlinik(tx, s.klinikId, obatId);
  // Pelanggaran unik dari dua perangkat sekaligus (23505) ditangani di sini, supaya transaksi tidak batal sebelum pesan disusun.
  const [baru] = await tx.insert(barcodeObat).values({ klinikId: s.klinikId, obatId, kode, createdBy: s.penggunaId }).onConflictDoNothing().returning({ id: barcodeObat.id });
  if (!baru) {
    const [pemilik] = await tx.select({ nama: obat.nama }).from(barcodeObat).innerJoin(obat, eq(obat.id, barcodeObat.obatId)).where(and(eq(barcodeObat.klinikId, s.klinikId), eq(barcodeObat.kode, kode)));
    throw tolak(`Barcode ini sudah tertaut ke ${pemilik?.nama ?? "obat lain"}.`);
  }
  await catat(tx, s, obatId, `${nama}: barcode ${tampilBarcode(kode)} ditautkan`, { kode });
  return { kode };
}

export async function lepasBarcode(tx: Tx, s: SesiKatalog, obatId: string, kode: string): Promise<void> {
  const nama = await namaObatKlinik(tx, s.klinikId, obatId);
  const dihapus = await tx.delete(barcodeObat).where(and(eq(barcodeObat.klinikId, s.klinikId), eq(barcodeObat.obatId, obatId), eq(barcodeObat.kode, kode))).returning({ id: barcodeObat.id });
  if (!dihapus.length) throw new GalatSedia("TIDAK_DITEMUKAN");
  await catat(tx, s, obatId, `${nama}: barcode ${tampilBarcode(kode)} dilepas`, { kode });
}

/** Tautkan atau lepas barcode obat: hak stok-kerjakan seperti katalog lain. */
export async function kerjakanBarcode(conn: typeof db, s: SesiKatalog, aksi: string, badan: unknown): Promise<{ kode: string }> {
  if (!(AKSI as readonly string[]).includes(aksi)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.stok, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  const obatId = m.uuid("obat_id");
  const kode = m.teks("kode");
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    if (aksi === "tambah") return tautkanBarcode(tx, s, obatId, kode);
    await lepasBarcode(tx, s, obatId, kode);
    return { kode };
  });
}
