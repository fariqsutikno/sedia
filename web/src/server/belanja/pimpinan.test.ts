import { readFileSync } from "node:fs";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { db as dbAsli, Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { catatanAktivitas } from "../../db/schema/audit";
import { berkasBelanja, pengaturanUang } from "../../db/schema/belanja";
import { klinik } from "../../db/schema/klinik";
import { obat } from "../../db/schema/obat";
import { paket, pengguna } from "../../db/schema/orang";
import { seed } from "../../db/seed";
import { PAKET_BAWAAN } from "../../db/seed/data";
import { bersihkanIzin, izinEfektif, KUNCI_IZIN, type IzinPaket } from "../auth/izin";
import { hashSandi } from "../auth/sandi";
import { ringkasanAnggaran } from "../uang/ringkasan";
import { aturPinPertama } from "../auth/pin";
import { terapkanImpor, pratinjauImpor } from "../mahasiswi/impor";
import { simpanKoreksi } from "../mahasiswi/koreksi";
import { bacaProfil } from "../mahasiswi/profil";
import { ubahSurat } from "../mahasiswi/suratRiwayat";
import { tambahMahasiswi, ubahBlok, ubahStatus } from "../mahasiswi/ubah";
import { kerjakanAksi, type SesiAksi } from "./aksi";
import { detailBerkas, daftarBerkas, jumlahMenunggu } from "./baca";
import { menungguOrangLain } from "../beranda/baca";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
const PIN = "123456";
const BATAS_RENDAH_RP = 1; // semua usulan di atas batas ini
class Rollback extends Error {}
let pinHash = "";
beforeAll(async () => { pinHash = await hashSandi(PIN); });

type Konteks = {
  tx: Tx; k: string; laila: SesiAksi; wisnu: SesiAksi; bu: SesiAksi; pak: SesiAksi; orang: (u: string) => Promise<SesiAksi>;
  jalankan: (s: SesiAksi, aksi: string, id: string, badan?: unknown) => ReturnType<typeof kerjakanAksi>;
  buatPengguna: (klinikId: string, username: string, kunciPaket: string, ubah?: IzinPaket) => Promise<SesiAksi>;
  berkas: (id: string) => Promise<typeof berkasBelanja.$inferSelect>;
};

/** Klinik contoh (laila Perawat, wisnu Keuangan) ditambah dua pengguna Pimpinan: `bu` dan `pak`. */
async function dalamKlinik(fn: (c: Konteks) => Promise<void>, o: { batas?: boolean; pimpinan?: boolean } = {}) {
  await tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const { klinikId: k } = await seed(tx, SEKARANG);
    const buatPengguna = async (klinikId: string, username: string, kunciPaket: string, ubah: IzinPaket = {}): Promise<SesiAksi> => {
      const [p] = await tx.select().from(paket).where(and(eq(paket.klinikId, klinikId), eq(paket.kunci, kunciPaket)));
      const [u] = await tx.insert(pengguna).values({ klinikId, nama: username, username: `${username}-${klinikId.slice(0, 6)}`, passwordHash: "x", pinHash, paketId: p.id, izinOverride: ubah }).returning();
      return { klinikId, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(p.izin)], ubah) };
    };
    const orang = async (username: string): Promise<SesiAksi> => {
      const [u] = await tx.select({ id: pengguna.id, izin: paket.izin }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId)).where(and(eq(pengguna.klinikId, k), eq(pengguna.username, username)));
      return { klinikId: k, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(u.izin)], {}) };
    };
    const c: Konteks = {
      tx, k, laila: await orang("laila"), wisnu: await orang("wisnu"),
      bu: o.pimpinan === false ? (null as never) : await buatPengguna(k, "bu", "pimpinan"),
      pak: o.pimpinan === false ? (null as never) : await buatPengguna(k, "pak", "pimpinan"),
      orang, buatPengguna,
      jalankan: (s, aksi, id, badan = {}) => kerjakanAksi(tx as unknown as typeof dbAsli, s, aksi, id, badan, SEKARANG),
      berkas: async (id) => (await tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0],
    };
    if (o.batas !== false) await tx.insert(pengaturanUang).values({ klinikId: k, batasPimpinan: BATAS_RENDAH_RP }); // langsung: aksi batas dikunci selama ada Pimpinan (diuji di pengawasan.test.ts)
    await fn(c);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

const galat = (kode: string) => expect.objectContaining({ kode });

async function ajukan(c: Konteks, oleh: SesiAksi = c.laila) {
  const { id } = await c.jalankan(oleh, "rutin", "baru");
  const a = (await c.tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, c.k), sql`${obat.nama} like 'Ambroksol%'`)))[0].id;
  await c.jalankan(oleh, "tambah", id, { obat_id: a, qty: 100 });
  await c.jalankan(oleh, "ajukan", id);
  return id;
}
/** Sampai Menunggu pimpinan: perawat mengajukan, Keuangan menyetujui di atas batas. */
async function menungguPimpinan(c: Konteks) {
  const id = await ajukan(c);
  await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
  return id;
}
const catatan = (c: Konteks, id: string) => c.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, c.k), eq(catatanAktivitas.objekId, id))).orderBy(catatanAktivitas.waktu, catatanAktivitas.id);

describe("peran Pimpinan: hak ditulis eksplisit", () => {
  it("izin_efektif_pimpinan_persis_dua_hak_dan_tidak_melebar_tanpa_sengaja", () => {
    const izin = izinEfektif([PAKET_BAWAAN.pimpinan.izin], {});
    const nyala = Object.fromEntries(KUNCI_IZIN.filter((x) => izin[x] !== "none").map((x) => [x, izin[x]]));
    expect(nyala).toEqual({ persetujuan_pimpinan: "setujui", laporan: "lihat" });
    expect(PAKET_BAWAAN.pimpinan.halaman).toEqual(["beranda", "belanja", "anggaran", "laporan", "aktivitas"]);
    for (const terlarang of ["pasien", "pemeriksaan", "resep", "kasir", "stok", "terima", "opname", "pesanan", "persetujuan_pesanan", "selisih_stok", "pengaturan"] as const) expect(izin[terlarang]).toBe("none");
  });

  it("perawat_dan_keuangan_tidak_mendapat_hak_pimpinan", () => {
    for (const kunci of ["perawat", "keuangan"]) expect(izinEfektif([PAKET_BAWAAN[kunci].izin], {}).persetujuan_pimpinan).toBe("none");
  });

  it("migrasi_menambah_paket_pimpinan_yang_sama_dengan_seed_dan_idempoten", () => tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const k = crypto.randomUUID();
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "Klinik Lama", profilFasilitas: "ukk" });
    const sql0028 = readFileSync("drizzle/0028_peran_pimpinan.sql", "utf8");
    const sisip = sql0028.slice(sql0028.indexOf('INSERT INTO "paket"'));
    await tx.execute(sql.raw(sisip));
    await tx.execute(sql.raw(sisip));
    const baris = await tx.select().from(paket).where(and(eq(paket.klinikId, k), eq(paket.kunci, "pimpinan")));
    expect(baris).toHaveLength(1);
    expect(baris[0]).toMatchObject({ nama: "Pimpinan", jenis: "bawaan", izin: PAKET_BAWAAN.pimpinan.izin, halaman: PAKET_BAWAAN.pimpinan.halaman, menuHp: PAKET_BAWAAN.pimpinan.menuHp });
    expect(await tx.select().from(pengguna).where(eq(pengguna.klinikId, k))).toHaveLength(0); // tanpa pengguna otomatis
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; }));
});

describe("alur: Keuangan menyetujui di atas batas → Menunggu pimpinan → pimpinan memutuskan", () => {
  it("jalan_penuh_dengan_pin_nama_dari_akun_komitmen_baru_sesudah_pimpinan_dan_jejak_lengkap", () => dalamKlinik(async (c) => {
    const id = await ajukan(c);
    const hasil = await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    expect(hasil.tahap).toBe("menunggu_pimpinan");
    const b1 = await c.berkas(id);
    expect(b1).toMatchObject({ tahap: "menunggu_pimpinan", diputusOleh: c.wisnu.penggunaId, pimpinanOleh: null });
    expect(b1.nilaiMenunggu).toBeGreaterThan(BATAS_RENDAH_RP);
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).komitmen).toBe(0); // belum disetujui = belum komitmen

    await expect(c.jalankan(c.bu, "setujui_pimpinan", id, {})).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await expect(c.jalankan(c.bu, "setujui_pimpinan", id, { pin: "000000" })).rejects.toEqual(galat("PIN_SALAH"));
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
    const akhir = await c.jalankan(c.bu, "setujui_pimpinan", id, { pin: PIN, pimpinan: "Nama Palsu" });
    expect(akhir.tahap).toBe("disetujui");
    const b2 = await c.berkas(id);
    expect(b2).toMatchObject({ tahap: "disetujui", pimpinanOleh: c.bu.penggunaId, nilaiMenunggu: b1.nilaiMenunggu });
    expect(b2.pimpinanPada).toBeInstanceOf(Date);
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).komitmen).toBe(b1.nilaiMenunggu);
    expect((await detailBerkas(c.tx, c.k, id))!.pimpinan).toBe("bu"); // dari akun, bukan teks kiriman

    const jejak = (await catatan(c, id)).filter((r) => r.penggunaId === c.bu.penggunaId);
    expect(jejak).toHaveLength(1);
    expect(jejak[0]).toMatchObject({ jenis: "Belanja", sebelum: { tahap: "menunggu_pimpinan" }, sesudah: { tahap: "disetujui", pimpinan_id: c.bu.penggunaId } });
    expect(JSON.stringify(await catatan(c, id))).not.toContain("Nama Palsu");
  }));

  it("persetujuan_ganda_ditolak_dan_berkas_lanjut_seperti_disetujui_biasa_lewat_nota_keuangan", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    await c.jalankan(c.bu, "setujui_pimpinan", id, { pin: PIN });
    await expect(c.jalankan(c.pak, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    await expect(c.jalankan(c.bu, "kembalikan_pimpinan", id, { alasan: "x" })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    const [baris] = await c.tx.execute(sql`select id from baris_belanja where berkas_id = ${id}`);
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek", sumber: "dana_belanja", baris: [{ baris_id: baris.id, jumlah: 100, harga: 200 }] });
    expect((await c.berkas(id)).tahap).toBe("dibelanjakan");
  }));

  it("pimpinan_mengembalikan_dengan_alasan_wajib_lalu_keuangan_memutuskan_ulang", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    await expect(c.jalankan(c.bu, "kembalikan_pimpinan", id, { alasan: "   " })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.bu, "kembalikan_pimpinan", id, {})).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
    const hasil = await c.jalankan(c.bu, "kembalikan_pimpinan", id, { alasan: "Terlalu besar bulan ini" });
    expect(hasil.tahap).toBe("diajukan");
    expect(await c.berkas(id)).toMatchObject({ alasanPimpinan: "Terlalu besar bulan ini", diputusOleh: null, nilaiMenunggu: null, pimpinanOleh: null });
    expect((await catatan(c, id)).find((r) => r.penggunaId === c.bu.penggunaId)).toMatchObject({ alasan: "Terlalu besar bulan ini", sebelum: { tahap: "menunggu_pimpinan" }, sesudah: { tahap: "diajukan" } });
    await expect(c.jalankan(c.pak, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] }); // ulang: kembali menunggu pimpinan
    const b = await c.berkas(id);
    expect(b).toMatchObject({ tahap: "menunggu_pimpinan", alasanPimpinan: null });
  }));

  it("nilai_dibekukan_selama_menunggu_tak_ada_jalan_mengubah_baris_atau_membelanjakan", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    const [baris] = await c.tx.execute(sql`select id from baris_belanja where berkas_id = ${id}`);
    const nilai = (await c.berkas(id)).nilaiMenunggu;
    const percobaan: [SesiAksi, string, unknown][] = [
      [c.laila, "ubah", { baris_id: baris.id, qty: 1 }], [c.laila, "hapus", { baris_id: baris.id }], [c.laila, "tambah", { obat_id: crypto.randomUUID(), qty: 1 }],
      [c.laila, "reset", {}], [c.laila, "ajukan", {}], [c.wisnu, "kembalikan", { alasan: "x" }], [c.wisnu, "setujui", { pin: PIN, putusan: [] }],
      [c.wisnu, "pesan", { baris_id: baris.id, tempat: "Apotek X" }], [c.wisnu, "tidak_tersedia", { baris_id: baris.id }],
      [c.wisnu, "nota", { tempat_beli: "X", sumber: "dana_belanja", baris: [{ baris_id: baris.id, jumlah: 1, harga: 1 }] }],
    ];
    for (const [s, aksi, badan] of percobaan) await expect(c.jalankan(s, aksi, id, { pin: PIN, ...(badan as object) }), aksi).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    expect((await c.berkas(id)).nilaiMenunggu).toBe(nilai);
  }));

  it("keuangan_menarik_kembali_dengan_alasan_dan_boleh_memutuskan_ulang", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    await expect(c.jalankan(c.wisnu, "tarik", id, { alasan: " " })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    expect((await c.jalankan(c.wisnu, "tarik", id, { alasan: "Pimpinan berhalangan" })).tahap).toBe("diajukan");
    expect(await c.berkas(id)).toMatchObject({ diputusOleh: null, nilaiMenunggu: null });
    expect((await catatan(c, id)).at(-1)).toMatchObject({ alasan: "Pimpinan berhalangan", penggunaId: c.wisnu.penggunaId });
    await expect(c.jalankan(c.wisnu, "tarik", id, { alasan: "lagi" })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
  }));

  it("di_bawah_atau_tanpa_batas_perilaku_lama_langsung_disetujui", () => dalamKlinik(async (c) => {
    const id = await ajukan(c);
    expect((await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] })).tahap).toBe("disetujui");
    expect((await c.berkas(id)).pimpinanOleh).toBeNull();
  }, { batas: false }));

  it("tanpa_pemegang_hak_pimpinan_yang_bisa_menyetujui_keuangan_ditolak_dan_berkas_tetap_diajukan", () => dalamKlinik(async (c) => {
    const id = await ajukan(c);
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("TIDAK_ADA_PIMPINAN"));
    expect((await c.berkas(id)).tahap).toBe("diajukan");
  }, { pimpinan: false }));

  it("pemegang_satu_satunya_adalah_keuangan_sendiri_tetap_ditolak", () => dalamKlinik(async (c) => {
    await c.tx.update(pengguna).set({ izinOverride: { persetujuan_pimpinan: "setujui" } }).where(eq(pengguna.id, c.wisnu.penggunaId));
    const id = await ajukan(c);
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("TIDAK_ADA_PIMPINAN"));
  }, { pimpinan: false }));
});

describe("peran Pimpinan: otorisasi di server per aksi", () => {
  const SEMUA_AKSI = ["rutin", "mendesak", "saran", "tambah", "ubah", "hapus", "reset", "ajukan", "minta_mendesak", "talangan", "terima", "kembalikan", "setujui", "pesan", "tidak_tersedia", "nota", "ganti", "koreksi", "batas"];

  it("pimpinan_hanya_boleh_dua_aksi_tahap_pimpinan_semua_aksi_lain_tidak_ada_izin", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    for (const aksi of SEMUA_AKSI) await expect(c.jalankan(c.bu, aksi, aksi === "rutin" || aksi === "mendesak" || aksi === "minta_mendesak" || aksi === "talangan" || aksi === "batas" ? "baru" : id, { pin: PIN }), aksi).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.bu, "tarik", id, { alasan: "x" })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
  }));

  it("perawat_dan_keuangan_tidak_boleh_menyetujui_atau_mengembalikan_sebagai_pimpinan", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    for (const s of [c.laila, c.wisnu]) {
      await expect(c.jalankan(s, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
      await expect(c.jalankan(s, "kembalikan_pimpinan", id, { alasan: "x" })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    }
    await expect(c.jalankan(c.laila, "tarik", id, { alasan: "x" })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }));

  it("tahap_tak_bisa_dilompati_pimpinan_pada_draf_atau_diajukan_ditolak", () => dalamKlinik(async (c) => {
    const { id: draf } = await c.jalankan(c.laila, "rutin", "baru");
    await expect(c.jalankan(c.bu, "setujui_pimpinan", draf, { pin: PIN })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    const diajukan = await ajukan(c);
    await expect(c.jalankan(c.bu, "setujui_pimpinan", diajukan, { pin: PIN })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    expect((await c.berkas(diajukan)).tahap).toBe("diajukan");
  }));

  it("id_atau_aksi_tak_dikenal_ditolak_tanpa_efek", () => dalamKlinik(async (c) => {
    await expect(c.jalankan(c.bu, "setujui_pimpinan", "bukan-uuid", { pin: PIN })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    await expect(c.jalankan(c.bu, "setujui_pimpinan", crypto.randomUUID(), { pin: PIN })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    await expect(c.jalankan(c.bu, "jadi_pimpinan", crypto.randomUUID(), {})).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
  }));

  it("klinik_lain_tak_bisa_menyentuh_berkas_idor_tidak_ditemukan", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    const lain = crypto.randomUUID();
    await c.tx.insert(klinik).values({ id: lain, klinikId: lain, nama: "Klinik Lain", profilFasilitas: "ukk" });
    await c.tx.insert(paket).values({ klinikId: lain, jenis: "bawaan", kunci: "pimpinan", ...PAKET_BAWAAN.pimpinan });
    const asing = await c.buatPengguna(lain, "asing", "pimpinan");
    await expect(c.jalankan(asing, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    await expect(c.jalankan(asing, "kembalikan_pimpinan", id, { alasan: "x" })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    expect(await detailBerkas(c.tx, lain, id)).toBeNull();
    expect((await daftarBerkas(c.tx, lain, asing.izin, { status: "semua", halaman: 1 })).baris).toHaveLength(0);
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
  }));
});

describe("peran Pimpinan: pemisahan tugas", () => {
  it("yang_menyetujui_di_tahap_keuangan_tak_bisa_memutuskan_walau_punya_dua_peran", () => dalamKlinik(async (c) => {
    const ganda = await c.buatPengguna(c.k, "ganda", "keuangan", { persetujuan_pimpinan: "setujui" });
    const id = await ajukan(c);
    await c.jalankan(ganda, "setujui", id, { pin: PIN, putusan: [] });
    await expect(c.jalankan(ganda, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));
    await expect(c.jalankan(ganda, "kembalikan_pimpinan", id, { alasan: "x" })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));
    expect((await c.berkas(id)).tahap).toBe("menunggu_pimpinan");
    await c.jalankan(c.bu, "setujui_pimpinan", id, { pin: PIN }); // orang lain boleh
  }));

  it("yang_menyusun_atau_mengajukan_tak_bisa_memutuskan_walau_punya_hak_pimpinan", () => dalamKlinik(async (c) => {
    const penyusun = await c.buatPengguna(c.k, "penyusun", "perawat", { persetujuan_pimpinan: "setujui" });
    const id = await ajukan(c, penyusun);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    await expect(c.jalankan(penyusun, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));
    // berbeda: draf disusun satu orang, diajukan orang lain; keduanya tetap terlarang
    const pembuat = await c.buatPengguna(c.k, "pembuat", "perawat", { persetujuan_pimpinan: "setujui" });
    const { id: id2 } = await c.jalankan(pembuat, "rutin", "baru");
    const a = (await c.tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, c.k), sql`${obat.nama} like 'Ambroksol%'`)))[0].id;
    await c.jalankan(pembuat, "tambah", id2, { obat_id: a, qty: 50 });
    await c.jalankan(c.laila, "ajukan", id2);
    await c.jalankan(c.wisnu, "setujui", id2, { pin: PIN, putusan: [] });
    await expect(c.jalankan(pembuat, "setujui_pimpinan", id2, { pin: PIN })).rejects.toEqual(galat("PEMISAHAN_TUGAS_PIMPINAN"));
  }));

  it("tahap_keuangan_tak_bisa_dilakukan_pimpinan_walau_pimpinan_juga_perawat_tahap_keuangan_tetap_hak_keuangan", () => dalamKlinik(async (c) => {
    const id = await ajukan(c);
    await expect(c.jalankan(c.bu, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }));
});

describe("peran Pimpinan: antrean dan tampilan", () => {
  it("antrean_menunggu_persetujuan_anda_hanya_untuk_pemegang_hak_dan_hitungannya_benar", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    expect(await jumlahMenunggu(c.tx, c.k, c.bu.izin)).toBe(1);
    expect(await jumlahMenunggu(c.tx, c.k, c.wisnu.izin)).toBe(0);
    expect(await jumlahMenunggu(c.tx, c.k, c.laila.izin)).toBe(0);
    const anda = await daftarBerkas(c.tx, c.k, c.bu.izin, { status: "anda", halaman: 1 });
    expect(anda.baris.map((b) => b.id)).toEqual([id]);
    expect(anda.baris[0]).toMatchObject({ tahap: "menunggu_pimpinan", giliran: true });
    expect((await menungguOrangLain(c.tx, c.wisnu)).find((b) => b.id === id)?.ket).toBe("menunggu persetujuan pimpinan");
    expect((await menungguOrangLain(c.tx, c.bu)).some((b) => b.id === id)).toBe(false);
  }));

  it("nilai_di_daftar_dan_detail_memakai_nilai_beku_walau_harga_berubah_sesudahnya", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    const beku = (await c.berkas(id)).nilaiMenunggu!;
    await c.tx.execute(sql`update obat set harga_beli_acuan = harga_beli_acuan * 10 where klinik_id = ${c.k}`);
    const daftar = await daftarBerkas(c.tx, c.k, c.bu.izin, { status: "anda", halaman: 1 });
    expect(daftar.baris[0].nilai).toBe(beku);
  }));
});

describe("PIN pertama pengguna Pimpinan baru", () => {
  const SANDI = "sandi-uji-panjang";
  it("tanpa_pin_tak_bisa_menyetujui_lalu_menetapkan_sendiri_dengan_sandi_dan_hanya_sekali", () => dalamKlinik(async (c) => {
    const id = await menungguPimpinan(c);
    const [p] = await c.tx.select().from(paket).where(and(eq(paket.klinikId, c.k), eq(paket.kunci, "pimpinan")));
    const [u] = await c.tx.insert(pengguna).values({ klinikId: c.k, nama: "Baru", username: `baru-${c.k.slice(0, 6)}`, passwordHash: await hashSandi(SANDI), paketId: p.id }).returning();
    const baru: SesiAksi = { klinikId: c.k, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(p.izin)], {}) };
    await expect(c.jalankan(baru, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("PIN_BELUM_DIATUR"));
    const atur = (sandi: unknown, pin: unknown) => aturPinPertama(c.tx, c.k, u.id, sandi, pin, SEKARANG);
    await expect(atur(SANDI, "12")).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(atur("", PIN)).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(atur("salah", PIN)).rejects.toEqual(galat("SANDI_SALAH"));
    for (let i = 0; i < 3; i++) await expect(atur("salah", PIN)).rejects.toEqual(galat("SANDI_SALAH"));
    await expect(atur("salah", PIN)).rejects.toEqual(galat("PIN_TERKUNCI")); // lima kali salah: terkunci
    await expect(atur(SANDI, PIN)).rejects.toEqual(galat("PIN_TERKUNCI"));
    await c.tx.update(pengguna).set({ pinTerkunciSampai: null, pinGagal: 0 }).where(eq(pengguna.id, u.id));
    await atur(SANDI, "654321");
    await expect(atur(SANDI, "111111")).rejects.toEqual(galat("PIN_SUDAH_ADA")); // tidak bisa menimpa PIN yang ada
    await expect(c.jalankan(baru, "setujui_pimpinan", id, { pin: PIN })).rejects.toEqual(galat("PIN_SALAH"));
    expect((await c.jalankan(baru, "setujui_pimpinan", id, { pin: "654321" })).tahap).toBe("disetujui");
    expect(JSON.stringify(await catatan(c, id))).not.toContain("654321");
    expect(JSON.stringify(await c.tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.penggunaId, u.id)))).not.toContain("654321");
  }));

  it("tidak_menimpa_pin_pengguna_lain_dan_nonaktif_ditolak", () => dalamKlinik(async (c) => {
    await expect(aturPinPertama(c.tx, c.k, c.bu.penggunaId, "x", "123456", SEKARANG)).rejects.toEqual(galat("PIN_SUDAH_ADA"));
    await expect(aturPinPertama(c.tx, c.k, crypto.randomUUID(), "x", "123456", SEKARANG)).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
  }));
});

describe("peran Pimpinan: data kesehatan tertutup di lapisan layanan", () => {
  it("semua_layanan_tulis_pasien_menolak_pimpinan_dan_profil_tanpa_bagian_klinis", () => dalamKlinik(async (c) => {
    const tolak = (p: Promise<unknown>) => expect(p).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    const sesi = c.bu as never;
    await tolak(tambahMahasiswi(sesi, {} as never, SEKARANG, c.tx as never));
    await tolak(ubahBlok(sesi, "0", "diri", {}, SEKARANG, c.tx as never));
    await tolak(ubahStatus(sesi, "0", "aktif" as never, "alasan", SEKARANG, c.tx as never));
    await tolak(pratinjauImpor(sesi, "a", [], SEKARANG, c.tx as never));
    await tolak(terapkanImpor(sesi, "a", [], {}, SEKARANG, c.tx as never));
    await tolak(simpanKoreksi(sesi, "0", crypto.randomUUID(), { alasan: "x" } as never, c.tx as never));
    await tolak(ubahSurat(sesi, "0", crypto.randomUUID(), "batalkan" as never, "x", c.tx as never));
    const [m] = await c.tx.execute(sql`select nomor_identitas from pasien where klinik_id = ${c.k} limit 1`);
    const profil = await bacaProfil(sesi, String(m.nomor_identitas), c.tx as never);
    expect(profil.klinis).toBeUndefined(); // bagian kesehatan tidak dikirim sama sekali
    expect(JSON.stringify(profil)).not.toMatch(/alergi|riwayat/i);
  }));
});
