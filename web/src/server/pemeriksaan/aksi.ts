import type { db, Tx } from "../../db";
import { ALASAN_BATAL } from "../../lib/acuanPemeriksaan";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import * as a from "./antrean";
import { bacaDraf, selesaikan, simpanDraf } from "./kunjungan";

export type SesiPemeriksaan = Pelaku & { izin: IzinPenuh };
const NAMA_AKSI = ["daftar", "panggil", "lewati", "jeda", "batal", "selesai"] as const;
type NamaAksi = (typeof NAMA_AKSI)[number];

/** Pintu tunggal aksi Pemeriksaan (POST /api/v1/pemeriksaan/[aksi]): hak "pemeriksaan: kerjakan", isi divalidasi, satu transaksi. */
export async function kerjakanAksiPemeriksaan(conn: typeof db, s: SesiPemeriksaan, nama: string, badan: unknown, sekarang: Date): Promise<{ antreanId: string; nomor: string }> {
  if (!(NAMA_AKSI as readonly string[]).includes(nama)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.pemeriksaan, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  const p: Pelaku = { klinikId: s.klinikId, penggunaId: s.penggunaId };
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const id = nama === "daftar" ? "" : m.uuid("antrean_id");
    let hasil: a.Antrean | undefined;
    switch (nama as NamaAksi) {
      case "daftar": {
        hasil = await a.daftarkan(tx, p, m.uuid("pasien_id"), sekarang);
        if (m.pilihan("mode", ["antre", "sekarang"] as const) === "sekarang") hasil = await a.panggil(tx, p, hasil.id, sekarang);
        break;
      }
      case "panggil": hasil = await a.panggil(tx, p, id, sekarang); break;
      case "lewati": await a.lewati(tx, p, id); break;
      case "jeda": await simpanDraf(tx, p, id, bacaDraf(m)); await a.jeda(tx, p, id); break;
      case "batal": await a.batalkan(tx, p, id, m.pilihan("alasan", ALASAN_BATAL)); break;
      case "selesai": await selesaikan(tx, p, id, bacaDraf(m), sekarang); break;
    }
    return { antreanId: hasil?.id ?? id, nomor: hasil ? formatNomor(hasil.seri, hasil.urut) : "" };
  });
}
