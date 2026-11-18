import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("t13 Laila: filter, cari, panel batch dengan riwayat keluar-masuk", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  await expect(page.getByRole("heading", { name: "Stok & opname" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lapor rusak / ED" })).toHaveCount(0); // belum ada alurnya: disembunyikan, bukan tombol mati
  await expect(page.getByText("Pilih obat untuk melihat batch dan kedaluwarsa.")).toBeVisible();
  const jumlahChip = async (nama: string) => Number(await page.getByRole("button", { name: new RegExp(`^${nama}`) }).locator("b").innerText());
  const semua = await jumlahChip("Semua obat");
  await page.getByRole("button", { name: /^Semua obat/ }).click();
  await expect(page.locator(".orow")).toHaveCount(semua);
  await page.getByRole("button", { name: /^Hampir habis/ }).click();
  await expect(page.locator(".orow")).toHaveCount(await jumlahChip("Hampir habis"));

  await page.locator(".orow").first().click();
  const panel = page.getByRole("complementary", { name: "Batch obat" });
  await expect(panel.getByRole("heading", { name: "Batch" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: /Keluar-masuk/ })).toBeVisible();
  await panel.locator(".nama-profil").click(); // nama obat membuka laci profil
  await expect(page.getByRole("dialog", { name: "Profil" })).toBeVisible();
});

test("cari: mencari ke semua obat, simbol dibaca apa adanya", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  const kotak = page.getByLabel("Cari obat atau no. batch…");
  // Mengetik sebelum hidrasi selesai menghapus isi kotak; ulangi sampai tertahan.
  await expect(async () => { await kotak.fill("amok"); await expect(page.locator(".orow").first()).toContainText("Amoksisilin", { timeout: 1000 }); }).toPass();
  await expect(page.locator(".orow").first()).toContainText("Amoksisilin");
  await kotak.fill("_");
  await expect(page.getByText("Tidak ada obat yang cocok.")).toBeVisible();
  await kotak.fill("asam mefenamat");
  await expect(page.locator(".orow").first()).toContainText("Asam mefenamat");
});

test("Stok 390 px: tanpa scroll mendatar, panel batch jadi laci yang bisa ditutup", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.getByRole("complementary", { name: "Batch obat" })).toBeHidden();
  await page.locator(".orow").first().click();
  const laci = page.getByRole("complementary", { name: "Batch obat" });
  await expect(laci).toBeVisible();
  await laci.getByRole("button", { name: "Tutup" }).click();
  await expect(laci).toBeHidden();
});

test("API stok: galat sesuai katalog", async ({ page, request }) => {
  expect((await request.get("/api/v1/stok")).status()).toBe(401);
  await masukSebagai(page, "wisnu");
  const ok = await page.request.get("/api/v1/stok?tab=ed90&sort=ed");
  expect(ok.status()).toBe(200);
  const baris = (await ok.json()).data[0];
  expect(baris.nama).toBe("Asam mefenamat 500 mg");
  // §15.1 wire format: snake_case, quantities as decimal strings, money as integers
  expect(Object.keys(baris)).toEqual(expect.arrayContaining(["obat_id", "ed_terdekat_hari", "hari_cukup", "nilai_berisiko", "lama_kirim"]));
  expect(baris.stok).toMatch(/^\d+(\.\d{1,2})?$/);
  expect(Number.isInteger(baris.nilai_berisiko)).toBe(true);
  const buruk = await page.request.get("/api/v1/stok?sort=bukan");
  expect(buruk.status()).toBe(400);
  expect((await buruk.json()).error.kode).toBe("DATA_TIDAK_SAH");
  expect((await page.request.get("/api/v1/obat/bukan-uuid/kartu-stok")).status()).toBe(404);
  const id = (await (await page.request.get("/api/v1/stok")).json()).data[0].obat_id;
  expect((await page.request.get(`/api/v1/obat/${id}/kartu-stok?dari=2026-02-31`)).status()).toBe(400);
  const kartu = await (await page.request.get(`/api/v1/obat/${id}/kartu-stok`)).json();
  expect(typeof kartu.sisa_bisa_dipakai).toBe("string");
  expect(kartu.batches[0]).toHaveProperty("no_batch");
  expect(typeof kartu.baris[0].masuk).toBe("string");
  expect((await page.request.get(`/api/v1/obat/${id}/kartu-stok?dari=2026-02-28&sampai=2026-03-01`)).status()).toBe(200);
});

test("AC-SH-1: Stok tanpa scroll mendatar di 390, 820, 1100, 1440 px", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  for (const width of [390, 820, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".orow").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `lebar ${width}`).toBeLessThanOrEqual(width);
  }
});
