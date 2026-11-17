import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Opname: Laila menghitung, selisih ditolak Keuangan, hitung ulang cocok; stok tidak berubah", async ({ page, browser }) => {
  await masukSebagai(page, "laila", "/stok");
  await expect(page.getByRole("tab", { name: /^Opname / })).toBeVisible();
  await page.getByRole("tab", { name: /^Opname / }).click();

  // Batch pertama dilebihkan 1 (butuh alasan); sisanya cocok.
  const ajukan = page.getByRole("button", { name: /^Ajukan 1 selisih/ });
  await page.getByRole("button", { name: "Tambah" }).click();
  await expect(page.getByText(/^Lebih 1/)).toBeVisible();
  await expect(page.getByText(/batch belum dihitung$/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ajukan|^Simpan hasil/ })).toBeDisabled();
  const cocok = page.getByRole("button", { name: "✓ Cocok, lanjut" });
  await page.getByRole("button", { name: "Berikutnya ›" }).click();
  while (await cocok.isVisible()) await cocok.click();
  await expect(page.getByText("1 selisih belum ada alasan")).toBeVisible();
  await expect(ajukan).toBeDisabled();
  await page.locator(".op-daftar li button").first().click();
  await page.getByRole("button", { name: "Lainnya" }).click();
  await expect(page.getByText("Siap diajukan")).toBeVisible();
  await ajukan.click();
  await expect(page).toHaveURL(/bagian=riwayat/);
  await expect(page.getByText("Menunggu persetujuan").first()).toBeVisible();
  // Pengaju tidak punya tombol setuju.
  await expect(page.getByRole("button", { name: "Setujui selisih" })).toHaveCount(0);
  await expect(page.getByText(/tidak bisa menyetujui hitungannya sendiri/)).toBeVisible();
  // Bulan ini sudah ada opname: hanya "Opname tambahan".
  await page.goto("/stok?bagian=opname");
  await expect(page.getByRole("heading", { name: /sudah dikerjakan$/ })).toBeVisible();

  // Keuangan menolak dengan alasan.
  const keuangan = await browser.newContext();
  const p2 = await keuangan.newPage();
  await masukSebagai(p2, "wisnu", "/stok?bagian=riwayat");
  await expect(p2.getByRole("tab", { name: /^Opname / })).toHaveCount(0); // Keuangan tidak menghitung
  await p2.getByRole("button", { name: "Tolak", exact: true }).click();
  await expect(p2.getByRole("button", { name: "Tolak hasil" })).toBeDisabled();
  await p2.getByLabel("Alasan menolak").fill("Hitung ulang rak atas");
  await p2.getByRole("button", { name: "Tolak hasil" }).click();
  await expect(p2.getByText("Alasan ditolak: “Hitung ulang rak atas”")).toBeVisible();
  await keuangan.close();

  // Yang ditolak tidak dihitung: Laila boleh menghitung ulang, kali ini semua cocok → langsung disetujui.
  await page.goto("/stok?bagian=opname");
  await expect(page.getByRole("button", { name: "✓ Cocok, lanjut" })).toBeVisible();
  while (await cocok.isVisible()) await cocok.click();
  await page.getByRole("button", { name: "Simpan hasil opname" }).click();
  await expect(page).toHaveURL(/bagian=riwayat/);
  await expect(page.getByText(/^Semua \d+ batch cocok dengan catatan\.$/)).toBeVisible();
});

test("Opname: Keuangan tidak bisa membuka tab hitung lewat alamat", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/stok?bagian=opname");
  await expect(page.getByRole("tab", { name: "Stok", selected: true })).toBeVisible();
});
