import { describe, expect, it } from "vitest";
import { bacaCsv, bersihkanBaris, galatPemetaan, normalisasiTanggal, prodiDariTeks, tebakPemetaan } from "./impor";

describe("CSV", () => {
  it("kutip_koma_dan_baris_baru_dalam_sel", () => {
    expect(bacaCsv('a,b\n"x, y","baris\nbaru"\r\n"kutip ""dua""",z')).toEqual([["a", "b"], ["x, y", "baris\nbaru"], ['kutip "dua"', "z"]]);
  });
  it("pemisah_titik_koma_dan_bom_dikenali_baris_kosong_dibuang", () => {
    expect(bacaCsv("﻿NIM;Nama\n2022.03.1811;Aisyah\n\n")).toEqual([["NIM", "Nama"], ["2022.03.1811", "Aisyah"]]);
  });
});

describe("pemetaan kolom", () => {
  it("menebak_dari_kamus_nama_kolom", () => {
    const header = ["NIM", "Nama Mahasiswa", "Prodi", "Thn Masuk", "Alamat Asal", "Nama Ortu", "HP Ortu", "Kelas", "Status Akademik", "Tgl Lahir", "No HP"];
    expect(tebakPemetaan(header)).toEqual(["nim", "nama", "prodi", "angkatan", "alamat", "namaWali", "hpWali", "", "status", "tanggalLahir", "hp"]);
  });
  it("bidang_ganda_dan_kolom_wajib_hilang_dilaporkan", () => {
    expect(galatPemetaan(["nim", "nim", "nama"])).toEqual(expect.arrayContaining([expect.stringMatching(/NIM dipetakan lebih dari sekali/), expect.stringMatching(/Kolom wajib belum dipetakan.*Tanggal lahir/)]));
    expect(galatPemetaan(["nim", "nama", "tanggalLahir", "hp", "namaWali", "hpWali"])).toEqual([]);
  });
});

describe("rapikan sel", () => {
  it("nim_hp_nama_tanggal_dinormalkan", () => {
    expect(bersihkanBaris(["2022031811", " aisyah rahmawati ", "6281233011011", "05/05/2003", "Ibu Halimah", ""], ["nim", "nama", "hp", "tanggalLahir", "namaWali", "alamat"]))
      .toEqual({ nim: "2022.03.1811", nama: "Aisyah Rahmawati", hp: "0812-3301-1011", tanggalLahir: "2003-05-05", namaWali: "Halimah" });
  });
  it("tanggal_tak_dikenal_dibiarkan_agar_ditolak_validasi", () => {
    expect(normalisasiTanggal("kemarin")).toBe("kemarin");
    expect(normalisasiTanggal("5-5-2003")).toBe("2003-05-05");
  });
  it("prodi_dari_nama_singkatan_atau_kode", () => {
    expect(prodiDariTeks("hki")?.kode).toBe("03");
    expect(prodiDariTeks("Bahasa & Sastra Arab")?.singkatan).toBe("BSA");
    expect(prodiDariTeks("MB")?.nama).toBe("Idad Lughawiy");
    expect(prodiDariTeks("Kedokteran")).toBeUndefined();
  });
});
