import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("sedia.css", () => {
  it("memuat token desain kerangka", () => {
    const c = readFileSync(resolve(__dirname, "sedia.css"), "utf8");
    expect(c).toContain("--accent:#0E7369");
    expect(c).toContain("--line:#D6E4F8");
    expect(c).toContain("--line-2:#BFD3F2");
    expect(c).toContain("--nav:236px");
  });
});
