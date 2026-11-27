import { describe, expect, it } from "vitest";
import {
  adaGelar, cocokNim, formatHp, formatNim, hpSah, cariNimDiTeks, kamarSah, nimDariKode, linkWhatsApp, namaWali, pecahNim, rapikanNama, tanpaSapaan,
} from "./identitas";

describe("NIM", () => {
  it("format_ketikan_dan_pemindai", () => {
    expect(formatNim("20230325 32")).toBe("2023.03.2532");
    expect(formatNim("2023.03.25329999")).toBe("2023.03.2532");
    expect(formatNim("2024mb1234")).toBe("2024.MB.1234"); // kode huruf lolos setelah dibesarkan
    expect(formatNim("2023")).toBe("2023");
  });
  it("pecah_hanya_kode_prodi_yang_dikenal", () => {
    expect(pecahNim("2023.03.2532")).toMatchObject({ angkatan: 2023, urut: "2532", prodi: { nama: "Hukum Keluarga Islam" } });
    expect(pecahNim("2024.MB.1234")?.prodi.nama).toBe("Idad Lughawiy");
    expect(pecahNim("2023.99.2532")).toBeNull();
    expect(pecahNim("2023.03.253")).toBeNull();
    expect(pecahNim("2023-03-2532")).toBeNull();
  });
  it("cocok_awalan_atau_memuat_bila_4_atau_lebih", () => {
    expect(cocokNim("2022.03.1811", "2022")).toBe(true);
    expect(cocokNim("2022.03.1811", "1811")).toBe(true); // memuat
    expect(cocokNim("2022.03.1811", "18")).toBe(false); // terlalu pendek untuk memuat
    expect(cocokNim("2022.03.1811", "2022.03")).toBe(true);
    expect(cocokNim("2022.03.1811", "2")).toBe(false);
  });
});

describe("HP", () => {
  it("format_dan_ganti_62_jadi_0", () => {
    expect(formatHp("6281233011011")).toBe("0812-3301-1011");
    expect(formatHp("0812 3301 1011 99999")).toBe("0812-3301-10119");
    expect(formatHp("0812")).toBe("0812");
  });
  it("sah_08_lalu_8_sampai_11_angka", () => {
    expect(hpSah("0812-3301-1011")).toBe(true);
    expect(hpSah("0812-3301-10")).toBe(true); // 10 angka
    expect(hpSah("0812-3301")).toBe(false); // 8 angka
    expect(hpSah("0712-3301-1011")).toBe(false);
    expect(hpSah("0812-3301-1011-9999")).toBe(false); // 15 angka
  });
  it("tautan_wa_membuang_angka_nol_depan", () => {
    expect(linkWhatsApp("0812-3301-1011")).toBe("https://wa.me/628123301101" + "1");
  });
});

describe("nama", () => {
  it("sapaan_dibuang_tak_peka_huruf_besar", () => {
    expect(tanpaSapaan("Ibu Halimah")).toBe("Halimah");
    expect(tanpaSapaan("bpk. Slamet")).toBe("Slamet");
    expect(tanpaSapaan("Buk Siti")).toBe("Siti");
    expect(tanpaSapaan("Budi")).toBe("Budi"); // awalan "Bu" bukan sapaan tanpa spasi
    expect(namaWali({ hubungan: "Ayah", nama: "Slamet" })).toBe("Bapak Slamet");
    expect(namaWali({ hubungan: "Wali lain", nama: "Hadi" })).toBe("Hadi");
  });
  it("gelar_dan_sapaan_terdeteksi", () => {
    expect(adaGelar("Dr. Siti")).toBe(true);
    expect(adaGelar("Ns Laila")).toBe(true);
    expect(adaGelar("Ibu Siti")).toBe(true);
    expect(adaGelar("Hana Dewi")).toBe(false);
  });
  it("rapikan_kapital_tiap_kata", () => {
    expect(rapikanNama("  siti   AMINAH al-fatih ")).toBe("Siti Aminah Al-Fatih");
    expect(rapikanNama("imam syafi'i")).toBe("Imam Syafi'i");
  });
});

it("kamar_harus_sesuai_huruf_asrama", () => {
  expect(kamarSah("B-12", "B")).toBe(true);
  expect(kamarSah("B-12", "A")).toBe(false);
  expect(kamarSah("B12", "B")).toBe(false);
  expect(kamarSah("B-1234", "B")).toBe(false);
});

describe("nimDariKode: isi kode KTM belum pasti, NIM dicari di isinya", () => {
  it.each([
    ["2023.03.2532", "2023.03.2532"],
    ["2023032532", "2023.03.2532"],
    ["SEDIA:2024.MB.1111", "2024.MB.1111"],
    ["https://siakad.stdi.ac.id/ktm/verifikasi?nim=2023.03.2532&token=9f3a1c77b2e8&ts=1732700000", "2023.03.2532"],
    ['{"nim":"2022-33-0007","nama":"Maryam"}', "2022.33.0007"],
    ["STDI|2023.03.2532|Maryam Kamila", "2023.03.2532"],
  ])("%s", (isi, nim) => expect(nimDariKode(isi)).toBe(nim));
  it("kode_prodi_tak_dikenal_dan_isi_tanpa_nim_dipakai_seperti_ketikan", () => {
    expect(nimDariKode("2023.99.2532")).toBe("2023.99.2532"); // tak lolos pecahNim, jatuh ke format biasa
    expect(nimDariKode("2023")).toBe("2023");
  });
});

describe("cariNimDiTeks: keluaran OCR kartu", () => {
  it("angka_tercetak_dengan_spasi_atau_titik_dan_derau_di_sekitarnya", () => {
    expect(cariNimDiTeks("SEKOLAH TINGGI\nMARYAM KAMILA\n2023 03 2532\nBerlaku s.d. 2027")).toBe("2023.03.2532");
    expect(cariNimDiTeks("NIM : 2023.03.2532")).toBe("2023.03.2532");
    expect(cariNimDiTeks("NIM 2022 33 0007 Prodi HES")).toBe("2022.33.0007");
  });
  it("nomor_lain_yang_mirip_tidak_dianggap_nim", () => {
    expect(cariNimDiTeks("HP 0812 3456 7890\nNIK 3273010101010001")).toBeNull();
    expect(cariNimDiTeks("2023 99 2532")).toBeNull(); // prodi tak dikenal
  });
});
