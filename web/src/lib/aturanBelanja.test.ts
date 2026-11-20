import { describe, expect, it } from "vitest";
import { AMBANG_PIN_RUPIAH, adaAksi, bacaEd, bolehMemutuskanSebagaiPimpinan, formatNomor, perluPemisahanTugas, tingkatAksi, topengEd, yymmDari } from "./aturanBelanja";
import { bulanTahun, tambahHari, tglPendek } from "./tanggal";

const NOV_2026 = new Date("2026-11-09T03:00:00Z");

describe("tingkat konfirmasi", () => {
  it("uang dan persetujuan = PIN; ajukan/terima = dialog; edit draf langsung", () => {
    expect(tingkatAksi("setujui")).toBe(2);
    expect(tingkatAksi("ganti")).toBe(2);
    expect(tingkatAksi("ajukan")).toBe(1);
    expect(tingkatAksi("ubah")).toBe(0);
  });
  it("nota dan talangan naik ke PIN mulai ambang besar", () => {
    expect(tingkatAksi("nota", AMBANG_PIN_RUPIAH - 1)).toBe(1);
    expect(tingkatAksi("nota", AMBANG_PIN_RUPIAH)).toBe(2);
    expect(tingkatAksi("talangan", AMBANG_PIN_RUPIAH)).toBe(2);
    expect(tingkatAksi("setujui", 0)).toBe(2);
  });
  it("hanya aksi dikenal", () => {
    expect(adaAksi("setujui")).toBe(true);
    expect(adaAksi("toString")).toBe(false);
  });
});

describe("nomor", () => {
  it("PB-yymm-urut dua digit, tidak patah di atas 99", () => {
    expect(formatNomor("PB", "2611", 1)).toBe("PB-2611-01");
    expect(formatNomor("NT", "2611", 12)).toBe("NT-2611-12");
    expect(formatNomor("NT", "2611", 123)).toBe("NT-2611-123");
    expect(yymmDari("2026-11-09")).toBe("2611");
  });
});

describe("ED bb/tt", () => {
  it("harus sesudah bulan ini; tersimpan hari terakhir bulan", () => {
    expect(bacaEd("12/26", NOV_2026)).toBe("2026-12-31");
    expect(bacaEd("02/28", NOV_2026)).toBe("2028-02-29");
    expect(bacaEd("11/26", NOV_2026)).toBeNull();
    expect(bacaEd("10/26", NOV_2026)).toBeNull();
  });
  it("bentuk salah ditolak", () => {
    for (const t of ["", "1/27", "13/27", "00/27", "12/2027", "12-27", "ab/cd"]) expect(bacaEd(t, NOV_2026), t).toBeNull();
  });
});

describe("topeng ED saat mengetik", () => {
  it("angka saja; digit pertama > 1 diberi 0; bulan di luar 01-12 dipotong; / otomatis", () => {
    expect(topengEd("3")).toBe("03");
    expect(topengEd("1")).toBe("1");
    expect(topengEd("13")).toBe("1");
    expect(topengEd("00")).toBe("0");
    expect(topengEd("122")).toBe("12/2");
    expect(topengEd("1227")).toBe("12/27");
    expect(topengEd("12/27xx9")).toBe("12/27");
    expect(topengEd("327")).toBe("03/27");
    expect(topengEd("")).toBe("");
  });
});

describe("pemisahan tugas", () => {
  it("berlaku mulai dua pengguna aktif", () => {
    expect(perluPemisahanTugas(1)).toBe(false);
    expect(perluPemisahanTugas(2)).toBe(true);
  });
});

describe("tanggal", () => {
  it("tglPendek, tambahHari, bulanTahun", () => {
    expect(tglPendek("2026-11-09")).toBe("Sen 9 Nov");
    expect(tambahHari("2026-11-28", 5)).toBe("2026-12-03");
    expect(bulanTahun("2026-11-09")).toBe("November 2026");
  });
});

describe("pemisahan tugas tahap pimpinan", () => {
  const berkas = { createdBy: "penyusun", diajukanOleh: "pengaju", diputusOleh: "keuangan" };
  it("menolak penyusun, pengaju, dan penyetuju tahap keuangan; menerima orang lain", () => {
    for (const orang of ["penyusun", "pengaju", "keuangan"]) expect(bolehMemutuskanSebagaiPimpinan(berkas, orang)).toBe(false);
    expect(bolehMemutuskanSebagaiPimpinan(berkas, "pimpinan")).toBe(true);
    expect(bolehMemutuskanSebagaiPimpinan({ createdBy: null, diajukanOleh: null, diputusOleh: null }, "pimpinan")).toBe(true);
  });
});

describe("tingkat aksi pimpinan", () => {
  it("menyetujui sebagai pimpinan memakai PIN; mengembalikan dan menarik cukup dialog", () => {
    expect(tingkatAksi("setujui_pimpinan")).toBe(2);
    expect(tingkatAksi("kembalikan_pimpinan")).toBe(1);
    expect(tingkatAksi("tarik")).toBe(1);
  });
});
