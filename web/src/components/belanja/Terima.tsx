import { db } from "../../db";
import { levelCukup } from "../../server/auth/izin";
import { wajibHalaman } from "../../server/auth/halaman";
import { infoNotaTerima } from "../../server/belanja/infoNota";
import { bacaLabelTersedia } from "../../server/layananLuar/bacaLabelObat";
import { TerimaKlien, type NotaTerima } from "./TerimaKlien";

export type { BarisTerima, NotaTerima } from "./TerimaKlien";

/** Tahap Dibelanjakan, Perawat: melengkapi nota dengan pembeli, NPWP, dan ada-tidaknya foto, lalu menyerahkan ke layar. */
export async function Terima({ berkasId, nota }: { berkasId: string; nota: NotaTerima[] }) {
  const sesi = await wajibHalaman("belanja");
  const keterangan = await infoNotaTerima(db, sesi.klinikId, berkasId);
  return <TerimaKlien berkasId={berkasId} pembeli={keterangan.pembeli} barcode={keterangan.barcode}
    bacaLabel={bacaLabelTersedia()} bolehSimpan={levelCukup(sesi.izin.stok, "kerjakan")}
    nota={nota.map((n) => ({ ...n, npwpPemasok: keterangan.nota[n.id]?.npwpPemasok ?? null, adaFoto: keterangan.nota[n.id]?.adaFoto ?? false }))} />;
}
