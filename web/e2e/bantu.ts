import { expect, type Page } from "@playwright/test";

/** Signs in (lands on Beranda), then optionally opens another page. */
export async function masukSebagai(page: Page, username: string, buka?: string) {
  await page.goto("/masuk");
  await page.getByLabel("Nama pengguna").fill(username);
  await page.getByLabel("Kata sandi").fill("sedia123");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  if (buka) await page.goto(buka);
}
