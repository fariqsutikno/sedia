import { eq } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { berkasBelanja } from "../../db/schema/belanja";
import { adaAksi, tingkatAksi, type NamaAksi } from "../../lib/aturanBelanja";
import { levelCukup, type IzinPenuh, type KunciIzin, type Level } from "../auth/izin";
import { wajibPin } from "../auth/pin";
import { GalatSedia } from "../galat";
import { setBatasUang } from "./batas";
import * as berkas from "./berkas";
import type { Pelaku } from "./dasar";
import { Masukan } from "./masukan";
import * as nota from "./nota";
import { terimaNota } from "./penerimaan";

export type SesiAksi = Pelaku & { izin: IzinPenuh };
type Hasil = { id: string; sudahAda?: boolean };
type Definisi = {
  hak: [KunciIzin, Level];
  baca: (m: Masukan) => unknown;
  nilai?: (isi: never) => number;
  jalankan: (tx: Tx, p: Pelaku, id: string, isi: never, sekarang: Date) => Promise<Hasil>;
};
const aksi = <T>(d: {
  hak: [KunciIzin, Level]; baca: (m: Masukan) => T; nilai?: (isi: T) => number;
  jalankan: (tx: Tx, p: Pelaku, id: string, isi: T, sekarang: Date) => Promise<Hasil>;
}): Definisi => d as unknown as Definisi;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Aksi yang membuat berkas atau mengubah pengaturan: tidak menunjuk berkas yang ada (id "baru"). */
const BARU: readonly NamaAksi[] = ["rutin", "mendesak", "minta_mendesak", "talangan", "batas", "batas_pimpinan"];
const PERAWAT: [KunciIzin, Level] = ["pesanan", "kerjakan"];
const KEUANGAN_KERJA: [KunciIzin, Level] = ["persetujuan_pesanan", "kerjakan"];
const KEUANGAN_SETUJU: [KunciIzin, Level] = ["persetujuan_pesanan", "setujui"];
const PIMPINAN: [KunciIzin, Level] = ["persetujuan_pimpinan", "setujui"];
const jumlahNilai = (baris: { jumlah: number; harga: number }[]) => baris.reduce((s, b) => s + b.jumlah * b.harga, 0);
/** Batas uang yang boleh dikosongkan: tidak dikirim = tetap, null = tanpa batas. */
const batasOpsional = (m: Masukan, kunci: string): number | null | undefined => (m.mentah(kunci) === undefined ? undefined : m.mentah(kunci) === null ? null : m.bulat(kunci));
const berkasIni = (id: string): Hasil => ({ id });

const barisPutusan = (m: Masukan) => ({ barisId: m.uuid("baris_id"), putusan: m.pilihan("putusan", ["setuju", "kurang", "tunda"] as const), qty: m.bulatOpsional("qty"), alasan: m.teksOpsional("alasan") });
const barisNota = (m: Masukan) => ({ barisId: m.uuid("baris_id"), jumlah: m.bulat("jumlah"), harga: m.bulat("harga") });

/** Semua aksi Belanja. Tiap aksi: hak diperiksa di sini, isi divalidasi, PIN untuk tingkat 2, lalu satu transaksi. */
const DEFINISI: Record<NamaAksi, Definisi> = {
  rutin: aksi({ hak: PERAWAT, baca: () => null, jalankan: async (tx, p, _id, _i, sekarang) => { const r = await berkas.buatRutin(tx, p, sekarang); return { id: r.berkas.id, sudahAda: r.sudahAda }; } }),
  mendesak: aksi({ hak: PERAWAT, baca: () => null, jalankan: async (tx, p, _id, _i, sekarang) => ({ id: (await berkas.susunDariSaran(tx, p, null, "mendesak", sekarang)).id }) }),
  saran: aksi({ hak: PERAWAT, baca: (m) => ({ hari: m.bulatOpsional("hari") }), jalankan: async (tx, p, id, i, sekarang) => {
    const [b] = await tx.select({ jenis: berkasBelanja.jenis }).from(berkasBelanja).where(eq(berkasBelanja.id, id));
    if (!b || b.jenis === "talangan") throw new GalatSedia("TIDAK_DITEMUKAN");
    return { id: (await berkas.susunDariSaran(tx, p, id, b.jenis, sekarang, i.hari)).id };
  } }),
  tambah: aksi({ hak: PERAWAT, baca: (m) => ({ obatId: m.uuid("obat_id"), qty: m.bulat("qty"), alasan: m.teksOpsional("alasan") }),
    jalankan: async (tx, p, id, i) => { await berkas.tambahBaris(tx, p, id, i); return berkasIni(id); } }),
  ubah: aksi({ hak: PERAWAT, baca: (m) => ({ barisId: m.uuid("baris_id"), qty: m.bulat("qty") }),
    jalankan: async (tx, p, id, i) => { await berkas.ubahJumlah(tx, p, id, i.barisId, i.qty); return berkasIni(id); } }),
  hapus: aksi({ hak: PERAWAT, baca: (m) => ({ barisId: m.uuid("baris_id") }),
    jalankan: async (tx, p, id, i) => { await berkas.hapusBaris(tx, p, id, i.barisId); return berkasIni(id); } }),
  reset: aksi({ hak: PERAWAT, baca: () => null, jalankan: async (tx, p, id) => { await berkas.resetKeSaran(tx, p, id); return berkasIni(id); } }),
  ajukan: aksi({ hak: PERAWAT, baca: () => null, jalankan: async (tx, p, id, _i, sekarang) => ({ id: (await berkas.ajukan(tx, p, id, sekarang)).id }) }),
  batalkan: aksi({ hak: PERAWAT, baca: (m) => ({ alasan: m.teksOpsional("alasan") }), jalankan: async (tx, p, id, i) => ({ id: (await berkas.batalkan(tx, p, id, i.alasan)).id }) }),
  minta_mendesak: aksi({ hak: PERAWAT, baca: (m) => ({ alasan: m.teks("alasan", { kosong: true }), baris: m.daftar("baris", (b) => ({ obatId: b.uuid("obat_id"), qty: b.bulat("qty") })) }),
    jalankan: async (tx, p, _id, i, sekarang) => ({ id: (await berkas.mintaMendesak(tx, p, i, sekarang)).id }) }),
  talangan: aksi({ hak: PERAWAT,
    baca: (m) => ({
      tempatBeli: m.teks("tempat_beli"), pemasokId: m.uuidOpsional("pemasok_id"), alasan: m.teks("alasan", { kosong: true }),
      baris: m.daftar("baris", (b) => ({ obatId: b.uuid("obat_id"), jumlah: b.bulat("jumlah"), harga: b.bulat("harga"), ed: b.teks("ed") })),
    }),
    nilai: (i) => jumlahNilai(i.baris),
    jalankan: async (tx, p, _id, i, sekarang) => ({ id: (await nota.buatTalangan(tx, p, { ...i, sekarang })).berkas.id }) }),
  terima: aksi({ hak: ["terima", "kerjakan"],
    baca: (m) => ({ notaId: m.uuid("nota_id"), isian: m.daftar("baris", (b) => ({ barisId: b.uuid("baris_id"), jumlah: b.bulat("jumlah"), ed: b.teks("ed", { kosong: true }), noBatch: b.teksOpsional("no_batch") })) }),
    jalankan: async (tx, p, id, i, sekarang) => { await terimaNota(tx, p, id, i.notaId, i.isian, sekarang); return berkasIni(id); } }),
  kembalikan: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ alasan: m.teks("alasan") }),
    jalankan: async (tx, p, id, i) => ({ id: (await berkas.kembalikan(tx, p, id, i.alasan)).id }) }),
  setujui: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ putusan: m.daftar("putusan", barisPutusan) }),
    jalankan: async (tx, p, id, i, sekarang) => ({ id: (await berkas.setujui(tx, p, id, i.putusan, sekarang)).id }) }),
  setujui_pimpinan: aksi({ hak: PIMPINAN, baca: () => null,
    jalankan: async (tx, p, id, _i, sekarang) => ({ id: (await berkas.pimpinanSetujui(tx, p, id, sekarang)).id }) }),
  kembalikan_pimpinan: aksi({ hak: PIMPINAN, baca: (m) => ({ alasan: m.teks("alasan") }),
    jalankan: async (tx, p, id, i) => ({ id: (await berkas.pimpinanKembalikan(tx, p, id, i.alasan)).id }) }),
  tarik: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ alasan: m.teks("alasan") }),
    jalankan: async (tx, p, id, i) => ({ id: (await berkas.tarikDariPimpinan(tx, p, id, i.alasan)).id }) }),
  pesan: aksi({ hak: KEUANGAN_KERJA, baca: (m) => ({ barisId: m.uuid("baris_id"), tempat: m.teks("tempat", { kosong: true }) }),
    jalankan: async (tx, p, id, i) => { await nota.pesan(tx, p, id, i.barisId, i.tempat); return berkasIni(id); } }),
  tidak_tersedia: aksi({ hak: KEUANGAN_KERJA, baca: (m) => ({ barisId: m.uuid("baris_id") }),
    jalankan: async (tx, p, id, i) => { await nota.tidakTersedia(tx, p, id, i.barisId); return berkasIni(id); } }),
  nota: aksi({ hak: KEUANGAN_KERJA,
    baca: (m) => ({ tempatBeli: m.teks("tempat_beli", { kosong: true }), pemasokId: m.uuidOpsional("pemasok_id"), sumber: m.pilihan("sumber", ["dana_belanja", "talangan"] as const), fotoKunci: m.teksOpsional("foto_kunci"), baris: m.daftar("baris", barisNota) }),
    nilai: (i) => jumlahNilai(i.baris),
    jalankan: async (tx, p, id, i, sekarang) => { await nota.catatNota(tx, p, id, { ...i, sekarang }); return berkasIni(id); } }),
  ganti: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ notaId: m.uuid("nota_id"), cara: m.pilihan("cara", ["transfer", "tunai"] as const) }),
    jalankan: async (tx, p, id, i, sekarang) => { await nota.gantiUangTalangan(tx, p, id, i.notaId, i.cara, sekarang); return berkasIni(id); } }),
  koreksi: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ notaId: m.uuid("nota_id"), nilai: m.bulat("nilai"), alasan: m.teks("alasan") }),
    jalankan: async (tx, p, id, i, sekarang) => { await nota.koreksiNota(tx, p, id, i.notaId, i.nilai, i.alasan, sekarang); return berkasIni(id); } }),
  batas_pimpinan: aksi({ hak: PIMPINAN, baca: (m) => ({ pimpinan: batasOpsional(m, "batas_pimpinan") }),
    jalankan: async (tx, p, _id, i, sekarang) => { await setBatasUang(tx, p, i, sekarang, { sebagaiPimpinan: true }); return { id: "" }; } }),
  batas: aksi({ hak: KEUANGAN_SETUJU, baca: (m) => ({ talangan: batasOpsional(m, "batas"), pimpinan: batasOpsional(m, "batas_pimpinan"), ambangSisa: m.bulatOpsional("ambang_sisa") }),
    jalankan: async (tx, p, _id, i, sekarang) => { await setBatasUang(tx, p, i, sekarang); return { id: "" }; } }),
};

/**
 * Pintu tunggal semua aksi Belanja (dipakai route POST /api/v1/belanja/[id]/[aksi]).
 * Urutan: aksi dikenal → hak peran → isi sah → PIN (tingkat 2, di koneksi yang langsung commit agar hitungan salah tersimpan) → transaksi.
 */
export async function kerjakanAksi(conn: typeof db, s: SesiAksi, nama: string, id: string, badan: unknown, sekarang: Date): Promise<{ id: string; tahap: string | null; sudahAda: boolean }> {
  if (!adaAksi(nama)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const d = DEFINISI[nama];
  if (!BARU.includes(nama) && !UUID.test(id)) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (!levelCukup(s.izin[d.hak[0]], d.hak[1])) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  const isi = d.baca(m) as never;
  if (tingkatAksi(nama, d.nilai?.(isi) ?? 0) === 2) await wajibPin(conn, s.klinikId, s.penggunaId, m.mentah("pin"), sekarang);
  return conn.transaction(async (tx) => {
    const h = await d.jalankan(tx as unknown as Tx, { klinikId: s.klinikId, penggunaId: s.penggunaId }, id, isi, sekarang);
    const [b] = h.id ? await tx.select({ tahap: berkasBelanja.tahap }).from(berkasBelanja).where(eq(berkasBelanja.id, h.id)) : [];
    return { id: h.id, tahap: b?.tahap ?? null, sudahAda: h.sudahAda ?? false };
  });
}
