import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: empat tab, kartu Ringkasan, periode, baris dengan nama", async ({ page }) => {
  await masukSebagai(page, "laila", "/biaya");
  await expect(page.getByRole("heading", { level: 1, name: "Biaya pelayanan" })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["Ringkasan", "Cek keuangan ✦", "Per kunjungan", "Persediaan & LPJ"]);
  await expect(page.getByRole("region", { name: "Biaya pelayanan" })).toContainText("Nilai jasa perawat (memo)");
  await expect(page.getByRole("region", { name: "Tabel silang biaya obat" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Utang ke perawat" })).toContainText(/Lunas|belum diganti|Menunggu keuangan|Tidak ada utang/);
  await page.getByRole("link", { name: "Hari ini" }).click();
  await expect(page).toHaveURL(/p=hari/);
  await page.getByRole("tab", { name: "Per kunjungan" }).click();
  const baris = page.getByRole("region", { name: "Baris pelayanan" });
  await expect(baris).toContainText("satu baris per kunjungan selesai · tanpa diagnosis");
  await expect(baris.getByRole("columnheader", { name: "Pasien" })).toBeVisible();
  await expect(baris).not.toContainText("tanpa nama");
  await page.getByRole("tab", { name: "Cek keuangan ✦" }).click();
  await expect(page.getByRole("region", { name: "Cek kesehatan keuangan" })).toContainText("SEDIA ✦");
  await page.getByRole("tab", { name: "Persediaan & LPJ" }).click();
  await expect(page.getByRole("region", { name: /^Tambahan di LPJ/ })).toContainText("Nilai jasa perawat (memo)");
});

test("Keuangan: tanpa nama pasien, dapat melihat utang dan anggaran", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/biaya?tab=baris");
  const baris = page.getByRole("region", { name: "Baris pelayanan" });
  await expect(baris).toContainText("tanpa nama");
  await expect(baris.getByRole("columnheader", { name: "Penanggung" })).toBeVisible();
  await expect(baris.getByRole("searchbox", { name: "Cari kunjungan" })).toHaveAttribute("placeholder", "Cari nomor kunjungan…");
  await page.goto("/biaya");
  await expect(page.getByRole("region", { name: "Utang ke perawat" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Perkiraan biaya" })).toContainText("SEDIA ✦");
});

test("Persediaan & LPJ: bulan bisa dipilih, bulan lalu tanpa cek cocok dan tanpa nilai persediaan akhir", async ({ page }) => {
  await masukSebagai(page, "laila", "/biaya?tab=lpj");
  await expect(page.getByRole("region", { name: "Bulan" })).toBeVisible();
  await page.getByRole("combobox", { name: "Bulan" }).selectOption({ label: "Oktober" });
  await expect(page.getByRole("heading", { name: "Tambahan di LPJ Oktober" })).toBeVisible();
  await expect(page.getByText(/hanya tersedia untuk bulan berjalan/)).toBeVisible();
});
