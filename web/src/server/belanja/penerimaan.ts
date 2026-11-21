import { and, eq, like } from "drizzle-orm";
import type { Tx } from "../../db";
import { barisBelanja, berkasBelanja, nota } from "../../db/schema/belanja";
import { batch, obat } from "../../db/schema/obat";
import { bacaEd, MAKS_NO_BATCH, perluPemisahanTugas, yymmDari } from "../../lib/aturanBelanja";
import { hariIni } from "../../lib/rumus/stok";
import { GalatSedia } from "../galat";
import { catatMutasi } from "../stok/mutasi";
import { teruskanBilaKelebihan } from "./kelebihan";
import { barisBerkas, catatBerkas, jejakUbah, kunciBerkas, penggunaAktif, type Pelaku } from "./dasar";

const HURUF = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const PANJANG_KODE_OBAT = 3;

/**
 * Batch dari barang yang diterima. Tanpa `noBatch`: batch baru, nomor = 3 huruf nama obat + yymm + huruf urut (A, B, ...).
 * Dengan `noBatch` (dari kemasan): bila obat+nomor itu sudah ada dan ED-nya sama, stok masuk ke batch itu; ED beda ditolak.
 * Stok bertambah lewat satu fungsi stok.
 */
export async function masukkanStok(tx: Tx, p: Pelaku, m: {
  obatId: string; jumlah: number; ed: string; hargaBeli: number; notaId: string; sekarang: Date; noBatch?: string;
}): Promise<void> {
  const mutasi = (batchId: string) => catatMutasi(tx, { klinikId: p.klinikId, batchId, jenis: "masuk", jumlah: m.jumlah, dokumenJenis: "nota", dokumenId: m.notaId, olehId: p.penggunaId });
  if (m.noBatch) {
    const [ada] = await tx.select({ id: batch.id, ed: batch.ed }).from(batch)
      .where(and(eq(batch.klinikId, p.klinikId), eq(batch.obatId, m.obatId), eq(batch.noBatch, m.noBatch)));
    if (ada) {
      if (ada.ed !== m.ed) throw new GalatSedia("OPNAME_TIDAK_SAH", { pesan: `No. batch ${m.noBatch} sudah ada dengan ED lain. Periksa kemasan.` });
      // ponytail: harga beli batch lama dipertahankan; harga rata-rata tertimbang bila selisih harga antar nota jadi masalah.
      await mutasi(ada.id);
      return;
    }
  }
  const [o] = await tx.select({ nama: obat.nama }).from(obat).where(and(eq(obat.id, m.obatId), eq(obat.klinikId, p.klinikId)));
  const awalan = o.nama.replace(/[^A-Za-z]/g, "").slice(0, PANJANG_KODE_OBAT).toUpperCase() + yymmDari(hariIni(m.sekarang));
  const sudah = await tx.select({ no: batch.noBatch }).from(batch)
    .where(and(eq(batch.klinikId, p.klinikId), eq(batch.obatId, m.obatId), like(batch.noBatch, `${awalan}%`)));
  const [b] = await tx.insert(batch).values({
    klinikId: p.klinikId, obatId: m.obatId, noBatch: m.noBatch ?? awalan + (HURUF[sudah.length] ?? String(sudah.length)), ed: m.ed, hargaBeli: m.hargaBeli, createdBy: p.penggunaId,
  }).returning({ id: batch.id });
  await mutasi(b.id);
}

export type IsianTerima = { barisId: string; jumlah: number; ed: string; noBatch?: string };

/**
 * Perawat mencocokkan barang dengan satu nota: jumlah diterima dan ED, lalu stok bertambah per baris sebagai batch baru.
 * Pemisahan tugas (§1.4): yang mencatat nota tidak menerima barangnya bila ada >= 2 pengguna aktif.
 */
export async function terimaNota(tx: Tx, p: Pelaku, berkasId: string, notaId: string, isian: IsianTerima[], sekarang: Date): Promise<void> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["dibelanjakan"]);
  const [n] = await tx.select().from(nota).where(and(eq(nota.id, notaId), eq(nota.berkasId, berkas.id), eq(nota.klinikId, p.klinikId)));
  if (!n || n.sumber === "koreksi") throw new GalatSedia("TIDAK_DITEMUKAN");
  if (n.diterimaPada) throw new GalatSedia("SUDAH_DITANDAI");
  const sendiri = n.dicatatOleh === p.penggunaId;
  if (sendiri && perluPemisahanTugas(await penggunaAktif(tx, p.klinikId))) throw new GalatSedia("TERIMA_SENDIRI");

  const baris = (await barisBerkas(tx, berkas.id)).filter((b) => b.notaId === n.id);
  if (baris.length !== isian.length || !baris.every((b) => isian.some((i) => i.barisId === b.id))) throw new GalatSedia("DATA_TIDAK_SAH");
  const cek = baris.map((b) => {
    const i = isian.find((x) => x.barisId === b.id)!;
    if (!Number.isInteger(i.jumlah) || i.jumlah < 0 || i.jumlah > b.qtyBeli!) throw new GalatSedia("JUMLAH_TIDAK_SAH");
    const ed = i.jumlah > 0 ? bacaEd(i.ed, sekarang) : null;
    if (i.jumlah > 0 && !ed) throw new GalatSedia("ED_TIDAK_SAH");
    const noBatch = i.noBatch?.trim() || undefined;
    if (noBatch && noBatch.length > MAKS_NO_BATCH) throw new GalatSedia("DATA_TIDAK_SAH");
    return { b, jumlah: i.jumlah, ed, noBatch };
  });

  for (const c of cek) {
    if (c.jumlah > 0) await masukkanStok(tx, p, { obatId: c.b.obatId, jumlah: c.jumlah, ed: c.ed!, hargaBeli: c.b.hargaBeli!, notaId: n.id, sekarang, noBatch: c.noBatch });
    await tx.update(barisBelanja).set({ qtyDiterima: c.jumlah, ed: c.ed, ...jejakUbah(barisBelanja, p.penggunaId) }).where(eq(barisBelanja.id, c.b.id));
  }
  await tx.update(nota).set({ diterimaOleh: p.penggunaId, diterimaPada: sekarang, diterimaSendiri: sendiri, ...jejakUbah(nota, p.penggunaId) }).where(eq(nota.id, n.id));
  await catatBerkas(tx, berkas, p.penggunaId, `Menerima barang ${n.no}; stok bertambah${sendiri ? " · diterima sendiri" : ""}`, { sesudah: { diterima_sendiri: sendiri } });

  await tutupBilaTuntas(tx, p, berkas.id);
}

/**
 * Berkas Dibelanjakan yang semua nota-nya sudah diterima ditutup (Selesai), kecuali kelebihan nilainya belum disetujui pimpinan (gerbang mengalihkannya).
 * Dipanggil sesudah menerima barang, sesudah pimpinan memutuskan, dan sesudah koreksi, supaya berkas tidak tertahan di Dibelanjakan.
 */
export async function tutupBilaTuntas(tx: Tx, p: Pelaku, berkasId: string): Promise<void> {
  const [b] = await tx.select().from(berkasBelanja).where(and(eq(berkasBelanja.id, berkasId), eq(berkasBelanja.klinikId, p.klinikId)));
  if (!b || b.tahap !== "dibelanjakan") return;
  const semuaNota = await tx.select({ pada: nota.diterimaPada, sumber: nota.sumber }).from(nota).where(eq(nota.berkasId, b.id));
  if (!semuaNota.length || !semuaNota.every((x) => x.sumber === "koreksi" || x.pada)) return;
  if (await teruskanBilaKelebihan(tx, p, b.id)) return;
  await tx.update(berkasBelanja).set({ tahap: "selesai", ...jejakUbah(berkasBelanja, p.penggunaId) }).where(eq(berkasBelanja.id, b.id));
}
