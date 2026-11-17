import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

const menuUtama = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Menu utama" });

test("laila: 13 menu, judul grup, halaman awal Beranda, keluar", async ({ page }) => {
  await masukSebagai(page, "laila");
  const nav = menuUtama(page);
  await expect(nav.locator("a.mi")).toHaveCount(13);
  await expect(nav.locator(".gh")).toHaveText(["Pelayanan", "Obat & uang", "Data", "Sistem", "Layar depan · buka di tab sendiri juga bisa"]);
  await expect(nav.getByText("UKK Asrama Putri STDI")).toBeVisible();
  await expect(nav.getByRole("link", { name: "Anggaran & kas" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Beranda" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Kios ambil nomor" })).toHaveAttribute("target", "_blank");
  await expect(page.locator(".atas .judul")).toHaveText("Beranda");
  await expect(page.locator(".akun .nm")).toHaveText("Ns. LailaPerawat UKK");
  await expect(page.locator(".akun .ava")).toHaveText("LR");
  await expect(page.locator("body")).not.toContainText("Ganti peran");
  await expect(page.locator("body")).not.toContainText("Ulang contoh");

  await page.getByRole("button", { name: "Notifikasi" }).click();
  await expect(page.getByRole("dialog", { name: "Notifikasi" }).getByText("Tidak ada.")).toBeVisible();
  await page.getByRole("button", { name: "Akun" }).click();
  await expect(page.getByRole("dialog", { name: "Akun" }).getByText("Ns. Laila Rahmawati, S.Kep.")).toBeVisible();
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
});

test("wisnu: 10 menu, Stok tanpa judul grup, tanpa halaman perawat (dialihkan ke Beranda)", async ({ page }) => {
  await masukSebagai(page, "wisnu");
  const nav = menuUtama(page);
  await expect(nav.locator("a.mi")).toHaveCount(10);
  await expect(nav.locator(".gh")).toHaveText(["Obat & uang", "Data", "Sistem"]);
  await expect(nav.getByRole("link", { name: "Pemeriksaan" })).toHaveCount(0);
  await page.goto("/pemeriksaan");
  await expect(page).toHaveURL(/\/beranda$/);
  await page.goto("/stok");
  await expect(page.locator(".atas .judul")).toHaveText("Stok");
});

test("menu ciut diingat setelah muat ulang", async ({ page }) => {
  await masukSebagai(page, "laila");
  const kerangka = page.locator("#kerangka");
  await expect(kerangka).not.toHaveClass(/ciut/);
  await page.getByRole("button", { name: "Ciutkan menu" }).click();
  await expect(kerangka).toHaveClass(/ciut/);
  await page.reload();
  await expect(kerangka).toHaveClass(/ciut/);
  expect((await menuUtama(page).boundingBox())!.width).toBeLessThanOrEqual(72);
  await page.getByRole("button", { name: "Ciutkan menu" }).click();
  await expect(kerangka).not.toHaveClass(/ciut/);
});

test("HP 390 px: menu samping hilang, menu bawah 4 + Menu, lembar menu lengkap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await masukSebagai(page, "laila");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(menuUtama(page)).toBeHidden();
  const bawah = page.getByRole("navigation", { name: "Menu bawah" });
  await expect(bawah.locator("a, button")).toHaveText(["Beranda", "Pemeriksaan", "Stok", "Belanja", "Menu"]);
  await bawah.getByRole("button", { name: "Menu" }).click();
  const lembar = page.getByRole("navigation", { name: "Semua menu" });
  await expect(lembar.locator("a.mi")).toHaveCount(13);
  await page.keyboard.press("Escape");
  await expect(lembar).toHaveCount(0);

  await bawah.getByRole("button", { name: "Menu" }).click();
  await lembar.getByRole("link", { name: "Biaya pelayanan" }).click();
  await expect(page).toHaveURL(/\/biaya$/);
  await expect(lembar).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Biaya pelayanan" })).toBeVisible();
});

test("HP 390 px: menu bawah Keuangan", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await masukSebagai(page, "wisnu");
  await expect(page.getByRole("navigation", { name: "Menu bawah" }).locator("a, button")).toHaveText(["Beranda", "Belanja", "Anggaran", "Laporan", "Menu"]);
});
