import { eq } from "drizzle-orm";
import type { Tx } from "../../db";
import { berkasBelanja, nota } from "../../db/schema/belanja";
import { bolehMemutuskanSebagaiPimpinan } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { nilaiEfektif, perluPersetujuanKelebihan } from "../../lib/rumus/anggaran";
import { levelCukup } from "../auth/izin";
import { izinPenggunaAktif } from "../auth/pemegang";
import { GalatSedia } from "../galat";
import { bacaBatasUang } from "./batas";
import { catatBerkas, jejakUbah, type Berkas, type Pelaku } from "./dasar";

/** Orang yang mencatat nota berkas ini; mereka ikut terlarang memutuskan kelebihan yang ditimbulkan nota itu. */
export async function pencatatNota(tx: Tx, berkasId: string): Promise<string[]> {
  return (await tx.select({ oleh: nota.dicatatOleh }).from(nota).where(eq(nota.berkasId, berkasId))).map((n) => n.oleh);
}

/** Ada pengguna aktif dengan hak pimpinan yang boleh memutuskan berkas ini (bukan orang yang terlibat, juga bukan `aktor` yang sedang bertindak). */
export async function adaPimpinanYangBisa(tx: Tx, berkas: Berkas, aktor: string): Promise<boolean> {
  const terlibat = [...await pencatatNota(tx, berkas.id), aktor];
  const sebagaiKeuangan = { createdBy: berkas.createdBy, diajukanOleh: berkas.diajukanOleh, diputusOleh: berkas.diputusOleh ?? aktor };
  return (await izinPenggunaAktif(tx, berkas.klinikId)).some((o) => levelCukup(o.izin.persetujuan_pimpinan, "setujui") && bolehMemutuskanSebagaiPimpinan(sebagaiKeuangan, o.id, terlibat));
}

/** Tahap tempat kelebihan bisa terjadi: sesudah disetujui (nota, koreksi), atau berkas talangan. */
const TAHAP_KELEBIHAN: readonly Berkas["tahap"][] = ["talangan", "disetujui", "dibelanjakan", "selesai"];

/**
 * Gerbang batas pimpinan sesudah berkas disetujui. Nilai efektif = max(nilai disetujui, total nota); bila di atas batas dan melebihi yang pernah
 * disetujui pimpinan, berkas pindah ke Menunggu pimpinan (tahap asal disimpan) dan langkah berikutnya tertahan sampai pimpinan memutuskan.
 * Dipanggil sesudah nota/koreksi dicatat, sebelum mengganti talangan, dan sebelum menutup berkas, sehingga tidak ada jalan yang melewatinya.
 * `wajibAdaPimpinan`: langkah yang belum terjadi (mengganti uang) ditolak bila tak ada pimpinan yang bisa memutuskan; nota yang sudah terjadi tetap tercatat.
 * Mengembalikan true bila berkas dialihkan (pemanggil berhenti).
 */
export async function teruskanBilaKelebihan(tx: Tx, p: Pelaku, berkasId: string, o: { wajibAdaPimpinan?: boolean } = {}): Promise<boolean> {
  const [berkas] = await tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, berkasId));
  if (!berkas || berkas.klinikId !== p.klinikId || !TAHAP_KELEBIHAN.includes(berkas.tahap)) return false;
  const batas = (await bacaBatasUang(tx, p.klinikId)).pimpinan;
  const total = (await tx.select({ nilai: nota.nilai }).from(nota).where(eq(nota.berkasId, berkas.id))).reduce((s, n) => s + n.nilai, 0);
  const efektif = nilaiEfektif(berkas.nilaiDisetujui, total);
  if (!perluPersetujuanKelebihan(efektif, batas, berkas.nilaiPimpinan)) return false;
  if (o.wajibAdaPimpinan && !(await adaPimpinanYangBisa(tx, berkas, p.penggunaId))) throw new GalatSedia("TIDAK_ADA_PIMPINAN");
  const [baru] = await tx.update(berkasBelanja).set({ tahap: "menunggu_pimpinan", tahapSebelum: berkas.tahap, nilaiMenunggu: efektif, alasanPimpinan: null, diputusOleh: berkas.diputusOleh ?? p.penggunaId, // pemicu ikut terlarang memutuskan (berkas talangan tak punya penyetuju)
    ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Nilai efektif ${rp(efektif)} di atas batas pimpinan${berkas.nilaiPimpinan ? ` dan di atas yang disetujui pimpinan (${rp(berkas.nilaiPimpinan)})` : ""}: kelebihan diteruskan ke pimpinan`,
    { sebelum: { tahap: berkas.tahap }, sesudah: { tahap: baru.tahap, nilai: efektif } });
  return true;
}
