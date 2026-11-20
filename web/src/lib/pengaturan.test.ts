import { describe, expect, it } from "vitest";
import { KUNCI_IZIN, type IzinPenuh } from "../server/auth/izin";
import { BAGIAN, buangPilihan, cocokBagian, formatNpwp, HAK, inisialNama, nilaiTarif, npwpSah, tambahPilihan, wakilSah } from "./pengaturan";

describe("pengaturan", () => {
  it("enam belas bagian dalam enam grup", () => {
    expect(BAGIAN).toHaveLength(16);
    expect(new Set(BAGIAN.map((b) => b.grup)).size).toBe(6);
  });
  it("daftar pilihan: kosong dan duplikat diabaikan, hapus", () => {
    expect(tambahPilihan(["a"], "  ")).toEqual(["a"]);
    expect(tambahPilihan(["a"], "a")).toEqual(["a"]);
    expect(tambahPilihan(["a"], " b ")).toEqual(["a", "b"]);
    expect(buangPilihan(["a", "b"], "a")).toEqual(["b"]);
  });
  it("tarif dan jumlah wakil", () => {
    expect(nilaiTarif("1500")).toBe(1500);
    expect(nilaiTarif("-5")).toBe(0);
    expect(nilaiTarif("abc")).toBe(0);
    expect([wakilSah(0), wakilSah(1), wakilSah(20), wakilSah(21), wakilSah("6")]).toEqual([null, 1, 20, null, null]);
  });
  it("NPWP 15 dan 16 angka", () => {
    expect(npwpSah("123456789012345")).toBe(true);
    expect(npwpSah("12345678901234")).toBe(false);
    expect(formatNpwp("123456789012345")).toBe("12.345.678.9-012.345");
    expect(formatNpwp("1234567890123456")).toBe("1234 5678 9012 3456");
  });
  it("cari: grup, judul, kata tambahan", () => {
    const rujukan = BAGIAN.find((b) => b.id === "rujukan")!;
    expect(cocokBagian(rujukan, "puskesmas")).toBe(true);
    expect(cocokBagian(rujukan, "talangan")).toBe(false);
    expect(cocokBagian(rujukan, "")).toBe(true);
  });
});

describe("hak peran dan inisial TV", () => {
  it("hak dibaca dari izin, bukan dari nama peran", () => {
    const izin = (o: object) => ({ ...Object.fromEntries(KUNCI_IZIN.map((k) => [k, "none"])), ...o }) as IzinPenuh;
    const perawat = izin({ pemeriksaan: "kerjakan", stok: "kerjakan", opname: "kerjakan", laporan: "lihat" });
    const keuangan = izin({ selisih_stok: "setujui", persetujuan_pesanan: "setujui", laporan: "lihat" });
    const pegang = (i: IzinPenuh) => HAK.filter((h) => h.dipegang(i)).map((h) => h.judul);
    expect(pegang(perawat)).toEqual(["Memeriksa & menulis surat", "Stok & opname (menghitung)", "Laporan (melihat)"]);
    expect(pegang(keuangan)).toEqual(["Menyetujui selisih opname", "Menyetujui belanja & mengganti talangan", "Laporan (melihat)"]);
    expect(pegang(izin({ persetujuan_pimpinan: "setujui", laporan: "lihat" }))).toEqual(["Menyetujui belanja di atas batas pimpinan", "Laporan (melihat)"]);
  });
  it("inisial dua huruf dari dua kata pertama", () => {
    expect(inisialNama("Aisyah Rahmawati Putri")).toBe("AR");
    expect(inisialNama("  budi ")).toBe("B");
    expect(inisialNama("")).toBe("");
  });
});
