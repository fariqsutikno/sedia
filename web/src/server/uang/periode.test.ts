import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";
import type { Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { berkasBelanja, nota } from "../../db/schema/belanja";
import { pengguna } from "../../db/schema/orang";
import { pengaturanVersi } from "../../db/schema/pengaturan";
import { rekapBulanKas } from "../../lib/rumus/anggaran";
import { KUNCI_IZIN, type IzinPenuh } from "../auth/izin";
import { bacaVersi } from "../pengaturan/baca";
import { bacaPeriodeBerjalan, bacaTahunAnggaran } from "../pengaturan/periode";
import { simpanBagian } from "../pengaturan/simpan";
import { bacaBiaya } from "../biaya/baca";
import type { SesiAktif } from "../auth/sesi";
import { kerjakanAksiUang } from "./aksi";
import { anggaranBerlaku, catatDanaMasuk, tetapkanAnggaran } from "./anggaran";
import { bacaHalamanAnggaran } from "./halaman";
import { ringkasanAnggaran } from "./ringkasan";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const KEUANGAN = { ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), persetujuan_pesanan: "setujui" } as unknown as IzinPenuh;
class Rollback extends Error {}
async function dalamTx(fn: (tx: Tx, k: string, u: string, buatNota: (tanggal: string, nilai: number) => Promise<void>) => Promise<void>) {
  const k = crypto.randomUUID();
  await tdb.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.insert(klinik).values({ id: k, klinikId: k, nama: "UKK Uji", profilFasilitas: "ukk" });
    const [u] = await tx.insert(pengguna).values({ klinikId: k, nama: "Wisnu", username: "wisnu", passwordHash: "x" }).returning();
    const [berkas] = await tx.insert(berkasBelanja).values({ klinikId: k, no: "PB-0001", jenis: "rutin", judul: "Uji", tahap: "selesai" }).returning();
    let urut = 0;
    const buatNota = async (tanggal: string, nilai: number) => {
      urut += 1;
      await tx.insert(nota).values({ klinikId: k, no: `NT-${urut}`, berkasId: berkas.id, tempatBeli: "Apotek X", tanggal, nilai, sumber: "dana_belanja", dicatatOleh: u.id });
    };
    await fn(tx, k, u.id, buatNota);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}
/** Bulan mulai Juli yang sudah berlaku sejak 1 Juli 2026 (tahun 2026/2027). */
const berlakuJuli = (tx: Tx, k: string, u: string) =>
  tx.insert(pengaturanVersi).values({ klinikId: k, kunci: "periode", nomor: 1, berlakuMulai: "2026-07-01", isi: { bulanMulai: 7 }, apa: "Januari → Juli", oleh: u });
const sesi = (k: string, u: string) => ({ klinikId: k, klinikNama: "UKK Uji", penggunaId: u, izin: KEUANGAN }) as unknown as SesiAktif;
const NOV = new Date("2026-11-20T03:00:00Z");

describe("tahun anggaran mengikuti bulan mulai", () => {
  it("tanpa_pengaturan_tetap_tahun_kalender", () => dalamTx(async (tx, k, u, buatNota) => {
    await buatNota("2026-02-03", 100);
    await buatNota("2025-12-31", 900);
    await tetapkanAnggaran(k, { periode: await bacaTahunAnggaran(tx, k, "2026-11-20"), nilai: 1000, pembagian: "rata", tanggal: "2026-01-05", olehId: u }, tx);
    const h = await bacaHalamanAnggaran(tx, k, "UKK Uji", NOV);
    expect(h.periode).toMatchObject({ mulai: "2026-01-01", sampai: "2027-01-01", nama: "2026" });
    expect(h.urut).toBe(11);
    expect(h.belanjaPerBulan).toEqual([0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(h.ringkas).toMatchObject({ anggaran: 1000, terpakai: 100 });
  }));

  it("mulai_juli_anggaran_nota_dan_ringkasan_mengikuti_2026_2027", () => dalamTx(async (tx, k, u, buatNota) => {
    await berlakuJuli(tx, k, u);
    await buatNota("2026-06-30", 700); // tahun anggaran 2025/2026: tidak ikut
    await buatNota("2026-08-10", 100);
    await buatNota("2026-11-02", 50);
    await tetapkanAnggaran(k, { periode: await bacaTahunAnggaran(tx, k, "2026-11-20"), nilai: 12_000, pembagian: "rata", tanggal: "2026-07-05", olehId: u }, tx);
    await catatDanaMasuk(k, { tanggal: "2026-07-10", keterangan: "Pencairan pertama", jumlah: 500, olehId: u }, tx);
    await catatDanaMasuk(k, { tanggal: "2026-06-10", keterangan: "Tahun lalu", jumlah: 999, olehId: u }, tx);

    const h = await bacaHalamanAnggaran(tx, k, "UKK Uji", NOV);
    expect(h.periode).toMatchObject({ mulai: "2026-07-01", sampai: "2027-07-01", nama: "2026/2027", teks: "Juli 2026 – Juni 2027" });
    expect(h.urut).toBe(5); // November = bulan ke-5; bulan kalendernya tetap 11
    expect(h.bulanBerjalan).toBe(11);
    expect(h.belanjaPerBulan).toEqual([0, 100, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0]);
    expect(h.notaPerBulan.map((n) => n.jumlah)).toEqual([0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(h.ringkas).toMatchObject({ adaAnggaran: true, anggaran: 12_000, terpakai: 150, bulanBerjalan: 5 });
    expect(h.danaMasuk.map((d) => d.jumlah)).toEqual([500]);
    expect(rekapBulanKas(h.kas, 2026, 8)).toMatchObject({ keluar: 100 });
    expect((await ringkasanAnggaran(tx, k, NOV)).periode.nama).toBe("2026/2027");
    // Anggaran 2025/2026 (mulai 2026-01-01 berdasarkan data lama) tidak tercampur.
    expect(await anggaranBerlaku(k, "2026-01-01", tx)).toBeNull();
  }));

  it("lpj_hanya_bulan_selesai_tahun_anggaran_dan_tahun_kalender_bulannya_benar", () => dalamTx(async (tx, k, u) => {
    await berlakuJuli(tx, k, u);
    const s = { klinikId: k, penggunaId: u, izin: KEUANGAN };
    const lpj = (bulan: number) => kerjakanAksiUang(tx as never, s, "lpj", { bulan, tanggal: "2026-11-20", kepada: "Yayasan" }, NOV);
    await lpj(8);
    await expect(lpj(11)).rejects.toMatchObject({ kode: "UANG_TIDAK_SAH" }); // bulan berjalan
    await expect(lpj(5)).rejects.toMatchObject({ kode: "UANG_TIDAK_SAH" }); // Mei = tahun anggaran sebelumnya
    const sesudahTahunBaru = new Date("2027-02-10T03:00:00Z");
    await kerjakanAksiUang(tx as never, s, "lpj", { bulan: 1, tanggal: "2027-02-10", kepada: "Yayasan" }, sesudahTahunBaru);
    const h = await bacaHalamanAnggaran(tx, k, "UKK Uji", sesudahTahunBaru);
    expect(Object.keys(h.lpj).map(Number).sort((a, b) => a - b)).toEqual([1, 8]); // Januari 2027 dan Agustus 2026: satu tahun anggaran
    expect(h.urut).toBe(8);
  }));

  it("biaya_perkiraan_dan_bulan_lpj_mengikuti_tahun_anggaran", () => dalamTx(async (tx, k, u, buatNota) => {
    await berlakuJuli(tx, k, u);
    await buatNota("2026-09-15", 300);
    const b = await bacaBiaya(tx, sesi(k, u), NOV, { dari: "2026-07-01", sampai: "2026-11-20" }, 9);
    expect(b.tahunAnggaran.nama).toBe("2026/2027");
    expect(b.perkiraan.baris.map((x) => x.bulan)).toEqual([11, 12, 1, 2, 3, 4, 5, 6]); // sampai Juni, bukan Desember
    expect(b.lpj).toMatchObject({ bulan: 9, belanja: 300, akhirDiketahui: false });
    expect((await bacaBiaya(tx, sesi(k, u), NOV, { dari: "2026-07-01", sampai: "2026-11-20" }, 5)).lpj.bulan).toBe(11); // Mei bukan bagian tahun ini
  }));
});

describe("perubahan bulan mulai berlaku di tahun anggaran berikutnya", () => {
  it("disimpan_dengan_tanggal_berlaku_awal_tahun_berikutnya_dan_tahun_berjalan_tidak_berubah", () => dalamTx(async (tx, k, u, buatNota) => {
    await buatNota("2026-03-01", 100);
    await tetapkanAnggaran(k, { periode: await bacaTahunAnggaran(tx, k, "2026-11-20"), nilai: 1000, pembagian: "rata", tanggal: "2026-01-05", olehId: u }, tx);
    await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", { bulan_mulai: 7 }, NOV);
    expect((await bacaVersi(tx, k)).periode[0]).toMatchObject({ nomor: 1, berlakuMulai: "2027-01-01" });
    // anggaran, nota, dan LPJ 2026 tetap tampil benar
    const h = await bacaHalamanAnggaran(tx, k, "UKK Uji", NOV);
    expect(h.periode).toMatchObject({ mulai: "2026-01-01", nama: "2026" });
    expect(h.ringkas).toMatchObject({ anggaran: 1000, terpakai: 100 });
    // tahun peralihan Jan–Jun 2027, lalu 2027/2028
    const peralihan = new Date("2027-03-10T03:00:00Z");
    expect((await bacaHalamanAnggaran(tx, k, "UKK Uji", peralihan)).periode).toMatchObject({ mulai: "2027-01-01", sampai: "2027-07-01", nama: "2027" });
    expect((await bacaHalamanAnggaran(tx, k, "UKK Uji", new Date("2027-08-01T03:00:00Z"))).periode).toMatchObject({ mulai: "2027-07-01", nama: "2027/2028" });
    // kembali ke Januari sebelum berlaku: tanggal berlaku sama, versi terbaru menang, tidak ada perubahan nyata
    await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", { bulan_mulai: 1 }, NOV);
    expect((await bacaHalamanAnggaran(tx, k, "UKK Uji", peralihan)).periode).toMatchObject({ mulai: "2027-01-01", sampai: "2028-01-01", nama: "2027" });
  }));
});

describe("bacaPeriodeBerjalan (Pengaturan)", () => {
  it("berikut_hanya_ada_bila_perubahan_menunggu_berlaku", () => dalamTx(async (tx, k, u) => {
    
    expect((await bacaPeriodeBerjalan(tx, k, "2026-11-20")).berikut).toBeNull();
    await simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", { bulan_mulai: 7 }, NOV);
    const { berjalan, berikut } = await bacaPeriodeBerjalan(tx, k, "2026-11-20");
    expect([berjalan.teks, berikut?.teks, berikut?.nama]).toEqual(["Januari 2026 – Desember 2026", "Januari 2027 – Juni 2027", "2027"]);
  }));
});

describe("berlaku mulai sekarang", () => {
  const simpan = (tx: Tx, k: string, u: string, badan: object) => simpanBagian(tx as never, { klinikId: k, penggunaId: u, izin: KEUANGAN }, "periode", badan, NOV);
  it("tahun_berjalan_kosong_langsung_berlaku_di_awal_periode_baru_yang_memuat_hari_ini", () => dalamTx(async (tx, k, u) => {
    expect((await bacaPeriodeBerjalan(tx, k, "2026-11-20")).bolehSekarang).toBe(true);
    await simpan(tx, k, u, { bulan_mulai: 7, sekarang: true });
    expect((await bacaVersi(tx, k)).periode[0].berlakuMulai).toBe("2026-07-01");
    expect((await bacaTahunAnggaran(tx, k, "2026-11-20")).nama).toBe("2026/2027");
  }));
  it("tahun_berjalan_berisi_data_menolak_langsung_dan_tetap_bisa_menunggu", () => dalamTx(async (tx, k, u, buatNota) => {
    await buatNota("2026-03-01", 100);
    expect((await bacaPeriodeBerjalan(tx, k, "2026-11-20")).bolehSekarang).toBe(false);
    await expect(simpan(tx, k, u, { bulan_mulai: 7, sekarang: true })).rejects.toMatchObject({ kode: "PENGATURAN_TIDAK_SAH" });
    await simpan(tx, k, u, { bulan_mulai: 7 });
    expect((await bacaVersi(tx, k)).periode[0].berlakuMulai).toBe("2027-01-01");
  }));
});
