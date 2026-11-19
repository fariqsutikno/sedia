import { and, eq } from "drizzle-orm";
import type { Tx } from "../index";
import { paket, pengguna } from "../schema/orang";
import { tahunAnggaranMemuat } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { catatDanaMasuk, tetapkanAnggaran } from "../../server/uang/anggaran";

const ANGGARAN_CONTOH_TAHUNAN = 15_000_000; // belanja.md §8.1 (ANGGARAN_TAHUN contoh)
/** Pencairan dari pusat (anggaran.md §3.8); hanya yang tanggalnya sudah lewat ikut. */
const PENCAIRAN_CONTOH = [
  { bulanHari: "01-12", keterangan: "Pencairan pertama", jumlah: 5_000_000 },
  { bulanHari: "04-06", keterangan: "Pencairan kedua", jumlah: 4_000_000 },
  { bulanHari: "07-14", keterangan: "Pencairan ketiga", jumlah: 3_000_000 },
];

/** Penetapan awal anggaran tahun ini oleh Keuangan, supaya sisa anggaran di Belanja punya angka. */
export async function seedAnggaran(tx: Tx, klinikId: string, sekarang: Date): Promise<void> {
  const [keuangan] = await tx.select({ id: pengguna.id }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId))
    .where(and(eq(pengguna.klinikId, klinikId), eq(paket.kunci, "keuangan")));
  if (!keuangan) return;
  const hari = hariIni(sekarang);
  const periode = tahunAnggaranMemuat(hari); // data awal selalu bulan mulai Januari
  const tahun = periode.tahun;
  await tetapkanAnggaran(klinikId, { periode, nilai: ANGGARAN_CONTOH_TAHUNAN, pembagian: "pola", tanggal: hari, olehId: keuangan.id }, tx);
  for (const c of PENCAIRAN_CONTOH) {
    const tanggal = `${tahun}-${c.bulanHari}`;
    if (tanggal <= hari) await catatDanaMasuk(klinikId, { tanggal, keterangan: c.keterangan, jumlah: c.jumlah, olehId: keuangan.id }, tx);
  }
}
