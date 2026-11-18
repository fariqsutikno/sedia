import type { TerakhirBerobat } from "../../server/pemeriksaan/halaman";
import { ZONA_KLINIK } from "../../lib/zona";

/** Baris "Terakhir 16 Nov: Penyakit · obat" di kartu BERIKUTNYA dan kartu kunjungan. */
export function BarisTerakhir({ terakhir, namaKode }: { terakhir: TerakhirBerobat; namaKode: Readonly<Record<string, string>> }) {
  const tanggal = new Date(terakhir.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: ZONA_KLINIK });
  const kode = terakhir.kode[0];
  return (
    <div className="pm-ket">Terakhir {tanggal}: <b>{kode ? namaKode[kode] ?? kode : "—"}</b>{terakhir.obat.length ? ` · ${terakhir.obat.map((o) => `${o.nama} ${o.jumlah}`).join(", ")}` : ""}</div>
  );
}
