import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";
import { buatVideoQr } from "./qrY4m";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

async function ketik(page: Page, nim: string) {
  for (const k of nim) await page.keyboard.press(k);
  await page.keyboard.press("Enter");
}

test("Kios: ambil nomor, nomor lama tidak dobel, darurat di depan; Layar TV hanya nomor", async ({ page }) => {
  await masukSebagai(page, "laila", "/kios");
  await expect(page.getByRole("heading", { name: "Ambil nomor antrean" })).toBeVisible();
  await expect(page.getByText(/^0 orang menunggu · ±0 menit$/)).toBeVisible();

  await page.getByRole("button", { name: "KTM tertinggal? Ketik NIM" }).click();
  await ketik(page, "2024131111");
  await expect(page.getByText("Benar ini Anda?")).toBeVisible();
  await page.getByRole("button", { name: "Ya, benar" }).click();
  await page.getByRole("button", { name: /^Berobat/ }).click();
  await expect(page.getByRole("heading", { name: "Nomor Anda" })).toBeVisible();
  await expect(page.getByText(/^A-\d{2}$/)).toBeVisible();
  await expect(page.getByText("ke-1")).toBeVisible();
  await page.getByRole("button", { name: "Selesai" }).click();

  // NIM yang sama lagi: pita kuning, tanpa nomor baru.
  await page.getByRole("button", { name: "KTM tertinggal? Ketik NIM" }).click();
  await ketik(page, "2024131111");
  await expect(page.getByText("Anda sudah punya nomor hari ini")).toBeVisible();
  await page.getByRole("button", { name: "Selesai" }).click();

  // NIM tidak ada: pita galat.
  await page.getByRole("button", { name: "KTM tertinggal? Ketik NIM" }).click();
  await ketik(page, "1999999999");
  await expect(page.getByText("NIM tidak ditemukan")).toBeVisible();
  await page.getByRole("button", { name: "Batal" }).click();

  // Darurat: nomor D disisipkan di depan.
  await page.getByRole("button", { name: "KTM tertinggal? Ketik NIM" }).click();
  await ketik(page, "2024131296");
  await page.getByRole("button", { name: "Ya, benar" }).click();
  await page.getByRole("button", { name: /^Darurat/ }).click();
  await expect(page.getByRole("heading", { name: "Perawat sudah dipanggil" })).toBeVisible();
  await expect(page.getByText(/^D-\d{2}$/)).toBeVisible();

  // Layar TV: hanya nomor, D lebih dulu dari A.
  await page.goto("/antrean-tv");
  const berikutnya = page.getByRole("region", { name: "Berikutnya" });
  await expect(berikutnya.locator(".tv-baris b").first()).toHaveText(/^D-\d{2}$/);
  await expect(berikutnya.locator(".tv-baris b").nth(1)).toHaveText(/^A-\d{2}$/);
  await expect(page.getByText("Layar ini hanya menampilkan nomor")).toBeVisible();
  const teks = await page.locator("body").innerText();
  expect(teks).not.toMatch(/Rahmawati|Fadilah|Kamar|2024\.13/);

  // Bersihkan antrean: panggil dan batalkan keduanya.
  await page.goto("/pemeriksaan");
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: /^Panggil [AD]-\d+$/ }).first().click();
    await page.getByRole("button", { name: "Batalkan" }).click();
    await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  }
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
});

// Browser sendiri karena argumen kamera palsu (stream berisi QR kartu berobat) hanya bisa lewat launchOptions.
test("Kios: Pindai KTM membaca kode lewat kamera sungguhan lalu meminta konfirmasi nama", async ({ baseURL }) => {
  const peramban = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${buatVideoQr("SEDIA:2024.13.1111")}`] });
  try {
    const page = await (await peramban.newContext({ baseURL, permissions: ["camera"] })).newPage();
    await masukSebagai(page, "laila", "/kios");
    await page.getByRole("button", { name: "Pindai KTM" }).click();
    await expect(page.getByRole("heading", { name: "Memindai…" })).toBeVisible();
    await expect(page.getByText("Benar ini Anda?")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".ks-nama")).toHaveText("Maryam Kamila");
  } finally { await peramban.close(); }
});

// KTM tanpa barcode/QR yang bisa dibaca: kamera tetap membaca angka NIM yang tercetak (OCR di worker). Butuh worker OCR menyala.
test("Kios: KTM hanya berisi angka tercetak dibaca lewat OCR lalu meminta konfirmasi nama", async ({ baseURL }) => {
  const mjpeg = join(mkdtempSync(join(tmpdir(), "ktm-")), "ktm.mjpeg");
  writeFileSync(mjpeg, Buffer.concat(Array.from({ length: 8 }, () => readFileSync(join(__dirname, "fixtures", "ktm-angka.jpg")))));
  const peramban = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${mjpeg}`] });
  try {
    const page = await (await peramban.newContext({ baseURL, permissions: ["camera"] })).newPage();
    await masukSebagai(page, "laila", "/kios");
    await page.getByRole("button", { name: "Pindai KTM" }).click();
    await expect(page.getByText("Benar ini Anda?")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".ks-nama")).toHaveText("Maryam Kamila");
  } finally { await peramban.close(); }
});

test("Kios: pencarian NIM dibatasi lajunya (anti-enumerasi)", async ({ page }) => {
  await masukSebagai(page, "laila", "/kios");
  const status = await page.evaluate(async () => {
    const csrf = document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
    const hasil: number[] = [];
    for (let i = 0; i < 40; i++) {
      const r = await fetch("/api/v1/kios/cari", { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf }, body: JSON.stringify({ nim: `1999.99.${String(i).padStart(4, "0")}` }) });
      hasil.push(r.status);
    }
    return hasil;
  });
  expect(status).toContain(429);
  expect(status[0]).toBe(200);
});
