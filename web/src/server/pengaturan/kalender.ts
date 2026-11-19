import { and, asc, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { kalenderKejadian } from "../../db/schema/ai";
import { cariBagian } from "../../lib/pengaturan";
import { catatAktivitas } from "../audit/catat";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { bolehMengubah, type SesiPengaturan } from "./simpan";

type Conn = Tx | typeof db;
const BENTUK_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const MAKS_NAMA = 120;
const tolak = (pesan: string) => new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan });
const tanggalSah = (t: string) => BENTUK_TANGGAL.test(t) && !Number.isNaN(Date.parse(t));

export const daftarKalender = (conn: Conn, klinikId: string) =>
  conn.select().from(kalenderKejadian).where(eq(kalenderKejadian.klinikId, klinikId)).orderBy(asc(kalenderKejadian.mulai), asc(kalenderKejadian.nama));

type Kegiatan = { nama: string; mulai: string; selesai: string };
function bacaKegiatan(m: Masukan): Kegiatan {
  const nama = m.teks("nama", { kosong: true }).trim();
  const mulai = m.teks("mulai", { kosong: true });
  const selesai = m.teks("selesai", { kosong: true });
  if (!nama || !tanggalSah(mulai) || !tanggalSah(selesai)) throw tolak("Isi nama, tanggal mulai, dan selesai.");
  if (nama.length > MAKS_NAMA) throw new GalatSedia("DATA_TIDAK_SAH");
  if (selesai < mulai) throw tolak("Tanggal selesai sebelum mulai.");
  return { nama, mulai, selesai };
}
const teksKegiatan = (k: Kegiatan) => `${k.nama} (${k.mulai}–${k.selesai})`;

/** Tambah, ubah, atau hapus kegiatan kalender akademik (kode "lokal"). Hanya pemilik bagian; tercatat di Catatan aktivitas. */
export async function ubahKalender(conn: typeof db, s: SesiPengaturan, aksi: string, badan: unknown): Promise<void> {
  if (aksi !== "tambah" && aksi !== "ubah" && aksi !== "hapus") throw new GalatSedia("TIDAK_DITEMUKAN");
  const bagian = cariBagian("kalender")!;
  if (!bolehMengubah(s.izin, bagian.pemilik)) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  await conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const catat = (apa: string) => catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Pengaturan", objekJenis: "pengaturan:kalender", objekId: null, apa: `${bagian.judul} · ${apa}` });
    if (aksi === "tambah") {
      const baru = bacaKegiatan(m);
      await tx.insert(kalenderKejadian).values({ klinikId: s.klinikId, ...baru, kodeJenis: "lokal", berulang: false, createdBy: s.penggunaId });
      await catat(`Tambah kegiatan: — → ${teksKegiatan(baru)}`);
      return;
    }
    const [k] = await tx.select().from(kalenderKejadian).where(and(eq(kalenderKejadian.id, m.uuid("id")), eq(kalenderKejadian.klinikId, s.klinikId))).for("update");
    if (!k) throw new GalatSedia("TIDAK_DITEMUKAN");
    if (aksi === "ubah") {
      const baru = bacaKegiatan(m);
      await tx.update(kalenderKejadian).set({ ...baru, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${kalenderKejadian.version} + 1` }).where(eq(kalenderKejadian.id, k.id));
      await catat(`Ubah kegiatan: ${teksKegiatan(k)} → ${teksKegiatan(baru)}`);
      return;
    }
    await tx.delete(kalenderKejadian).where(eq(kalenderKejadian.id, k.id));
    await catat(`Hapus kegiatan: ${teksKegiatan(k)} → —`);
  });
}
