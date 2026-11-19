import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { anggaranVersi, awalTahunAnggaran, danaMasuk, lpjBulanan, talangan } from "../../db/schema/uang";
import type { TahunAnggaran } from "../../lib/rumus/periode";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";

type Conn = Tx | typeof db;
export type AnggaranVersi = typeof anggaranVersi.$inferSelect;
export type DanaMasuk = typeof danaMasuk.$inferSelect;
export type Talangan = typeof talangan.$inferSelect;
export type LpjBulanan = typeof lpjBulanan.$inferSelect;

const NOMOR_PENETAPAN_AWAL = 0;
const ALASAN_PENETAPAN_AWAL = "Penetapan awal";

/** Versi dengan nomor tertinggi di tahun anggaran yang dimulai `mulai` (YYYY-MM-DD); null bila anggaran belum ditetapkan. */
export async function anggaranBerlaku(klinikId: string, mulai: string, conn: Conn = db): Promise<AnggaranVersi | null> {
  const [v] = await conn.select().from(anggaranVersi)
    .where(and(eq(anggaranVersi.klinikId, klinikId), sql`${awalTahunAnggaran} = ${mulai}::date`))
    .orderBy(desc(anggaranVersi.nomor)).limit(1);
  return v ?? null;
}

/** Menambah versi baru (penetapan awal bila belum ada); versi lama tidak pernah ditimpa. */
export async function tetapkanAnggaran(klinikId: string, a: {
  periode: Pick<TahunAnggaran, "mulai" | "tahun" | "nama">; nilai: number; pembagian: "pola" | "rata"; tanggal: string; olehId: string; alasan?: string;
}, tx: Tx): Promise<AnggaranVersi> {
  // Dua penetapan serentak di klinik+tahun anggaran yang sama berebut nomor; kunci ini membuatnya berurutan.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${klinikId}), hashtext(${a.periode.mulai}))`);
  const lama = await anggaranBerlaku(klinikId, a.periode.mulai, tx);
  const nomor = lama ? lama.nomor + 1 : NOMOR_PENETAPAN_AWAL;
  const alasan = a.alasan?.trim() || (nomor === NOMOR_PENETAPAN_AWAL ? ALASAN_PENETAPAN_AWAL : "");
  if (!alasan) throw new GalatSedia("DATA_TIDAK_SAH");
  const [baru] = await tx.insert(anggaranVersi).values({
    klinikId, tahun: a.periode.tahun, mulai: a.periode.mulai, nomor, nilai: a.nilai, pembagian: a.pembagian, tanggal: a.tanggal,
    oleh: a.olehId, alasan, createdBy: a.olehId,
  }).returning();
  await catatAktivitas(tx, {
    klinikId, penggunaId: a.olehId, jenis: "Anggaran", objekJenis: "anggaran_versi", objekId: baru.id,
    apa: `Anggaran ${a.periode.nama} versi ${nomor}: Rp ${a.nilai}`, alasan,
    sebelum: lama && { nilai: lama.nilai, pembagian: lama.pembagian }, sesudah: { nilai: a.nilai, pembagian: a.pembagian },
  });
  return baru;
}

export async function catatDanaMasuk(klinikId: string, d: {
  tanggal: string; keterangan: string; jumlah: number; olehId: string;
}, tx: Tx): Promise<DanaMasuk> {
  const [baru] = await tx.insert(danaMasuk).values({
    klinikId, tanggal: d.tanggal, keterangan: d.keterangan, jumlah: d.jumlah, dicatatOleh: d.olehId, createdBy: d.olehId,
  }).returning();
  await catatAktivitas(tx, {
    klinikId, penggunaId: d.olehId, jenis: "Dana masuk", objekJenis: "dana_masuk", objekId: baru.id,
    apa: `${d.keterangan}: Rp ${d.jumlah}`,
  });
  return baru;
}

export async function daftarDanaMasuk(klinikId: string, conn: Conn = db): Promise<DanaMasuk[]> {
  return conn.select().from(danaMasuk).where(eq(danaMasuk.klinikId, klinikId)).orderBy(desc(danaMasuk.tanggal), desc(danaMasuk.createdAt));
}

export async function catatTalangan(klinikId: string, t: {
  dibayarOlehId: string; dibayarPada: Date; nilai: number; tempatBeli: string; pemasokId?: string; nomorNota?: string; notaId?: string;
}, tx: Tx): Promise<Talangan> {
  const [baru] = await tx.insert(talangan).values({
    klinikId, dibayarOleh: t.dibayarOlehId, dibayarPada: t.dibayarPada, nilai: t.nilai,
    tempatBeli: t.tempatBeli, pemasokId: t.pemasokId, nomorNota: t.nomorNota, notaId: t.notaId, createdBy: t.dibayarOlehId,
  }).returning();
  await catatAktivitas(tx, {
    klinikId, penggunaId: t.dibayarOlehId, jenis: "Talangan", objekJenis: "talangan", objekId: baru.id,
    apa: `Talangan Rp ${t.nilai} dibayar perawat`,
  });
  return baru;
}

/** Satu arah: talangan yang sudah diganti tidak bisa diganti lagi. */
export async function gantiTalangan(klinikId: string, talanganId: string, g: {
  cara: "transfer" | "tunai"; tanggal: string; olehId: string;
}, tx: Tx): Promise<Talangan> {
  const [baru] = await tx.update(talangan).set({
    digantiCara: g.cara, digantiPada: g.tanggal, digantiOleh: g.olehId,
    updatedBy: g.olehId, updatedAt: sql`now()`, version: sql`${talangan.version} + 1`,
  }).where(and(eq(talangan.id, talanganId), eq(talangan.klinikId, klinikId), isNull(talangan.digantiCara))).returning();
  if (!baru) {
    const [ada] = await tx.select({ id: talangan.id }).from(talangan).where(and(eq(talangan.id, talanganId), eq(talangan.klinikId, klinikId)));
    throw new GalatSedia(ada ? "SUDAH_DITANDAI" : "TIDAK_DITEMUKAN");
  }
  await catatAktivitas(tx, {
    klinikId, penggunaId: g.olehId, jenis: "Talangan", objekJenis: "talangan", objekId: baru.id,
    apa: `Talangan Rp ${baru.nilai} diganti (${g.cara})`, sesudah: { cara: g.cara, tanggal: g.tanggal },
  });
  return baru;
}

/** Satu arah: bulan yang sudah diserahkan tidak bisa ditandai lagi. */
export async function tandaiLpjDiserahkan(klinikId: string, l: {
  tahun: number; bulan: number; tanggal: string; kepada: string; olehId: string;
}, tx: Tx): Promise<LpjBulanan> {
  const [baru] = await tx.insert(lpjBulanan).values({
    klinikId, tahun: l.tahun, bulan: l.bulan, diserahkanPada: l.tanggal, diserahkanKepada: l.kepada,
    dicatatOleh: l.olehId, createdBy: l.olehId,
  }).onConflictDoUpdate({
    target: [lpjBulanan.klinikId, lpjBulanan.tahun, lpjBulanan.bulan],
    set: {
      diserahkanPada: l.tanggal, diserahkanKepada: l.kepada, dicatatOleh: l.olehId,
      updatedBy: l.olehId, updatedAt: sql`now()`, version: sql`${lpjBulanan.version} + 1`,
    },
    setWhere: isNull(lpjBulanan.diserahkanPada),
  }).returning();
  if (!baru) throw new GalatSedia("SUDAH_DITANDAI");
  await catatAktivitas(tx, {
    klinikId, penggunaId: l.olehId, jenis: "LPJ", objekJenis: "lpj_bulanan", objekId: baru.id,
    apa: `LPJ ${l.bulan}/${l.tahun} diserahkan kepada ${l.kepada}`,
  });
  return baru;
}
