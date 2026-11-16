import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const PIN_SEED = "123456";

test("Perawat tidak punya Anggaran & kas", async ({ page }) => {
  await masukSebagai(page, "laila", "/anggaran");
  await expect(page).toHaveURL(/\/beranda$/);
});

test("Keuangan: angka kepala, catat pencairan, revisi anggaran, buku kas", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/anggaran");
  await expect(page.getByRole("heading", { name: "Anggaran & kas" }).first()).toBeVisible();
  await expect(page.getByText("Anggaran 20")).toBeVisible();
  await expect(page.getByRole("region", { name: "Laju pemakaian" })).toBeVisible();

  // Catat pencairan: jumlah 0 tidak bisa disimpan; yang sah masuk buku kas dan menambah saldo.
  await page.getByRole("button", { name: "+ Catat pencairan" }).click();
  const dialog = page.getByRole("dialog", { name: "Catat pencairan dari pusat" });
  await expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
  await dialog.getByLabel("Keterangan").fill("Pencairan uji");
  await dialog.getByLabel("Jumlah (Rp)").fill("1000000");
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog).toHaveCount(0);
  const kas = page.getByRole("region", { name: "Buku kas" });
  await expect(kas.getByText("Pencairan uji")).toBeVisible();

  // Revisi anggaran wajib beralasan, memakai PIN, dan menambah riwayat (versi lama tidak hilang).
  await page.getByRole("button", { name: "Atur anggaran" }).click();
  const atur = page.getByRole("dialog", { name: /^Anggaran obat/ });
  await atur.getByLabel("Total setahun (Rp)").fill("18000000");
  await atur.getByLabel(/^PIN/).fill(PIN_SEED);
  await atur.getByRole("button", { name: "Simpan" }).click();
  await expect(atur.getByRole("alert")).toHaveText("Tulis alasan revisi dulu.");
  await atur.getByLabel(/^Alasan revisi/).fill("Tambahan yayasan");
  await atur.getByRole("button", { name: "Simpan" }).click();
  await expect(atur).toHaveCount(0);
  await page.getByRole("button", { name: "Atur anggaran" }).click();
  await page.getByText(/^Riwayat anggaran \(2\)/).click();
  await expect(page.getByText("Revisi 1", { exact: true })).toBeVisible();
});
