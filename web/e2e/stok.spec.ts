import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("t13 Laila: filter, cari, panel batch dengan riwayat keluar-masuk", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  await expect(page.getByRole("heading", { name: "Stok & opname" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lapor rusak / ED" })).toBeVisible();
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

const angkaBatch = async (page: Page, panel: ReturnType<Page["getByRole"]>) => Number((await panel.locator(".batch").first().locator(".sp").nth(1).locator("span").first().innerText()).replace(/\D/g, ""));

test("Lapor rusak: Laila mengajukan, Laila tidak bisa menyetujui, Wisnu menyetujui, jumlah batch berkurang", async ({ page, browser }) => {
  await masukSebagai(page, "laila", "/stok");
  await page.getByRole("button", { name: /^Semua obat/ }).click();
  await page.locator(".orow").first().click();
  const panel = page.getByRole("complementary", { name: "Batch obat" });
  await expect(panel.locator(".batch").first()).toBeVisible();
  const sebelum = await angkaBatch(page, panel);

  await panel.getByRole("button", { name: "Lapor rusak / ED" }).click();
  const dialog = page.getByRole("dialog", { name: "Lapor rusak / ED" });
  await expect(dialog.getByLabel("Batch")).toBeFocused(); // isian pertama fokus
  const ajukan = dialog.getByRole("button", { name: "Ajukan ke Keuangan" });
  await expect(ajukan).toBeDisabled();
  await expect(dialog.getByText("Isi jumlahnya dulu.")).toBeVisible();
  await dialog.getByLabel("Jumlah rusak").fill(String(sebelum + 1));
  await expect(dialog.getByText(/Tidak boleh lebih dari isi batch/)).toBeVisible();
  await dialog.getByLabel("Jumlah rusak").fill("2");
  await dialog.getByRole("button", { name: "Lainnya" }).click();
  await dialog.getByLabel("Catatan (boleh kosong)").fill("2 strip basah");
  await page.keyboard.press("Enter"); // Enter mengirim
  await expect(dialog.getByText(/diajukan ke Keuangan\. Stok berkurang setelah disetujui\./)).toBeVisible();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(panel.locator(".batch").first()).toBeVisible();
  expect(await angkaBatch(page, panel)).toBe(sebelum); // belum berubah sebelum disetujui

  // Laila melihat pengajuannya menunggu, tanpa tombol setuju.
  await page.goto("/stok?bagian=riwayat");
  const pengajuan = page.getByRole("region", { name: "Pengajuan stok" });
  await expect(pengajuan.getByText("Menunggu persetujuan")).toBeVisible();
  await expect(pengajuan.getByRole("button", { name: "Setujui", exact: true })).toHaveCount(0);
  await expect(pengajuan.getByText(/tidak bisa menyetujui pengajuannya sendiri/)).toBeVisible();

  // Keuangan menyetujui; jumlah batch berkurang 2.
  const keuangan = await browser.newContext();
  const p2 = await keuangan.newPage();
  await masukSebagai(p2, "wisnu", "/stok?bagian=riwayat");
  await p2.getByRole("region", { name: "Pengajuan stok" }).getByRole("button", { name: "Setujui", exact: true }).first().click();
  await expect(p2.getByRole("region", { name: "Pengajuan stok" }).getByText("Tidak ada yang menunggu persetujuan.")).toBeVisible();
  await keuangan.close();

  await page.goto("/stok");
  await page.getByRole("button", { name: /^Semua obat/ }).click();
  await page.locator(".orow").first().click();
  await expect(panel.locator(".batch").first()).toBeVisible();
  expect(await angkaBatch(page, panel)).toBe(sebelum - 2);
});

test("Koreksi jumlah: Laila mengajukan, Keuangan menolak dengan alasan", async ({ page, browser }) => {
  await masukSebagai(page, "laila", "/stok");
  await page.getByRole("button", { name: /^Semua obat/ }).click();
  await page.locator(".orow").first().click();
  const panel = page.getByRole("complementary", { name: "Batch obat" });
  await panel.getByRole("button", { name: "Koreksi jumlah" }).click();
  const dialog = page.getByRole("dialog", { name: "Koreksi jumlah" });
  const jumlah = dialog.getByLabel("Jumlah yang ada di lemari sekarang");
  await jumlah.fill("0");
  await dialog.getByRole("button", { name: "Salah hitung lalu" }).click();
  await dialog.getByRole("button", { name: "Ajukan ke Keuangan" }).click();
  await expect(dialog.getByText(/tetap boleh diberikan/).last()).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Selesai" })).toBeFocused(); // fokus tidak hilang setelah kirim, jadi Esc menutup
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  const keuangan = await browser.newContext();
  const p2 = await keuangan.newPage();
  await masukSebagai(p2, "wisnu", "/stok?bagian=riwayat");
  const bagian = p2.getByRole("region", { name: "Pengajuan stok" });
  await bagian.getByRole("button", { name: "Tolak", exact: true }).first().click();
  await expect(bagian.getByRole("button", { name: "Tolak pengajuan" })).toBeDisabled();
  await bagian.getByLabel("Alasan menolak").fill("Hitung ulang rak atas");
  await bagian.getByRole("button", { name: "Tolak pengajuan" }).click();
  await bagian.getByText("Sudah diputuskan").click();
  await expect(bagian.getByText("Alasan ditolak: “Hitung ulang rak atas”")).toBeVisible();
  await keuangan.close();
});

test("API stok: Keuangan (hanya lihat stok) tidak bisa mengajukan atau mengarantina", async ({ page }) => {
  await masukSebagai(page, "wisnu");
  const kirim = (alamat: string, badan: object) => page.evaluate(async ([a, b]) => {
    const token = document.cookie.split("; ").find((c) => /sedia_csrf=/.test(c))?.split("=")[1] ?? "";
    const r = await fetch(a as string, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": token }, body: JSON.stringify(b) });
    return { status: r.status, kode: (await r.json()).error?.kode };
  }, [alamat, badan] as const);
  const batchId = "00000000-0000-4000-8000-000000000000";
  expect(await kirim("/api/v1/stok/ajukan", { jenis: "rusak", batch_id: batchId, jumlah: 1, alasan: "rusak" })).toEqual({ status: 403, kode: "TIDAK_ADA_IZIN" });
  expect(await kirim("/api/v1/stok/karantina", { batch_id: batchId, alasan: "rusak" })).toEqual({ status: 403, kode: "TIDAK_ADA_IZIN" });
});

test("Karantina: batch keluar dari stok tersedia, tampil bertanda, dan bisa dikembalikan lewat dialog", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  const obat = (await (await page.request.get("/api/v1/stok")).json()).data[0];
  const kartu = await (await page.request.get(`/api/v1/obat/${obat.obat_id}/kartu-stok`)).json();
  const batchId = kartu.batches[0].id;
  const noBatch = kartu.batches[0].no_batch;
  const kirim = (alamat: string) => page.evaluate(async ([a, id]) => {
    const token = document.cookie.split("; ").find((c) => /sedia_csrf=/.test(c))?.split("=")[1] ?? "";
    const r = await fetch(a, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": token }, body: JSON.stringify({ batch_id: id, alasan: "kedaluwarsa" }) });
    return r.status;
  }, [alamat, batchId] as const);
  expect(await kirim("/api/v1/stok/karantina")).toBe(200);
  expect(await kirim("/api/v1/stok/karantina")).toBe(409); // sudah di karantina
  const stokSetelah = Number((await (await page.request.get("/api/v1/stok")).json()).data.find((r: { obat_id: string }) => r.obat_id === obat.obat_id).stok);
  expect(stokSetelah).toBeLessThan(Number(obat.stok)); // tidak lagi ikut stok tersedia

  await page.goto("/stok");
  await page.getByLabel("Cari obat atau no. batch…").fill(obat.nama);
  await page.locator(".orow").first().click();
  const panel = page.getByRole("complementary", { name: "Batch obat" });
  await expect(panel.locator(".batch", { hasText: noBatch }).getByText("Karantina")).toBeVisible();
  await panel.getByRole("button", { name: "Kembalikan ke stok" }).click();
  const dialog = page.getByRole("dialog", { name: "Kembalikan dari karantina" });
  await dialog.getByRole("button", { name: "Kembalikan ke stok" }).click();
  await expect(dialog.getByText(/dikembalikan ke stok/)).toBeVisible();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(panel.locator(".batch", { hasText: noBatch }).getByText("Karantina")).toHaveCount(0);
  expect(Number((await (await page.request.get("/api/v1/stok")).json()).data.find((r: { obat_id: string }) => r.obat_id === obat.obat_id).stok)).toBe(Number(obat.stok));
});
