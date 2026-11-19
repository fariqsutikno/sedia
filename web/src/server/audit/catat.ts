import type { SQL } from "drizzle-orm";
import { catatanAktivitas } from "../../db/schema/audit";
import type { Tx } from "../../db";

// docs/04-data-rules.md §7.6 + 2 additions ([ASUMSI] Q32, Q33, Q34)
export type JenisAktivitas =
  | "Penyerahan obat" | "Pembatalan" | "Koreksi" | "Hak akses" | "Tutup kasir" | "Penerimaan"
  | "Nomor dokumen" | "Harga" | "Tarif" | "Aturan penjamin" | "Persetujuan" | "Stok opname"
  | "Karantina" | "Retur" | "Diskon" | "Rekening" | "Masuk/keluar" | "Ekspor data"
  | "Pemusnahan" | "Keluar ruang periksa" | "Status batch" | "Data contoh"
  | "Belanja" | "Anggaran" | "Dana masuk" | "Talangan" | "LPJ" | "Data pasien" | "Kunjungan" | "Status UKK" | "Pengaturan" | "Katalog" | "Perlu dicek" | "Surat";

export async function catatAktivitas(tx: Tx, a: {
  klinikId: string; penggunaId: string | null; jenis: JenisAktivitas; objekJenis: string; objekId: string | null;
  apa: string; alasan?: string; sebelum?: unknown; sesudah?: unknown;
  /** true = berisi data kesehatan; peran Keuangan tidak boleh melihat barisnya. */
  isiKlinis?: boolean;
  /** Bawaan now() = awal transaksi; isi bila urutan beberapa catatan dalam satu transaksi penting (clock_timestamp()). */
  waktu?: SQL | Date;
}): Promise<void> {
  await tx.insert(catatanAktivitas).values({
    klinikId: a.klinikId, penggunaId: a.penggunaId, createdBy: a.penggunaId, jenis: a.jenis,
    objekJenis: a.objekJenis, objekId: a.objekId, apa: a.apa, alasan: a.alasan,
    sebelum: a.sebelum, sesudah: a.sesudah, isiKlinis: a.isiKlinis ?? false, waktu: a.waktu,
  });
}
