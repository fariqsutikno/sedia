import { describe, expect, it } from "vitest";
import { angka, rp } from "./format";

describe("format", () => {
  it("rp", () => {
    expect(rp(1523900)).toBe("Rp 1.523.900");
    expect(rp(0)).toBe("Rp 0");
  });
  it("angka", () => {
    expect(angka(0.6)).toBe("0,6");
    expect(angka(1234.56)).toBe("1.234,6");
  });
});
