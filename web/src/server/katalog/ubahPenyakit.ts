import { and, eq, inArray, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { penyakit, penyakitPaket } from "../../db/schema/penyakit";
import { BENTUK_KODE as FORMAT_KODE } from "../../lib/icd";
import { bersihTeks } from "../../lib/katalog";
import { catatAktivitas } from "../audit/catat";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import type { SesiKatalog } from "./ubah";

const MAKS_NAMA = 120;
const MAKS_PEMICU = 300;
const MAKS_PAKET = 12;
const MAKS_JUMLAH = 999;
const tolak = (pesan: string) => new GalatSedia("KATALOG_TIDAK_SAH", { pesan });
const teksPaket = (p: { nama: string; jumlah: number }[]) => (p.length ? p.map((x) => `${x.nama} ${x.jumlah}`).join(", ") : "kosong");

type PaketIsian = { obatId: string; jumlah: number };

/** Paket dari isian: obat milik klinik ini, aktif, bukan obat keras (aturan "tidak pernah disarankan"), tanpa ganda, jumlah 1..batas. */
async function paketSah(tx: Tx, klinikId: string, paket: PaketIsian[]): Promise<{ obatId: string; nama: string; jumlah: number }[]> {
  if (paket.length > MAKS_PAKET || new Set(paket.map((p) => p.obatId)).size !== paket.length || paket.some((p) => p.jumlah < 1 || p.jumlah > MAKS_JUMLAH)) throw new GalatSedia("DATA_TIDAK_SAH");
  if (!paket.length) return [];
  const rows = await tx.select({ id: obat.id, nama: obat.nama, golongan: obat.golonganObat, aktif: obat.aktif }).from(obat).where(and(eq(obat.klinikId, klinikId), inArray(obat.id, paket.map((p) => p.obatId))));
  if (rows.length !== paket.length) throw new GalatSedia("DATA_TIDAK_SAH");
  if (rows.some((o) => o.golongan === "keras")) throw tolak("Obat keras tidak bisa masuk paket saran.");
  if (rows.some((o) => !o.aktif)) throw tolak("Obat yang diarsipkan tidak bisa masuk paket saran.");
  return paket.map((p) => ({ obatId: p.obatId, nama: rows.find((o) => o.id === p.obatId)!.nama, jumlah: p.jumlah }));
}

/** Tambah, ubah, arsip, pulihkan penyakit. Kode ICD-10 tidak bisa diubah sesudah dibuat (kunjungan lama menyimpan kodenya). */
export async function kerjakanPenyakit(tx: Tx, s: SesiKatalog, aksi: string, m: Masukan): Promise<{ id: string }> {
  const catat = (id: string, apa: string, sebelum?: unknown, sesudah?: unknown) =>
    catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Katalog", objekJenis: "penyakit", objekId: id, apa, sebelum, sesudah, waktu: sql`clock_timestamp()` });
  const isian = () => {
    const nama = bersihTeks(m.teks("nama"));
    const medis = bersihTeks(m.teks("medis"));
    const pemicu = bersihTeks(m.teksOpsional("pemicu") ?? "").toLowerCase();
    if (nama.length > MAKS_NAMA || medis.length > MAKS_NAMA || pemicu.length > MAKS_PEMICU) throw new GalatSedia("DATA_TIDAK_SAH");
    return { nama, medis, pemicu, paket: m.daftar("paket", (p) => ({ obatId: p.uuid("obat_id"), jumlah: p.bulat("jumlah") })) };
  };
  const simpanPaket = async (id: string, paket: { obatId: string; jumlah: number }[]) => {
    await tx.delete(penyakitPaket).where(and(eq(penyakitPaket.penyakitId, id), eq(penyakitPaket.klinikId, s.klinikId)));
    if (paket.length) await tx.insert(penyakitPaket).values(paket.map((p) => ({ klinikId: s.klinikId, penyakitId: id, obatId: p.obatId, jumlah: p.jumlah, createdBy: s.penggunaId })));
  };

  if (aksi === "tambah") {
    const kode = m.teks("kode").trim().toUpperCase();
    if (!FORMAT_KODE.test(kode)) throw tolak("Kode ICD-10 tidak sah. Contoh: J06.9 atau K30.");
    const i = isian();
    const paket = await paketSah(tx, s.klinikId, i.paket);
    const [ada] = await tx.select({ id: penyakit.id }).from(penyakit).where(and(eq(penyakit.klinikId, s.klinikId), eq(penyakit.kode, kode)));
    if (ada) throw tolak("Kode ini sudah ada di daftar penyakit.");
    const [baru] = await tx.insert(penyakit).values({ klinikId: s.klinikId, kode, nama: i.nama, medis: i.medis, pemicu: i.pemicu, createdBy: s.penggunaId }).returning({ id: penyakit.id });
    await simpanPaket(baru.id, paket);
    await catat(baru.id, `Penyakit ${i.nama} (${kode}) ditambahkan`);
    return baru;
  }

  const id = m.uuid("id");
  const [lama] = await tx.select().from(penyakit).where(and(eq(penyakit.id, id), eq(penyakit.klinikId, s.klinikId))).for("update");
  if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (aksi === "arsip" || aksi === "pulihkan") {
    const aktif = aksi === "pulihkan";
    if (lama.aktif !== aktif) {
      await tx.update(penyakit).set({ aktif, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${penyakit.version} + 1` }).where(eq(penyakit.id, id));
      await catat(id, `${lama.nama}: ${aktif ? "dipulihkan dari arsip" : "diarsipkan"}`);
    }
    return { id };
  }

  const i = isian();
  const paketBaru = await paketSah(tx, s.klinikId, i.paket);
  const paketLama = await tx.select({ obatId: penyakitPaket.obatId, nama: obat.nama, jumlah: penyakitPaket.jumlah }).from(penyakitPaket).innerJoin(obat, eq(obat.id, penyakitPaket.obatId))
    .where(and(eq(penyakitPaket.penyakitId, id), eq(penyakitPaket.klinikId, s.klinikId))).orderBy(obat.nama);
  const urut = (p: { nama: string; jumlah: number }[]) => teksPaket([...p].sort((a, b) => a.nama.localeCompare(b.nama)));
  const ubah: { label: string; lama: string; baru: string }[] = [];
  if (lama.nama !== i.nama) ubah.push({ label: "Nama", lama: lama.nama, baru: i.nama });
  if (lama.medis !== i.medis) ubah.push({ label: "Nama medis", lama: lama.medis, baru: i.medis });
  if (lama.pemicu !== i.pemicu) ubah.push({ label: "Kata keluhan", lama: lama.pemicu || "kosong", baru: i.pemicu || "kosong" });
  if (urut(paketLama) !== urut(paketBaru)) ubah.push({ label: "Paket saran obat", lama: urut(paketLama), baru: urut(paketBaru) });
  if (!ubah.length) return { id };
  await tx.update(penyakit).set({ nama: i.nama, medis: i.medis, pemicu: i.pemicu, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${penyakit.version} + 1` }).where(eq(penyakit.id, id));
  if (ubah.some((u) => u.label === "Paket saran obat")) await simpanPaket(id, paketBaru);
  await catat(id, `${lama.nama}: ${ubah.map((u) => `${u.label}: ${u.lama} → ${u.baru}`).join("; ")}`, ubah.map((u) => u.lama), ubah.map((u) => u.baru));
  return { id };
}
