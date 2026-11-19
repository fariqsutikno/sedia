import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { pemasok } from "../../db/schema/pengadaan";
import { npwpSah } from "../../lib/pengaturan";
import { angkaHp, bersihTeks, GOLONGAN_OBAT, hpSah, JENIS_PEMASOK, NAMA_GOLONGAN, NAMA_JENIS } from "../../lib/katalog";
import { catatAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { kerjakanPenyakit } from "./ubahPenyakit";

export type SesiKatalog = { klinikId: string; penggunaId: string; izin: IzinPenuh };
const MAKS_NAMA = 120;
const MAKS_BULAT = 1_000_000_000;
const MAKS_LAMA_KIRIM_HARI = 60;
const tolak = (pesan: string) => new GalatSedia("KATALOG_TIDAK_SAH", { pesan });
const JENIS_NAMA = ["obat", "pemasok", "penyakit"] as const;
const AKSI = ["tambah", "ubah", "arsip", "pulihkan"] as const;

type Perubahan = { label: string; lama: string; baru: string };
const catatan = (perubahan: Perubahan[]) => perubahan.map((p) => `${p.label}: ${p.lama || "—"} → ${p.baru || "—"}`).join("; ");
const beda = (label: string, lama: unknown, baru: unknown, tampil: (v: unknown) => string = String): Perubahan[] => (lama === baru ? [] : [{ label, lama: lama == null ? "" : tampil(lama), baru: baru == null ? "" : tampil(baru) }]);

const teksOpsional = (m: Masukan, k: string): string | null => { const t = bersihTeks(m.teksOpsional(k) ?? ""); return t || null; };

/** Obat, pemasok, dan penyakit: hanya pemegang hak stok-kerjakan (Perawat) yang mengubah; Keuangan membaca saja. Tiap perubahan tercatat. */
export async function kerjakanKatalog(conn: typeof db, s: SesiKatalog, jenis: string, aksi: string, badan: unknown): Promise<{ id: string }> {
  if (!(JENIS_NAMA as readonly string[]).includes(jenis) || !(AKSI as readonly string[]).includes(aksi)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.stok, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    return jenis === "obat" ? kerjakanObat(tx, s, aksi, m) : jenis === "penyakit" ? kerjakanPenyakit(tx, s, aksi, m) : kerjakanPemasok(tx, s, aksi, m);
  });
}

async function kerjakanObat(tx: Tx, s: SesiKatalog, aksi: string, m: Masukan): Promise<{ id: string }> {
  const catat = (id: string, apa: string, sebelum?: unknown, sesudah?: unknown) =>
    catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Katalog", objekJenis: "obat", objekId: id, apa, sebelum, sesudah, waktu: sql`clock_timestamp()` });
  const isian = () => ({
    nama: bersihTeks(m.teks("nama")), zat: teksOpsional(m, "zat_aktif"), kekuatan: teksOpsional(m, "kekuatan"), bentuk: teksOpsional(m, "bentuk"),
    satuan: bersihTeks(m.teks("satuan")), golongan: m.pilihan("golongan", GOLONGAN_OBAT),
  });
  if (aksi === "tambah") {
    const i = isian();
    if (i.nama.length > MAKS_NAMA) throw new GalatSedia("DATA_TIDAK_SAH");
    const [baru] = await tx.insert(obat).values({ klinikId: s.klinikId, nama: i.nama, zatAktif: i.zat, kekuatan: i.kekuatan, bentuk: i.bentuk, satuanJual: i.satuan, golonganObat: i.golongan, createdBy: s.penggunaId }).returning({ id: obat.id });
    await catat(baru.id, `Obat ${i.nama} ditambahkan`);
    return baru;
  }
  const id = m.uuid("id");
  const [lama] = await tx.select().from(obat).where(and(eq(obat.id, id), eq(obat.klinikId, s.klinikId))).for("update");
  if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (aksi === "arsip" || aksi === "pulihkan") {
    const aktif = aksi === "pulihkan";
    if (lama.aktif !== aktif) {
      await tx.update(obat).set({ aktif, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${obat.version} + 1` }).where(eq(obat.id, id));
      await catat(id, `${lama.nama}: ${aktif ? "dipulihkan dari arsip" : "diarsipkan"}`);
    }
    return { id };
  }
  const i = isian();
  if (i.nama.length > MAKS_NAMA) throw new GalatSedia("DATA_TIDAK_SAH");
  const ubah = [
    ...beda("Nama", lama.nama, i.nama), ...beda("Zat aktif", lama.zatAktif, i.zat), ...beda("Kekuatan", lama.kekuatan, i.kekuatan), ...beda("Bentuk", lama.bentuk, i.bentuk),
    ...beda("Satuan", lama.satuanJual, i.satuan), ...beda("Golongan", lama.golonganObat, i.golongan, (v) => NAMA_GOLONGAN[v as keyof typeof NAMA_GOLONGAN]),
  ];
  if (!ubah.length) return { id };
  await tx.update(obat).set({ nama: i.nama, zatAktif: i.zat, kekuatan: i.kekuatan, bentuk: i.bentuk, satuanJual: i.satuan, golonganObat: i.golongan, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${obat.version} + 1` }).where(eq(obat.id, id));
  await catat(id, `${lama.nama}: ${catatan(ubah)}`, ubah.map((p) => p.lama), ubah.map((p) => p.baru));
  return { id };
}

async function kerjakanPemasok(tx: Tx, s: SesiKatalog, aksi: string, m: Masukan): Promise<{ id: string }> {
  const catat = (id: string, apa: string) => catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Katalog", objekJenis: "pemasok", objekId: id, apa, waktu: sql`clock_timestamp()` });
  const isian = () => {
    const hp = angkaHp(m.teksOpsional("telepon") ?? "");
    if (!hpSah(hp)) throw tolak("No. HP harus diawali 08, 10–13 angka.");
    const minOrder = m.bulatOpsional("min_order") ?? null;
    const lama = m.bulatOpsional("lama_kirim") ?? null;
    if ((minOrder ?? 0) > MAKS_BULAT || (lama ?? 0) > MAKS_LAMA_KIRIM_HARI) throw new GalatSedia("DATA_TIDAK_SAH");
    const npwp = (m.teksOpsional("npwp") ?? "").replace(/\D/g, "") || null;
    if (npwp && !npwpSah(npwp)) throw tolak("NPWP harus 15 atau 16 angka.");
    return { nama: bersihTeks(m.teks("nama")), jenis: m.pilihan("jenis", JENIS_PEMASOK), hp: hp || null, alamat: teksOpsional(m, "alamat"), minOrder, lama, npwp };
  };
  if (aksi === "tambah") {
    const i = isian();
    if (i.nama.length > MAKS_NAMA) throw new GalatSedia("DATA_TIDAK_SAH");
    const [baru] = await tx.insert(pemasok).values({ klinikId: s.klinikId, nama: i.nama, jenis: i.jenis, teleponWa: i.hp, alamat: i.alamat, minOrder: i.minOrder, lamaKirimHari: i.lama, npwp: i.npwp, createdBy: s.penggunaId }).returning({ id: pemasok.id });
    await catat(baru.id, `Tempat beli ${i.nama} ditambahkan`);
    return baru;
  }
  const id = m.uuid("id");
  const [lama] = await tx.select().from(pemasok).where(and(eq(pemasok.id, id), eq(pemasok.klinikId, s.klinikId))).for("update");
  if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (aksi === "arsip" || aksi === "pulihkan") {
    const aktif = aksi === "pulihkan";
    if (lama.aktif !== aktif) {
      await tx.update(pemasok).set({ aktif, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pemasok.version} + 1` }).where(eq(pemasok.id, id));
      await catat(id, `${lama.nama}: ${aktif ? "dipulihkan dari arsip" : "diarsipkan"}`);
    }
    return { id };
  }
  const i = isian();
  if (i.nama.length > MAKS_NAMA) throw new GalatSedia("DATA_TIDAK_SAH");
  const ubah = [
    ...beda("Nama", lama.nama, i.nama), ...beda("Jenis", lama.jenis, i.jenis, (v) => NAMA_JENIS[v as keyof typeof NAMA_JENIS]), ...beda("No. HP", lama.teleponWa, i.hp),
    ...beda("Alamat", lama.alamat, i.alamat), ...beda("Minimal belanja", lama.minOrder, i.minOrder), ...beda("Lama kirim", lama.lamaKirimHari, i.lama), ...beda("NPWP", lama.npwp, i.npwp),
  ];
  if (!ubah.length) return { id };
  await tx.update(pemasok).set({ nama: i.nama, jenis: i.jenis, teleponWa: i.hp, alamat: i.alamat, minOrder: i.minOrder, lamaKirimHari: i.lama, npwp: i.npwp, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pemasok.version} + 1` }).where(eq(pemasok.id, id));
  await catat(id, `${lama.nama}: ${catatan(ubah)}`);
  return { id };
}
