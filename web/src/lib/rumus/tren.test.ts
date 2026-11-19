import { describe, expect, it } from "vitest";
import { persenTren, trenTeks } from "./tren";

describe("tren penyakit", () => {
  it("persen dari 4 pekan nyata ke tebakan 4 pekan; tanpa pembanding tidak ada", () => {
    expect(persenTren(100, 121)).toBe(21);
    expect(persenTren(100, 80)).toBe(-20);
    expect(persenTren(0, 10)).toBeNull();
  });
  it("tag naik, turun, atau stabil memakai ambang 5%", () => {
    expect(trenTeks(21)).toEqual({ teks: "✦ naik 21%", ai: true });
    expect(trenTeks(-7)).toEqual({ teks: "✦ turun 7%", ai: true });
    expect(trenTeks(3)).toEqual({ teks: "stabil", ai: false });
    expect(trenTeks(-5).ai).toBe(true);
  });
});
