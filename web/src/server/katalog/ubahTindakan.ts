import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { tindakan } from "../../db/schema/tindakan";
import { bersihTeks } from "../../lib/katalog";
import { BOLEH_OLEH, FORMAT_ICD9, KATEGORI_TINDAKAN, MAKS_NAMA_TINDAKAN, NAMA_BOLEH_OLEH, URUTAN_AWAL } from "../../lib/tindakan";
import { catatAktivitas } from "../audit/catat";
import { levelCukup } from "../auth/izin";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import type { SesiKatalog } from "./ubah";
import { daftarTindakan, isiTindakanBawaan } from "./tindakan";

const AKSI = ["tambah", "ubah", "arsip", "pulihkan", "geser"] as const;
const ARAH = ["naik", "turun"] as const;
const tolak = (pesan: string) => new GalatSedia("KATALOG_TIDAK_SAH", { pesan });
const ya = (v: boolean) => (v ? "ya" : "tidak");
const bool = (m: Masukan, kunci: string): boolean => {
  const v = m.mentah(kunci);
  if (typeof v !== "boolean") throw new GalatSedia("DATA_TIDAK_SAH");
  return v;
};

/**
 * Tambah, ubah, arsip, pulihkan, dan geser urutan tindakan. Hanya pemegang hak stok-kerjakan; Keuangan membaca saja.
 * Nama tidak bisa diubah dan baris tidak dihapus: kunjungan lama menyimpan nama sebagai teks dan tarif berversi memakainya sebagai kunci.
 */
export async function kerjakanTindakan(conn: typeof db, s: SesiKatalog, aksi: string, badan: unknown): Promise<{ id: string }> {
  if (!(AKSI as readonly string[]).includes(aksi)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.stok, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await isiTindakanBawaan(tx, s.klinikId);
    const catat = (id: string | null, apa: string, sebelum?: unknown, sesudah?: unknown) =>
      catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Katalog", objekJenis: "tindakan", objekId: id, apa, sebelum, sesudah, waktu: sql`clock_timestamp()` });
    const isian = () => {
      const icd9 = bersihTeks(m.teksOpsional("icd9") ?? "");
      if (icd9 && !FORMAT_ICD9.test(icd9)) throw tolak("Kode ICD-9-CM tidak sah. Contoh: 86.28 atau 93.94. Boleh dikosongkan.");
      return { icd9: icd9 || null, kategori: m.pilihan("kategori", KATEGORI_TINDAKAN), bolehOleh: m.pilihan("boleh_oleh", BOLEH_OLEH), perluVital: bool(m, "perlu_vital"), tombolCepat: bool(m, "tombol_cepat") };
    };

    if (aksi === "tambah") {
      const nama = bersihTeks(m.teks("nama"));
      if (nama.length > MAKS_NAMA_TINDAKAN) throw tolak(`Nama terlalu panjang. Paling banyak ${MAKS_NAMA_TINDAKAN} huruf.`);
      const i = isian();
      const semua = await daftarTindakan(tx, s.klinikId);
      if (semua.some((t) => t.nama.toLowerCase() === nama.toLowerCase())) throw tolak("Nama ini sudah ada di daftar tindakan (termasuk yang diarsipkan).");
      const urutan = Math.max(0, ...semua.map((t) => t.urutan)) + 1;
      const [baru] = await tx.insert(tindakan).values({ klinikId: s.klinikId, nama, ...i, urutan, createdBy: s.penggunaId }).returning({ id: tindakan.id });
      await catat(baru.id, `Tindakan ${nama} ditambahkan`);
      return baru;
    }

    const id = m.uuid("id");
    const [lama] = await tx.select().from(tindakan).where(and(eq(tindakan.id, id), eq(tindakan.klinikId, s.klinikId))).for("update");
    if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
    const ubahKolom = (isi: Partial<typeof tindakan.$inferInsert>) =>
      tx.update(tindakan).set({ ...isi, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${tindakan.version} + 1` }).where(eq(tindakan.id, id));

    if (aksi === "arsip" || aksi === "pulihkan") {
      const aktif = aksi === "pulihkan";
      if (lama.aktif !== aktif) {
        await ubahKolom({ aktif });
        await catat(id, `${lama.nama}: ${aktif ? "dipulihkan dari arsip" : "diarsipkan"}`);
      }
      return { id };
    }

    if (aksi === "geser") {
      const arah = m.pilihan("arah", ARAH);
      const aktif = (await daftarTindakan(tx, s.klinikId)).filter((t) => t.aktif);
      const dari = aktif.findIndex((t) => t.id === id);
      const ke = dari + (arah === "naik" ? -1 : 1);
      const tetangga = aktif[ke];
      if (dari < 0 || !tetangga) return { id };
      const urut = aktif.map((t) => t.id);
      [urut[dari], urut[ke]] = [urut[ke], urut[dari]];
      for (const [k, tid] of urut.entries()) await tx.update(tindakan).set({ urutan: URUTAN_AWAL + k, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${tindakan.version} + 1` }).where(eq(tindakan.id, tid));
      await catat(id, `${lama.nama}: urutan ${arah === "naik" ? "dinaikkan" : "diturunkan"} (dekat ${tetangga.nama})`);
      return { id };
    }

    const i = isian();
    const ubah = [
      lama.icd9 !== i.icd9 && `Kode ICD-9-CM: ${lama.icd9 ?? "—"} → ${i.icd9 ?? "—"}`,
      lama.kategori !== i.kategori && `Kategori: ${lama.kategori} → ${i.kategori}`,
      lama.bolehOleh !== i.bolehOleh && `Boleh dikerjakan: ${NAMA_BOLEH_OLEH[lama.bolehOleh as keyof typeof NAMA_BOLEH_OLEH]} → ${NAMA_BOLEH_OLEH[i.bolehOleh]}`,
      lama.perluVital !== i.perluVital && `Perlu tanda vital: ${ya(lama.perluVital)} → ${ya(i.perluVital)}`,
      lama.tombolCepat !== i.tombolCepat && `Tombol cepat: ${ya(lama.tombolCepat)} → ${ya(i.tombolCepat)}`,
    ].filter(Boolean) as string[];
    if (!ubah.length) return { id };
    await ubahKolom(i);
    await catat(id, `${lama.nama}: ${ubah.join("; ")}`);
    return { id };
  });
}
