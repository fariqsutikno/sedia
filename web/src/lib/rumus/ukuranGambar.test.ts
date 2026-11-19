import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ukuranGambar } from "./ukuranGambar";

describe("ukuranGambar", () => {
  it("membaca PNG kop bawaan", () => {
    expect(ukuranGambar(readFileSync("public/kop-stdi.png"))).toEqual({ lebar: 1414, tinggi: 2000 });
  });
  it("membaca JPEG dari penanda SOF", () => {
    // SOI, APP0 (panjang 4), SOF0: tinggi 20 lebar 10
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x14, 0x00, 0x0a, 0x01, 0x01, 0x11, 0x00]);
    expect(ukuranGambar(jpeg)).toEqual({ lebar: 10, tinggi: 20 });
  });
  it("menolak yang bukan PNG atau JPEG, dan yang terpotong", () => {
    expect(ukuranGambar(Buffer.from("GIF89a....................."))).toBeNull();
    expect(ukuranGambar(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull();
    expect(ukuranGambar(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBeNull();
  });
});
