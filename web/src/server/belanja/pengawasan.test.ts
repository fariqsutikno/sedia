import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { db as dbAsli, Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { catatanAktivitas } from "../../db/schema/audit";
import { berkasBelanja, nota, pengaturanUang } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { paket, pengguna } from "../../db/schema/orang";
import { talangan } from "../../db/schema/uang";
import { seed } from "../../db/seed";
import { bersihkanIzin, izinEfektif, type IzinPaket } from "../auth/izin";
import { hashSandi } from "../auth/sandi";
import { bacaPerluDicek, deteksiPola, tandaiPola } from "../aktivitas/pola";
import { aturAktif, aturHakPeran, tambahPengguna, type SesiAkses } from "../pengaturan/aksesPengguna";
import { kerjakanAksi, type SesiAksi } from "./aksi";
import { detailBerkas } from "./baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
const PIN = "123456";
const JUMLAH_AMBROKSOL = 100;
const MARGIN_RP = 10_000; // batas dipasang sedikit di atas nilai yang disetujui
const NOTA_NORMAL_RP = 100; // harga satuan nota yang tidak melewati batas
const NOTA_BESAR_RP = 100_000; // harga satuan nota yang melewati batas
class Rollback extends Error {}
let pinHash = "";
beforeAll(async () => { pinHash = await hashSandi(PIN); });

type Konteks = {
  tx: Tx; k: string; laila: SesiAksi; wisnu: SesiAksi; bu?: SesiAksi;
  jalankan: (s: SesiAksi, aksi: string, id: string, badan?: unknown) => ReturnType<typeof kerjakanAksi>;
  buat: (username: string, kunciPaket: string, ubah?: IzinPaket) => Promise<SesiAksi & { sesiAkses: SesiAkses }>;
  berkas: (id: string) => Promise<typeof berkasBelanja.$inferSelect>;
  barisId: (berkasId: string) => Promise<string>;
};

async function dalamKlinik(fn: (c: Konteks) => Promise<void>, o: { pimpinan?: boolean } = {}) {
  await tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const { klinikId: k } = await seed(tx, SEKARANG);
    const buat = async (username: string, kunciPaket: string, ubah: IzinPaket = {}) => {
      const [p] = await tx.select().from(paket).where(and(eq(paket.klinikId, k), eq(paket.kunci, kunciPaket)));
      const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: username, username: `${username}-${k.slice(0, 6)}`, passwordHash: "x", pinHash, paketId: p.id, izinOverride: ubah }).returning();
      const izin = izinEfektif([bersihkanIzin(p.izin)], ubah);
      return { klinikId: k, penggunaId: u.id, izin, sesiAkses: { klinikId: k, penggunaId: u.id, izin } };
    };
    const orang = async (username: string): Promise<SesiAksi> => {
      const [u] = await tx.select({ id: pengguna.id, izin: paket.izin }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId)).where(and(eq(pengguna.klinikId, k), eq(pengguna.username, username)));
      return { klinikId: k, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(u.izin)], {}) };
    };
    const c: Konteks = {
      tx, k, laila: await orang("laila"), wisnu: await orang("wisnu"),
      bu: o.pimpinan === false ? undefined : await buat("bu", "pimpinan"),
      jalankan: (s, aksi, id, badan = {}) => kerjakanAksi(tx as unknown as typeof dbAsli, s, aksi, id, badan, SEKARANG),
      buat,
      berkas: async (id) => (await tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0],
      barisId: async (id) => String((await tx.execute(sql`select id from baris_belanja where berkas_id = ${id}`))[0].id),
    };
    await fn(c);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

const galat = (kode: string) => expect.objectContaining({ kode });
const obatId = async (c: Konteks, awal: string) => (await c.tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, c.k), sql`${obat.nama} like ${awal + "%"}`)))[0].id;
const setBatas = (c: Konteks, batas: number | null) => c.tx.insert(pengaturanUang).values({ klinikId: c.k, batasPimpinan: batas }).onConflictDoUpdate({ target: pengaturanUang.klinikId, set: { batasPimpinan: batas } });

/** Perawat mengajukan; Keuangan menyetujui di bawah batas (batas dipasang di atas nilai disetujui) sehingga tidak lewat pimpinan. */
async function disetujuiDiBawahBatas(c: Konteks, awalObat = "Ambroksol") {
  const { id } = await c.jalankan(c.laila, "rutin", "baru");
  await c.jalankan(c.laila, "tambah", id, { obat_id: await obatId(c, awalObat), qty: JUMLAH_AMBROKSOL });
  await c.jalankan(c.laila, "ajukan", id);
  await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
  const disetujui = (await c.berkas(id)).nilaiDisetujui!;
  await setBatas(c, disetujui + MARGIN_RP);
  return { id, disetujui };
}
const catatNota = (c: Konteks, id: string, hargaSatuan: number) => c.barisId(id).then((baris) => c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek", sumber: "dana_belanja", baris: [{ baris_id: baris, jumlah: JUMLAH_AMBROKSOL, harga: hargaSatuan }], pin: PIN }));

describe("kelebihan nota di atas batas pimpinan", () => {
  it("nota_normal_tidak_dialihkan_nota_besar_tetap_tercatat_tetapi_berkas_menunggu_pimpinan", () => dalamKlinik(async (c) => {
    const normal = await disetujuiDiBawahBatas(c);
    expect(normal.disetujui).toBeGreaterThan(0);
    expect((await catatNota(c, normal.id, NOTA_NORMAL_RP)).tahap).toBe("dibelanjakan"); // nilai efektif tetap = nilai disetujui

    const { id } = await disetujuiDiBawahBatas(c);
    const hasil = await catatNota(c, id, NOTA_BESAR_RP);
    expect(hasil.tahap).toBe("menunggu_pimpinan");
    const b = await c.berkas(id);
    expect(b).toMatchObject({ tahap: "menunggu_pimpinan", tahapSebelum: "dibelanjakan", nilaiMenunggu: JUMLAH_AMBROKSOL * NOTA_BESAR_RP });
    expect(await c.tx.select().from(nota).where(eq(nota.berkasId, id))).toHaveLength(1); // nota adalah fakta: tidak diblokir
    expect((await c.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.objekId, id), sql`${catatanAktivitas.apa} like '%kelebihan diteruskan ke pimpinan%'`)))).toHaveLength(1);
  }));

  it("pimpinan_menyetujui_kelebihan_tahap_asal_pulih_dan_penutupan_berjalan_pencatat_nota_tak_boleh_memutuskan", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_BESAR_RP);
    await expect(c.jalankan(c.wisnu, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    // pemegang hak pimpinan yang mencatat nota tidak boleh memutuskan kelebihannya sendiri
    const pencatat = await c.buat("pencatat", "keuangan", { persetujuan_pimpinan: "setujui" });
    const id2 = (await disetujuiDiBawahBatas(c, "Setirizin")).id; // obat lain: harga terakhir Ambroksol sudah berubah oleh nota pertama
    await c.jalankan(pencatat, "nota", id2, { tempat_beli: "Apotek", sumber: "dana_belanja", baris: [{ baris_id: await c.barisId(id2), jumlah: JUMLAH_AMBROKSOL, harga: NOTA_BESAR_RP }], pin: PIN });
    await expect(c.jalankan(pencatat, "setujui_pimpinan", id2, { pin: PIN })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));

    const hasil = await c.jalankan(c.bu!, "setujui_pimpinan", id, { pin: PIN });
    expect(hasil.tahap).toBe("dibelanjakan");
    expect(await c.berkas(id)).toMatchObject({ tahapSebelum: null, pimpinanOleh: c.bu!.penggunaId, nilaiPimpinan: JUMLAH_AMBROKSOL * NOTA_BESAR_RP });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    const baris = await c.barisId(id);
    expect((await c.jalankan(c.laila, "terima", id, { nota_id: n.id, baris: [{ baris_id: baris, jumlah: JUMLAH_AMBROKSOL, ed: "12/28" }] })).tahap).toBe("selesai"); // sudah disetujui: tidak tertahan lagi
  }));

  it("pimpinan_menolak_kelebihan_tahap_pulih_tetapi_penutupan_tertahan_lagi", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_BESAR_RP);
    expect((await c.jalankan(c.bu!, "kembalikan_pimpinan", id, { alasan: "Terlalu mahal" })).tahap).toBe("dibelanjakan");
    expect(await c.berkas(id)).toMatchObject({ alasanPimpinan: "Terlalu mahal", tahapSebelum: null, nilaiPimpinan: null });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    const hasil = await c.jalankan(c.laila, "terima", id, { nota_id: n.id, baris: [{ baris_id: await c.barisId(id), jumlah: JUMLAH_AMBROKSOL, ed: "12/28" }] });
    expect(hasil.tahap).toBe("menunggu_pimpinan"); // barang masuk stok, tetapi berkas tidak ditutup selama kelebihan belum disetujui
    expect((await c.berkas(id)).tahapSebelum).toBe("dibelanjakan");
  }));

  it("koreksi_nota_naik_melewati_batas_dialihkan_koreksi_turun_tidak", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_NORMAL_RP);
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect((await c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: n.nilai - 1, alasan: "salah ketik", pin: PIN })).tahap).toBe("dibelanjakan");
    const naik = await c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: JUMLAH_AMBROKSOL * NOTA_BESAR_RP, alasan: "salah ketik", pin: PIN });
    expect(naik.tahap).toBe("menunggu_pimpinan");
    expect((await c.berkas(id)).tahapSebelum).toBe("dibelanjakan");
  }));

  it("tanpa_batas_pimpinan_nota_berapa_pun_tidak_dialihkan_dan_nilai_disetujui_yang_lebih_besar_dari_nota_tidak_memicu", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await setBatas(c, null);
    expect((await catatNota(c, id, NOTA_BESAR_RP)).tahap).toBe("dibelanjakan");
    const lain = await disetujuiDiBawahBatas(c);
    expect((await catatNota(c, lain.id, 1)).tahap).toBe("dibelanjakan"); // nota jauh di bawah nilai disetujui
  }));

  it("tahap_menunggu_pimpinan_menahan_semua_jalan_lain_nota_pesan_terima_koreksi_ganti", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_BESAR_RP);
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    const baris = await c.barisId(id);
    const coba: [SesiAksi, string, object][] = [
      [c.wisnu, "koreksi", { nota_id: n.id, nilai: 1, alasan: "x" }], [c.wisnu, "ganti", { nota_id: n.id, cara: "tunai" }], [c.laila, "terima", { nota_id: n.id, baris: [{ baris_id: baris, jumlah: 1, ed: "12/28" }] }],
      [c.wisnu, "nota", { tempat_beli: "X", sumber: "dana_belanja", baris: [{ baris_id: baris, jumlah: 1, harga: 1 }] }], [c.wisnu, "pesan", { baris_id: baris, tempat: "X" }],
    ];
    for (const [s, aksi, badan] of coba) await expect(c.jalankan(s, aksi, id, { pin: PIN, ...badan }), aksi).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
  }));
});

describe("penggantian talangan di atas batas pimpinan", () => {
  const isi = async (c: Konteks, harga: number) => ({ tempat_beli: "Apotek Al-Falah", alasan: "Mendesak", baris: [{ obat_id: await obatId(c, "Setirizin"), jumlah: 20, harga, ed: "06/28" }], pin: PIN });
  const nilaiTalangan = (harga: number) => 20 * harga;

  it("di_atas_batas_diteruskan_ke_pimpinan_uang_baru_diganti_sesudah_disetujui", () => dalamKlinik(async (c) => {
    await setBatas(c, nilaiTalangan(300) - 1);
    const { id } = await c.jalankan(c.laila, "talangan", "baru", await isi(c, 300));
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect((await c.jalankan(c.wisnu, "ganti", id, { nota_id: n.id, cara: "transfer", pin: PIN })).tahap).toBe("menunggu_pimpinan");
    expect((await c.tx.select().from(talangan).where(eq(talangan.notaId, n.id)))[0].digantiCara).toBeNull(); // belum dibayar
    await expect(c.jalankan(c.wisnu, "ganti", id, { nota_id: n.id, cara: "transfer", pin: PIN })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    await expect(c.jalankan(c.laila, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    expect((await c.jalankan(c.bu!, "setujui_pimpinan", id, { pin: PIN })).tahap).toBe("talangan");
    expect((await c.jalankan(c.wisnu, "ganti", id, { nota_id: n.id, cara: "transfer", pin: PIN })).tahap).toBe("selesai");
    expect((await c.tx.select().from(talangan).where(eq(talangan.notaId, n.id)))[0]).toMatchObject({ digantiCara: "transfer", digantiOleh: c.wisnu.penggunaId });
  }));

  it("di_bawah_batas_langsung_diganti_pimpinan_menolak_penahanan_berlanjut_tanpa_pimpinan_ditolak", () => dalamKlinik(async (c) => {
    await setBatas(c, nilaiTalangan(300));
    const { id } = await c.jalankan(c.laila, "talangan", "baru", await isi(c, 300));
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect((await c.jalankan(c.wisnu, "ganti", id, { nota_id: n.id, cara: "tunai", pin: PIN })).tahap).toBe("selesai");

    await setBatas(c, 1);
    const kedua = await c.jalankan(c.laila, "talangan", "baru", await isi(c, 400));
    const [n2] = await c.tx.select().from(nota).where(eq(nota.berkasId, kedua.id));
    await c.jalankan(c.wisnu, "ganti", kedua.id, { nota_id: n2.id, cara: "tunai", pin: PIN });
    expect((await c.jalankan(c.bu!, "kembalikan_pimpinan", kedua.id, { alasan: "Tunda dulu" })).tahap).toBe("talangan");
    expect((await c.jalankan(c.wisnu, "ganti", kedua.id, { nota_id: n2.id, cara: "tunai", pin: PIN })).tahap).toBe("menunggu_pimpinan"); // penolakan tidak membuka jalan
    expect((await c.tx.select().from(talangan).where(eq(talangan.notaId, n2.id)))[0].digantiCara).toBeNull();
  }));

  it("tanpa_pemegang_hak_pimpinan_penggantian_ditolak_dan_uang_tidak_berpindah", () => dalamKlinik(async (c) => {
    await setBatas(c, 1);
    const { id } = await c.jalankan(c.laila, "talangan", "baru", await isi(c, 300));
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    await expect(c.jalankan(c.wisnu, "ganti", id, { nota_id: n.id, cara: "tunai", pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_PIMPINAN"));
    expect((await c.berkas(id)).tahap).toBe("talangan");
  }, { pimpinan: false }));
});

describe("batas pimpinan tidak diatur oleh yang diawasi", () => {
  it("selama_ada_pimpinan_keuangan_tak_bisa_mengubah_atau_mengosongkan_batas_pimpinan_tetapi_batas_lain_bisa", () => dalamKlinik(async (c) => {
    await setBatas(c, 5_000_000);
    await expect(c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: null, pin: PIN })).rejects.toEqual(galat("BATAS_PIMPINAN_DIKUNCI"));
    await expect(c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: 9_000_000, pin: PIN })).rejects.toEqual(galat("BATAS_PIMPINAN_DIKUNCI"));
    await c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: 5_000_000, ambang_sisa: 500_000, batas: 250_000, pin: PIN }); // batas pimpinan tidak berubah: boleh
    await expect(c.jalankan(c.wisnu, "batas_pimpinan", "baru", { batas_pimpinan: null, pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.laila, "batas_pimpinan", "baru", { batas_pimpinan: null, pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.bu!, "batas_pimpinan", "baru", { batas_pimpinan: null })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await c.jalankan(c.bu!, "batas_pimpinan", "baru", { batas_pimpinan: 2_500_000, pin: PIN });
    expect((await c.tx.select().from(pengaturanUang).where(eq(pengaturanUang.klinikId, c.k)))[0].batasPimpinan).toBe(2_500_000);
    const jejak = await c.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, c.k), eq(catatanAktivitas.objekJenis, "pengaturan:batas")));
    expect(jejak.at(-1)).toMatchObject({ penggunaId: c.bu!.penggunaId, sesudah: expect.objectContaining({ kejadian: "batas_pimpinan_diubah_pimpinan" }) });
  }));

  it("tanpa_pimpinan_aktif_keuangan_boleh_tetapi_ditandai_dan_muncul_di_perlu_dicek_untuk_pimpinan_dan_keuangan", () => dalamKlinik(async (c) => {
    await c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: 5_000_000, pin: PIN });
    await c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: null, pin: PIN });
    const pola = (await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "batas_pimpinan");
    expect(pola).toHaveLength(2);
    expect((await bacaPerluDicek(c.tx, c.k, SEKARANG, c.wisnu.izin)).belum.filter((p) => p.pola === "batas_pimpinan").every((p) => !p.bolehTandai)).toBe(true);
    expect((await bacaPerluDicek(c.tx, c.k, SEKARANG, c.laila.izin)).belum).toHaveLength(0); // perawat tak melihatnya
    await expect(tandaiPola(c.tx, { klinikId: c.k, penggunaId: c.wisnu.penggunaId }, { pola: "batas_pimpinan", kunci: pola[0].kunci, hasil: "wajar" }, SEKARANG, c.wisnu.izin)).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }, { pimpinan: false }));

  it("menonaktifkan_pimpinan_terakhir_tanpa_batas_boleh_tetapi_tercatat_dan_masuk_perlu_dicek_pimpinan_pertama_tidak", () => dalamKlinik(async (c) => {
    const kedua = await c.buat("kedua", "pimpinan");
    const keuangan: SesiAkses = { klinikId: c.k, penggunaId: c.wisnu.penggunaId, izin: c.wisnu.izin };
    await aturAktif(c.tx as never, keuangan, { id: c.bu!.penggunaId, aktif: "tidak" });
    expect((await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "pimpinan_habis")).toHaveLength(0); // masih ada satu
    await aturAktif(c.tx as never, keuangan, { id: kedua.penggunaId, aktif: "tidak" });
    const pola = (await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "pimpinan_habis");
    expect(pola).toHaveLength(1);
    expect(pola[0].tingkat).toBe("tinggi");
    // dengan batas diatur, tetap ditolak (aturan pemegang terakhir)
    await aturAktif(c.tx as never, keuangan, { id: kedua.penggunaId, aktif: "ya" });
    await setBatas(c, 1_000_000);
    await expect(aturAktif(c.tx as never, keuangan, { id: kedua.penggunaId, aktif: "tidak" })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
  }));
});

describe("akun pimpinan yang dibuat penyetuju: jejak dan Perlu dicek", () => {
  it("akun_dibuat_keuangan_yang_menyetujui_berkasnya_menandai_riwayat_dan_pola_pimpinan_lain_tidak", () => dalamKlinik(async (c) => {
    const keuangan: SesiAkses = { klinikId: c.k, penggunaId: c.wisnu.penggunaId, izin: c.wisnu.izin };
    const { id: akunBaru } = await tambahPengguna(c.tx as never, keuangan, { nama: "Pimpinan Baru", username: `pb-${c.k.slice(0, 6)}`, paket_id: (await c.tx.select().from(paket).where(and(eq(paket.klinikId, c.k), eq(paket.kunci, "pimpinan"))))[0].id });
    await c.tx.update(pengguna).set({ pinHash, wajibGantiSandi: false }).where(eq(pengguna.id, akunBaru));
    const [p] = await c.tx.select().from(paket).where(and(eq(paket.klinikId, c.k), eq(paket.kunci, "pimpinan")));
    const baru: SesiAksi = { klinikId: c.k, penggunaId: akunBaru, izin: izinEfektif([bersihkanIzin(p.izin)], {}) };
    await setBatas(c, 1);
    const buat = async () => {
      const { id } = await c.jalankan(c.laila, "rutin", "baru");
      await c.jalankan(c.laila, "tambah", id, { obat_id: await obatId(c, "Ambroksol"), qty: 10 });
      await c.jalankan(c.laila, "ajukan", id);
      await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
      return id;
    };
    const oleh = await buat();
    const kini = (s: SesiAksi, id: string) => kerjakanAksi(c.tx as unknown as typeof dbAsli, s, "setujui_pimpinan", id, { pin: PIN }, new Date()); // jam sungguhan: catatan akun memakai now()
    await kini(baru, oleh);
    const oleh2 = await buat();
    await kini(c.bu!, oleh2);

    const pola = (await deteksiPola(c.tx, c.k, SEKARANG)).filter((x) => x.pola === "pimpinan_akun");
    expect(pola.map((x) => x.kunci)).toEqual([oleh]); // hanya yang disetujui akun buatan penyetuju
    expect(pola[0].tingkat).toBe("tinggi");
    expect((await detailBerkas(c.tx, c.k, oleh))!.peringatanAkun).toContain("dibuat oleh");
    expect((await detailBerkas(c.tx, c.k, oleh2))!.peringatanAkun).toBeNull();
    // pimpinan melihat dan menandai; Keuangan melihat tetapi tidak menandai
    expect((await bacaPerluDicek(c.tx, c.k, SEKARANG, c.bu!.izin)).belum.find((x) => x.pola === "pimpinan_akun")?.bolehTandai).toBe(true);
    expect((await bacaPerluDicek(c.tx, c.k, SEKARANG, c.wisnu.izin)).belum.find((x) => x.pola === "pimpinan_akun")?.bolehTandai).toBe(false);
    await expect(tandaiPola(c.tx, { klinikId: c.k, penggunaId: c.wisnu.penggunaId }, { pola: "pimpinan_akun", kunci: oleh, hasil: "wajar" }, SEKARANG, c.wisnu.izin)).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await tandaiPola(c.tx, { klinikId: c.k, penggunaId: c.bu!.penggunaId }, { pola: "pimpinan_akun", kunci: oleh, hasil: "ditindak" }, SEKARANG, c.bu!.izin);
  }));
});

describe("penutup celah tinjauan kedua", () => {
  it("setujui_kelebihan_sesudah_semua_nota_diterima_menutup_berkas_tidak_macet_di_dibelanjakan", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_BESAR_RP);
    await c.jalankan(c.bu!, "kembalikan_pimpinan", id, { alasan: "Tunda" }); // dibelanjakan lagi, kelebihan tetap tertahan
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    await c.jalankan(c.laila, "terima", id, { nota_id: n.id, baris: [{ baris_id: await c.barisId(id), jumlah: JUMLAH_AMBROKSOL, ed: "12/28" }] }); // diterima, lalu dialihkan lagi
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
    expect((await c.jalankan(c.bu!, "setujui_pimpinan", id, { pin: PIN })).tahap).toBe("selesai"); // semua nota sudah diterima
  }));

  it("kelebihan_tak_bisa_ditarik_keuangan_dan_pemicu_talangan_tak_boleh_memutuskan", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    await catatNota(c, id, NOTA_BESAR_RP);
    await expect(c.jalankan(c.wisnu, "tarik", id, { alasan: "hapus dari antrean" })).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
    // talangan: yang menekan "ganti" tercatat sebagai pemutus tahap Keuangan sehingga tidak boleh memutuskan sebagai pimpinan
    const ganda = await c.buat("ganda", "keuangan", { persetujuan_pimpinan: "setujui" });
    await setBatas(c, 1);
    const tal = await c.jalankan(c.laila, "talangan", "baru", { tempat_beli: "Apotek", alasan: "Mendesak", baris: [{ obat_id: await obatId(c, "Setirizin"), jumlah: 20, harga: 300, ed: "06/28" }], pin: PIN });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, tal.id));
    await c.jalankan(ganda, "ganti", tal.id, { nota_id: n.id, cara: "tunai", pin: PIN });
    expect((await c.berkas(tal.id)).diputusOleh).toBe(ganda.penggunaId);
    await expect(c.jalankan(ganda, "setujui_pimpinan", tal.id, { pin: PIN })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));
  }));

  it("pola_pengawasan_tak_bisa_ditandai_pemegang_hak_keuangan_atau_akun_pimpinan_yang_disorot", () => dalamKlinik(async (c) => {
    const keuangan: SesiAkses = { klinikId: c.k, penggunaId: c.wisnu.penggunaId, izin: c.wisnu.izin };
    const [pp] = await c.tx.select().from(paket).where(and(eq(paket.klinikId, c.k), eq(paket.kunci, "pimpinan")));
    const { id: akun } = await tambahPengguna(c.tx as never, keuangan, { nama: "PB", username: `pb-${c.k.slice(0, 6)}`, paket_id: pp.id });
    await c.tx.update(pengguna).set({ pinHash }).where(eq(pengguna.id, akun));
    const sesiPb: SesiAksi = { klinikId: c.k, penggunaId: akun, izin: izinEfektif([bersihkanIzin(pp.izin)], {}) };
    await setBatas(c, 1);
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    await c.jalankan(c.laila, "tambah", id, { obat_id: await obatId(c, "Ambroksol"), qty: 10 });
    await c.jalankan(c.laila, "ajukan", id);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    await kerjakanAksi(c.tx as unknown as typeof dbAsli, sesiPb, "setujui_pimpinan", id, { pin: PIN }, new Date());
    const tandai = (s: SesiAksi, izin = s.izin) => tandaiPola(c.tx, { klinikId: c.k, penggunaId: s.penggunaId }, { pola: "pimpinan_akun", kunci: id, hasil: "wajar" }, SEKARANG, izin);
    await expect(tandai(sesiPb)).rejects.toEqual(galat("TIDAK_ADA_IZIN")); // akun yang disorot
    const ganda = await c.buat("ganda", "keuangan", { persetujuan_pimpinan: "setujui" });
    await expect(tandai(ganda)).rejects.toEqual(galat("TIDAK_ADA_IZIN")); // pemegang hak Keuangan
    await tandai(c.bu!); // pimpinan lain boleh
  }));

  it("pimpinan_yang_terlibat_menaikkan_batas_ditandai_untuk_perlu_dicek", () => dalamKlinik(async (c) => {
    const { id } = await disetujuiDiBawahBatas(c);
    const pencatat = await c.buat("pencatat", "keuangan", { persetujuan_pimpinan: "setujui" });
    await c.jalankan(pencatat, "nota", id, { tempat_beli: "Apotek", sumber: "dana_belanja", baris: [{ baris_id: await c.barisId(id), jumlah: JUMLAH_AMBROKSOL, harga: NOTA_BESAR_RP }], pin: PIN });
    await c.jalankan(pencatat, "batas_pimpinan", "baru", { batas_pimpinan: 999_999_999, pin: PIN });
    expect((await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "batas_pimpinan")).toHaveLength(1);
    await c.jalankan(c.bu!, "batas_pimpinan", "baru", { batas_pimpinan: 888_888_888, pin: PIN }); // pimpinan tak terlibat: wajar
    expect((await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "batas_pimpinan")).toHaveLength(1);
  }));

  it("hak_pimpinan_tanpa_pemegang_boleh_diberikan_tetapi_ditandai", () => dalamKlinik(async (c) => {
    const keuangan: SesiAkses = { klinikId: c.k, penggunaId: c.wisnu.penggunaId, izin: c.wisnu.izin };
    const [pk] = await c.tx.select().from(paket).where(and(eq(paket.klinikId, c.k), eq(paket.kunci, "keuangan")));
    await aturHakPeran(c.tx as never, keuangan, { paket_id: pk.id, hak: "pimpinan", nyala: "ya" }, SEKARANG);
    expect((await deteksiPola(c.tx, c.k, SEKARANG)).filter((p) => p.pola === "batas_pimpinan")).toHaveLength(1);
  }, { pimpinan: false }));
});
