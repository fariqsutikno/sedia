import { and, eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { cocokkanNama } from "../../lib/cocokNama";
import { barcodePerObat } from "../katalog/barcode";
import { bacaLabelObat, type FotoUntukBaca } from "../layananLuar/bacaLabelObat";

type Conn = Tx | typeof db;

export type HasilBacaLabel = {
  noBatch: string; ed: string | null; namaDiLabel: string;
  obatCocok: { id: string; nama: string } | null; barcode: string | null; catatan: string[];
};

/** Foto label → usulan isian Terima (batch, ED, obat). Tidak menyimpan apa pun; manusia memeriksa isiannya. */
export async function bacaLabelUntukTerima(
  conn: Conn, klinikId: string, foto: FotoUntukBaca, obatIdHarapan: string | null, baca: typeof bacaLabelObat = bacaLabelObat,
): Promise<HasilBacaLabel> {
  const label = await baca(foto);
  const [katalog, kodePerObat] = await Promise.all([
    conn.select({ id: obat.id, nama: obat.nama }).from(obat).where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true))),
    barcodePerObat(conn, klinikId),
  ]);
  const dariBarcode = label.barcode ? katalog.find((o) => kodePerObat.get(o.id)?.includes(label.barcode)) : undefined;
  const obatCocok = dariBarcode ?? (label.nama ? cocokkanNama(label.nama, katalog) : null);

  const catatan: string[] = [];
  if (!label.ed) catatan.push("ED tak terbaca, isi manual.");
  const harapan = obatIdHarapan && katalog.find((o) => o.id === obatIdHarapan);
  if (obatCocok && harapan && obatCocok.id !== harapan.id) catatan.push(`Label terbaca ${obatCocok.nama}, bukan ${harapan.nama}. Periksa kemasan.`);

  return {
    noBatch: label.noBatch, ed: label.ed, namaDiLabel: label.nama,
    obatCocok: obatCocok && { id: obatCocok.id, nama: obatCocok.nama }, barcode: label.barcode || null, catatan,
  };
}
