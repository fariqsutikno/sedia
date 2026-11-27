import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { batch, mutasiStok, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { antrean, kunjungan } from "../../db/schema/pasien";
import { isiPenyakitBawaan } from "../katalog/penyakit";
import { tambahPasien } from "../pasien/pasien";
import { catatMutasi } from "../stok/mutasi";
import { Masukan } from "../belanja/masukan";
import * as a from "./antrean";
import { bacaDraf, selesaikan, simpanDraf, type Draf } from "./kunjungan";
import { bacaHalamanPemeriksaan } from "./halaman";
import { ATURAN_PAKAI } from "../../lib/acuanPemeriksaan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-09T02:16:00Z");
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Ns. Laila", username: "laila", passwordHash: "x" }).returning();
    await isiPenyakitBawaan(tx, k);
    await fn(tx, k, u.id);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
const orang = (tx: Tx, k: string, u: string, nim: string, alergi: string[] = []) =>
  tambahPasien(k, { jenis: "mahasiswi", nomorIdentitas: nim, nama: `Mhs ${nim}`, unit: "Prodi", sumber: "manual", alergi }, [], u, tx);
async function obatDenganBatch(tx: Tx, k: string, golongan: "bebas" | "keras" = "bebas", nama = "Parasetamol 500 mg") {
  const [o] = await tx.insert(obat).values({ klinikId: k, nama, golonganObat: golongan, satuanJual: "tablet" }).returning();
  const masuk = async (noBatch: string, ed: string, n: number) => {
    const [b] = await tx.insert(batch).values({ klinikId: k, obatId: o.id, noBatch, ed, hargaBeli: 100 }).returning();
    await catatMutasi(tx, { klinikId: k, batchId: b.id, jenis: "masuk", jumlah: n, dokumenJenis: "uji", dokumenId: crypto.randomUUID(), olehId: null });
    return b;
  };
  return { o, masuk };
}
const draf = (o: Partial<Draf> = {}): Draf => ({
  vital: {}, keluhan: "batuk", kode: ["J06.9"], obat: [], tindakan: [], catatan: "", hasil: "kembali", hariSurat: 1, rujukTujuan: "", alasanRujuk: "", kabariWali: false, ...o,
});

describe("antrean", () => {
  it("nomor_berurut_dan_orang_sama_tidak_dobel", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const [x, y] = [await orang(tx, k, u, "1"), await orang(tx, k, u, "2")];
    const a1 = await a.daftarkan(tx, p, x.id, SEKARANG);
    const a2 = await a.daftarkan(tx, p, y.id, SEKARANG);
    expect([a1.urut, a2.urut]).toEqual([1, 2]);
    expect((await a.daftarkan(tx, p, x.id, SEKARANG)).id).toBe(a1.id);
  }));

  it("panggil_lain_menjeda_yang_diperiksa_ke_depan_antrean", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const ids = [] as string[];
    for (const nim of ["1", "2", "3"]) ids.push((await a.daftarkan(tx, p, (await orang(tx, k, u, nim)).id, SEKARANG)).id);
    await a.panggil(tx, p, ids[0], SEKARANG);
    await a.panggil(tx, p, ids[1], SEKARANG);
    const h = await bacaHalamanPemeriksaan(tx, k, SEKARANG);
    expect(h.aktif?.id).toBe(ids[1]);
    expect(h.menunggu.map((r) => r.id)).toEqual([ids[0], ids[2]]);
    await expect(a.panggil(tx, p, ids[1], SEKARANG)).rejects.toMatchObject({ kode: "TAHAP_TIDAK_SESUAI" });
  }));

  it("jeda_menyimpan_isian_dan_panggil_lagi_mengembalikannya", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await simpanDraf(tx, p, id, draf({ keluhan: "pusing" }));
    await a.jeda(tx, p, id);
    await a.panggil(tx, p, id, SEKARANG);
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).aktif?.draf.keluhan).toBe("pusing");
  }));

  it("lewati_lalu_panggil_lagi_dan_batal_tidak_kembali", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.lewati(tx, p, id);
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).dilewati).toHaveLength(1);
    await a.panggil(tx, p, id, SEKARANG);
    await a.batalkan(tx, p, id, "Tercatat dua kali");
    const h = await bacaHalamanPemeriksaan(tx, k, SEKARANG);
    expect([h.aktif, h.menunggu, h.dilewati, h.selesai]).toEqual([null, [], [], []]);
  }));
});

describe("selesai", () => {
  it("stok_keluar_ED_terdekat_dulu_dan_kunjungan_selesai", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { o, masuk } = await obatDenganBatch(tx, k);
    const lama = await masuk("LAMA", "2026-12-31", 4);
    const baru = await masuk("BARU", "2027-12-31", 10);
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await selesaikan(tx, p, id, draf({ obat: [{ obatId: o.id, jumlah: 6, aturan: "3×1 sesudah makan" }] }), SEKARANG);
    const keluar = await tx.select().from(mutasiStok).where(and(eq(mutasiStok.klinikId, k), eq(mutasiStok.jenis, "keluar_resep")));
    expect(keluar.map((m) => [m.batchId, Number(m.jumlah)]).sort()).toEqual([[lama.id, -4], [baru.id, -2]].sort());
    const [kj] = await tx.select().from(kunjungan).where(eq(kunjungan.klinikId, k));
    expect(kj.status).toBe("selesai");
    expect((await tx.select().from(antrean).where(eq(antrean.id, id)))[0].status).toBe("selesai");
    const h = await bacaHalamanPemeriksaan(tx, k, SEKARANG);
    expect(h.selesai).toHaveLength(1);
    expect(h.obat.find((x) => x.id === o.id)?.stok).toBe(8);
  }));

  it("kartu_BERIKUTNYA_membawa_kunjungan_terakhir_orang_yang_menunggu", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { o, masuk } = await obatDenganBatch(tx, k);
    await masuk("B1", "2027-12-31", 10);
    const x = await orang(tx, k, u, "1");
    const { id } = await a.daftarkan(tx, p, x.id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await selesaikan(tx, p, id, draf({ obat: [{ obatId: o.id, jumlah: 2, aturan: "3×1 sesudah makan" }] }), SEKARANG);
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).berikutTerakhir).toBeNull(); // tidak ada yang menunggu
    const lagi = await a.daftarkan(tx, p, x.id, SEKARANG);
    const h = await bacaHalamanPemeriksaan(tx, k, SEKARANG);
    expect(h.menunggu[0].id).toBe(lagi.id);
    expect(h.berikutTerakhir).toMatchObject({ kode: ["J06.9"], obat: [{ nama: "Parasetamol 500 mg", jumlah: 2 }] });
  }));

  it("jumlah_yang_bisa_dicari_menghitung_orang_aktif_per_jenis", () => dalamTx(async (tx, k, u) => {
    await orang(tx, k, u, "1");
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).dicari).toEqual({ mahasiswi: 1, pegawai: 0 });
  }));

  it("ditolak_tanpa_kode_alergi_obat_keras_stok_kurang_dan_rujuk_tanpa_alasan", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { o, masuk } = await obatDenganBatch(tx, k, "bebas", "Amoksisilin 500 mg");
    await masuk("B", "2027-12-31", 2);
    const keras = await obatDenganBatch(tx, k, "keras", "Omeprazol 20 mg");
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1", ["amoksisilin"])).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    const baris = (obatId: string, jumlah: number) => [{ obatId, jumlah, aturan: "3×1 sesudah makan" as const }];
    await expect(selesaikan(tx, p, id, draf({ kode: [] }), SEKARANG)).rejects.toMatchObject({ kode: "PEMERIKSAAN_TIDAK_SAH" });
    await expect(selesaikan(tx, p, id, draf({ hasil: "rujuk" }), SEKARANG)).rejects.toThrow("Tulis alasan rujukan dulu.");
    await expect(selesaikan(tx, p, id, draf({ obat: baris(o.id, 1) }), SEKARANG)).rejects.toThrow("alergi amoksisilin");
    await expect(selesaikan(tx, p, id, draf({ obat: baris(keras.o.id, 1) }), SEKARANG)).rejects.toThrow("pelimpahan dokter");
  }));

  it("stok_kurang_ditolak", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { o, masuk } = await obatDenganBatch(tx, k);
    await masuk("B", "2027-12-31", 3);
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await expect(selesaikan(tx, p, id, draf({ obat: [{ obatId: o.id, jumlah: 5, aturan: "3×1 sesudah makan" }] }), SEKARANG)).rejects.toMatchObject({ kode: "STOK_TIDAK_CUKUP" });
  }));
});

describe("permintaan tak terlayani", () => {
  it("selisih_diminta_dan_diberikan_tercatat_dan_hilang_bila_dipenuhi_atau_obat_asing", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { o, masuk } = await obatDenganBatch(tx, k);
    await masuk("B", "2027-12-31", 10);
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    const baris = { obatId: o.id, aturan: "3×1 sesudah makan" };
    const baca = async () => (await tx.select().from(kunjungan).where(eq(kunjungan.klinikId, k)))[0].takTerlayani;

    await simpanDraf(tx, p, id, draf({ obat: [{ ...baris, jumlah: 10 }], takTerlayani: [{ obatId: o.id, diminta: 15 }] }));
    expect(await baca()).toEqual([{ obatId: o.id, diminta: 15, diberikan: 10 }]);

    await simpanDraf(tx, p, id, draf({ obat: [], takTerlayani: [{ obatId: o.id, diminta: 15 }] })); // diganti obat lain
    expect(await baca()).toEqual([{ obatId: o.id, diminta: 15, diberikan: 0 }]);

    await simpanDraf(tx, p, id, draf({ obat: [{ ...baris, jumlah: 15 }], takTerlayani: [{ obatId: o.id, diminta: 15 }] }));
    expect(await baca()).toEqual([]);

    await expect(simpanDraf(tx, p, id, draf({ takTerlayani: [{ obatId: crypto.randomUUID(), diminta: 5 }] }))).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
  }));
});

describe("bacaDraf", () => {
  const badan = { vital: { suhu: "38" }, keluhan: " batuk ", kode: ["J06.9"], obat: [], tindakan: ["Kompres"], catatan: "", hasil: "istirahat", hari_surat: 2, rujuk_tujuan: "", alasan_rujuk: "", kabari_wali: false };
  it("membaca_isi_valid_dan_menolak_hasil_asing", () => {
    expect(bacaDraf(Masukan.dari(badan), ATURAN_PAKAI)).toMatchObject({ keluhan: "batuk", hariSurat: 2, vital: { suhu: "38" } });
    expect(() => bacaDraf(Masukan.dari({ ...badan, hasil: "asing" }), ATURAN_PAKAI)).toThrow();
  });
});

import { kerjakanAksiPemeriksaan } from "./aksi";
import { KUNCI_IZIN, type IzinPenuh } from "../auth/izin";
import { simpanBagian } from "../pengaturan/simpan";
import { pasien } from "../../db/schema/pasien";

const IZIN_PENUH = Object.fromEntries(KUNCI_IZIN.map((k) => [k, "kerjakan"])) as IzinPenuh;
const lewatAksi = (tx: Tx, k: string, u: string, nama: string, badan: object) =>
  kerjakanAksiPemeriksaan(tx as never, { klinikId: k, penggunaId: u, izin: IZIN_PENUH }, nama, badan, SEKARANG);

describe("darurat dan diwakilkan", () => {
  it("darurat_tamu_dibuat_langsung_diperiksa_nomor_D", () => dalamTx(async (tx, k, u) => {
    const h = await lewatAksi(tx, k, u, "darurat", { tamu_nama: "Ibu tamu" });
    expect(h.nomor).toBe("D-01");
    const [t] = await tx.select().from(pasien).where(and(eq(pasien.klinikId, k), eq(pasien.jenis, "tamu")));
    expect(t.nama).toBe("Ibu tamu");
    const [kj] = await tx.select().from(kunjungan).where(eq(kunjungan.klinikId, k));
    expect([kj.darurat, kj.status]).toEqual([true, "berjalan"]);
  }));

  it("diwakilkan_hanya_obat_bebas_maks_6_hasil_cukup_atau_datang", () => dalamTx(async (tx, k, u) => {
    const bebas = await obatDenganBatch(tx, k, "bebas", "Parasetamol 500 mg");
    await bebas.masuk("B", "2027-12-31", 50);
    const [terbatas] = await tx.insert(obat).values({ klinikId: k, nama: "Setirizin 10 mg", golonganObat: "bebas_terbatas", satuanJual: "tablet" }).returning();
    const [sakit, teman] = [await orang(tx, k, u, "1"), await orang(tx, k, u, "2")];
    const h = await lewatAksi(tx, k, u, "wakil", { pasien_id: sakit.id, pengambil_id: teman.id });
    expect(h.nomor).toBe("W-01");
    const badan = (o: Partial<Draf> & { hasil?: string }) => ({
      antrean_id: h.antreanId, vital: {}, keluhan: "batuk", kode: ["J06.9"], obat: [], tindakan: [], catatan: "", hasil: "cukup", hari_surat: 1, rujuk_tujuan: "", alasan_rujuk: "", kabari_wali: false, ...o,
    });
    const aturan = "3×1 sesudah makan";
    await expect(lewatAksi(tx, k, u, "selesai", badan({ hasil: "istirahat" }))).rejects.toMatchObject({ kode: "PEMERIKSAAN_TIDAK_SAH" });
    await expect(lewatAksi(tx, k, u, "selesai", badan({ obat: [{ obat_id: terbatas.id, jumlah: 1, aturan }] as never }))).rejects.toThrow("hanya obat bebas");
    await expect(lewatAksi(tx, k, u, "selesai", badan({ obat: [{ obat_id: bebas.o.id, jumlah: 7, aturan }] as never }))).rejects.toThrow("paling banyak 6");
    await lewatAksi(tx, k, u, "selesai", badan({ obat: [{ obat_id: bebas.o.id, jumlah: 6, aturan }] as never }));
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).selesai).toHaveLength(1);
  }));

  it("diwakilkan_mengikuti_daftar_obat_yang_boleh_di_pengaturan", () => dalamTx(async (tx, k, u) => {
    const bebas = await obatDenganBatch(tx, k, "bebas", "Parasetamol 500 mg");
    await bebas.masuk("B", "2027-12-31", 50);
    const terbatas = await obatDenganBatch(tx, k, "bebas", "Setirizin 10 mg");
    await tx.update(obat).set({ golonganObat: "bebas_terbatas" }).where(eq(obat.id, terbatas.o.id));
    await terbatas.masuk("T", "2027-12-31", 50);
    await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: IZIN_PENUH }, "wakil", { maks: 6, obat: [terbatas.o.id] }, SEKARANG);
    const [sakit, teman] = [await orang(tx, k, u, "1"), await orang(tx, k, u, "2")];
    const h = await lewatAksi(tx, k, u, "wakil", { pasien_id: sakit.id, pengambil_id: teman.id });
    const badan = (obatId: string) => ({
      antrean_id: h.antreanId, vital: {}, keluhan: "batuk", kode: ["J06.9"], tindakan: [], catatan: "", hasil: "cukup", hari_surat: 1, rujuk_tujuan: "", alasan_rujuk: "", kabari_wali: false,
      obat: [{ obat_id: obatId, jumlah: 2, aturan: "3×1 sesudah makan" }],
    });
    await expect(lewatAksi(tx, k, u, "selesai", badan(bebas.o.id))).rejects.toThrow("tidak termasuk obat yang boleh diambilkan teman");
    await lewatAksi(tx, k, u, "selesai", badan(terbatas.o.id));
    expect((await bacaHalamanPemeriksaan(tx, k, SEKARANG)).selesai).toHaveLength(1);
  }));
});

import { suratKunjungan } from "../../db/schema/pasien";
import { bacaSurat, cekSurat } from "./surat";

describe("surat", () => {
  it("istirahat_dan_rujuk_dapat_nomor_berurut_per_jenis_dan_bisa_dibaca_ulang", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const nomor: string[] = [];
    for (const [nim, hasil] of [["1", "istirahat"], ["2", "istirahat"], ["3", "rujuk"]] as const) {
      const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, nim)).id, SEKARANG);
      await a.panggil(tx, p, id, SEKARANG);
      await selesaikan(tx, p, id, draf({ hasil, hariSurat: 2, alasanRujuk: "demam 3 hari", rujukTujuan: "RS Citra Husada" }), SEKARANG);
    }
    for (const s of await tx.select().from(suratKunjungan).where(eq(suratKunjungan.klinikId, k)).orderBy(suratKunjungan.nomor)) nomor.push(s.nomor);
    expect(nomor).toEqual(["RJ-UKK/2026/11/0001", "SK-UKK/2026/11/0001", "SK-UKK/2026/11/0002"]);
    const [kj] = await tx.select().from(kunjungan).where(and(eq(kunjungan.klinikId, k), eq(kunjungan.hasil, "rujuk")));
    const surat = await bacaSurat(tx, k, kj.id, "https://sedia.test");
    expect(surat).toMatchObject({ jenis: "RJ", nomor: "RJ-UKK/2026/11/0001", tujuan: "RS Citra Husada", alasan: "demam 3 hari" });
    expect(surat?.qr).toContain("<svg");
  }));

  it("kunjungan_biasa_atau_diwakilkan_tanpa_surat", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await selesaikan(tx, p, id, draf(), SEKARANG);
    expect(await tx.select().from(suratKunjungan).where(eq(suratKunjungan.klinikId, k))).toHaveLength(0);
    expect(await cekSurat("SK-UKK/2099/01/9999", tx)).toBeNull();
  }));
});

import { nomorWa, tautanKabariWali } from "./kabari";
import { wali as tabelWali } from "../../db/schema/pasien";

describe("keamanan: batas klinik dan isian", () => {
  it("klinik_lain_tidak_bisa_membaca_surat_antrean_atau_kabari", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const lain = { klinikId: crypto.randomUUID(), penggunaId: u };
    const mhs = await orang(tx, k, u, "1");
    await tx.insert(tabelWali).values({ klinikId: k, pasienId: mhs.id, urutan: 1, hubungan: "Ibu", nama: "Halimah", hp: "0812-3301-1011", setujuDikabari: true });
    const { id } = await a.daftarkan(tx, p, mhs.id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await selesaikan(tx, p, id, draf({ hasil: "rujuk", alasanRujuk: "demam", rujukTujuan: "RS Citra Husada", kabariWali: true }), SEKARANG);
    const [kj] = await tx.select().from(kunjungan).where(eq(kunjungan.klinikId, k));
    expect(await bacaSurat(tx, lain.klinikId, kj.id, "https://x")).toBeNull();
    await expect(tautanKabariWali(tx, lain, kj.id)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(a.panggil(tx, lain, id, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    await expect(a.daftarkan(tx, lain, mhs.id, SEKARANG)).rejects.toMatchObject({ kode: "TIDAK_DITEMUKAN" });
    // klinik sendiri: tautan WhatsApp tanpa keluhan atau penyakit
    const w = await tautanKabariWali(tx, p, kj.id);
    expect(w.tautan).toMatch(/^https:\/\/wa\.me\/6281233011011\?text=/);
    expect(decodeURIComponent(w.tautan)).toContain("dirujuk ke RS Citra Husada");
    expect(decodeURIComponent(w.tautan)).not.toMatch(/batuk|demam|J06/i);
  }));

  it("jeda_menolak_obat_milik_klinik_lain_dan_kode_asing", () => dalamTx(async (tx, k, u) => {
    const p = { klinikId: k, penggunaId: u };
    const asing = await obatDenganBatch(tx, crypto.randomUUID());
    const { id } = await a.daftarkan(tx, p, (await orang(tx, k, u, "1")).id, SEKARANG);
    await a.panggil(tx, p, id, SEKARANG);
    await expect(simpanDraf(tx, p, id, draf({ obat: [{ obatId: asing.o.id, jumlah: 1, aturan: "3×1 sesudah makan" }] }))).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" });
    await expect(simpanDraf(tx, p, id, draf({ kode: ["BUKAN"] }))).rejects.toMatchObject({ kode: "DATA_TIDAK_SAH" }); // kode harus ada di Katalog
  }));

  it("nomor_wa_dinormalkan_dan_yang_aneh_ditolak", () => {
    expect(nomorWa("0812-3301-1011")).toBe("6281233011011");
    expect(nomorWa("+62 812 3301 1011")).toBe("6281233011011");
    expect(nomorWa("12345")).toBeNull();
    expect(nomorWa("0812abc")).toBeNull();
  });
});
