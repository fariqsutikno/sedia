import { and, count, desc, eq, exists, gte, inArray, lt, lte, notInArray, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { barisBelanja, berkasBelanja, nota } from "../../db/schema/belanja";
import { catatanAktivitas } from "../../db/schema/audit";
import { obat } from "../../db/schema/obat";
import { paket, pengguna } from "../../db/schema/orang";
import { pemasok } from "../../db/schema/pengadaan";
import { talangan } from "../../db/schema/uang";
import { ZONA_KLINIK } from "../../lib/zona";
import { nilaiSetuju, nilaiUsulan, type BarisUang } from "../../lib/rumus/belanja";
import { hariIni } from "../../lib/rumus/stok";
import { bersihkanIzin, izinEfektif } from "../auth/izin";
import type { Baris, Berkas, Tahap } from "./dasar";
import { hargaTerakhirPerObat } from "./harga";
import { HAK_TAHAP, punyaGiliran, tahapGiliran } from "./giliran";
import type { IzinPenuh } from "../auth/izin";
import { tahunAnggaranMemuat } from "../../lib/rumus/periode";
import { bacaTahunAnggaran, bacaVersiPeriode } from "../pengaturan/periode";
import { KEJADIAN_AKUN_DIBUAT, KEJADIAN_PERAN_DIUBAH, KEJADIAN_SANDI_DIATUR_ULANG } from "../pengaturan/aksesPengguna";
import { HARI_PENGAWASAN_PIMPINAN } from "../../lib/rumus/pola";

const MS_PER_HARI = 86_400_000;

type Conn = Tx | typeof db;
export const PER_HALAMAN = 8;
export const STATUS_DAFTAR = ["jalan", "anda", "selesai", "semua"] as const;
export type StatusDaftar = (typeof STATUS_DAFTAR)[number];
export type SaringDaftar = { status: StatusDaftar; jenis?: Berkas["jenis"]; /** Awal tahun anggaran (YYYY-MM-DD) yang dipilih. */ periode?: string; cari?: string; talanganBelumDiganti?: boolean; halaman: number };
export type TagBayar = { teks: string; warna: "ok" | "warn" | "neu" };

type NotaTalangan = typeof nota.$inferSelect & { diganti: { cara: string; pada: string } | null };
export type RingkasBerkas = {
  id: string; no: string; jenis: Berkas["jenis"]; judul: string; tahap: Tahap; tanggal: string;
  nilai: number; tagBayar: TagBayar | null; giliran: boolean;
};

/** Nilai berkas (belanja.md §3.2): sudah ada nota → jumlah nota; sudah diputus → nilai disetujui; selain itu nilai usulan. */
export function nilaiBerkas(b: Pick<Berkas, "tahap" | "nilaiMenunggu">, baris: BarisUang[], notas: Pick<Nota, "nilai">[]): number {
  if (notas.length) return notas.reduce((s, n) => s + n.nilai, 0);
  if (b.tahap === "menunggu_pimpinan" && b.nilaiMenunggu !== null) return b.nilaiMenunggu; // nilai yang dibekukan, bukan harga terbaru
  return b.tahap === "draf" || b.tahap === "diajukan" ? nilaiUsulan(baris) : nilaiSetuju(baris);
}
type Nota = typeof nota.$inferSelect;

export function tagBayar(b: Pick<Berkas, "tahap">, notas: NotaTalangan[]): TagBayar | null {
  const asli = notas.filter((n) => n.sumber !== "koreksi");
  if (!asli.length) return b.tahap === "draf" || b.tahap === "diajukan" ? null : { teks: "Dana belanja · belum dibeli", warna: "neu" };
  const tal = asli.filter((n) => n.sumber === "talangan");
  if (tal.length) return tal.every((n) => n.diganti) ? { teks: "Talangan · sudah diganti", warna: "ok" } : { teks: "Talangan · belum diganti", warna: "warn" };
  return { teks: "Dana belanja · lunas", warna: "ok" };
}

const tanggalBerkas = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK }).format(d);
const literal = (kolom: Parameters<typeof sql>[1], cari: string) => sql`strpos(lower(${kolom}), ${cari.toLocaleLowerCase("id")}) > 0`;

async function notaDenganTalangan(conn: Conn, klinikId: string, berkasIds: string[]): Promise<NotaTalangan[]> {
  if (!berkasIds.length) return [];
  const rows = await conn.select({ n: nota, cara: talangan.digantiCara, pada: talangan.digantiPada }).from(nota)
    .leftJoin(talangan, eq(talangan.notaId, nota.id))
    .where(and(eq(nota.klinikId, klinikId), inArray(nota.berkasId, berkasIds))).orderBy(nota.createdAt, nota.id);
  return rows.map((r) => ({ ...r.n, diganti: r.cara && r.pada ? { cara: r.cara, pada: r.pada } : null }));
}

/** Daftar berkas: saringan status/jenis/tahun anggaran/cari, 8 per halaman, terbaru dulu. */
export async function daftarBerkas(conn: Conn, klinikId: string, izin: IzinPenuh, q: SaringDaftar): Promise<{ baris: RingkasBerkas[]; total: number }> {
  const cari = q.cari?.trim();
  const ta = q.periode ? await bacaTahunAnggaran(conn, klinikId, q.periode) : null;
  const syarat = [
    eq(berkasBelanja.klinikId, klinikId),
    q.status === "jalan" ? notInArray(berkasBelanja.tahap, ["selesai", "dibatalkan"]) : undefined,
    q.status === "anda" ? inArray(berkasBelanja.tahap, tahapGiliran(izin).length ? tahapGiliran(izin) : ["selesai"]) : undefined,
    q.status === "selesai" ? eq(berkasBelanja.tahap, "selesai") : undefined,
    q.jenis ? eq(berkasBelanja.jenis, q.jenis) : undefined,
    ta ? and(gte(sql`(${berkasBelanja.createdAt} at time zone ${ZONA_KLINIK})::date`, sql`${ta.mulai}::date`), lt(sql`(${berkasBelanja.createdAt} at time zone ${ZONA_KLINIK})::date`, sql`${ta.sampai}::date`)) : undefined,
    q.talanganBelumDiganti ? exists(conn.select({ x: sql`1` }).from(nota).innerJoin(talangan, eq(talangan.notaId, nota.id))
      .where(and(eq(nota.berkasId, berkasBelanja.id), sql`${talangan.digantiCara} is null`))) : undefined,
    cari ? sql`(${literal(berkasBelanja.judul, cari)} or ${literal(berkasBelanja.no, cari)}
      or exists (select 1 from ${barisBelanja} bb join ${obat} o on o.id = bb.obat_id where bb.berkas_id = ${berkasBelanja.id} and ${literal(sql`o.nama`, cari)})
      or exists (select 1 from ${nota} n where n.berkas_id = ${berkasBelanja.id} and (${literal(sql`n.no`, cari)} or ${literal(sql`n.tempat_beli`, cari)})))` : undefined,
  ].filter((x) => x !== undefined);
  const where = and(...syarat);
  const [{ total }] = await conn.select({ total: count() }).from(berkasBelanja).where(where);
  const rows = await conn.select().from(berkasBelanja).where(where).orderBy(desc(berkasBelanja.createdAt), desc(berkasBelanja.no))
    .limit(PER_HALAMAN).offset((Math.max(1, q.halaman) - 1) * PER_HALAMAN);
  const ids = rows.map((r) => r.id);
  const [barisSemua, notas, harga] = await Promise.all([
    ids.length ? conn.select().from(barisBelanja).where(and(inArray(barisBelanja.berkasId, ids), eq(barisBelanja.dihapus, false))) : Promise.resolve([] as Baris[]),
    notaDenganTalangan(conn, klinikId, ids),
    hargaTerakhirPerObat(conn, klinikId),
  ]);
  return {
    total,
    baris: rows.map((b) => {
      const notasB = notas.filter((n) => n.berkasId === b.id);
      return {
        id: b.id, no: b.no, jenis: b.jenis, judul: b.judul, tahap: b.tahap, tanggal: tanggalBerkas(b.createdAt),
        nilai: nilaiBerkas(b, barisSemua.filter((x) => x.berkasId === b.id).map((x) => ({ ...x, harga: harga.get(x.obatId) ?? 0 })), notasB),
        tagBayar: tagBayar(b, notasB), giliran: punyaGiliran(izin, b.tahap),
      };
    }),
  };
}

/** Jumlah berkas yang menunggu pemegang izin ini (subjudul halaman). */
export async function jumlahMenunggu(conn: Conn, klinikId: string, izin: IzinPenuh): Promise<number> {
  const tahap = tahapGiliran(izin);
  if (!tahap.length) return 0;
  const [{ n }] = await conn.select({ n: count() }).from(berkasBelanja).where(and(eq(berkasBelanja.klinikId, klinikId), inArray(berkasBelanja.tahap, tahap)));
  return n;
}

export type BarisDetail = Baris & { nama: string; satuan: string; harga: number };
export type RiwayatBerkas = { waktu: Date; pelaku: string; apa: string; sedia: boolean };
export type DetailBerkas = {
  berkas: Berkas; baris: BarisDetail[]; dihapusSedia: string[]; nota: (NotaTalangan & { koreksi: Nota[] })[]; riwayat: RiwayatBerkas[];
  pengaju: string | null; penyetuju: string | null; pimpinan: string | null;
  /** Bila akun pimpinan dibuat/disetel ulang oleh orang yang ikut menyetujui berkas ini (dalam jendela pengawasan): kalimat peringatan untuk Riwayat. */ peringatanAkun: string | null; nilai: { usulan: number; disetujui: number; nota: number }; tagBayar: TagBayar | null;
};

export async function detailBerkas(conn: Conn, klinikId: string, id: string): Promise<DetailBerkas | null> {
  const [berkas] = await conn.select().from(berkasBelanja).where(and(eq(berkasBelanja.id, id), eq(berkasBelanja.klinikId, klinikId)));
  if (!berkas) return null;
  const [barisRows, notas, harga, riwayat, orang] = await Promise.all([
    conn.select({ b: barisBelanja, nama: obat.nama, satuan: obat.satuanJual }).from(barisBelanja).innerJoin(obat, eq(obat.id, barisBelanja.obatId))
      .where(eq(barisBelanja.berkasId, id)).orderBy(barisBelanja.createdAt, barisBelanja.id),
    notaDenganTalangan(conn, klinikId, [id]),
    hargaTerakhirPerObat(conn, klinikId),
    conn.select({ waktu: catatanAktivitas.waktu, apa: catatanAktivitas.apa, pelaku: sql<string | null>`coalesce(${pengguna.namaPendek}, ${pengguna.nama})` })
      .from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
      .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.objekJenis, "berkas_belanja"), eq(catatanAktivitas.objekId, id)))
      .orderBy(catatanAktivitas.waktu, catatanAktivitas.id),
    conn.select({ id: pengguna.id, nama: sql<string>`coalesce(${pengguna.namaPendek}, ${pengguna.nama})` }).from(pengguna)
      .where(and(eq(pengguna.klinikId, klinikId), inArray(pengguna.id, [berkas.diajukanOleh, berkas.diputusOleh, berkas.pimpinanOleh].filter((x): x is string => !!x)))),
  ]);
  const baris = barisRows.filter((r) => !r.b.dihapus).map((r) => ({ ...r.b, nama: r.nama, satuan: r.satuan, harga: harga.get(r.b.obatId) ?? 0 }));
  const dihapusSedia = barisRows.filter((r) => r.b.dihapus && r.b.asal === "sedia").map((r) => r.nama);
  const asli = notas.filter((n) => n.sumber !== "koreksi").map((n) => ({ ...n, koreksi: notas.filter((k) => k.koreksiDariId === n.id) }));
  const nama = (uid: string | null) => orang.find((o) => o.id === uid)?.nama ?? null;
  return {
    berkas, baris, dihapusSedia, nota: asli, pengaju: nama(berkas.diajukanOleh), penyetuju: nama(berkas.diputusOleh), pimpinan: nama(berkas.pimpinanOleh), peringatanAkun: await peringatanAkunPimpinan(conn, berkas),
    riwayat: riwayat.map((r) => ({ waktu: r.waktu, apa: r.apa, pelaku: r.pelaku ?? "SEDIA ✦", sedia: r.pelaku === null })),
    nilai: { usulan: nilaiUsulan(baris), disetujui: nilaiSetuju(baris), nota: notas.reduce((s, n) => s + n.nilai, 0) },
    tagBayar: tagBayar(berkas, notas),
  };
}

const KEJADIAN_AKUN_TEKS: Record<string, string> = { [KEJADIAN_AKUN_DIBUAT]: "dibuat", [KEJADIAN_SANDI_DIATUR_ULANG]: "disetel ulang sandinya", [KEJADIAN_PERAN_DIUBAH]: "diberi perannya" };

/** "Akun pimpinan X dibuat/disetel ulang oleh Y" bila Y juga menyetujui (tahap Keuangan) atau mencatat nota berkas ini dalam HARI_PENGAWASAN_PIMPINAN sebelum persetujuan pimpinan. */
async function peringatanAkunPimpinan(conn: Conn, berkas: Berkas): Promise<string | null> {
  if (!berkas.pimpinanOleh || !berkas.pimpinanPada) return null;
  const pencatat = (await conn.select({ oleh: nota.dicatatOleh }).from(nota).where(eq(nota.berkasId, berkas.id))).map((n) => n.oleh);
  const terkait = [berkas.diputusOleh, ...pencatat].filter((x): x is string => !!x);
  if (!terkait.length) return null;
  const [c] = await conn.select({ sesudah: catatanAktivitas.sesudah, waktu: catatanAktivitas.waktu, oleh: sql<string>`coalesce(${pengguna.namaPendek}, ${pengguna.nama})` })
    .from(catatanAktivitas).innerJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, berkas.klinikId), eq(catatanAktivitas.jenis, "Hak akses"), eq(catatanAktivitas.objekJenis, "pengguna"), eq(catatanAktivitas.objekId, berkas.pimpinanOleh),
      inArray(catatanAktivitas.penggunaId, terkait), sql`${catatanAktivitas.sesudah}->>'kejadian' in (${KEJADIAN_AKUN_DIBUAT}, ${KEJADIAN_SANDI_DIATUR_ULANG}, ${KEJADIAN_PERAN_DIUBAH})`,
      gte(catatanAktivitas.waktu, new Date(berkas.pimpinanPada.getTime() - HARI_PENGAWASAN_PIMPINAN * MS_PER_HARI)), lte(catatanAktivitas.waktu, berkas.pimpinanPada)))
    .orderBy(desc(catatanAktivitas.waktu)).limit(1);
  if (!c) return null;
  const kejadian = KEJADIAN_AKUN_TEKS[(c.sesudah as { kejadian?: string } | null)?.kejadian ?? ""] ?? "diubah";
  return `Akun pimpinan ini ${kejadian} oleh ${c.oleh} pada ${c.waktu.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: ZONA_KLINIK })}, orang yang sama yang ikut menyetujui berkas ini di tahap Keuangan. Pastikan pimpinan sendiri yang memutuskan.`;
}

export type Penerima = { peran: string; nama: string | null; telepon: string | null };

/**
 * Peran (paket) yang punya giliran di tiap tahap ("Menunggu Keuangan"), dari data paket. Bila hanya satu orang aktif yang memegang
 * paket itu, namanya ikut ("Menunggu Ns. Laila") beserta teleponnya untuk pengingat WhatsApp; bila beberapa, cukup nama peran.
 */
export async function penerimaPerTahap(conn: Conn, klinikId: string): Promise<Partial<Record<Tahap, Penerima>>> {
  const [paketRows, orang] = await Promise.all([
    conn.select({ id: paket.id, nama: paket.nama, izin: paket.izin }).from(paket).where(eq(paket.klinikId, klinikId)).orderBy(paket.createdAt),
    conn.select({ paketId: pengguna.paketId, nama: sql<string>`coalesce(${pengguna.namaPendek}, ${pengguna.nama})`, telepon: pengguna.telepon })
      .from(pengguna).where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true))),
  ]);
  const hasil: Partial<Record<Tahap, Penerima>> = {};
  for (const t of Object.keys(HAK_TAHAP) as Tahap[]) {
    const p = paketRows.find((r) => punyaGiliran(izinEfektif([bersihkanIzin(r.izin)], {}), t));
    if (!p) continue;
    const pemegang = orang.filter((o) => o.paketId === p.id);
    hasil[t] = { peran: p.nama, nama: pemegang.length === 1 ? pemegang[0].nama : null, telepon: pemegang.length === 1 ? pemegang[0].telepon : null };
  }
  return hasil;
}

/** Tahun anggaran yang punya berkas, ditambah yang berjalan; terbaru dulu. `mulai` dipakai sebagai nilai saringan. */
export const tahunBerkasTersedia = async (conn: Conn, klinikId: string, sekarang: Date): Promise<{ mulai: string; nama: string }[]> => {
  const bulanBerkas = sql<string>`to_char(${berkasBelanja.createdAt} at time zone ${ZONA_KLINIK}, 'YYYY-MM-01')`;
  const rows = await conn.selectDistinct({ awalBulan: bulanBerkas }).from(berkasBelanja).where(eq(berkasBelanja.klinikId, klinikId));
  const versi = await bacaVersiPeriode(conn, klinikId);
  const semua = new Map([hariIni(sekarang), ...rows.map((r) => r.awalBulan)].map((h) => tahunAnggaranMemuat(h, versi)).map((t) => [t.mulai, { mulai: t.mulai, nama: t.nama }]));
  return [...semua.values()].sort((a, b) => b.mulai.localeCompare(a.mulai));
};

/** Pemasok untuk pilihan tempat beli (aktif saja). */
export const daftarTempatBeli = (conn: Conn, klinikId: string) =>
  conn.select({ id: pemasok.id, nama: pemasok.nama }).from(pemasok).where(and(eq(pemasok.klinikId, klinikId), eq(pemasok.aktif, true))).orderBy(pemasok.nama);
