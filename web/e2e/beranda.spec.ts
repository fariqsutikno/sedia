import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: sapaan, status UKK berputar, kartu Antrean, Hari ini, SEDIA ✦, Tugas cepat", async ({ page }) => {
  await masukSebagai(page, "laila");
  await expect(page.getByRole("heading", { level: 1, name: /^Selamat (pagi|siang|sore|malam), Ns\. Laila$/ })).toBeVisible();
  await expect(page.getByText(/· \d+ \S+ 14\d\d H · Perawat UKK/)).toBeVisible();

  // Status UKK: Buka → Istirahat → Tutup → Buka, tersimpan di server.
  for (const [dari, ke] of [["buka", "Istirahat"], ["istirahat", "Tutup"], ["tutup", "Buka"]]) {
    await page.getByRole("button", { name: `UKK ${dari} ▾` }).click();
    await expect(page.locator(".toast")).toHaveText(`Status UKK: ${ke}`);
    await expect(page.getByRole("button", { name: `UKK ${ke.toLowerCase()} ▾` })).toBeVisible();
  }

  await expect(page.getByRole("region", { name: "Antrean" })).toContainText("Antrean kosong.");
  await expect(page.getByRole("region", { name: "Hari ini" }).getByRole("img", { name: /^Kunjungan per jam/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "SEDIA ✦" })).toContainText("SEDIA ✦");
  await expect(page.getByRole("region", { name: "Tugas cepat" }).getByRole("link")).toHaveCount(6);
  await expect(page.getByRole("region", { name: "Kerjakan sekarang" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Catat nota" })).toHaveCount(0);

  // Cari: mahasiswi dan obat, hasil lama tidak ikut.
  await page.getByRole("searchbox", { name: "Cari" }).fill("1074");
  await expect(page.getByRole("option", { name: /Khadijah Fadilah/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "Cari" }).fill("Parasetamol");
  await expect(page.getByRole("option", { name: /Parasetamol 500 mg/ })).toBeVisible();
});

test("Perawat: antrean di Beranda, Panggil membuka Pemeriksaan", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  const cari = page.getByRole("searchbox", { name: "Cari", exact: true });
  await cari.fill("1074");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await expect(kunjungan.getByRole("heading", { name: "Khadijah Fadilah" })).toBeVisible();
  await cari.fill("1037");
  await page.getByRole("option").first().click();
  await page.getByRole("button", { name: /^Masukkan ke antrean/ }).click();
  await expect(page.getByRole("tab", { name: /Menunggu 1/ })).toBeVisible();

  await page.goto("/beranda");
  const antrean = page.getByRole("region", { name: "Antrean" });
  await expect(antrean).toContainText("1 menunggu");
  await expect(antrean).toContainText("Fatimah Husna");
  await antrean.getByRole("button", { name: /^Panggil A-\d+$/ }).click();
  await expect(page).toHaveURL(/\/pemeriksaan$/);
  await expect(page.getByRole("region", { name: "Kunjungan" }).getByRole("heading", { name: "Fatimah Husna" })).toBeVisible();

  // Bersihkan: batalkan Fatimah, panggil Khadijah (dijeda), batalkan.
  for (const nama of ["Fatimah Husna", "Khadijah Fadilah"]) {
    await expect(page.getByRole("region", { name: "Kunjungan" }).getByRole("heading", { name: nama })).toBeVisible();
    await page.getByRole("button", { name: "Batalkan" }).click();
    await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
    if (nama === "Fatimah Husna") await page.getByRole("button", { name: /^Panggil A-\d+$/ }).first().click();
  }
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
});

test("Keuangan: tampilan uang tanpa data klinis", async ({ page }) => {
  await masukSebagai(page, "wisnu");
  await expect(page.getByRole("heading", { level: 1, name: /Pak Wisnu$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^UKK / })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Antrean" })).toHaveCount(0);
  await expect(page.getByRole("img", { name: /^Kunjungan per jam/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Hari ini" })).toContainText("Dana belanja");
  await expect(page.getByRole("link", { name: "Catat nota" }).first()).toBeVisible();
  await expect(page.getByRole("region", { name: "SEDIA ✦" })).toContainText("anggaran");
  await expect(page.getByRole("searchbox", { name: "Cari" })).toHaveAttribute("placeholder", "Cari nota, obat, atau pemasok…");
  // Pencarian Keuangan menjangkau pengajuan/nota dan tempat beli, bukan hanya obat.
  await page.getByRole("searchbox", { name: "Cari" }).fill("Apotek");
  await expect(page.getByRole("option").filter({ hasText: "Pemasok" }).first()).toBeVisible();
  // Perawat memanggil API status UKK: Keuangan ditolak.
  const csrf = (await page.context().cookies()).find((c) => c.name.endsWith("sedia_csrf"))!.value;
  const r = await page.request.post("/api/v1/beranda/status", { headers: { "X-CSRF-Token": csrf, Origin: "http://localhost:3100" } });
  expect(r.status()).toBe(403);
});
