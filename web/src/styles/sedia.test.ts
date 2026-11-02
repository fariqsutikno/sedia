import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = () => readFileSync(resolve(__dirname, "sedia.css"), "utf8");

describe("sedia.css", () => {
  it("contains the mockup design tokens", () => {
    const c = css();
    expect(c).toContain("--accent:#0E7369");
    expect(c).toContain("--radius-md:12px");
    expect(c).toContain(".app{display:grid;grid-template-columns:232px 1fr");
  });

  it("is byte-identical to the mockup <style> content", () => {
    const html = readFileSync(resolve(__dirname, "../../../docs/mockup/sedia-mockup.html"), "utf8");
    const m = html.match(/<style>\n([\s\S]*?)\n<\/style>/);
    expect(m).not.toBeNull();
    expect(css()).toBe(m![1]);
  });
});
