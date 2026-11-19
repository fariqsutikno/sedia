import { and, eq, inArray } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { barisBelanja, berkasBelanja } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { pemasok } from "../../db/schema/pengadaan";
import { cocokkanNama, KATA_BADAN_USAHA } from "../../lib/cocokNama";
import { GalatSedia } from "../galat";
import { bacaNota as bacaNotaDenganModel, type NotaDibaca } from "../layananLuar/bacaNota";
import { hargaTerakhirPerObat } from "./harga";
import { bacaFotoNota, simpanHasilBaca } from "./fotoNota";

type Conn = Tx | typeof db;
const PERSEN = 100;

export type BarisDibaca = { barisId: string; obatId: string; namaDiNota: string; jumlah: number; harga: number };
export type HasilBacaFoto = {
  tempat: { pemasokId?: string; nama: string } | null;
  baris: BarisDibaca[];
  /** Nama di nota yang tidak ditemukan di katalog, atau obatnya bukan bagian pengajuan ini. */
  tidakCocok: string[];
  catatanHarga: string | null;
};

const BAWAH_PERSEN_CATAT = 1;

/**
 * Foto yang sudah diunggah → isian Catat nota: tempat, baris pengajuan yang cocok, jumlah, harga.
 * Hasil mentah disimpan di samping foto (ikut ke nota saat disimpan). Hasil hanya usulan; manusia memeriksa.
 */
export async function bacaFotoUntukNota(
  conn: Conn, klinikId: string, berkasId: string, kunciFoto: string, baca: typeof bacaNotaDenganModel = bacaNotaDenganModel,
): Promise<HasilBacaFoto> {
  const foto = await bacaFotoNota(klinikId, kunciFoto);
  if (!foto) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [berkas] = await conn.select({ id: berkasBelanja.id }).from(berkasBelanja).where(and(eq(berkasBelanja.id, berkasId), eq(berkasBelanja.klinikId, klinikId)));
  if (!berkas) throw new GalatSedia("TIDAK_DITEMUKAN");

  const [terbuka, katalog, tempatAda, harga] = await Promise.all([
    conn.select({ barisId: barisBelanja.id, obatId: barisBelanja.obatId }).from(barisBelanja)
      .where(and(eq(barisBelanja.berkasId, berkas.id), eq(barisBelanja.dihapus, false), inArray(barisBelanja.status, ["belum", "dipesan"]))),
    conn.select({ id: obat.id, nama: obat.nama }).from(obat).where(eq(obat.klinikId, klinikId)),
    conn.select({ id: pemasok.id, nama: pemasok.nama }).from(pemasok).where(and(eq(pemasok.klinikId, klinikId), eq(pemasok.aktif, true))),
    hargaTerakhirPerObat(conn, klinikId),
  ]);
  const namaDiPengajuan = katalog.filter((o) => terbuka.some((b) => b.obatId === o.id)).map((o) => o.nama);
  const mentah: NotaDibaca = await baca(foto, namaDiPengajuan);
  await simpanHasilBaca(kunciFoto, mentah);

  const tidakCocok: string[] = [];
  const baris: BarisDibaca[] = [];
  for (const b of mentah.baris) {
    const cocok = cocokkanNama(b.nama, katalog);
    const sasaran = cocok && terbuka.find((t) => t.obatId === cocok.id);
    if (!sasaran || baris.some((x) => x.barisId === sasaran.barisId)) { tidakCocok.push(b.nama); continue; }
    baris.push({ barisId: sasaran.barisId, obatId: sasaran.obatId, namaDiNota: b.nama, jumlah: b.jumlah, harga: b.harga });
  }

  const tempatCocok = tempatAda.length && mentah.tempat ? cocokkanNama(mentah.tempat, tempatAda, KATA_BADAN_USAHA) : null;
  const tempat = tempatCocok ? { pemasokId: tempatCocok.id, nama: tempatCocok.nama } : mentah.tempat ? { nama: mentah.tempat } : null;

  const naik = baris.flatMap((b) => {
    const lama = harga.get(b.obatId) ?? 0;
    const persen = lama > 0 && b.harga > 0 ? Math.round(((b.harga - lama) / lama) * PERSEN) : 0;
    return Math.abs(persen) >= BAWAH_PERSEN_CATAT ? [{ nama: katalog.find((o) => o.id === b.obatId)!.nama, persen }] : [];
  }).sort((a, b) => Math.abs(b.persen) - Math.abs(a.persen))[0];
  const catatanHarga = naik ? `Harga ${naik.nama} ${naik.persen > 0 ? "naik" : "turun"} ${Math.abs(naik.persen)}% dari nota terakhir.` : null;
  return { tempat, baris, tidakCocok, catatanHarga };
}
