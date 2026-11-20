import { eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { pengaturanUang } from "../../db/schema/belanja";
import { rp } from "../../lib/format";
import { AMBANG_PERINGATAN_BAWAAN } from "../../lib/rumus/anggaran";
import { catatAktivitas } from "../audit/catat";
import { levelCukup } from "../auth/izin";
import { izinPenggunaAktif } from "../auth/pemegang";
import { GalatSedia } from "../galat";
import { tambahVersi } from "../pengaturan/versi";
import { jejakUbah, type Pelaku } from "./dasar";

/** Batas persetujuan uang satu klinik. null = tanpa batas (talangan: tidak dibatasi; pimpinan: tidak ada). */
export type BatasUang = { talangan: number | null; pimpinan: number | null; ambangSisa: number };
/** Bagian yang tidak dikirim tetap seperti sekarang. */
export type UbahBatasUang = { talangan?: number | null; pimpinan?: number | null; ambangSisa?: number };

const BATAS_BAWAAN: BatasUang = { talangan: null, pimpinan: null, ambangSisa: AMBANG_PERINGATAN_BAWAAN };
const bulatPositif = (n: number) => Number.isInteger(n) && n > 0;
const teksBatas = (b: number | null, kosong: string) => (b === null ? kosong : rp(b));

export async function bacaBatasUang(tx: Tx | typeof db, klinikId: string): Promise<BatasUang> {
  const [r] = await tx.select().from(pengaturanUang).where(eq(pengaturanUang.klinikId, klinikId));
  return r ? { talangan: r.batasTalangan, pimpinan: r.batasPimpinan, ambangSisa: r.ambangPeringatanSisa } : BATAS_BAWAAN;
}

export const bacaBatasTalangan = async (tx: Tx | typeof db, klinikId: string): Promise<number | null> => (await bacaBatasUang(tx, klinikId)).talangan;

/** Ringkasan untuk Riwayat versi; hanya bagian yang berubah. Satu bagian talangan tetap tanpa label (bentuk lama). */
function ringkasPerubahan(lama: BatasUang, baru: BatasUang): string {
  const bagian = [
    lama.talangan !== baru.talangan && { label: "Talangan", teks: `${teksBatas(lama.talangan, "Tidak dibatasi")} → ${teksBatas(baru.talangan, "Tidak dibatasi")}` },
    lama.pimpinan !== baru.pimpinan && { label: "Persetujuan pimpinan", teks: `${teksBatas(lama.pimpinan, "Tidak ada")} → ${teksBatas(baru.pimpinan, "Tidak ada")}` },
    lama.ambangSisa !== baru.ambangSisa && { label: "Peringatan sisa", teks: `${rp(lama.ambangSisa)} → ${rp(baru.ambangSisa)}` },
  ].filter((b) => b !== false);
  return bagian.length === 1 && bagian[0].label === "Talangan" ? bagian[0].teks : bagian.map((b) => `${b.label}: ${b.teks}`).join("; ");
}

/** Ada pengguna aktif dengan hak pimpinan. Selama ada, batas pimpinan hanya boleh diubah pimpinan: yang diawasi tidak mengatur batas pengawasnya. */
export async function adaPemegangPimpinan(tx: Tx | typeof db, klinikId: string): Promise<boolean> {
  return (await izinPenggunaAktif(tx, klinikId)).some((o) => levelCukup(o.izin.persetujuan_pimpinan, "setujui"));
}

/** `sebagaiPimpinan`: pelaku memegang hak pimpinan (aksi batas_pimpinan). Keuangan mengubah batas pimpinan hanya bila belum ada pemegang hak itu, dan kejadiannya ditandai untuk Perlu dicek. */
export async function setBatasUang(tx: Tx, p: Pelaku, ubah: UbahBatasUang, sekarang: Date, o: { sebagaiPimpinan?: boolean } = {}): Promise<void> {
  const lama = await bacaBatasUang(tx, p.klinikId);
  const ubahPimpinan = ubah.pimpinan !== undefined && ubah.pimpinan !== lama.pimpinan;
  // Pimpinan yang terlarang memutuskan sebuah berkas yang sedang menunggu tidak boleh diam-diam menaikkan batas: ditandai untuk Perlu dicek.
  const terlibat = ubahPimpinan && !!o.sebagaiPimpinan && (await tx.execute(sql`select 1 from berkas_belanja b where b.klinik_id = ${p.klinikId} and b.tahap::text = 'menunggu_pimpinan'
    and (b.created_by = ${p.penggunaId} or b.diajukan_oleh = ${p.penggunaId} or b.diputus_oleh = ${p.penggunaId} or exists (select 1 from nota n where n.berkas_id = b.id and n.dicatat_oleh = ${p.penggunaId})) limit 1`)).length > 0;
  if (ubahPimpinan && !o.sebagaiPimpinan && await adaPemegangPimpinan(tx, p.klinikId)) throw new GalatSedia("BATAS_PIMPINAN_DIKUNCI");
  const baru: BatasUang = { talangan: ubah.talangan === undefined ? lama.talangan : ubah.talangan, pimpinan: ubah.pimpinan === undefined ? lama.pimpinan : ubah.pimpinan, ambangSisa: ubah.ambangSisa ?? lama.ambangSisa };
  const nominalTidakSah = [baru.talangan, baru.pimpinan].some((b) => b !== null && !bulatPositif(b));
  if (nominalTidakSah || !Number.isInteger(baru.ambangSisa) || baru.ambangSisa < 0) throw new GalatSedia("DATA_TIDAK_SAH");
  if (lama.talangan === baru.talangan && lama.pimpinan === baru.pimpinan && lama.ambangSisa === baru.ambangSisa) return;
  const nilai = { batasTalangan: baru.talangan, batasPimpinan: baru.pimpinan, ambangPeringatanSisa: baru.ambangSisa };
  await tx.insert(pengaturanUang).values({ klinikId: p.klinikId, ...nilai, createdBy: p.penggunaId })
    .onConflictDoUpdate({ target: pengaturanUang.klinikId, set: { ...nilai, ...jejakUbah(pengaturanUang, p.penggunaId) } });
  const ringkas = ringkasPerubahan(lama, baru);
  await tambahVersi(tx, p, "batas", { batas: baru.talangan, pimpinan: baru.pimpinan, ambangSisa: baru.ambangSisa }, ringkas, sekarang);
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Pengaturan", objekJenis: "pengaturan:batas", objekId: null,
    apa: `Batas persetujuan belanja · Ubah batas: ${ringkas}`, sebelum: { ...lama },
    sesudah: { ...baru, ...(ubahPimpinan && { kejadian: terlibat ? "batas_pimpinan_diubah_terlibat" : o.sebagaiPimpinan ? "batas_pimpinan_diubah_pimpinan" : "batas_pimpinan_diubah_keuangan" }) },
  });
}
