import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: tab, cari, profil obat, tambah, ubah golongan, arsip dan pulihkan; pemasok HP divalidasi", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog");
  await expect(page.getByRole("heading", { level: 1, name: "Katalog" })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Paling sering di UKK" })).toContainText("Batuk pilek");
  await page.getByRole("link", { name: /Batuk pilek/ }).first().click();
  await expect(page.getByRole("region", { name: "Profil Batuk pilek" })).toContainText("Paket saran obat");

  await page.getByRole("tab", { name: /Obat/ }).click();
  await expect(page).toHaveURL(/tab=obat/);
  await page.getByRole("searchbox", { name: "Cari" }).fill("parasetamol");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: /Parasetamol 500 mg/ }).first().click();
  const profil = page.getByRole("region", { name: "Profil Parasetamol 500 mg" });
  await expect(profil).toContainText("Stok sekarang");
  await expect(profil).toContainText("Harga per tempat beli");

  // Tambah obat, ubah golongan (tercatat), arsip, pulihkan.
  await page.goto("/katalog?tab=obat&tambah=1");
  await page.getByLabel("Nama", { exact: true }).fill("Obat Uji 10 mg");
  await page.getByLabel("Zat aktif").fill("Zat Uji");
  await page.getByRole("button", { name: "Tambah obat" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toBeVisible();
  await page.getByText("Ubah data obat").click();
  await page.getByLabel("Golongan").selectOption("keras");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Terkunci: belum ada pelimpahan dokter");
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Golongan: Obat bebas → Obat keras");
  await page.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Diarsipkan");
  await page.getByRole("button", { name: "Pulihkan dari arsip" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).not.toContainText("Diarsipkan");

  // Pemasok: HP salah ditolak.
  await page.goto("/katalog?tab=pemasok&tambah=1");
  await page.getByLabel("Nama", { exact: true }).fill("Apotek Uji");
  await page.getByLabel("No. HP / WhatsApp").fill("12345");
  await page.getByRole("button", { name: "Tambah tempat beli" }).click();
  await expect(page.locator(".toast")).toHaveText("No. HP harus diawali 08, 10–13 angka.");
});

test("Keuangan: membaca saja, tanpa tombol tambah, ubah, arsip; API menolak", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/katalog?tab=obat&q=parasetamol");
  await expect(page.getByRole("link", { name: "+ Tambah obat" })).toHaveCount(0);
  await page.getByRole("link", { name: /Parasetamol 500 mg/ }).first().click();
  const profil = page.getByRole("region", { name: "Profil Parasetamol 500 mg" });
  await expect(profil).toBeVisible();
  await expect(profil.getByText("Ubah data obat")).toHaveCount(0);
  await expect(profil.getByRole("button", { name: "Arsipkan" })).toHaveCount(0);
  const csrf = (await page.context().cookies()).find((c) => c.name.endsWith("sedia_csrf"))!.value;
  const r = await page.request.post("/api/v1/katalog/obat/tambah", { headers: { "X-CSRF-Token": csrf, Origin: "http://localhost:3100" }, ["data"]: { nama: "X", satuan: "tablet", golongan: "bebas" } });
  expect(r.status()).toBe(403);
});
