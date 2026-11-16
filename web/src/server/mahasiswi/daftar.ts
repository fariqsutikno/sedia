import { and, asc, eq, max, ne, or, sql, type SQL } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { pasien, wali } from "../../db/schema/pasien";
import { CARI_MEMUAT_MIN } from "../../lib/mahasiswi/identitas";
import { BARIS_PER_HALAMAN, cariBerlaku, type ParamDaftar } from "../../lib/mahasiswi/param";

type Conn = Tx | typeof db;

export type BarisOrang = {
  nomor: string; nama: string; unit: string; angkatan: number | null; kamar: string | null;
  status: "aktif" | "alumni" | "nonaktif"; adaAlergi: boolean; kronis: string[]; belumLengkap: boolean;
};
export type Ringkasan = {
  aktif: number; belumLengkap: number; tanpaWali: number; tanpaAlamat: number; belumSetuju: number; beralergi: number; berkronis: number;
  totalMahasiswi: number; totalPegawai: number; imporTerakhir: Date | null;
};

const adaWali = sql`exists (select 1 from ${wali} w where w.klinik_id = ${pasien.klinikId} and w.pasien_id = ${pasien.id})`;
const adaSetuju = sql`exists (select 1 from ${wali} w where w.klinik_id = ${pasien.klinikId} and w.pasien_id = ${pasien.id} and w.setuju_dikabari)`;
const tanpaAlamat = sql`coalesce(${pasien.alamat}, '') = ''`;
const berAlergi = sql`coalesce(cardinality(${pasien.alergi}), 0) > 0`;
const berKronis = sql`coalesce(cardinality(${pasien.kondisiKronis}), 0) > 0`;
const belumLengkap = sql`(${pasien.jenis} = 'mahasiswi' and (not ${adaWali} or ${tanpaAlamat}))`;
const nimPolos = sql`regexp_replace(lower(${pasien.nomorIdentitas}), '[^a-z0-9]', '', 'g')`;

export function whereCari(cari: string): SQL | undefined {
  if (!cariBerlaku(cari)) return undefined;
  const t = cari.trim().toLowerCase();
  const literal = `%${t.replace(/[\\%_]/g, "\\$&")}%`; // % dan _ diketik apa adanya, bukan pola
  const polos = t.replace(/[^a-z0-9]/g, "");
  return or(
    sql`lower(${pasien.nama}) like ${literal} escape '\\'`,
    polos.length >= 2 ? sql`${nimPolos} like ${polos + "%"}` : undefined,
    polos.length >= CARI_MEMUAT_MIN ? sql`${nimPolos} like ${"%" + polos + "%"}` : undefined,
    sql`lower(${pasien.kamar}) = ${t}`,
  );
}

function whereDaftar(klinikId: string, p: ParamDaftar): SQL {
  const mahasiswi = p.tab === "mahasiswi";
  return and(
    eq(pasien.klinikId, klinikId),
    eq(pasien.jenis, mahasiswi ? "mahasiswi" : "pegawai"),
    p.status === "semua" ? undefined : eq(pasien.status, p.status),
    mahasiswi && p.asrama ? eq(pasien.asrama, p.asrama) : undefined,
    mahasiswi && p.angkatan ? eq(pasien.angkatan, p.angkatan) : undefined,
    mahasiswi && p.prodi ? eq(pasien.unit, p.prodi) : undefined,
    mahasiswi && p.alergi ? berAlergi : undefined,
    mahasiswi && p.kronis ? berKronis : undefined,
    mahasiswi && p.belumSetuju ? sql`not ${adaSetuju}` : undefined,
    mahasiswi && p.belumLengkap ? belumLengkap : undefined,
    whereCari(p.cari),
  )!;
}

/** Urutan nama menaik (usulan mahasiswi.md §13.6). Hanya Perawat: memuat alergi dan penyakit menahun. */
export async function daftarOrang(klinikId: string, p: ParamDaftar, conn: Conn = db): Promise<{ baris: BarisOrang[]; jumlah: number }> {
  const where = whereDaftar(klinikId, p);
  const baris = await conn.select({
    nomor: pasien.nomorIdentitas, nama: pasien.nama, unit: pasien.unit, angkatan: pasien.angkatan, kamar: pasien.kamar, status: pasien.status,
    adaAlergi: sql<boolean>`${berAlergi}`, kronis: sql<string[]>`coalesce(${pasien.kondisiKronis}, '{}')`, belumLengkap: sql<boolean>`${belumLengkap}`,
  }).from(pasien).where(where).orderBy(asc(sql`lower(${pasien.nama})`), asc(pasien.nomorIdentitas)).limit(BARIS_PER_HALAMAN).offset(p.hal * BARIS_PER_HALAMAN);
  const [{ n }] = await conn.select({ n: sql<number>`count(*)::int` }).from(pasien).where(where);
  return { baris, jumlah: n };
}

/** Ringkasan menghitung mahasiswi aktif saja; lencana tab menghitung semua status. */
export async function bacaRingkasan(klinikId: string, conn: Conn = db): Promise<Ringkasan> {
  const aktif = sql`${pasien.jenis} = 'mahasiswi' and ${pasien.status} = 'aktif'`;
  const [r] = await conn.select({
    aktif: sql<number>`count(*) filter (where ${aktif})::int`,
    belumLengkap: sql<number>`count(*) filter (where ${aktif} and ${belumLengkap})::int`,
    tanpaWali: sql<number>`count(*) filter (where ${aktif} and not ${adaWali})::int`,
    tanpaAlamat: sql<number>`count(*) filter (where ${aktif} and ${tanpaAlamat})::int`,
    belumSetuju: sql<number>`count(*) filter (where ${aktif} and not ${adaSetuju})::int`,
    beralergi: sql<number>`count(*) filter (where ${aktif} and ${berAlergi})::int`,
    berkronis: sql<number>`count(*) filter (where ${aktif} and ${berKronis})::int`,
    totalMahasiswi: sql<number>`count(*) filter (where ${pasien.jenis} = 'mahasiswi')::int`,
    totalPegawai: sql<number>`count(*) filter (where ${pasien.jenis} = 'pegawai')::int`,
    imporTerakhir: max(pasien.terakhirDiimpor),
  }).from(pasien).where(and(eq(pasien.klinikId, klinikId), ne(pasien.jenis, "tamu")));
  return r;
}
