import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Keuangan tidak punya Pemeriksaan", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/pemeriksaan");
  await expect(page).toHaveURL(/\/beranda$/);
});

test("Perawat: cari, periksa, isi kunjungan, jeda, selesai", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();

  // Antrean kosong: memilih hasil cari langsung memeriksa orang itu.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1074");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await expect(kunjungan.getByRole("heading", { name: "Khadijah Fadilah" })).toBeVisible();

  // Selesai ditolak tanpa kode penyakit.
  await kunjungan.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(page.locator(".toast")).toContainText('Pilih minimal satu penyakit');

  // Keluhan, kode, obat, hasil istirahat.
  await kunjungan.getByLabel("Suhu °C").fill("38,6");
  await expect(kunjungan.getByRole("alert")).toContainText("Suhu 38,6°C: demam");
  await kunjungan.getByRole("button", { name: "+ batuk" }).click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata mahasiswi")).toHaveValue("batuk");
  await kunjungan.getByRole("button", { name: /Batuk pilek/ }).click();
  await expect(kunjungan.getByText("Utama: Batuk pilek J06.9")).toBeVisible();
  // Saran SEDIA: paket kode Batuk pilek, ditambahkan sekaligus.
  const saran = kunjungan.getByLabel("Saran SEDIA");
  await expect(saran).toContainText("Parasetamol 500 mg 10");
  await saran.getByRole("button", { name: "Tambahkan" }).click();
  await expect(kunjungan.getByLabel("Aturan pakai")).toHaveCount(2);
  await kunjungan.getByRole("radio", { name: /Istirahat di asrama/ }).click();

  // Jeda menyimpan isian; dipanggil lagi, isian kembali.
  await kunjungan.getByRole("button", { name: "Jeda" }).click();
  await expect(page.getByRole("heading", { name: /^A-\d+ · Khadijah Fadilah$/ })).toBeVisible();
  await page.getByRole("button", { name: /^Panggil A-\d+$/ }).last().click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata mahasiswi")).toHaveValue("batuk");
  await expect(kunjungan.getByText("Utama: Batuk pilek J06.9")).toBeVisible();

  await kunjungan.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
  await page.getByRole("tab", { name: /Selesai/ }).click();
  await expect(page.getByText("Khadijah Fadilah", { exact: true })).toBeVisible();
});

test("Saran: obat yang kena alergi tidak disarankan, tanpa pengganti bila yang ada obat keras; Lanjutan kunjungan kemarin", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  // Fatimah Husna alergi Parasetamol (data contoh).
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("Fatimah Husna");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await kunjungan.getByRole("button", { name: /Batuk pilek/ }).click();
  const saran = kunjungan.getByLabel("Saran SEDIA");
  await expect(saran).toContainText("Parasetamol 500 mg tidak disarankan: alergi Parasetamol");
  await expect(saran).toContainText("Tidak ada pengganti di lemari"); // Ibuprofen berstatus obat keras di data contoh
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();

  // Khadijah Fadilah sudah diperiksa di tes pertama: kunjungannya hari ini bisa dilanjutkan.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1074");
  await page.getByRole("option").first().click();
  const lanjutan = kunjungan.getByLabel("Lanjutan kunjungan");
  await expect(lanjutan).toContainText("Batuk pilek");
  await lanjutan.getByRole("button", { name: "Ya, lanjutan" }).click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata mahasiswi")).toHaveValue(/^Lanjutan batuk pilek/);
  await lanjutan.getByRole("button", { name: "Memburuk" }).click();
  await expect(lanjutan).toContainText("pertimbangkan rujuk");
  await lanjutan.getByRole("button", { name: "Pakai lagi" }).click();
  await expect(kunjungan.getByLabel("Aturan pakai")).toHaveCount(2);
});
