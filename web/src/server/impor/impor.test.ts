import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { barcodeObat, batch, mutasiStok, obat } from "../../db/schema/obat";
import { pemasok } from "../../db/schema/pengadaan";
import { pengguna } from "../../db/schema/orang";
import { KUNCI_IZIN, type IzinPenuh, type Level } from "../auth/izin";
import { pratinjauImporBaru, terapkanImporBaru, type SesiImpor } from "./impor";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}
const izin = (o: Partial<Record<(typeof KUNCI_IZIN)[number], Level>>): IzinPenuh => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
const SEKARANG = new Date("2026-11-09T03:00:00Z");

async function dalamTx(fn: (tx: Tx, s: SesiImpor) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: `l-${k.slice(0, 8)}`, passwordHash: "x" }).returning();
    await fn(tx, { klinikId: k, penggunaId: u.id, izin: izin({ stok: "kerjakan" }) });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const pratinjau = (tx: Tx, s: SesiImpor, jenis: "stok" | "katalog" | "pemasok", csv: string, peta: string[]) => pratinjauImporBaru(tx as never, s, jenis, csv, peta, SEKARANG);
const terapkan = (tx: Tx, s: SesiImpor, jenis: "stok" | "katalog" | "pemasok", csv: string, peta: string[], keputusan = {}) => terapkanImporBaru(tx as never, s, jenis, csv, peta, keputusan, SEKARANG);
const PETA_KATALOG = ["nama", "golongan", "satuan", "hargaAcuan"];
const KATALOG = "Nama,Gol,Sat,Harga\nAmbroksol 30 mg,Bebas terbatas,tablet,250\nZinc 20 mg,Bebas terbatas,tablet,450\n";

describe("impor katalog, pemasok, dan stok awal", () => {
  it("tanpa_hak_stok_kerjakan_ditolak_dan_pemetaan_wajib_diperiksa", () => dalamTx(async (tx, s) => {
    await expect(pratinjau(tx, { ...s, izin: izin({ stok: "lihat" }) }, "katalog", KATALOG, PETA_KATALOG)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(terapkan(tx, { ...s, izin: izin({}) }, "katalog", KATALOG, PETA_KATALOG)).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    expect(await pratinjau(tx, s, "katalog", KATALOG, ["nama", "", "", ""])).toMatchObject({ galatPemetaan: [expect.stringContaining("Golongan obat")] });
    await expect(pratinjau(tx, s, "katalog", KATALOG, ["nama", "bukan_bidang", "", ""])).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("katalog_baru_sama_diperbarui_dan_bentrok_tidak_menimpa_tanpa_pilihan", () => dalamTx(async (tx, s) => {
    const p1 = await pratinjau(tx, s, "katalog", KATALOG, PETA_KATALOG);
    expect(p1).toMatchObject({ jumlah: { baru: 2 } });
    expect(await terapkan(tx, s, "katalog", KATALOG, PETA_KATALOG)).toMatchObject({ baru: 2 });
    expect(await tx.select().from(obat).where(eq(obat.klinikId, s.klinikId))).toHaveLength(2);
    // ulang persis: sama; harga beda: diperbarui; golongan beda: bentrok; baris ganda: duplikat; golongan asing: ditolak
    const csv = "Nama,Gol,Sat,Harga\nAmbroksol 30 mg,Bebas terbatas,tablet,250\nzinc 20 MG,Obat keras,tablet,500\nAmbroksol 30 mg,Bebas,tablet,1\nLoratadin,Rahasia,tablet,1\nParasetamol,Bebas,tablet,150\n";
    const p2 = await pratinjau(tx, s, "katalog", csv, PETA_KATALOG);
    expect(p2).toMatchObject({ jumlah: { sama: 1, bentrok: 1, duplikat: 1, ditolak: 1, baru: 1 } });
    const bentrok = ("baris" in p2 ? p2.baris : []).find((b) => b.status === "bentrok")!;
    expect(bentrok.keterangan).toContain("Obat bebas → Obat keras".replace("Obat bebas", "Bebas terbatas"));
    await expect(terapkan(tx, s, "katalog", csv, PETA_KATALOG)).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" }); // bentrok belum dipilih
    const hasil = await terapkan(tx, s, "katalog", csv, PETA_KATALOG, { [bentrok.kunci]: "sedia" });
    expect(hasil).toMatchObject({ baru: 1, bentrokPertahankanSedia: 1, ditolak: 1, duplikat: 1 });
    const [zinc] = await tx.select().from(obat).where(and(eq(obat.klinikId, s.klinikId), eq(obat.nama, "Zinc 20 mg")));
    expect(zinc).toMatchObject({ golonganObat: "bebas_terbatas", hargaBeliAcuan: 450 }); // SEDIA dipertahankan
    await terapkan(tx, s, "katalog", csv, PETA_KATALOG, { [bentrok.kunci]: "file" });
    const [zinc2] = await tx.select().from(obat).where(eq(obat.id, zinc.id));
    expect(zinc2).toMatchObject({ golonganObat: "keras", hargaBeliAcuan: 500, version: zinc.version + 1 });
    const log = await tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, s.klinikId), eq(catatanAktivitas.objekJenis, "impor")));
    expect(log).toHaveLength(3);
    expect(log[2].jenis).toBe("Katalog");
  }));

  it("pemasok_memeriksa_hp_npwp_dan_jenis_dan_bentrok_pada_hp", () => dalamTx(async (tx, s) => {
    const peta = ["nama", "jenis", "telepon", "npwp"];
    const csv = "Nama,Jenis,HP,NPWP\nPBF Mitra Sehat,PBF,081234560210,\nApotek Sehat,Apotek,12345,\nToko X,Warung,081234560211,\nToko Y,PBF,081234560212,123\n";
    const p = await pratinjau(tx, s, "pemasok", csv, peta);
    expect(p).toMatchObject({ jumlah: { baru: 1, ditolak: 3 } });
    await terapkan(tx, s, "pemasok", csv, peta);
    expect(await tx.select().from(pemasok).where(eq(pemasok.klinikId, s.klinikId))).toHaveLength(1);
    const baru = "Nama,Jenis,HP,NPWP\npbf mitra sehat,PBF,081299999999,\n";
    const p2 = await pratinjau(tx, s, "pemasok", baru, peta);
    expect(p2).toMatchObject({ jumlah: { bentrok: 1 } });
  }));

  it("stok_menolak_obat_tak_dikenal_membuat_batch_dan_mutasi_dan_bentrok_jumlah", () => dalamTx(async (tx, s) => {
    await terapkan(tx, s, "katalog", KATALOG, PETA_KATALOG);
    const peta = ["obat", "noBatch", "ed", "jumlah", "hargaBeli"];
    const csv = "Obat,Batch,ED,Qty,Harga\nAmbroksol 30 mg,AMB1,2027-09,300,250\nObat Hantu,X1,2027-09,5,10\nZinc 20 mg,ZNC1,06/2026,40,450\nZinc 20 mg,ZNC2,2027-01,abc,1\n";
    const p = await pratinjau(tx, s, "stok", csv, peta);
    expect(p).toMatchObject({ jumlah: { baru: 2, ditolak: 2 } });
    const ditolak = ("baris" in p ? p.baris : []).filter((b) => b.status === "ditolak").map((b) => b.keterangan);
    expect(ditolak.some((k) => k.includes("belum ada di Katalog"))).toBe(true);
    expect(await terapkan(tx, s, "stok", csv, peta)).toMatchObject({ baru: 2, ditolak: 2 });
    const rows = await tx.select({ b: batch, jumlah: mutasiStok.jumlah, jenis: mutasiStok.jenis }).from(batch).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id)).where(eq(batch.klinikId, s.klinikId));
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.b.noBatch === "AMB1")).toMatchObject({ jumlah: "300.00", jenis: "masuk" });
    expect(rows.find((r) => r.b.noBatch === "ZNC1")!.b.status).toBe("KEDALUWARSA");
    // jumlah beda -> bentrok; "file" memakai penyesuaian, bukan mengganti riwayat
    const lagi = "Obat,Batch,ED,Qty,Harga\nambroksol 30 mg,amb1,2027-09,350,250\n";
    const p2 = await pratinjau(tx, s, "stok", lagi, peta);
    expect(p2).toMatchObject({ jumlah: { bentrok: 1 } });
    const kunci = ("baris" in p2 ? p2.baris : [])[0].kunci;
    await terapkan(tx, s, "stok", lagi, peta, { [kunci]: "file" });
    const mutasi = await tx.select().from(mutasiStok).innerJoin(batch, eq(batch.id, mutasiStok.batchId)).where(and(eq(batch.klinikId, s.klinikId), eq(batch.noBatch, "AMB1")));
    expect(mutasi.map((m) => [m.mutasi_stok.jenis, m.mutasi_stok.jumlah])).toEqual([["masuk", "300.00"], ["penyesuaian", "50.00"]]);
  }));

  it("hanya_data_klinik_sendiri_terbaca_sebagai_ada", () => dalamTx(async (tx, s) => {
    const lain = crypto.randomUUID();
    await tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Lain", profilFasilitas: "ukk" });
    await tx.insert(obat).values({ klinikId: lain, nama: "Ambroksol 30 mg", golonganObat: "keras", satuanJual: "botol" });
    expect(await pratinjau(tx, s, "katalog", KATALOG, PETA_KATALOG)).toMatchObject({ jumlah: { baru: 2, bentrok: 0 } });
  }));

  describe("barcode", () => {
    const PETA_BARCODE = [...PETA_KATALOG, "barcode"];
    const KODE_A = "8991234567891", KODE_B = "8991234567884", KODE_C = "8991234567877";
    const KODE_NOL_DEPAN = "0123456789012", KODE_NOL_HILANG = "123456789012", GTIN_NOL_DEPAN = "00123456789012";
    const csvBarcode = (...baris: string[]) => `Nama,Gol,Sat,Harga,Barcode\n${baris.join("\n")}\n`;
    const kodeObat = async (tx: Tx, s: SesiImpor) => (await tx.select({ kode: barcodeObat.kode, nama: obat.nama }).from(barcodeObat).innerJoin(obat, eq(obat.id, barcodeObat.obatId)).where(eq(barcodeObat.klinikId, s.klinikId))).map((r) => `${r.nama}:${r.kode}`).sort();
    const keterangan = (p: Awaited<ReturnType<typeof pratinjau>>) => ("baris" in p ? p.baris : []).map((b) => b.keterangan);

    it("obat_baru_menyimpan_barcode_dan_sel_dengan_dua_kode_menyimpan_keduanya", () => dalamTx(async (tx, s) => {
      const csv = csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_A}; ${KODE_B}`);
      expect(await terapkan(tx, s, "katalog", csv, PETA_BARCODE)).toMatchObject({ baru: 1, barcode: 2 });
      expect(await kodeObat(tx, s)).toEqual([`Ambroksol 30 mg:${KODE_B.padStart(14, "0")}`, `Ambroksol 30 mg:${KODE_A.padStart(14, "0")}`].sort());
      const [log] = await tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, s.klinikId), eq(catatanAktivitas.objekJenis, "impor")));
      expect(log.apa).toContain("2 barcode");
    }));

    it("kode_tak_sah_ditolak", () => dalamTx(async (tx, s) => {
      const p = await pratinjau(tx, s, "katalog", csvBarcode("Ambroksol 30 mg,Bebas terbatas,tablet,250,abc", "Zinc 20 mg,Bebas terbatas,tablet,450,ab"), PETA_BARCODE);
      expect(p).toMatchObject({ jumlah: { ditolak: 2, baru: 0 } });
      expect(keterangan(p)).toEqual(["Barcode abc tidak sah", "Barcode ab tidak sah"]);
    }));

    it("nol_depan_yang_hilang_di_excel_tetap_cocok_dengan_obat_sama", () => dalamTx(async (tx, s) => {
      await terapkan(tx, s, "katalog", csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_NOL_DEPAN}`), PETA_BARCODE);
      expect(await kodeObat(tx, s)).toEqual([`Ambroksol 30 mg:${GTIN_NOL_DEPAN}`]);
      const lagi = csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_NOL_HILANG}`);
      expect(await pratinjau(tx, s, "katalog", lagi, PETA_BARCODE)).toMatchObject({ jumlah: { sama: 1, ditolak: 0 } });
      // obat lain dengan kode yang sama (nol hilang) tetap tahu siapa pemiliknya
      const lain = await pratinjau(tx, s, "katalog", csvBarcode(`Zinc 20 mg,Bebas terbatas,tablet,450,${KODE_NOL_HILANG}`), PETA_BARCODE);
      expect(keterangan(lain)).toEqual([`Barcode ${KODE_NOL_DEPAN} sudah dipakai Ambroksol 30 mg`]);
    }));

    it("kode_dipakai_obat_lain_ditolak_dan_kode_ganda_dalam_berkas_menolak_baris_kedua", () => dalamTx(async (tx, s) => {
      await terapkan(tx, s, "katalog", csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_A}`), PETA_BARCODE);
      const p = await pratinjau(tx, s, "katalog", csvBarcode(
        `Zinc 20 mg,Bebas terbatas,tablet,450,${KODE_A}`,
        `Loratadin,Bebas terbatas,tablet,100,${KODE_B}`,
        `Parasetamol,Bebas,tablet,150,${KODE_B}`,
      ), PETA_BARCODE);
      expect(p).toMatchObject({ jumlah: { ditolak: 2, baru: 1 } });
      expect(keterangan(p).filter((k) => k.includes("sudah dipakai"))).toEqual([`Barcode ${KODE_A} sudah dipakai Ambroksol 30 mg`, `Barcode ${KODE_B} sudah dipakai Loratadin`]);
      expect(await terapkan(tx, s, "katalog", csvBarcode(`Loratadin,Bebas terbatas,tablet,100,${KODE_B}`, `Parasetamol,Bebas,tablet,150,${KODE_B}`), PETA_BARCODE)).toMatchObject({ baru: 1, ditolak: 1, barcode: 1 });
    }));

    it("kode_baru_untuk_obat_ada_diperbarui_lunak_dan_kode_lama_tidak_dilepas", () => dalamTx(async (tx, s) => {
      await terapkan(tx, s, "katalog", csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_A}`), PETA_BARCODE);
      const csv = csvBarcode(`Ambroksol 30 mg,Bebas terbatas,tablet,250,${KODE_C}`);
      expect(await pratinjau(tx, s, "katalog", csv, PETA_BARCODE)).toMatchObject({ jumlah: { diperbarui: 1, bentrok: 0 } });
      expect(await terapkan(tx, s, "katalog", csv, PETA_BARCODE)).toMatchObject({ diperbarui: 1, barcode: 1 });
      expect(await kodeObat(tx, s)).toEqual([`Ambroksol 30 mg:${KODE_C.padStart(14, "0")}`, `Ambroksol 30 mg:${KODE_A.padStart(14, "0")}`].sort());
      // berkas tanpa kolom barcode tidak melepas apa pun
      await terapkan(tx, s, "katalog", KATALOG, PETA_KATALOG);
      expect(await kodeObat(tx, s)).toHaveLength(2);
    }));
  });
});
