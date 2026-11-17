import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: linimasa, tabel, cari, saring jenis, ekspor tercatat", async ({ page }) => {
  await masukSebagai(page, "laila", "/aktivitas");
  await expect(page.getByRole("heading", { level: 1, name: "Catatan aktivitas" })).toBeVisible();
  await expect(page.getByText("Catatan tidak bisa dihapus atau diubah.")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["Semua catatan"]); // tab "Perlu dicek" menyusul
  await expect(page.getByText(/^\d+ dari \d+ catatan$/)).toBeVisible();
  await expect(page.getByText("Salah catat? Buat koreksi baru dari halaman asalnya; catatan lama tetap ada.")).toBeVisible();

  // Masuk tercatat; saring jenis "Masuk & keluar".
  await page.getByRole("link", { name: "Filter" }).click();
  await page.getByLabel("Jenis").selectOption("akses");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByText(/Laila|laila/).first()).toBeVisible();
  await page.getByRole("link", { name: "Tabel" }).click();
  await expect(page.getByRole("columnheader", { name: "Sebelum → sesudah" })).toBeVisible();

  // Cari tanpa hasil.
  await page.getByRole("searchbox", { name: "Cari" }).fill("zzzz-tidak-ada");
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.getByText("Tidak ada catatan untuk saringan ini.")).toBeVisible();

  // Ekspor CSV: berkas terunduh dan pengunduhan tercatat.
  await page.goto("/aktivitas");
  const unduh = page.waitForEvent("download");
  await page.getByRole("link", { name: "Ekspor CSV" }).click();
  expect((await unduh).suggestedFilename()).toBe("catatan-aktivitas.csv");
  await page.goto("/aktivitas?q=Ekspor+catatan");
  await expect(page.getByText("Ekspor catatan aktivitas").first()).toBeVisible();
});

test("Keuangan: rincian kesehatan tidak terlihat dan tidak bisa dicari", async ({ page }) => {
  // Perawat membuat catatan klinis (membatalkan kunjungan) dulu.
  await masukSebagai(page, "laila", "/pemeriksaan");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1111");
  await page.getByRole("option").first().click();
  await expect(page.getByRole("region", { name: "Kunjungan" })).toBeVisible();
  await page.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
  await page.goto("/aktivitas?q=dibatalkan");
  await expect(page.getByText(/dibatalkan/).first()).toBeVisible();
  await page.request.post("/api/v1/auth/keluar", { headers: { Origin: "http://localhost:3100" } }).catch(() => undefined);

  await page.context().clearCookies();
  await masukSebagai(page, "wisnu", "/aktivitas");
  await expect(page.getByText("Perubahan data kesehatan").first()).toBeVisible();
  await expect(page.getByText("Rincian kesehatan hanya untuk perawat.").first()).toBeVisible();
  await page.goto("/aktivitas?q=dibatalkan");
  await expect(page.getByText("Tidak ada catatan untuk saringan ini.")).toBeVisible();
});
