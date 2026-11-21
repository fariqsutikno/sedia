import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { opname, opnameBaris } from "../../db/schema/opname";
import { pengguna } from "../../db/schema/orang";
import {
  ALASAN_SELISIH, MAKS_ALASAN_TOLAK, MAKS_CATATAN, type AlasanSelisih, type LingkupOpname, type StatusOpname,
} from "../../lib/opname";
import { adaSelisih, bulanSama, judulOpname, nilaiSelisih, selisihBaris } from "../../lib/rumus/opname";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { barcodePerObat } from "../katalog/barcode";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { bacaStokObat, nilaiStok } from "./baca";
import { catatMutasi } from "./mutasi";

type Conn = Tx | typeof db;
const PECAHAN_PER_SATUAN = 100;
const bulat = (n: number) => Math.round(n * PECAHAN_PER_SATUAN) / PECAHAN_PER_SATUAN;
const KUNCI_OPNAME = 19; // ruang kunci advisory khusus opname
const RIWAYAT_MAKS = 24;

export type BatchOpname = {
  batchId: string; obatId: string; obat: string; noBatch: string; ed: string; lokasi: "gudang" | "ruang_periksa"; satuan: string; jumlah: number; harga: number; barcode: string[];
};

/** Batch yang harus dihitung: ada sisa dan bukan karantina (yang sudah lewat ED masih fisik di lemari). Urut lokasi, obat, no. batch. */
export async function daftarBatchOpname(conn: Conn, klinikId: string, lingkup: LingkupOpname): Promise<BatchOpname[]> {
  const sisa = sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`;
  const [kodePerObat, rows] = await Promise.all([barcodePerObat(conn, klinikId), conn.select({
    batchId: batch.id, obatId: obat.id, obat: obat.nama, noBatch: batch.noBatch, ed: batch.ed, lokasi: batch.lokasi, satuan: obat.satuanJual, jumlah: sisa,
    harga: sql<string>`coalesce(${batch.hargaBeli}, ${obat.hargaBeliAcuan}, 0)`,
  }).from(batch).innerJoin(obat, eq(obat.id, batch.obatId)).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id))
    .where(and(eq(batch.klinikId, klinikId), ne(batch.status, "KARANTINA"), lingkup === "semua" ? undefined : eq(batch.lokasi, lingkup)))
    .groupBy(batch.id, obat.id)
    .having(sql`${sisa} > 0`)
    .orderBy(batch.lokasi, obat.nama, batch.noBatch)]);
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah), harga: Number(r.harga), barcode: kodePerObat.get(r.obatId) ?? [] }));
}

type Hitungan = { batchId: string; menurutCatatan: number; diLemari: number; alasan: AlasanSelisih | null; catatan: string | null };

/** Isi POST /opname/ajukan. Bentuk salah apa pun → DATA_TIDAK_SAH. */
export function bacaHitungan(m: Masukan): Hitungan[] {
  return m.daftar("hitungan", (h) => {
    const alasan = h.mentah("alasan");
    const catatan = h.teksOpsional("catatan")?.trim() || null;
    if (catatan && catatan.length > MAKS_CATATAN) throw new GalatSedia("DATA_TIDAK_SAH");
    const menurut = h.mentah("menurut_catatan"); // stok boleh pecahan; yang dihitung perawat bilangan bulat
    if (typeof menurut !== "number" || !Number.isFinite(menurut) || menurut < 0) throw new GalatSedia("DATA_TIDAK_SAH");
    return {
      batchId: h.uuid("batch_id"), menurutCatatan: menurut, diLemari: h.bulat("di_lemari"),
      alasan: alasan === null || alasan === undefined ? null : h.pilihan("alasan", ALASAN_SELISIH), catatan,
    };
  });
}

const tidakSah = (pesan: string) => new GalatSedia("OPNAME_TIDAK_SAH", { pesan });

/**
 * Mengajukan hasil hitung. Server yang menentukan batch mana yang harus dihitung (id asing ditolak) dan memastikan angka "menurut catatan"
 * masih sama dengan stok sekarang. Ada selisih → menunggu Keuangan, stok belum berubah. Tanpa selisih → langsung disetujui.
 */
export async function ajukanOpname(
  tx: Tx, p: Pelaku, m: { lingkup: LingkupOpname; tambahan: boolean; hitungan: Hitungan[] }, sekarang: Date,
): Promise<{ id: string; status: StatusOpname; selisih: number }> {
  await tx.execute(sql`select pg_advisory_xact_lock(${KUNCI_OPNAME}, hashtext(${p.klinikId}))`);
  const tanggal = hariIni(sekarang);
  if (!m.tambahan) {
    const ada = await tx.select({ tanggal: opname.tanggal }).from(opname)
      .where(and(eq(opname.klinikId, p.klinikId), eq(opname.tambahan, 0), ne(opname.status, "ditolak")));
    if (ada.some((o) => bulanSama(o.tanggal, tanggal))) throw new GalatSedia("OPNAME_SUDAH_ADA");
  }
  const harusDihitung = await daftarBatchOpname(tx, p.klinikId, m.lingkup);
  const dihitung = new Map(m.hitungan.map((h) => [h.batchId, h]));
  if (dihitung.size !== m.hitungan.length) throw tidakSah("Ada batch yang dihitung dua kali.");
  if (harusDihitung.length === 0) throw tidakSah("Tidak ada batch untuk dihitung.");
  if (harusDihitung.length !== dihitung.size || harusDihitung.some((b) => !dihitung.has(b.batchId))) {
    throw tidakSah("Daftar batch tidak sama dengan yang harus dihitung. Muat ulang halaman.");
  }
  const baris = harusDihitung.map((b) => {
    const h = dihitung.get(b.batchId)!;
    if (bulat(h.menurutCatatan) !== b.jumlah) throw new GalatSedia("STOK_BERUBAH", { obat: b.obat });
    if (adaSelisih({ menurutCatatan: b.jumlah, diLemari: h.diLemari }) && !h.alasan) throw tidakSah(`${b.obat} batch ${b.noBatch}: pilih alasan selisih.`);
    return { b, h, alasan: adaSelisih({ menurutCatatan: b.jumlah, diLemari: h.diLemari }) ? h.alasan : null };
  });
  const jumlahSelisih = baris.filter((x) => x.alasan).length;
  const status: StatusOpname = jumlahSelisih > 0 ? "menunggu" : "disetujui";
  const judul = judulOpname(tanggal, m.tambahan);
  const [o] = await tx.insert(opname).values({
    klinikId: p.klinikId, createdBy: p.penggunaId, judul, tanggal, lingkup: m.lingkup, tambahan: m.tambahan ? 1 : 0,
    jumlahBatch: baris.length, status,
    ...(status === "disetujui" ? { diputuskanPada: sekarang, nilaiPersediaan: Math.round(nilaiStok(await bacaStokObat(p.klinikId, sekarang, tx))) } : {}),
  }).returning({ id: opname.id });
  await tx.insert(opnameBaris).values(baris.map(({ b, h, alasan }) => ({
    klinikId: p.klinikId, createdBy: p.penggunaId, opnameId: o.id, batchId: b.batchId, menurutCatatan: String(b.jumlah),
    diLemari: String(h.diLemari), harga: b.harga, alasan, catatan: alasan ? h.catatan : null,
  })));
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Stok opname", objekJenis: "opname", objekId: o.id,
    apa: `Ajukan ${judul}`, sesudah: { selisih: jumlahSelisih, status },
  });
  return { id: o.id, status, selisih: jumlahSelisih };
}

/**
 * Keuangan menyetujui (stok berubah sebesar selisih, bukan ditimpa) atau menolak dengan alasan.
 * Pengaju tidak boleh memutuskan hitungannya sendiri. Bila stok sudah bergerak hingga selisih tak bisa diterapkan, seluruhnya batal.
 */
export async function putuskanOpname(
  tx: Tx, p: Pelaku, id: string, m: { setuju: boolean; alasan?: string }, sekarang: Date,
): Promise<void> {
  const [o] = await tx.select().from(opname).where(and(eq(opname.id, id), eq(opname.klinikId, p.klinikId))).for("update");
  if (!o) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (o.status !== "menunggu") throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  if (o.createdBy === p.penggunaId) throw new GalatSedia("SETUJUI_SENDIRI");
  const alasanTolak = m.alasan?.trim();
  if (!m.setuju && (!alasanTolak || alasanTolak.length > MAKS_ALASAN_TOLAK)) throw new GalatSedia("DATA_TIDAK_SAH");
  const selisih = await tx.select().from(opnameBaris).where(and(eq(opnameBaris.opnameId, id), eq(opnameBaris.klinikId, p.klinikId)));
  if (m.setuju) {
    for (const b of selisih) {
      const delta = selisihBaris({ menurutCatatan: Number(b.menurutCatatan), diLemari: Number(b.diLemari) });
      if (delta !== 0) {
        await catatMutasi(tx, {
          klinikId: p.klinikId, batchId: b.batchId, jenis: "penyesuaian", jumlah: delta, dokumenJenis: "opname", dokumenId: id, olehId: p.penggunaId,
        });
      }
    }
  }
  const nilaiPersediaan = m.setuju ? Math.round(nilaiStok(await bacaStokObat(p.klinikId, sekarang, tx))) : null;
  await tx.update(opname).set({
    status: m.setuju ? "disetujui" : "ditolak", diputuskanOleh: p.penggunaId, diputuskanPada: sekarang, alasanTolak: m.setuju ? null : alasanTolak,
    nilaiPersediaan, updatedBy: p.penggunaId, updatedAt: sql`now()`, version: sql`${opname.version} + 1`,
  }).where(eq(opname.id, id));
  const n = selisih.filter(adaSelisihRow).length;
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Stok opname", objekJenis: "opname", objekId: id,
    apa: `${m.setuju ? "Setujui" : "Tolak"} ${o.judul}`, alasan: m.setuju ? undefined : alasanTolak,
    sebelum: { selisih: n, status: "menunggu" }, sesudah: { status: m.setuju ? "disetujui" : "ditolak" },
  });
}

const adaSelisihRow = (b: { menurutCatatan: string; diLemari: string }) => adaSelisih({ menurutCatatan: Number(b.menurutCatatan), diLemari: Number(b.diLemari) });

export type SelisihOpname = { obatId: string; obat: string; noBatch: string; satuan: string; menurutCatatan: number; diLemari: number; harga: number; alasan: AlasanSelisih; catatan: string | null };
export type RiwayatOpname = {
  id: string; judul: string; tanggal: string; jam: string; lingkup: LingkupOpname; jumlahBatch: number; status: StatusOpname; tambahan: boolean;
  pengaju: string; pengajuId: string | null; diputuskanOleh: string | null; diputuskanPada: string | null; alasanTolak: string | null;
  nilaiSelisih: number; nilaiPersediaan: number | null; selisih: SelisihOpname[]; cocok: { obat: string; noBatch: string }[];
};

/** Opname terbaru dulu, lengkap dengan baris selisih dan batch yang cocok. Tidak memuat data pasien. */
export async function bacaRiwayatOpname(conn: Conn, klinikId: string): Promise<RiwayatOpname[]> {
  const daftar = await conn.select().from(opname).where(eq(opname.klinikId, klinikId)).orderBy(desc(opname.createdAt)).limit(RIWAYAT_MAKS);
  if (daftar.length === 0) return [];
  const [baris, orang] = await Promise.all([
    conn.select({ b: opnameBaris, obatId: obat.id, obat: obat.nama, noBatch: batch.noBatch, satuan: obat.satuanJual })
      .from(opnameBaris).innerJoin(batch, eq(batch.id, opnameBaris.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
      .where(and(eq(opnameBaris.klinikId, klinikId), inArray(opnameBaris.opnameId, daftar.map((o) => o.id)))),
    conn.select({ id: pengguna.id, nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengguna).where(eq(pengguna.klinikId, klinikId)),
  ]);
  const nama = new Map(orang.map((u) => [u.id, u.nama ?? u.lengkap]));
  const jam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" });
  return daftar.map((o) => {
    const milik = baris.filter((r) => r.b.opnameId === o.id);
    const angka = milik.map((r) => ({ menurutCatatan: Number(r.b.menurutCatatan), diLemari: Number(r.b.diLemari), harga: r.b.harga }));
    return {
      id: o.id, judul: o.judul, tanggal: o.tanggal, jam: jam.format(o.createdAt).replace(":", "."), lingkup: o.lingkup, jumlahBatch: o.jumlahBatch,
      status: o.status, tambahan: o.tambahan === 1, pengaju: o.createdBy ? nama.get(o.createdBy) ?? "—" : "Sistem", pengajuId: o.createdBy,
      diputuskanOleh: o.diputuskanOleh ? nama.get(o.diputuskanOleh) ?? "—" : null,
      diputuskanPada: o.diputuskanPada ? `${hariIni(o.diputuskanPada)} ${jam.format(o.diputuskanPada).replace(":", ".")}` : null,
      alasanTolak: o.alasanTolak, nilaiSelisih: nilaiSelisih(angka), nilaiPersediaan: o.nilaiPersediaan,
      selisih: milik.filter((r) => adaSelisihRow(r.b)).map((r) => ({
        obatId: r.obatId, obat: r.obat, noBatch: r.noBatch, satuan: r.satuan, menurutCatatan: Number(r.b.menurutCatatan), diLemari: Number(r.b.diLemari),
        harga: r.b.harga, alasan: r.b.alasan!, catatan: r.b.catatan,
      })),
      cocok: milik.filter((r) => !adaSelisihRow(r.b)).map((r) => ({ obat: r.obat, noBatch: r.noBatch })),
    };
  });
}

/** Opname bulanan (bukan tambahan, tidak ditolak) pada bulan `tanggal`, atau null. Dipakai tab Opname untuk keadaan "sudah dikerjakan". */
export const opnameBulanIni = (riwayat: readonly RiwayatOpname[], tanggal: string): RiwayatOpname | null =>
  riwayat.find((o) => !o.tambahan && o.status !== "ditolak" && bulanSama(o.tanggal, tanggal)) ?? null;

/** Opname disetujui terakhir; dasar baris "Opname terakhir" di Laporan. */
export async function opnameTerakhir(conn: Conn, klinikId: string) {
  const [o] = await conn.select().from(opname).where(and(eq(opname.klinikId, klinikId), eq(opname.status, "disetujui"))).orderBy(desc(opname.tanggal), desc(opname.createdAt)).limit(1);
  if (!o) return null;
  const baris = await conn.select().from(opnameBaris).where(eq(opnameBaris.opnameId, o.id));
  const angka = baris.map((r) => ({ menurutCatatan: Number(r.menurutCatatan), diLemari: Number(r.diLemari), harga: r.harga }));
  return { tanggal: o.tanggal, selisih: angka.filter(adaSelisih).length, nilai: nilaiSelisih(angka) };
}

/** Nilai persediaan dari opname disetujui terakhir sebelum `sebelumTanggal`; titik awal cek cocok bulan itu. */
export async function persediaanAwal(conn: Conn, klinikId: string, sebelumTanggal: string): Promise<number | null> {
  const [o] = await conn.select({ nilai: opname.nilaiPersediaan }).from(opname)
    .where(and(eq(opname.klinikId, klinikId), eq(opname.status, "disetujui"), sql`${opname.tanggal} < ${sebelumTanggal}::date`, sql`${opname.nilaiPersediaan} is not null`))
    .orderBy(desc(opname.tanggal), desc(opname.createdAt)).limit(1);
  return o?.nilai ?? null;
}

/** Rupiah hilang (bukan nol) bila pembaca tidak boleh melihatnya (§11.6). */
export type OpnameTampil = Omit<RiwayatOpname, "nilaiSelisih" | "nilaiPersediaan" | "selisih"> & {
  nilaiSelisih?: number; selisih: (Omit<SelisihOpname, "harga"> & { harga?: number })[];
};
export const untukPembaca = (o: RiwayatOpname, bolehRupiah: boolean): OpnameTampil => ({
  id: o.id, judul: o.judul, tanggal: o.tanggal, jam: o.jam, lingkup: o.lingkup, jumlahBatch: o.jumlahBatch, status: o.status, tambahan: o.tambahan,
  pengaju: o.pengaju, pengajuId: o.pengajuId, diputuskanOleh: o.diputuskanOleh, diputuskanPada: o.diputuskanPada, alasanTolak: o.alasanTolak,
  cocok: o.cocok, ...(bolehRupiah ? { nilaiSelisih: o.nilaiSelisih } : {}),
  selisih: o.selisih.map((s) => ({
    obatId: s.obatId, obat: s.obat, noBatch: s.noBatch, satuan: s.satuan, menurutCatatan: s.menurutCatatan, diLemari: s.diLemari, alasan: s.alasan, catatan: s.catatan,
    ...(bolehRupiah ? { harga: s.harga } : {}),
  })),
});
