import { and, asc, eq } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { kunjungan, pasien, wali } from "../../db/schema/pasien";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";

type Conn = Tx | typeof db;
export type Pasien = typeof pasien.$inferSelect;
export type Wali = typeof wali.$inferSelect;
export type Kunjungan = typeof kunjungan.$inferSelect;
export type PasienBaru = Omit<typeof pasien.$inferInsert, "id" | "klinikId" | "createdAt" | "createdBy" | "updatedAt" | "updatedBy" | "version">;
export type WaliBaru = Pick<typeof wali.$inferInsert, "hubungan" | "nama" | "hp" | "setujuDikabari">;

export async function cariPasienByNomor(klinikId: string, nomorIdentitas: string, conn: Conn = db): Promise<(Pasien & { wali: Wali[] }) | null> {
  const [p] = await conn.select().from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.nomorIdentitas, nomorIdentitas)));
  if (!p) return null;
  const daftarWali = await conn.select().from(wali).where(and(eq(wali.klinikId, klinikId), eq(wali.pasienId, p.id))).orderBy(asc(wali.urutan));
  return { ...p, wali: daftarWali };
}

const KODE_UNIK_DILANGGAR = "23505";
const adalahNomorKembar = (e: unknown) => {
  const d = (e as { cause?: { code?: string; constraint_name?: string } }).cause ?? (e as { code?: string; constraint_name?: string });
  return d.code === KODE_UNIK_DILANGGAR && d.constraint_name === "pasien_identitas_uniq";
};

/** Wali diurutkan sesuai larik (urutan 1..n). Validasi isian wajib ada di halaman Mahasiswi. */
export async function tambahPasien(klinikId: string, p: PasienBaru, daftarWali: WaliBaru[], olehId: string | null, tx: Tx): Promise<Pasien & { wali: Wali[] }> {
  if (await cariPasienByNomor(klinikId, p.nomorIdentitas, tx)) throw new GalatSedia("NOMOR_IDENTITAS_SUDAH_ADA");
  // Pra-cek di atas cukup untuk kasus biasa; dua pendaftaran serentak lolos pra-cek dan dihentikan unique di sini.
  const [baru] = await tx.insert(pasien).values({ ...p, klinikId, createdBy: olehId }).returning()
    .catch((e) => { throw adalahNomorKembar(e) ? new GalatSedia("NOMOR_IDENTITAS_SUDAH_ADA") : e; });
  const waliBaru = daftarWali.length
    ? await tx.insert(wali).values(daftarWali.map((w, i) => ({ ...w, klinikId, pasienId: baru.id, urutan: i + 1, createdBy: olehId }))).returning()
    : [];
  await catatAktivitas(tx, {
    klinikId, penggunaId: olehId, jenis: "Data pasien", objekJenis: "pasien", objekId: baru.id,
    apa: `Pasien ${baru.nama} (${baru.nomorIdentitas}) ditambahkan`, isiKlinis: true,
  });
  return { ...baru, wali: waliBaru };
}

/** Kunjungan baru selalu mulai berstatus berjalan; `mulai` dikirim pemanggil agar waktu bisa diuji. */
export async function mulaiKunjungan(klinikId: string, k: {
  pasienId: string; perawatId: string; mulai: Date; nomorAntrean?: string; darurat?: boolean; alasanDarurat?: string;
}, tx: Tx): Promise<Kunjungan> {
  const [ada] = await tx.select({ id: pasien.id }).from(pasien).where(and(eq(pasien.id, k.pasienId), eq(pasien.klinikId, klinikId)));
  if (!ada) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [baru] = await tx.insert(kunjungan).values({
    klinikId, pasienId: k.pasienId, perawatId: k.perawatId, mulai: k.mulai, nomorAntrean: k.nomorAntrean,
    darurat: k.darurat ?? false, alasanDarurat: k.alasanDarurat, status: "berjalan", createdBy: k.perawatId,
  }).returning();
  await catatAktivitas(tx, {
    klinikId, penggunaId: k.perawatId, jenis: "Kunjungan", objekJenis: "kunjungan", objekId: baru.id,
    apa: k.darurat ? "Kunjungan darurat dimulai" : "Kunjungan dimulai", isiKlinis: true,
  });
  return baru;
}
