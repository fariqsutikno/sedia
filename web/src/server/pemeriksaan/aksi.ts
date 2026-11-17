import type { db, Tx } from "../../db";
import { ALASAN_BATAL } from "../../lib/acuanPemeriksaan";
import { formatNomor } from "../../lib/rumus/pemeriksaan";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import * as a from "./antrean";
import { bacaNilai } from "../pengaturan/baca";
import { bacaDraf, selesaikan, simpanDraf } from "./kunjungan";

export type SesiPemeriksaan = Pelaku & { izin: IzinPenuh };
const NAMA_AKSI = ["daftar", "darurat", "wakil", "panggil", "lewati", "jeda", "batal", "selesai"] as const;
type NamaAksi = (typeof NAMA_AKSI)[number];
const TANPA_ANTREAN: readonly NamaAksi[] = ["daftar", "darurat", "wakil"];

/** Pintu tunggal aksi Pemeriksaan (POST /api/v1/pemeriksaan/[aksi]): hak "pemeriksaan: kerjakan", isi divalidasi, satu transaksi. */
export async function kerjakanAksiPemeriksaan(conn: typeof db, s: SesiPemeriksaan, nama: string, badan: unknown, sekarang: Date): Promise<{ antreanId: string; nomor: string }> {
  if (!(NAMA_AKSI as readonly string[]).includes(nama)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin.pemeriksaan, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const aksi = nama as NamaAksi;
  const m = Masukan.dari(badan ?? {});
  const p: Pelaku = { klinikId: s.klinikId, penggunaId: s.penggunaId };
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const aturan = await bacaNilai(tx, s.klinikId);
    const id = TANPA_ANTREAN.includes(aksi) ? "" : m.uuid("antrean_id");
    let hasil: a.Antrean | undefined;
    switch (aksi) {
      case "daftar": {
        hasil = await a.daftarkan(tx, p, m.uuid("pasien_id"), sekarang);
        if (m.pilihan("mode", ["antre", "sekarang"] as const) === "sekarang") hasil = await a.panggil(tx, p, hasil.id, sekarang);
        break;
      }
      case "darurat": {
        // Orang yang masih antre dipanggil dengan nomornya; selain itu nomor D baru. Tamu dibuat dulu (tanpa buku induk).
        const tamu = m.teksOpsional("tamu_nama")?.trim();
        const pasienId = tamu ? await a.buatTamu(tx, p, tamu, sekarang) : m.uuid("pasien_id");
        hasil = await a.panggil(tx, p, (await a.daftarkan(tx, p, pasienId, sekarang, { seri: a.SERI_DARURAT })).id, sekarang);
        break;
      }
      case "wakil": {
        const sakit = m.uuid("pasien_id");
        const pengambil = m.uuid("pengambil_id");
        if (sakit === pengambil) throw new GalatSedia("DATA_TIDAK_SAH");
        hasil = await a.panggil(tx, p, (await a.daftarkan(tx, p, sakit, sekarang, { seri: a.SERI_WAKIL, diambilOleh: pengambil })).id, sekarang);
        break;
      }
      case "panggil": hasil = await a.panggil(tx, p, id, sekarang); break;
      case "lewati": await a.lewati(tx, p, id); break;
      case "jeda": await simpanDraf(tx, p, id, bacaDraf(m, aturan.aturan)); await a.jeda(tx, p, id); break;
      case "batal": await a.batalkan(tx, p, id, m.pilihan("alasan", ALASAN_BATAL)); break;
      case "selesai": await selesaikan(tx, p, id, bacaDraf(m, aturan.aturan), sekarang, aturan.wakil.maks); break;
    }
    return { antreanId: hasil?.id ?? id, nomor: hasil ? formatNomor(hasil.seri, hasil.urut) : "" };
  });
}
