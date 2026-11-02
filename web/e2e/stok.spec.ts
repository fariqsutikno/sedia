import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const hariEd = async (page: import("@playwright/test").Page) =>
  (await page.locator('td[data-label="ED terdekat"]').allTextContents()).map((t) => parseInt(t, 10));

test("t13 Rina: tab ED, urut ED terdekat, Kartu stok", async ({ page }) => {
  await masukSebagai(page, "rina");
  await expect(page.getByRole("button", { name: "Lapor rusak / ED" })).toBeDisabled();
  await page.getByRole("tab", { name: "ED ≤ 90 hari" }).click();
  await expect(page).toHaveURL(/tab=ed90/);
  await page.getByRole("link", { name: "ED terdekat" }).click();
  await expect(page).toHaveURL(/sort=ed/);
  await expect(page.getByRole("columnheader", { name: /ED terdekat/ })).toHaveAttribute("aria-sort", "ascending");
  const hari = await hariEd(page);
  expect(hari.length).toBeGreaterThan(0);
  expect(hari.every((h) => h <= 90)).toBe(true);
  expect(hari[0]).toBe(Math.min(...hari));
  expect(hari).toEqual([...hari].sort((a, b) => a - b));

  const nama = (await page.locator("tbody tr").first().locator("td").first().innerText()).split("\n")[0].trim();
  const tombol = page.locator("tbody tr").first().getByRole("button", { name: "Kartu stok" });
  await tombol.click();
  const dialog = page.getByRole("dialog", { name: `Kartu stok · ${nama}` });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Sisa yang bisa dipakai:/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Tutup" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(tombol).toBeFocused();

  await page.getByRole("link", { name: "ED terdekat" }).click(); // toggles to descending
  await expect(page.getByRole("columnheader", { name: /ED terdekat/ })).toHaveAttribute("aria-sort", "descending");
  expect((await hariEd(page))[0]).toBe(Math.max(...hari));
});

test("cari: URL menjadi keadaan, simbol dibaca apa adanya, tombol kembali memulihkan tab", async ({ page }) => {
  await masukSebagai(page, "rina");
  await page.getByLabel("Cari obat…").fill("amok");
  await expect(page).toHaveURL(/q=amok/);
  await expect(page.locator("tbody tr").first()).toContainText("Amoksisilin");
  await page.getByLabel("Cari obat…").fill("_");
  await expect(page.getByText("Tidak ada obat yang cocok.")).toBeVisible();
  await page.getByRole("tab", { name: "ED ≤ 90 hari" }).click();
  await expect(page).toHaveURL(/tab=ed90/);
  await page.goBack();
  await expect(page.getByRole("tab", { name: "Semua" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Cari obat…")).toHaveValue("_");
});

test("cari: spasi di tengah kata tidak hilang saat mengetik pelan", async ({ page }) => {
  await masukSebagai(page, "rina");
  const kotak = page.getByLabel("Cari obat…");
  await kotak.pressSequentially("asam ");
  await expect(page).toHaveURL(/q=asam$/);
  await page.waitForTimeout(500);
  await expect(kotak).toHaveValue("asam ");
  await kotak.pressSequentially("mefenamat", { delay: 30 });
  await expect(page).toHaveURL(/q=asam\+mefenamat|q=asam%20mefenamat/);
  await expect(kotak).toHaveValue("asam mefenamat");
  await expect(page.locator("tbody tr").first()).toContainText("Asam mefenamat");
});

test("Stok desktop: tanpa Urutkan, petunjuk tampil; 390 px: Urutkan tampil, petunjuk tersembunyi, tanpa scroll mendatar", async ({ page }) => {
  await masukSebagai(page, "rina");
  await expect(page.getByLabel("Urutkan", { exact: true })).toBeHidden();
  await expect(page.getByText("klik judul kolom untuk mengurutkan")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.getByLabel("Urutkan", { exact: true })).toBeVisible();
  await expect(page.getByText("klik judul kolom untuk mengurutkan")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByLabel("Urutkan", { exact: true }).selectOption("ed");
  await expect(page).toHaveURL(/sort=ed/);
  await page.getByLabel("Arah urutan").selectOption("desc");
  await expect(page).toHaveURL(/dir=desc/);
  await expect(page.locator('td[data-label="Obat"]').first()).toBeVisible();
});

test("API stok: galat sesuai katalog", async ({ page, request }) => {
  expect((await request.get("/api/v1/stok")).status()).toBe(401);
  await masukSebagai(page, "sari");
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
  await masukSebagai(page, "rina");
  for (const width of [390, 820, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("tbody tr").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `lebar ${width}`).toBeLessThanOrEqual(width);
  }
});

test("yoga (Paket Admin klinik) tanpa izin Stok: API 403, halaman menampilkan pesan", async ({ page }) => {
  await masukSebagai(page, "yoga");
  const r = await page.request.get("/api/v1/stok");
  expect(r.status()).toBe(403);
  expect((await r.json()).error.kode).toBe("TIDAK_ADA_IZIN");
  await page.goto("/stok");
  await expect(page.getByText("Anda belum punya izin untuk ini. Hubungi admin klinik.")).toBeVisible();
});
