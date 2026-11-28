import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DATABASE_URL_TEST } from "../../db/env";

vi.stubEnv("DATABASE_URL", DATABASE_URL_TEST);
const { catatPendaftar, normalWa, periksaPendaftar } = await import("./daftarTunggu");
const { batasiPendaftaran } = await import("./batasLaju");

const sql = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
afterAll(() => sql.end());
beforeAll(() => sql`select 1 from prospek limit 1`); // gagal jelas bila migrasi belum dijalankan
beforeEach(() => sql`delete from prospek`);

const isian = { nama: "Rina", fasilitas: "UKK Pondok", jenisLayanan: "Klinik pratama", wa: "+62 812 3456 7890", kota: "Jember", izin: true };

describe("daftar tunggu", () => {
  it("nomor_dinormalkan_ke_08", () => {
    expect(normalWa("+62 812-3456-7890")).toBe("081234567890");
    expect(periksaPendaftar(isian).wa).toBe("081234567890");
  });

  it("menolak_tanpa_izin_jenis_asing_atau_nomor_salah", () => {
    for (const buruk of [{ ...isian, izin: false }, { ...isian, jenisLayanan: "Apotek" }, { ...isian, wa: "12345" }, { ...isian, nama: " " }]) {
      expect(() => periksaPendaftar(buruk)).toThrow();
    }
  });

  it("daftar_ulang_dengan_nomor_sama_menaikkan_hitungan_bukan_baris", async () => {
    expect(await catatPendaftar(periksaPendaftar(isian))).toEqual({ baru: true });
    expect(await catatPendaftar(periksaPendaftar({ ...isian, kota: "Malang" }))).toEqual({ baru: false });
    const baris = await sql`select kota, jumlah_pengajuan from prospek`;
    expect(baris).toHaveLength(1);
    expect([baris[0].kota, baris[0].jumlah_pengajuan]).toEqual(["Malang", 2]);
  });

  it("tidak_lanjut_kembali_ke_baru_saat_daftar_ulang", async () => {
    await catatPendaftar(periksaPendaftar(isian));
    await sql`update prospek set status = 'Tidak lanjut'`;
    await catatPendaftar(periksaPendaftar(isian));
    expect((await sql`select status from prospek`)[0].status).toBe("Baru");
  });

  it("pembatas_menolak_percobaan_keenam_dalam_jendela", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) batasiPendaftaran("1.2.3.4", t + i);
    expect(() => batasiPendaftaran("1.2.3.4", t + 10)).toThrow();
    expect(() => batasiPendaftaran("1.2.3.4", t + 11 * 60_000)).not.toThrow();
  });
});
