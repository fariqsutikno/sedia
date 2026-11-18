import { describe, expect, it } from "vitest";
import { inisialNama, kalimatPerubahan, perangkatDari, rapikanTeks, warnaOrang } from "./kalimatAktivitas";

const UA_PC = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0 Safari/537.36";
const UA_HP = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0 Mobile Safari/537.36";

describe("kalimatPerubahan", () => {
  it.each([
    [null, { device: UA_PC, ip: "unknown" }, null, "Dari PC UKK"],
    [null, { device: UA_HP, ip: "10.0.0.7" }, null, "Dari HP, IP 10.0.0.7"],
    [null, { diterima_sendiri: false }, null, "Diterima sendiri: Tidak"],
    [null, { disetujui_sendiri: true }, null, "Disetujui sendiri: Ya"],
    [{ status: "SIAP_PAKAI" }, { status: "PERLU_DIPAKAI_DULU" }, "Siap pakai", "Perlu dipakai dulu"],
    [{ stok: 0 }, { stok: 300 }, "0", "300"],
    [null, { nilai: 15000000, pembagian: "pola" }, null, "Nilai: Rp 15.000.000, Pembagian: pola"],
    [{ batas: 500000 }, { batas: null }, "Rp 500.000", "kosong"],
    ["—", "", null, null],
    [undefined, [], null, null],
    ["Tidak ada", "Amoksisilin", "Tidak ada", "Amoksisilin"],
    [null, "Rp 15000000", null, "Rp 15.000.000"],
    [null, { selisih: 2, status: "menunggu" }, null, "Selisih: 2, Status: menunggu"],
  ])("%j → %j", (sebelum, sesudah, hasilSebelum, hasilSesudah) => {
    expect(kalimatPerubahan(sebelum, sesudah)).toEqual({ sebelum: hasilSebelum, sesudah: hasilSesudah });
  });
});

describe("rapikanTeks", () => {
  it("memberi_titik_rupiah_dan_menulis_tanggal_manusia_tanpa_mengubah_yang_sudah_rapi", () => {
    expect(rapikanTeks("Anggaran 2026 versi 0: Rp 15000000")).toBe("Anggaran 2026 versi 0: Rp 15.000.000");
    expect(rapikanTeks("Rp 91.025 · dana belanja")).toBe("Rp 91.025 · dana belanja");
    expect(rapikanTeks("Rp 500")).toBe("Rp 500");
    expect(rapikanTeks("diajukan paling lambat 2026-11-18")).toBe("diajukan paling lambat 18 Nov 2026");
  });
});

describe("perangkatDari", () => {
  it("HP_PC_dan_tak_dikenal", () => {
    expect([perangkatDari(UA_HP), perangkatDari(UA_PC), perangkatDari("tidak diketahui"), perangkatDari("")]).toEqual(["HP", "PC UKK", "perangkat tidak dikenal", "perangkat tidak dikenal"]);
  });
});

describe("avatar", () => {
  it("inisial_dua_huruf_tanpa_gelar", () => {
    expect([inisialNama("Ns. Laila Rahma"), inisialNama("Pak Wisnu Jatmiko"), inisialNama("Laila")]).toEqual(["LR", "WJ", "LA"]);
  });
  it("warna_tetap_per_orang_dan_dalam_batas", () => {
    const w = warnaOrang("3f2a-x");
    expect(warnaOrang("3f2a-x")).toBe(w);
    expect(w).toBeGreaterThanOrEqual(0);
    expect(w).toBeLessThan(6);
  });
});
