import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { pengguna } from "../../db/schema/orang";
import { catatanAktivitas } from "../../db/schema/audit";
import { cariPasienByNomor, mulaiKunjungan, tambahPasien } from "./pasien";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, perawatId: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (tx) => {
    const t = tx as unknown as Tx;
    const [u] = await t.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await fn(t, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const aisyah = { jenis: "mahasiswi", nomorIdentitas: "2201001", nama: "Aisyah", unit: "Keperawatan", sumber: "manual" } as const;
const ibu = { hubungan: "Ibu", nama: "Siti", hp: "081234567890", setujuDikabari: true };
const tolak = { cause: { message: expect.stringMatching(/append-only/) } };

describe("pasien", () => {
  it("tambah_lalu_cari_dengan_wali_berurutan", () => dalamTx(async (tx, k, u) => {
    await tambahPasien(k, aisyah, [ibu, { ...ibu, hubungan: "Ayah", nama: "Budi" }], u, tx);
    const p = await cariPasienByNomor(k, "2201001", tx);
    expect(p).toMatchObject({ nama: "Aisyah", status: "aktif", alergi: null });
    expect(p?.wali.map((w) => [w.urutan, w.hubungan])).toEqual([[1, "Ibu"], [2, "Ayah"]]);
  }));

  it("alergi_kosong_beda_dari_belum_dijawab", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, { ...aisyah, alergi: [] }, [], u, tx);
    expect(p.alergi).toEqual([]);
  }));

  it("klinik_lain_tidak_melihat", () => dalamTx(async (tx, k, u) => {
    await tambahPasien(k, aisyah, [ibu], u, tx);
    expect(await cariPasienByNomor(crypto.randomUUID(), "2201001", tx)).toBeNull();
  }));

  it("nomor_identitas_kembar_ditolak", () => dalamTx(async (tx, k, u) => {
    await tambahPasien(k, aisyah, [], u, tx);
    await expect(tambahPasien(k, aisyah, [], u, tx)).rejects.toMatchObject({ kode: "NOMOR_IDENTITAS_SUDAH_ADA" });
  }));

  it("tambah_mencatat_aktivitas_klinis", () => dalamTx(async (tx, k, u) => {
    await tambahPasien(k, aisyah, [], u, tx);
    const baris = await tx.select().from(catatanAktivitas).where(sql`${catatanAktivitas.klinikId} = ${k}`);
    expect(baris).toMatchObject([{ jenis: "Data pasien", isiKlinis: true }]);
  }));

  it("delete_pasien_wali_kunjungan_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [ibu], u, tx);
    await mulaiKunjungan(k, { pasienId: p.id, perawatId: u, mulai: new Date("2026-11-03T02:00:00Z") }, tx);
    for (const t of ["kunjungan", "wali", "pasien"]) {
      await tx.execute(sql`savepoint s`);
      await expect(tx.execute(sql.raw(`delete from ${t} where klinik_id = '${k}'`))).rejects.toMatchObject(tolak);
      await tx.execute(sql`rollback to savepoint s`);
    }
  }));
});

describe("kunci klinik komposit", () => {
  const FK = { cause: { message: expect.stringMatching(/foreign key|_fk/i) } };
  it("wali_dengan_klinik_beda_dari_pasien_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    await expect(tx.execute(sql`insert into wali (klinik_id, pasien_id, urutan, hubungan, nama, hp, setuju_dikabari) values (${crypto.randomUUID()}, ${p.id}, 1, 'Ibu', 'S', '08', true)`)).rejects.toMatchObject(FK);
  }));
  it("kunjungan_dengan_perawat_klinik_lain_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    const [lain] = await tx.insert(pengguna).values({ klinikId: crypto.randomUUID(), nama: "Z", username: "z", passwordHash: "x" }).returning();
    await expect(mulaiKunjungan(k, { pasienId: p.id, perawatId: lain.id, mulai: new Date() }, tx)).rejects.toMatchObject(FK);
  }));
  it("selesai_sebelum_mulai_dan_urutan_wali_nol_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    const kj = await mulaiKunjungan(k, { pasienId: p.id, perawatId: u, mulai: new Date("2026-11-03T02:00:00Z") }, tx);
    await tx.execute(sql`savepoint s`);
    await expect(tx.execute(sql`update kunjungan set selesai = '2026-11-03T01:00:00Z' where id = ${kj.id}`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/selesai_setelah_mulai/) } });
    await tx.execute(sql`rollback to savepoint s`);
    await expect(tx.execute(sql`insert into wali (klinik_id, pasien_id, urutan, hubungan, nama, hp, setuju_dikabari) values (${k}, ${p.id}, 0, 'Ibu', 'S', '08', true)`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/wali_urutan_positif/) } });
  }));
});

describe("kunjungan", () => {
  it("mulai_berstatus_berjalan_dan_tercatat", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    const kj = await mulaiKunjungan(k, { pasienId: p.id, perawatId: u, mulai: new Date("2026-11-03T02:00:00Z"), nomorAntrean: "A-01" }, tx);
    expect(kj).toMatchObject({ status: "berjalan", darurat: false, nomorAntrean: "A-01" });
    const [a] = await tx.select().from(catatanAktivitas).where(sql`${catatanAktivitas.objekId} = ${kj.id}`);
    expect(a.isiKlinis).toBe(true);
  }));

  it("pasien_klinik_lain_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    await expect(mulaiKunjungan(crypto.randomUUID(), { pasienId: p.id, perawatId: u, mulai: new Date() }, tx)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("hari_surat_di_luar_1_3_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = await tambahPasien(k, aisyah, [], u, tx);
    const kj = await mulaiKunjungan(k, { pasienId: p.id, perawatId: u, mulai: new Date() }, tx);
    await expect(tx.execute(sql`update kunjungan set hari_surat = 4 where id = ${kj.id}`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/kunjungan_hari_surat_valid/) } });
  }));
});
