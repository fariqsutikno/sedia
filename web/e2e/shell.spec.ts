import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

async function masukSebagai(page: Page, username: string) {
  await page.goto("/masuk");
  await page.getByLabel("Nama pengguna").fill(username);
  await page.getByLabel("Kata sandi").fill("sedia123");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/stok$/);
}

test("shell Rina: menu, pita, tanpa alat uji, keluar", async ({ page }) => {
  await masukSebagai(page, "rina");
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByText("Alur obat")).toBeVisible();
  await expect(nav.getByRole("link", { name: "Stok", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Persetujuan" })).toHaveCount(0);
  await expect(page.getByText("Mode data contoh")).toBeVisible();
  await expect(page.getByText("data ini tidak nyata")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Alat uji");
  await expect(page.locator("body")).not.toContainText("Demo lomba");

  await page.getByRole("button", { name: /^Akun / }).click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
});

test("shell 390 px: tanpa scroll mendatar, tombol menu membuka laci", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await masukSebagai(page, "rina");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Buka menu" }).click();
  await expect(page.locator("#app")).toHaveClass(/open/);
  await expect(page.getByRole("navigation", { name: "Menu utama" }).getByRole("link", { name: "Stok", exact: true })).toBeInViewport();
});

test("shell 390 px: Escape menutup laci; klik tautan menavigasi dan menutup laci", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await masukSebagai(page, "rina");
  const menu = page.getByRole("button", { name: "Buka menu" });
  await menu.click();
  await expect(page.locator("#app")).toHaveClass(/open/);
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("#app")).not.toHaveClass(/open/);
  await expect(menu).toBeFocused();
  await expect(page.locator("#menu-samping")).toHaveJSProperty("inert", true);

  await menu.click();
  await page.getByRole("navigation", { name: "Menu utama" }).getByRole("link", { name: "Terima barang" }).click();
  await expect(page).toHaveURL(/\/terima-barang$/); // page itself is a 404 until a later plan; the link navigated
  await page.goBack();
  await expect(page).toHaveURL(/\/stok$/);
  await expect(page.locator("#app")).not.toHaveClass(/open/);
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("navigation", { name: "Menu utama" }).getByRole("link", { name: "Stok", exact: true }).click();
  await expect(page.locator("#app")).not.toHaveClass(/open/); // same-route click also closes
});
