import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { hargaBeli } from "../../db/schema/belanja";
import { batch, obat } from "../../db/schema/obat";
import { opname, opnameBaris } from "../../db/schema/opname";
import { pengguna } from "../../db/schema/orang";
import { penandaanPola } from "../../db/schema/penandaan";
import {
  HARI_KOREKSI, HARI_PEMBANDING_HARGA, OPNAME_BERTURUT, polaHarga, polaKoreksi, polaSelisih, urutkanPola, type KunciPola, type Pola,
} from "../../lib/rumus/pola";
import { hariIni } from "../../lib/rumus/stok";
import { NAMA_HASIL } from "../../lib/aktivitas";
import { tambahHari } from "../../lib/tanggal";
import { catatAktivitas } from "../audit/catat";
import type { Pelaku } from "../belanja/dasar";
import { GalatSedia } from "../galat";

type Conn = Tx | typeof db;
const MS_PER_HARI = 86_400_000;
export const HASIL_TANDA = ["wajar", "ditindak"] as const;
export type HasilTanda = (typeof HASIL_TANDA)[number];
const DAFTAR_POLA: readonly KunciPola[] = ["selisih", "harga", "koreksi"];
export const adaPola = (v: unknown): v is KunciPola => DAFTAR_POLA.includes(v as KunciPola);

/** Semua pola yang terdeteksi sekarang, belum disaring tanda. Hanya uang, stok, dan catatan aktivitas; tanpa data pasien. */
export async function deteksiPola(conn: Conn, klinikId: string, sekarang: Date): Promise<Pola[]> {
  const hari = hariIni(sekarang);
  const terbaru = await conn.select({ id: opname.id }).from(opname)
    .where(and(eq(opname.klinikId, klinikId), eq(opname.status, "disetujui"))).orderBy(desc(opname.tanggal), desc(opname.createdAt)).limit(OPNAME_BERTURUT);
  const ids = terbaru.map((o) => o.id);
  const [selisih, harga, koreksi] = await Promise.all([
    ids.length < OPNAME_BERTURUT ? [] : conn.select({
      opnameId: opnameBaris.opnameId, obatId: obat.id, obat: obat.nama, satuan: obat.satuanJual,
      delta: sql<string>`${opnameBaris.diLemari} - ${opnameBaris.menurutCatatan}`,
    }).from(opnameBaris).innerJoin(batch, eq(batch.id, opnameBaris.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
      .where(and(eq(opnameBaris.klinikId, klinikId), inArray(opnameBaris.opnameId, ids))),
    conn.select({ id: hargaBeli.id, obatId: hargaBeli.obatId, obat: obat.nama, harga: hargaBeli.harga, mulai: hargaBeli.mulai, dibuat: hargaBeli.createdAt })
      .from(hargaBeli).innerJoin(obat, eq(obat.id, hargaBeli.obatId))
      .where(and(eq(hargaBeli.klinikId, klinikId), gte(hargaBeli.mulai, tambahHari(hari, -HARI_PEMBANDING_HARGA)))),
    conn.select({ id: catatanAktivitas.id, penggunaId: catatanAktivitas.penggunaId, nama: pengguna.namaPendek, lengkap: pengguna.nama })
      .from(catatanAktivitas).innerJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
      .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.jenis, "Koreksi"), gte(catatanAktivitas.waktu, new Date(sekarang.getTime() - HARI_KOREKSI * MS_PER_HARI))))
      .orderBy(desc(catatanAktivitas.waktu)),
  ]);
  return urutkanPola([
    ...polaSelisih(ids, selisih.map((s) => ({ ...s, delta: Number(s.delta) }))),
    ...polaHarga(hari, harga.map((h) => ({ ...h, dibuat: h.dibuat.getTime() }))),
    ...polaKoreksi(koreksi.map((k) => ({ id: k.id, penggunaId: k.penggunaId!, nama: k.nama ?? k.lengkap }))),
  ]);
}

export type PerluDicek = { belum: Pola[]; sudah: { pola: KunciPola; judul: string; obyek: string; hasil: HasilTanda }[] };

/** Pola belum ditandai, dan yang sudah ditandai (terbaru dulu). Satu kejadian ditandai sekali; kejadian baru dari pola yang sama muncul lagi. */
export async function bacaPerluDicek(conn: Conn, klinikId: string, sekarang: Date): Promise<PerluDicek> {
  const [semua, tanda] = await Promise.all([
    deteksiPola(conn, klinikId, sekarang),
    conn.select().from(penandaanPola).where(eq(penandaanPola.klinikId, klinikId)).orderBy(desc(penandaanPola.createdAt)),
  ]);
  const sudahKunci = new Set(tanda.map((t) => `${t.pola}|${t.kunci}`));
  return {
    belum: semua.filter((p) => !sudahKunci.has(`${p.pola}|${p.kunci}`)),
    sudah: tanda.map((t) => ({ pola: t.pola as KunciPola, judul: t.judul, obyek: t.obyek, hasil: t.hasil })),
  };
}

/** Pola yang ditandai harus benar-benar sedang terdeteksi; teksnya dari server, bukan dari permintaan. */
export async function tandaiPola(tx: Tx, p: Pelaku, m: { pola: KunciPola; kunci: string; hasil: HasilTanda }, sekarang: Date): Promise<void> {
  const ada = (await deteksiPola(tx, p.klinikId, sekarang)).find((x) => x.pola === m.pola && x.kunci === m.kunci);
  if (!ada) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [sudah] = await tx.select({ id: penandaanPola.id }).from(penandaanPola)
    .where(and(eq(penandaanPola.klinikId, p.klinikId), eq(penandaanPola.pola, m.pola), eq(penandaanPola.kunci, m.kunci)));
  if (sudah) throw new GalatSedia("SUDAH_DITANDAI");
  await tx.insert(penandaanPola).values({ klinikId: p.klinikId, createdBy: p.penggunaId, pola: m.pola, kunci: m.kunci, judul: ada.judul, obyek: ada.obyek, hasil: m.hasil });
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Perlu dicek", objekJenis: "pola", objekId: null,
    apa: `${ada.judul} · ${ada.obyek}`, sebelum: "Perlu dicek", sesudah: NAMA_HASIL[m.hasil],
  });
}
