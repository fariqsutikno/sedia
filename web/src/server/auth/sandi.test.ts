import { describe, expect, it } from "vitest";
import { hash } from "@node-rs/argon2";
import { cekSandi, hashSandi, perluHashUlang, verifikasiSandi } from "./sandi";

describe("sandi", () => {
  it("cekSandi", () => {
    expect(cekSandi("pendek", "rina")).toMatch(/minimal 10/);
    expect(cekSandi("rinawulandari", "RinaWulandari")).toMatch(/sama dengan nama pengguna/);
    expect(cekSandi("x".repeat(257), "rina")).toMatch(/paling panjang/);
    expect(cekSandi("kata-sandi-aman", "rina")).toBeNull();
  });

  it("argon2id_parameter_owasp_dan_hash_ulang", async () => {
    const h = await hashSandi("kata-sandi-aman");
    expect(h).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(perluHashUlang(h)).toBe(false);
    expect(await verifikasiSandi(h, "kata-sandi-aman")).toBe(true);
    expect(await verifikasiSandi(h, "salah")).toBe(false);
    expect(perluHashUlang(await hash("x", { memoryCost: 8192, timeCost: 2, parallelism: 1, algorithm: 2 }))).toBe(true);
    expect(await verifikasiSandi("bukan-hash", "x")).toBe(false);
  });
});
