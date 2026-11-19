import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { anggaranVersi } from "../../db/schema/uang";
import { pemasok } from "../../db/schema/pengadaan";
import { catatanAktivitas } from "../../db/schema/audit";
import { GalatSedia } from "../galat";
import { tahunAnggaranMemuat } from "../../lib/rumus/periode";
import { anggaranBerlaku, catatDanaMasuk, catatTalangan, daftarDanaMasuk, gantiTalangan, tandaiLpjDiserahkan, tetapkanAnggaran } from "./anggaran";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string, pemasokId: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    const [u] = await t.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    const [p] = await t.insert(pemasok).values({ klinikId: k, nama: "Apotek X", jenis: "apotek_rekanan" }).returning();
    await fn(t, k, u.id, p.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const T2026 = tahunAnggaranMemuat("2026-01-05");
const tolak = /append-only/;
const galatDb = (m: RegExp) => ({ cause: { message: expect.stringMatching(m) } });

describe("anggaran", () => {
  it("anggaranBerlaku_mengambil_versi_terbaru", () => dalamTx(async (tx, k, u) => {
    expect(await anggaranBerlaku(k, T2026.mulai, tx)).toBeNull();
    const awal = await tetapkanAnggaran(k, { periode: T2026, nilai: 15_000_000, pembagian: "pola", tanggal: "2026-01-05", olehId: u }, tx);
    expect(awal).toMatchObject({ nomor: 0, alasan: "Penetapan awal" });
    await tetapkanAnggaran(k, { periode: T2026, nilai: 16_000_000, pembagian: "rata", tanggal: "2026-06-01", olehId: u, alasan: "Tambahan pusat" }, tx);
    expect(await anggaranBerlaku(k, T2026.mulai, tx)).toMatchObject({ nomor: 1, nilai: 16_000_000, pembagian: "rata" });
    expect(await anggaranBerlaku(k, "2027-01-01", tx)).toBeNull();
  }));

  it("baris_lama_tanpa_mulai_dibaca_sebagai_1_januari_tahunnya", () => dalamTx(async (tx, k, u) => {
    await tx.insert(anggaranVersi).values({ klinikId: k, tahun: 2025, nomor: 0, nilai: 9, pembagian: "pola", tanggal: "2025-01-05", oleh: u, alasan: "Penetapan awal" });
    expect(await anggaranBerlaku(k, "2025-01-01", tx)).toMatchObject({ nilai: 9, mulai: null });
    expect(await anggaranBerlaku(k, "2025-07-01", tx)).toBeNull();
  }));

  it("tahun_peralihan_dan_tahun_sesudahnya_boleh_sama_tahun_mulai_tapi_punya_anggaran_sendiri", () => dalamTx(async (tx, k, u) => {
    const versi = [{ berlakuMulai: "2027-01-01", bulanMulai: 7 }];
    const peralihan = tahunAnggaranMemuat("2027-03-01", versi); // Jan–Jun 2027
    const juli = tahunAnggaranMemuat("2027-08-01", versi); // Jul 2027 – Jun 2028
    expect([peralihan.tahun, juli.tahun]).toEqual([2027, 2027]);
    await tetapkanAnggaran(k, { periode: peralihan, nilai: 6_000_000, pembagian: "rata", tanggal: "2027-01-05", olehId: u }, tx);
    await tetapkanAnggaran(k, { periode: juli, nilai: 12_000_000, pembagian: "pola", tanggal: "2027-07-05", olehId: u }, tx);
    expect(await anggaranBerlaku(k, "2027-01-01", tx)).toMatchObject({ nilai: 6_000_000, nomor: 0 });
    expect(await anggaranBerlaku(k, "2027-07-01", tx)).toMatchObject({ nilai: 12_000_000, nomor: 0 });
  }));

  it("revisi_tanpa_alasan_ditolak", () => dalamTx(async (tx, k, u) => {
    await tetapkanAnggaran(k, { periode: T2026, nilai: 1, pembagian: "pola", tanggal: "2026-01-05", olehId: u }, tx);
    await expect(tetapkanAnggaran(k, { periode: T2026, nilai: 2, pembagian: "pola", tanggal: "2026-02-01", olehId: u }, tx)).rejects.toBeInstanceOf(GalatSedia);
  }));

  it("klinik_lain_tidak_melihat", () => dalamTx(async (tx, k, u) => {
    await tetapkanAnggaran(k, { periode: T2026, nilai: 1, pembagian: "pola", tanggal: "2026-01-05", olehId: u }, tx);
    await catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "Pencairan pertama", jumlah: 5000, olehId: u }, tx);
    const lain = crypto.randomUUID();
    expect(await anggaranBerlaku(lain, T2026.mulai, tx)).toBeNull();
    expect(await daftarDanaMasuk(lain, tx)).toEqual([]);
    expect(await daftarDanaMasuk(k, tx)).toHaveLength(1);
  }));

  it("dana_masuk_nol_ditolak_dan_tidak_bisa_diubah_atau_dihapus", () => dalamTx(async (tx, k, u) => {
    await expect(catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "x", jumlah: 0, olehId: u }, tx)).rejects.toMatchObject(galatDb(/dana_masuk_jumlah_positif/));
  }));
  it("dana_masuk_update_delete_ditolak", () => dalamTx(async (tx, k, u) => {
    await catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "x", jumlah: 10, olehId: u }, tx);
    await expect(tx.execute(sql`update dana_masuk set jumlah = 99 where klinik_id = ${k}`)).rejects.toMatchObject(galatDb(tolak));
  }));
  it("dana_masuk_delete_ditolak", () => dalamTx(async (tx, k, u) => {
    await catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "x", jumlah: 10, olehId: u }, tx);
    await expect(tx.execute(sql`delete from dana_masuk where klinik_id = ${k}`)).rejects.toMatchObject(galatDb(tolak));
  }));
  it("anggaran_versi_delete_ditolak", () => dalamTx(async (tx, k, u) => {
    await tetapkanAnggaran(k, { periode: T2026, nilai: 1, pembagian: "pola", tanggal: "2026-01-05", olehId: u }, tx);
    await expect(tx.execute(sql`delete from anggaran_versi where klinik_id = ${k}`)).rejects.toMatchObject(galatDb(tolak));
  }));
});

describe("talangan", () => {
  const baru = (k: string, u: string, p: string, tx: Tx) =>
    catatTalangan(k, { dibayarOlehId: u, dibayarPada: new Date("2026-11-03T02:00:00Z"), nilai: 120_000, pemasokId: p, tempatBeli: "Apotek X" }, tx);

  it("gantiTalangan_mengisi_ketiga_kolom", () => dalamTx(async (tx, k, u, p) => {
    const t = await baru(k, u, p, tx);
    expect(t).toMatchObject({ digantiCara: null, digantiPada: null, digantiOleh: null });
    const g = await gantiTalangan(k, t.id, { cara: "transfer", tanggal: "2026-11-10", olehId: u }, tx);
    expect(g).toMatchObject({ digantiCara: "transfer", digantiPada: "2026-11-10", digantiOleh: u, version: 2 });
  }));

  it("ganti_dua_kali_dan_klinik_lain_ditolak", () => dalamTx(async (tx, k, u, p) => {
    const t = await baru(k, u, p, tx);
    await expect(gantiTalangan(crypto.randomUUID(), t.id, { cara: "tunai", tanggal: "2026-11-10", olehId: u }, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await gantiTalangan(k, t.id, { cara: "tunai", tanggal: "2026-11-10", olehId: u }, tx);
    await expect(gantiTalangan(k, t.id, { cara: "tunai", tanggal: "2026-11-11", olehId: u }, tx)).rejects.toMatchObject({ kode: "SUDAH_DITANDAI" });
  }));

  it("diganti_sebagian_ditolak_basis_data", () => dalamTx(async (tx, k, u, p) => {
    const t = await baru(k, u, p, tx);
    await expect(tx.execute(sql`update talangan set diganti_cara = 'tunai' where id = ${t.id}`)).rejects.toMatchObject(galatDb(/talangan_diganti_utuh/));
  }));
  it("talangan_delete_ditolak", () => dalamTx(async (tx, k, u, p) => {
    await baru(k, u, p, tx);
    await expect(tx.execute(sql`delete from talangan where klinik_id = ${k}`)).rejects.toMatchObject(galatDb(tolak));
  }));
});

describe("kunci klinik komposit dan trigger", () => {
  const FK = /foreign key|_fk/i;
  it("rujukan_ke_pengguna_klinik_lain_ditolak", () => dalamTx(async (tx, k) => {
    const lain = crypto.randomUUID();
    const [pLain] = await tx.insert(pengguna).values({ klinikId: lain, nama: "Z", username: "z", passwordHash: "x" }).returning();
    await expect(catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "x", jumlah: 10, olehId: pLain.id }, tx)).rejects.toMatchObject(galatDb(FK));
  }));
  it("pemasok_klinik_lain_ditolak", () => dalamTx(async (tx, k, u) => {
    const [pLain] = await tx.insert(pemasok).values({ klinikId: crypto.randomUUID(), nama: "Lain", jenis: "pbf" }).returning();
    await expect(catatTalangan(k, { dibayarOlehId: u, dibayarPada: new Date(), nilai: 5, tempatBeli: "Lain", pemasokId: pLain.id }, tx)).rejects.toMatchObject(galatDb(FK));
  }));
  it("talangan_di_toko_tak_terdaftar_boleh", () => dalamTx(async (tx, k, u) => {
    const t = await catatTalangan(k, { dibayarOlehId: u, dibayarPada: new Date(), nilai: 5, tempatBeli: "Toko Mawar" }, tx);
    expect(t).toMatchObject({ pemasokId: null, tempatBeli: "Toko Mawar" });
  }));
  it("talangan_inti_tidak_bisa_diubah_dan_beku_setelah_diganti", () => dalamTx(async (tx, k, u) => {
    const t = await catatTalangan(k, { dibayarOlehId: u, dibayarPada: new Date(), nilai: 5, tempatBeli: "X" }, tx);
    await tx.execute(sql`savepoint s`);
    await expect(tx.execute(sql`update talangan set nilai = 6 where id = ${t.id}`)).rejects.toMatchObject(galatDb(/data inti/));
    await tx.execute(sql`rollback to savepoint s`);
    await gantiTalangan(k, t.id, { cara: "tunai", tanggal: "2026-11-10", olehId: u }, tx);
    await expect(tx.execute(sql`update talangan set nomor_nota = 'N' where id = ${t.id}`)).rejects.toMatchObject(galatDb(/sudah diganti/));
  }));
  it("lpj_beku_setelah_diserahkan", () => dalamTx(async (tx, k, u) => {
    const l = await tandaiLpjDiserahkan(k, { tahun: 2026, bulan: 1, tanggal: "2026-02-03", kepada: "P", olehId: u }, tx);
    await expect(tx.execute(sql`update lpj_bulanan set diserahkan_kepada = 'Q' where id = ${l.id}`)).rejects.toMatchObject(galatDb(/sudah diserahkan/));
  }));
  it("anggaran_nilai_negatif_ditolak", () => dalamTx(async (tx, k, u) => {
    await expect(tetapkanAnggaran(k, { periode: T2026, nilai: -1, pembagian: "pola", tanggal: "2026-01-05", olehId: u }, tx)).rejects.toMatchObject(galatDb(/nonnegatif/));
  }));
});

describe("lpj", () => {
  it("tandai_sekali_lalu_ditolak_dan_delete_ditolak", () => dalamTx(async (tx, k, u) => {
    const l = await tandaiLpjDiserahkan(k, { tahun: 2026, bulan: 9, tanggal: "2026-10-03", kepada: "Pimpinan", olehId: u }, tx);
    expect(l).toMatchObject({ diserahkanPada: "2026-10-03", diserahkanKepada: "Pimpinan" });
    await expect(tandaiLpjDiserahkan(k, { tahun: 2026, bulan: 9, tanggal: "2026-10-04", kepada: "Lain", olehId: u }, tx)).rejects.toMatchObject({ kode: "SUDAH_DITANDAI" });
    await expect(tx.execute(sql`delete from lpj_bulanan where klinik_id = ${k}`)).rejects.toMatchObject(galatDb(tolak));
  }));
  it("bulan_di_luar_1_12_ditolak", () => dalamTx(async (tx, k, u) => {
    await expect(tandaiLpjDiserahkan(k, { tahun: 2026, bulan: 13, tanggal: "2026-10-03", kepada: "P", olehId: u }, tx)).rejects.toMatchObject(galatDb(/lpj_bulan_1_12/));
  }));
});

describe("jejak", () => {
  it("setiap_penulisan_mencatat_aktivitas", () => dalamTx(async (tx, k, u) => {
    await catatDanaMasuk(k, { tanggal: "2026-01-12", keterangan: "x", jumlah: 10, olehId: u }, tx);
    const baris = await tx.select().from(catatanAktivitas).where(sql`${catatanAktivitas.klinikId} = ${k}`);
    expect(baris).toMatchObject([{ jenis: "Dana masuk", isiKlinis: false }]);
  }));
});
