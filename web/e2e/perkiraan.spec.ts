import { expect, test } from "@playwright/test";
import { execSync } from "node:child_process";
import { masukSebagai } from "./bantu";
import { AKURASI, isiPerkiraan, kosongkanPerkiraan } from "./dataPerkiraan";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });
test.afterAll(kosongkanPerkiraan);

test.describe("dengan data worker", () => {
  test.beforeAll(isiPerkiraan);

  test("Perkiraan: kartu AI, grafik, akurasi dari data", async ({ page }) => {
    await masukSebagai(page, "sari");
    await page.goto("/perkiraan");
    await expect(page.locator(".tabs a")).toHaveCount(6);
    await expect(page.locator(".ai .lbl")).toHaveText("PERKIRAAN SEDIA · 4 MINGGU KE DEPAN");
    await expect(page.locator(".ai")).toContainText(/Minggu depan biasanya \d+–\d+ pasien\./);
    expect(await page.locator(".ai").evaluate((e) => getComputedStyle(e, "::after").content)).toContain("Hasil AI SEDIA. Bisa keliru");
    const svg = page.locator("svg[role=img]");
    await expect(svg.locator("path")).toHaveCount(3);
    for (const t of ["Hari ini", "Catatan nyata", "Perkiraan SEDIA", "Rentang biasa"]) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(AKURASI.meleset)).toBeVisible();
    await expect(page.getByText(AKURASI.caraLama)).toBeVisible();
    await expect(page.getByText(AKURASI.diDalam)).toBeVisible();
    const teks = await page.locator("main").innerText();
    for (const s of ["Angka contoh", "glm", "snaive", "LightGBM"]) expect(teks).not.toContain(s);
  });

  test("Perkiraan: ganti tab mengganti kalimat", async ({ page }) => {
    await masukSebagai(page, "sari");
    await page.goto("/perkiraan");
    const sebelum = await page.locator(".ai").innerText();
    await page.locator(".tabs a").nth(1).click();
    await expect(page).toHaveURL(/kelompok=/);
    await expect(page.locator(".tabs a.on")).toHaveCount(1);
    await expect(page.locator(".tabs a[aria-current=page]")).toHaveCount(1);
    await expect(page.locator(".ai")).not.toHaveText(sebelum);
  });

  test("AC-SH-1: Perkiraan tanpa scroll mendatar di 390, 820, 1100, 1440 px", async ({ page }) => {
    await masukSebagai(page, "sari");
    for (const lebar of [390, 820, 1100, 1440]) {
      await page.setViewportSize({ width: lebar, height: 900 });
      await page.goto("/perkiraan");
      await expect(page.locator("svg[role=img]")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test("Perkiraan: klinik baru", async ({ page }) => {
  await kosongkanPerkiraan();
  await masukSebagai(page, "sari");
  await page.goto("/perkiraan");
  await expect(page.getByRole("heading", { name: "Perkiraan SEDIA belum aktif" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Impor data Excel lama" })).toBeDisabled();
});

test("yoga tanpa izin: pesan izin", async ({ page }) => {
  await masukSebagai(page, "yoga");
  await page.goto("/perkiraan");
  await expect(page.getByText("Anda belum punya izin untuk ini.")).toBeVisible();
});
