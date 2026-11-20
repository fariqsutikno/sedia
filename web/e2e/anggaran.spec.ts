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

test("Keuangan: ubah tiga batas persetujuan lewat PIN dan terlihat di kartu", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/anggaran");
  const kartu = page.getByRole("region", { name: "Batas persetujuan" });
  await expect(kartu).toContainText("Tidak ada");
  await expect(kartu).toContainText("Rp 1.000.000");
  await kartu.getByRole("button", { name: "Ubah" }).click();
  const dialog = page.getByRole("dialog", { name: "Batas persetujuan" });
  await dialog.getByRole("radio", { name: "Rp 2,5 jt" }).check();
  await dialog.getByLabel(/^Peringatan bila sisa/).fill("2000000");
  await dialog.getByLabel(/^PIN/).fill(PIN_SEED);
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(kartu).toContainText("Rp 2.500.000");
  await expect(kartu).toContainText("Rp 2.000.000");
  // kembalikan ke bawaan agar tes lain tidak terpengaruh
  await kartu.getByRole("button", { name: "Ubah" }).click();
  await dialog.getByRole("radio", { name: "Tidak ada" }).check();
  await dialog.getByLabel(/^Peringatan bila sisa/).fill("1000000");
  await dialog.getByLabel(/^PIN/).fill(PIN_SEED);
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(kartu).toContainText("Tidak ada");
});

test("Peringatan sisa anggaran muncul di Anggaran dan Belanja bila sisa di bawah ambang, lalu hilang bila ambang dikembalikan", async ({ page }) => {
  const ubahAmbang = async (nilai: string) => {
    await page.getByRole("region", { name: "Batas persetujuan" }).getByRole("button", { name: "Ubah" }).click();
    const dialog = page.getByRole("dialog", { name: "Batas persetujuan" });
    await dialog.getByLabel(/^Peringatan bila sisa/).fill(nilai);
    await dialog.getByLabel(/^PIN/).fill(PIN_SEED);
    await dialog.getByRole("button", { name: "Simpan" }).click();
    await expect(dialog).toHaveCount(0);
  };
  await masukSebagai(page, "wisnu", "/anggaran");
  await ubahAmbang("900000000000");
  await expect(page.getByRole("status").filter({ hasText: "di bawah batas peringatan" })).toBeVisible();
  await page.goto("/belanja");
  await expect(page.getByRole("status").filter({ hasText: "Sisa anggaran di bawah Rp 900.000.000.000" })).toBeVisible();
  await page.goto("/anggaran");
  await ubahAmbang("1000000");
  await expect(page.getByRole("status").filter({ hasText: "di bawah batas peringatan" })).toHaveCount(0);
});
