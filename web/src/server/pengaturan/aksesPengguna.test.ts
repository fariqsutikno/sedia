import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { pengaturanUang } from "../../db/schema/belanja";
import { paket, pengguna, sesi } from "../../db/schema/orang";
import { PAKET_BAWAAN } from "../../db/seed/data";
import { cariHak } from "../../lib/akses";
import { bersihkanIzin, izinEfektif, type IzinPenuh } from "../auth/izin";
import { verifikasiSandi } from "../auth/sandi";
import { aturAktif, aturHakPeran, aturUlangSandi, tambahPengguna, ubahPeran, bacaRiwayatAkses, type SesiAkses } from "./aksesPengguna";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());
class Rollback extends Error {}

type Dunia = { tx: Tx; k: string; perawat: string; keuangan: string; pimpinan: string; idPerawat: string; idKeuangan: string; idPimpinan: string; sesiKeuangan: SesiAkses; sesiPerawat: SesiAkses; sesiPimpinan: SesiAkses };
async function dalamDunia(fn: (d: Dunia) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const buat = async (kunci: keyof typeof PAKET_BAWAAN, username: string) => {
      const b = PAKET_BAWAAN[kunci];
      const [p] = await tx.insert(paket).values({ klinikId: k, nama: b.nama, jenis: "bawaan", kunci, izin: b.izin, halaman: b.halaman, menuHp: b.menuHp }).returning();
      const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: b.nama, username: `${username}-${k.slice(0, 8)}`, passwordHash: "x", paketId: p.id }).returning();
      return { paketId: p.id, id: u.id, izin: izinEfektif([bersihkanIzin(b.izin)], {}) as IzinPenuh };
    };
    const p = await buat("perawat", "uji-perawat"), kw = await buat("keuangan", "uji-keuangan"), pm = await buat("pimpinan", "uji-pimpinan");
    await fn({ tx, k, perawat: p.paketId, keuangan: kw.paketId, pimpinan: pm.paketId, idPerawat: p.id, idKeuangan: kw.id, idPimpinan: pm.id, sesiPimpinan: { klinikId: k, penggunaId: pm.id, izin: pm.izin },
      sesiKeuangan: { klinikId: k, penggunaId: kw.id, izin: kw.izin }, sesiPerawat: { klinikId: k, penggunaId: p.id, izin: p.izin } });
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const lewat = <T,>(f: (c: never, s: SesiAkses, b: unknown) => Promise<T>, d: Dunia, s: SesiAkses, b: unknown) => f(d.tx as never, s, b);

describe("pengguna & hak: akses", () => {
  it("hanya_pemegang_hak_mengatur_pengguna_boleh_mengubah", () => dalamDunia(async (d) => {
    await expect(lewat(tambahPengguna, d, d.sesiPerawat, { nama: "Ani Baru", username: "ani.baru", paket_id: d.perawat })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(aturAktif, d, d.sesiPerawat, { id: d.idKeuangan, aktif: "tidak" })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(aturHakPeran(d.tx as never, d.sesiPerawat, { paket_id: d.perawat, hak: "laporan", nyala: "tidak" }, new Date())).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));

  it("tambah_menyimpan_hash_sandi_sementara_yang_cocok_dan_mencatat_tanpa_sandi", () => dalamDunia(async (d) => {
    const nama = `ani-${crypto.randomUUID().slice(0, 8)}`;
    const { id, sandiSementara } = await tambahPengguna(d.tx as never, d.sesiKeuangan, { nama: "  Ani   Baru ", username: nama.toUpperCase(), paket_id: d.perawat });
    const [baru] = await d.tx.select().from(pengguna).where(eq(pengguna.id, id));
    expect(baru).toMatchObject({ nama: "Ani Baru", username: nama, aktif: true, lihatRupiah: false, klinikId: d.k });
    expect(await verifikasiSandi(baru.passwordHash, sandiSementara)).toBe(true);
    const catatan = await d.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, d.k), eq(catatanAktivitas.jenis, "Hak akses")));
    expect(JSON.stringify(catatan)).not.toContain(sandiSementara);
    expect(catatan).toHaveLength(1);
  }));

  it("nama_pengguna_tak_sah_atau_terpakai_ditolak_dengan_pesan_sama", () => dalamDunia(async (d) => {
    await expect(lewat(tambahPengguna, d, d.sesiKeuangan, { nama: "A", username: "ani", paket_id: d.perawat })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await expect(lewat(tambahPengguna, d, d.sesiKeuangan, { nama: "Ani Baru", username: "a b", paket_id: d.perawat })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    const [ada] = await d.tx.select({ u: pengguna.username }).from(pengguna).where(eq(pengguna.id, d.idPerawat));
    await expect(lewat(tambahPengguna, d, d.sesiKeuangan, { nama: "Ani Baru", username: ada.u.toUpperCase(), paket_id: d.perawat })).rejects.toThrow("Nama pengguna ini tidak bisa dipakai");
  }));

  it("peran_dari_klinik_lain_tidak_bisa_dipakai", () => dalamDunia(async (d) => {
    const lain = crypto.randomUUID();
    await d.tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik Lain", profilFasilitas: "ukk" });
    const [asing] = await d.tx.insert(paket).values({ klinikId: lain, nama: "Asing", jenis: "klinik", izin: {} }).returning();
    await expect(lewat(tambahPengguna, d, d.sesiKeuangan, { nama: "Ani Baru", username: "ani-x1", paket_id: asing.id })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    const [orangLain] = await d.tx.insert(pengguna).values({ klinikId: lain, nama: "Orang Lain", username: `lain-${lain.slice(0, 8)}`, passwordHash: "x", paketId: asing.id }).returning();
    await expect(lewat(aturAktif, d, d.sesiKeuangan, { id: orangLain.id, aktif: "tidak" })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(lewat(aturUlangSandi, d, d.sesiKeuangan, { id: orangLain.id })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(lewat(ubahPeran, d, d.sesiKeuangan, { id: d.idPerawat, paket_id: asing.id })).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: asing.id, hak: "laporan", nyala: "ya" }, new Date())).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
  }));

  it("atur_ulang_sandi_mengganti_hash_membuka_kunci_dan_mencabut_sesi_diri_sendiri_ditolak", () => dalamDunia(async (d) => {
    await d.tx.insert(sesi).values({ klinikId: d.k, penggunaId: d.idPerawat, tokenHash: crypto.randomUUID(), csrfHash: "c", expiresAt: new Date(Date.now() + 3_600_000) });
    await d.tx.update(pengguna).set({ gagalMasuk: 4 }).where(eq(pengguna.id, d.idPerawat));
    const { sandiSementara } = await lewat(aturUlangSandi, d, d.sesiKeuangan, { id: d.idPerawat });
    const [p] = await d.tx.select().from(pengguna).where(eq(pengguna.id, d.idPerawat));
    expect(await verifikasiSandi(p.passwordHash, sandiSementara)).toBe(true);
    expect(p.gagalMasuk).toBe(0);
    expect((await d.tx.select().from(sesi).where(eq(sesi.penggunaId, d.idPerawat)))[0].revokedAt).not.toBeNull();
    await expect(lewat(aturUlangSandi, d, d.sesiKeuangan, { id: d.idKeuangan })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
  }));

  it("nonaktif_mencabut_sesi_diri_sendiri_dan_pemegang_hak_terakhir_tidak_bisa_dinonaktifkan", () => dalamDunia(async (d) => {
    await d.tx.insert(sesi).values({ klinikId: d.k, penggunaId: d.idPerawat, tokenHash: crypto.randomUUID(), csrfHash: "c", expiresAt: new Date(Date.now() + 3_600_000) });
    await expect(lewat(aturAktif, d, d.sesiKeuangan, { id: d.idKeuangan, aktif: "tidak" })).rejects.toThrow("tidak bisa menonaktifkan diri sendiri");
    // Perawat satu-satunya pemegang "Memeriksa" : tidak boleh dinonaktifkan
    await expect(lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPerawat, aktif: "tidak" })).rejects.toThrow(/Memeriksa & menulis surat/);
    const cadangan = await tambahPengguna(d.tx as never, d.sesiKeuangan, { nama: "Perawat Dua", username: `dua-${crypto.randomUUID().slice(0, 8)}`, paket_id: d.perawat });
    await lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPerawat, aktif: "tidak" });
    expect((await d.tx.select().from(sesi).where(eq(sesi.penggunaId, d.idPerawat)))[0].revokedAt).not.toBeNull();
    expect((await d.tx.select({ a: pengguna.aktif }).from(pengguna).where(eq(pengguna.id, d.idPerawat)))[0].a).toBe(false);
    await lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPerawat, aktif: "ya" });
    expect(cadangan.id).toBeTruthy();
  }));

  it("hak_tidak_boleh_kehilangan_pemegang_terakhir_dan_pelaku_tidak_mengunci_diri", () => dalamDunia(async (d) => {
    const cabut = (peran: string, hak: string, s = d.sesiKeuangan) => aturHakPeran(d.tx as never, s, { paket_id: peran, hak, nyala: "tidak" }, new Date());
    await expect(cabut(d.keuangan, "selisih")).rejects.toThrow(/Menyetujui selisih opname/);
    await expect(cabut(d.keuangan, "setujui")).rejects.toThrow(/Menyetujui belanja & mengganti talangan/);
    // beri Perawat hak menyetujui lalu Keuangan mencabut dari dirinya: ditolak karena pelaku kehilangan hak mengatur pengguna
    await aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.perawat, hak: "setujui", nyala: "ya" }, new Date());
    await expect(cabut(d.keuangan, "setujui")).rejects.toThrow("Anda tidak bisa mencabut hak mengatur pengguna dari diri sendiri");
    await expect(aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.perawat, hak: "tidak_ada", nyala: "ya" }, new Date())).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));

  it("centang_menulis_izin_versi_dan_catatan_dan_nilai_sama_tidak_menulis", () => dalamDunia(async (d) => {
    const hak = cariHak("usulan")!;
    await aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.keuangan, hak: "usulan", nyala: "ya" }, new Date("2026-11-09T03:00:00Z"));
    const [p] = await d.tx.select({ izin: paket.izin }).from(paket).where(eq(paket.id, d.keuangan));
    expect(hak.dipegang(izinEfektif([bersihkanIzin(p.izin)], {}))).toBe(true);
    await aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.keuangan, hak: "usulan", nyala: "ya" }, new Date());
    const riwayat = await bacaRiwayatAkses(d.tx, d.k);
    expect(riwayat).toHaveLength(1);
    expect(riwayat[0]).toMatchObject({ nomor: 1, berlakuMulai: "2026-11-09", apa: "Keuangan: Menyusun usulan belanja & talangan diberikan" });
    await aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.keuangan, hak: "usulan", nyala: "tidak" }, new Date("2026-11-10T03:00:00Z"));
    expect((await bacaRiwayatAkses(d.tx, d.k)).map((v) => v.nomor)).toEqual([2, 1]);
    const jejak = await d.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, d.k), eq(catatanAktivitas.objekJenis, "pengaturan:pengguna")));
    expect(jejak).toHaveLength(2);
  }));

  it("ubah_peran_berlaku_dan_pencabutan_hak_pengelola_ditolak", () => dalamDunia(async (d) => {
    await expect(lewat(ubahPeran, d, d.sesiKeuangan, { id: d.idKeuangan, paket_id: d.perawat })).rejects.toThrow(/Menyetujui|mengatur pengguna/);
    const dua = await tambahPengguna(d.tx as never, d.sesiKeuangan, { nama: "Perawat Dua", username: `dua-${crypto.randomUUID().slice(0, 8)}`, paket_id: d.perawat });
    await lewat(ubahPeran, d, d.sesiKeuangan, { id: dua.id, paket_id: d.keuangan });
    expect((await d.tx.select({ p: pengguna.paketId }).from(pengguna).where(eq(pengguna.id, dua.id)))[0].p).toBe(d.keuangan);
  }));

  it("batas_laju_aksi_pengelola", () => dalamDunia(async (d) => {
    const nama = crypto.randomUUID().slice(0, 6);
    for (let i = 0; i < 30; i++) await d.tx.insert(catatanAktivitas).values({ klinikId: d.k, penggunaId: d.idKeuangan, jenis: "Hak akses", objekJenis: "pengguna", apa: `x${i}` });
    await expect(lewat(tambahPengguna, d, d.sesiKeuangan, { nama: "Ani Baru", username: `ani-${nama}`, paket_id: d.perawat })).rejects.toMatchObject({ kode: "TERLALU_SERING" });
  }));
});

describe("peran Pimpinan: pengelolaan pengguna", () => {
  it("pimpinan_tidak_bisa_mengelola_pengguna_atau_hak_apa_pun", () => dalamDunia(async (d) => {
    const s = d.sesiPimpinan;
    await expect(lewat(tambahPengguna, d, s, { nama: "Ani Baru", username: "ani.baru", paket_id: d.pimpinan })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(ubahPeran, d, s, { id: d.idPerawat, paket_id: d.pimpinan })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(ubahPeran, d, s, { id: d.idPimpinan, paket_id: d.keuangan })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(aturAktif, d, s, { id: d.idKeuangan, aktif: "tidak" })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(lewat(aturUlangSandi, d, s, { id: d.idKeuangan })).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
    await expect(aturHakPeran(d.tx as never, s, { paket_id: d.pimpinan, hak: "setujui", nyala: "ya" }, new Date())).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" });
  }));

  it("keuangan_menambah_pengguna_pimpinan_dengan_akses_rupiah_dan_tercatat", () => dalamDunia(async (d) => {
    const { id } = await tambahPengguna(d.tx as never, d.sesiKeuangan, { nama: "Bu Rahma", username: `rahma-${d.k.slice(0, 6)}`, paket_id: d.pimpinan });
    const [baru] = await d.tx.select().from(pengguna).where(eq(pengguna.id, id));
    expect(baru).toMatchObject({ paketId: d.pimpinan, lihatRupiah: true, aktif: true });
    expect((await d.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, d.k), eq(catatanAktivitas.objekId, id))))[0]).toMatchObject({ jenis: "Hak akses", penggunaId: d.idKeuangan });
  }));

  it("pemegang_terakhir_hak_pimpinan_tak_boleh_hilang_selama_batas_diatur_tapi_boleh_tanpa_batas", () => dalamDunia(async (d) => {
    await expect(lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPimpinan, aktif: "tidak" })).resolves.toBeUndefined(); // tanpa batas: tidak ada berkas yang menunggu
    await lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPimpinan, aktif: "ya" });
    await d.tx.insert(pengaturanUang).values({ klinikId: d.k, batasPimpinan: 5_000_000 });
    await expect(lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPimpinan, aktif: "tidak" })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH", message: expect.stringContaining("Menyetujui belanja di atas batas pimpinan") });
    // hak pimpinan sendiri hanya bisa diubah pemegangnya (Keuangan tidak mengangkat atau mencabut pengawasnya)
    await expect(lewat(ubahPeran, d, d.sesiKeuangan, { id: d.idPimpinan, paket_id: d.perawat })).rejects.toMatchObject({ kode: "HAK_PIMPINAN_DIKUNCI" });
    await expect(lewat(ubahPeran, d, d.sesiKeuangan, { id: d.idPerawat, paket_id: d.pimpinan })).rejects.toMatchObject({ kode: "HAK_PIMPINAN_DIKUNCI" });
    await expect(aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.pimpinan, hak: "pimpinan", nyala: "tidak" }, new Date())).rejects.toMatchObject({ kode: "HAK_PIMPINAN_DIKUNCI" });
    await expect(aturHakPeran(d.tx as never, d.sesiKeuangan, { paket_id: d.keuangan, hak: "pimpinan", nyala: "ya" }, new Date())).rejects.toMatchObject({ kode: "HAK_PIMPINAN_DIKUNCI" });
    await expect(aturHakPeran(d.tx as never, d.sesiPimpinan, { paket_id: d.pimpinan, hak: "pimpinan", nyala: "tidak" }, new Date())).rejects.toMatchObject({ kode: "TIDAK_ADA_IZIN" }); // pimpinan pun bukan pengelola pengguna
  }));

  it("pencabutan_sesi_pimpinan_saat_dinonaktifkan_seperti_peran_lain", () => dalamDunia(async (d) => {
    await d.tx.insert(sesi).values({ klinikId: d.k, penggunaId: d.idPimpinan, tokenHash: `h-${d.k}`, csrfHash: "c", expiresAt: new Date(Date.now() + 3_600_000) });
    await lewat(aturAktif, d, d.sesiKeuangan, { id: d.idPimpinan, aktif: "tidak" });
    const [s] = await d.tx.select().from(sesi).where(eq(sesi.penggunaId, d.idPimpinan));
    expect(s.revokedAt).not.toBeNull();
  }));
});
