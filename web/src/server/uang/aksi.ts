import type { db, Tx } from "../../db";
import { bulanDalam, bulanSelesai, urutBulan } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { wajibPin } from "../auth/pin";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { bacaTahunAnggaran } from "../pengaturan/periode";
import { anggaranBerlaku, catatDanaMasuk, tandaiLpjDiserahkan, tetapkanAnggaran } from "./anggaran";

export type SesiUang = { klinikId: string; penggunaId: string; izin: IzinPenuh };
type Pelaku = Pick<SesiUang, "klinikId" | "penggunaId">;

const NAMA_AKSI = ["atur", "cair", "lpj"] as const;
type NamaAksi = (typeof NAMA_AKSI)[number];
/** Menetapkan atau merevisi anggaran mengubah batas semua belanja: dialog + PIN (04-fitur-tambahan.md §2). */
const PERLU_PIN: readonly NamaAksi[] = ["atur"];
const BENTUK_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const tolak = (pesan: string) => new GalatSedia("UANG_TIDAK_SAH", { pesan });
const tanggalSah = (t: string): boolean => BENTUK_TANGGAL.test(t) && !Number.isNaN(Date.parse(t));

async function aturAnggaran(tx: Tx, p: Pelaku, m: Masukan, sekarang: Date): Promise<void> {
  const nilai = m.bulat("nilai");
  const pembagian = m.pilihan("pembagian", ["pola", "rata"] as const);
  const alasan = m.teks("alasan", { kosong: true }).trim();
  if (nilai <= 0) throw tolak("Isi total lebih dari 0.");
  const hari = hariIni(sekarang);
  const periode = await bacaTahunAnggaran(tx, p.klinikId, hari);
  const lama = await anggaranBerlaku(p.klinikId, periode.mulai, tx);
  if (lama && lama.nilai === nilai && lama.pembagian === pembagian) return; // tidak ada yang berubah: bukan revisi
  if (lama && !alasan) throw tolak("Tulis alasan revisi dulu.");
  await tetapkanAnggaran(p.klinikId, { periode, nilai, pembagian, tanggal: hari, olehId: p.penggunaId, alasan }, tx);
}

async function catatPencairan(tx: Tx, p: Pelaku, m: Masukan): Promise<void> {
  const jumlah = m.bulat("jumlah");
  const tanggal = m.teks("tanggal", { kosong: true });
  const keterangan = m.teks("keterangan", { kosong: true }).trim();
  if (jumlah <= 0) throw tolak("Isi jumlah lebih dari 0.");
  if (!tanggalSah(tanggal) || !keterangan) throw tolak("Isi tanggal dan keterangan.");
  await catatDanaMasuk(p.klinikId, { tanggal, keterangan, jumlah, olehId: p.penggunaId }, tx);
}

async function serahkanLpj(tx: Tx, p: Pelaku, m: Masukan, sekarang: Date): Promise<void> {
  const bulan = m.bulat("bulan");
  const tanggal = m.teks("tanggal", { kosong: true });
  const kepada = m.teks("kepada", { kosong: true }).trim();
  const hari = hariIni(sekarang);
  const periode = await bacaTahunAnggaran(tx, p.klinikId, hari);
  const bulanLpj = bulanDalam(periode, bulan);
  if (!bulanLpj || !bulanSelesai(periode, urutBulan(periode, hari)).includes(bulan)) throw tolak("LPJ hanya untuk bulan yang sudah selesai.");
  if (!tanggalSah(tanggal) || !kepada) throw tolak("Isi tanggal dan penerima.");
  await tandaiLpjDiserahkan(p.klinikId, { tahun: bulanLpj.tahun, bulan, tanggal, kepada, olehId: p.penggunaId }, tx);
}

/**
 * Pintu tunggal aksi Anggaran & kas (route POST /api/v1/anggaran/[aksi]): hanya Keuangan,
 * isi divalidasi, PIN bila perlu (di koneksi yang langsung commit agar hitungan salah tersimpan), lalu satu transaksi.
 */
export async function kerjakanAksiUang(conn: typeof db, s: SesiUang, nama: string, badan: unknown, sekarang: Date): Promise<void> {
  if (!(NAMA_AKSI as readonly string[]).includes(nama)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.persetujuan_pesanan, "setujui")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const aksi = nama as NamaAksi;
  const m = Masukan.dari(badan ?? {});
  if (PERLU_PIN.includes(aksi)) await wajibPin(conn, s.klinikId, s.penggunaId, m.mentah("pin"), sekarang);
  await conn.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    if (aksi === "atur") await aturAnggaran(t, s, m, sekarang);
    else if (aksi === "cair") await catatPencairan(t, s, m);
    else await serahkanLpj(t, s, m, sekarang);
  });
}

