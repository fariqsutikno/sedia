import { describe, expect, it } from "vitest";
import { BIDANG_BARU, pecahBarcode, angkaDariTeks, edDariTeks, galatPemetaanBaru, golonganDariTeks, jenisPemasokDariTeks, tebakPemetaanBaru, templatCsv } from "./bidang";

describe("impor stok, katalog, pemasok: lib", () => {
  it("ed_dari_beberapa_bentuk_dan_menolak_yang_mustahil", () => {
    expect(edDariTeks("2027-09")).toBe("2027-09-30");
    expect(edDariTeks("09/2027")).toBe("2027-09-30");
    expect(edDariTeks("02/28")).toBe("2028-02-29");
    expect(edDariTeks("30/09/2027")).toBe("2027-09-30");
    expect(edDariTeks("2027-02-30")).toBeNull();
    expect(edDariTeks("2027-13")).toBeNull();
    expect(edDariTeks("besok")).toBeNull();
  });
  it("ed_dengan_nama_bulan_inggris_dan_indonesia", () => {
    expect(edDariTeks("DEC 27")).toBe("2027-12-31");
    expect(edDariTeks("DES 2027")).toBe("2027-12-31");
    expect(edDariTeks("12/2027")).toBe("2027-12-31");
    expect(edDariTeks("feb-28")).toBe("2028-02-29");
    expect(edDariTeks("abc 27")).toBeNull();
  });
  it("ed_dari_cetakan_label_nyata", () => {
    expect(edDariTeks("062027")).toBe("2027-06-30");
    expect(edDariTeks("06 2027")).toBe("2027-06-30");
    expect(edDariTeks("2027/06")).toBe("2027-06-30");
    expect(edDariTeks("EXP: 06/2027")).toBe("2027-06-30");
    expect(edDariTeks("Exp. Date: 05.2028")).toBe("2028-05-31");
    expect(edDariTeks("ED 10-2026")).toBe("2026-10-31");
    expect(edDariTeks("Juni 2027")).toBe("2027-06-30");
    expect(edDariTeks("AGUSTUS 27")).toBe("2027-08-31");
    expect(edDariTeks("120628")).toBeNull(); // hhbbtt, bukan bb/tttt
  });
  it("sel_barcode_dipecah_per_kode", () => {
    expect(pecahBarcode(" 8991234567891 ; 036000291452|;")).toEqual(["8991234567891", "036000291452"]);
    expect(pecahBarcode("")).toEqual([]);
    expect(BIDANG_BARU.katalog.find((b) => b.id === "barcode")?.wajib).toBe(false);
  });
  it("angka_indonesia", () => {
    expect([angkaDariTeks("1.250"), angkaDariTeks("Rp 2.000"), angkaDariTeks("1250,5"), angkaDariTeks("200"), angkaDariTeks("1.250,75")]).toEqual([1250, 2000, 1250.5, 200, 1250.75]);
    expect(angkaDariTeks("dua")).toBeNull();
    expect(angkaDariTeks("-5")).toBeNull();
  });
  it("golongan_dan_jenis_dari_label_atau_kode", () => {
    expect(golonganDariTeks("Bebas terbatas")).toBe("bebas_terbatas");
    expect(golonganDariTeks("Obat keras")).toBe("keras");
    expect(golonganDariTeks("narkotika")).toBeUndefined();
    expect(jenisPemasokDariTeks("Apotek")).toBe("apotek_rekanan");
    expect(jenisPemasokDariTeks("PBF")).toBe("pbf");
  });
  it("tebakan_kolom_tidak_memakai_bidang_dua_kali_dan_wajib_diperiksa", () => {
    const peta = tebakPemetaanBaru(["Nama Barang", "No Batch", "Exp", "Qty", "Harga", "Lokasi Rak"], BIDANG_BARU.stok);
    expect(peta).toEqual(["obat", "noBatch", "ed", "jumlah", "hargaBeli", ""]);
    expect(galatPemetaanBaru(peta, BIDANG_BARU.stok)).toEqual([]);
    expect(galatPemetaanBaru(["obat", "obat"], BIDANG_BARU.stok).join(" ")).toMatch(/lebih dari sekali.*Kolom wajib belum dipetakan/);
  });
  it("templat_memuat_judul_dan_contoh_dengan_kutip_bila_perlu", () => {
    expect(templatCsv([{ label: "A", contoh: "x,y" }, { label: "B", contoh: "z" }])).toBe('﻿A,B\r\n"x,y",z\r\n');
  });
});
