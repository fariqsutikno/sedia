import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const PIN_SEED = "123456";
const PNG_KECIL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const EAN_SAH = "8991234567891";
const EAN_SAH_LAIN = "8991234567907";
const EAN_TAK_DIKENAL = "8991234567914";
const BOBOT_TIGA = 3;
const BASIS_CEK = 10;
const GS1_ED_281231_BATCH_LOT9 = "(17)281231(10)LOT9";

/** Menambah digit cek GS1 pada deret digit tanpa digit cek. */
function denganDigitCek(badan: string): string {
  const jumlah = [...badan].reverse().reduce((total, d, i) => total + Number(d) * (i % 2 === 0 ? BOBOT_TIGA : 1), 0);
  return badan + String((BASIS_CEK - (jumlah % BASIS_CEK)) % BASIS_CEK);
}

async function idObat(page: Page, nama: string): Promise<string> {
  await page.goto(`/katalog?tab=obat&q=${encodeURIComponent(nama)}`);
  const href = await page.getByRole("link", { name: new RegExp(nama) }).first().getAttribute("href");
  return new URL(href!, "http://x").searchParams.get("pilih")!;
}

async function postBarcode(page: Page, aksi: "tambah" | "hapus", obatId: string, kode: string) {
  const asal = new URL(page.url()).origin;
  const csrf = (await page.context().cookies()).find((k) => /sedia_csrf$/.test(k.name))!.value;
  // eslint-disable-next-line id-denylist -- `data` adalah nama opsi Playwright
  return page.request.post(`/api/v1/katalog/barcode/${aksi}`, { headers: { Origin: asal, "X-CSRF-Token": csrf }, data: { obat_id: obatId, kode } });
}

async function selesaikanDialog(page: Page, nama: string | RegExp, tombol: string) {
  const dialog = page.getByRole("dialog", { name: nama });
  await expect(dialog).toBeVisible();
  const pin = dialog.getByLabel(/^PIN/);
  if (await pin.count()) await pin.fill(PIN_SEED);
  await dialog.getByRole("button", { name: tombol }).click();
  await expect(dialog).toHaveCount(0);
}

test("Katalog: tautkan barcode di profil, tercatat di riwayat, dan ditemukan lewat kotak cari", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog?tab=obat&q=parasetamol");
  await page.getByRole("link", { name: /Parasetamol 500 mg/ }).first().click();
  const profil = page.getByRole("region", { name: "Profil Parasetamol 500 mg" });
  const bagian = profil.locator("section", { has: page.getByRole("heading", { name: "Barcode kemasan" }) });
  await bagian.getByLabel("Ketik / pindai barcode").fill(EAN_SAH);
  await page.keyboard.press("Enter");
  await expect(bagian.locator(".kode", { hasText: EAN_SAH })).toBeVisible();
  await expect(profil.locator(".kt-rw").first()).toContainText("ditautkan");

  await page.goto("/katalog?tab=obat");
  await page.getByRole("searchbox", { name: "Cari" }).fill(EAN_SAH);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: /Parasetamol 500 mg/ }).first()).toBeVisible();
});

test("Katalog: barcode sah yang belum dikenal membuka dialog, dipilih obatnya, lalu tertaut", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog?tab=obat");
  await page.getByRole("searchbox", { name: "Cari" }).fill(EAN_TAK_DIKENAL);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Barcode belum dikenal" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
  await dialog.getByLabel("Cari obat").fill("parasetamol");
  await dialog.getByLabel(/Parasetamol 500 mg/).first().check();
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Parasetamol 500 mg/ }).first()).toBeVisible();
});

test("Opname: barcode terikat di kotak cari membuka batch obatnya", async ({ page }) => {
  // tambahan=1: daftar batch tetap tampil walau opname bulan ini sudah dikerjakan spec lain.
  const urlOpname = "/stok?bagian=opname&tambahan=1";
  await masukSebagai(page, "laila", urlOpname);
  const nama = (await page.locator(".op-daftar li b").first().innerText()).trim();
  const obatId = await idObat(page, nama);
  const kode = denganDigitCek("899123456780");
  expect((await postBarcode(page, "tambah", obatId, kode)).status()).toBe(200);

  await page.goto(urlOpname);
  const kotak = page.getByLabel("Cari batch");
  await kotak.fill(kode);
  await kotak.press("Enter");
  await expect(page.locator(".op-daftar li button[aria-current=true]")).toContainText(nama);
});

test("Terima: string GS1 mengisi no. batch dan ED yang masih bisa diedit; batch muncul di Stok", async ({ page, browser }) => {
  // "+ Beli mendesak" menambah obat sendiri: tidak bergantung pada saran SEDIA yang bisa sudah habis di spec lain.
  await masukSebagai(page, "laila", "/belanja");
  await page.getByRole("button", { name: "+ Beli mendesak" }).first().click();
  const mendesak = page.getByRole("dialog", { name: "Beli mendesak" });
  await mendesak.getByLabel("Tambah obat lain").fill("parasetamol");
  await mendesak.locator(".bl-hasil button").first().click();
  await mendesak.locator("input[type=number]").first().fill("1");
  await selesaikanDialog(page, "Beli mendesak", "Minta keuangan membeli");
  await expect(page).toHaveURL(/buka=/);
  const urlBerkas = new URL(page.url());

  const keuangan = await (await browser.newContext({ baseURL: urlBerkas.origin })).newPage();
  await masukSebagai(keuangan, "wisnu", urlBerkas.pathname + urlBerkas.search);
  await keuangan.getByRole("button", { name: /^Setujui · Rp/ }).click();
  await selesaikanDialog(keuangan, "Setujui belanja", "Ya, setujui");
  await keuangan.getByRole("button", { name: "Catat nota" }).click();
  const nota = keuangan.getByRole("dialog", { name: "Catat nota" });
  if (!process.env.ANTHROPIC_API_KEY) await nota.getByRole("button", { name: "Tempat beli", exact: true }).click();
  await nota.getByLabel("Beli di mana?").selectOption({ index: 1 });
  for (const kotak of await nota.getByRole("checkbox").all()) await kotak.check();
  await selesaikanDialog(keuangan, "Catat nota", "Simpan nota");
  await keuangan.context().close();

  await page.goto(urlBerkas.pathname + urlBerkas.search);
  const baris = page.getByTestId("baris-terima").first();
  await expect(baris).toBeVisible();
  const obatId = (await baris.getAttribute("data-obat-id"))!;
  const nama = (await baris.getByLabel(/^Diterima /).getAttribute("aria-label"))!.replace(/^Diterima /, "");
  const gtin = denganDigitCek("1899123456789");
  expect((await postBarcode(page, "tambah", obatId, gtin)).status()).toBe(200);
  await page.reload();
  if (!process.env.ANTHROPIC_API_KEY) {
    await expect(page.getByTestId("foto-label").first()).toBeDisabled();
    await expect(page.getByText(/^Foto label belum bisa dipakai: /)).toBeVisible();
  }

  await page.getByTestId("kode-pindai").first().fill(`(01)${gtin}${GS1_ED_281231_BATCH_LOT9}`);
  await page.keyboard.press("Enter");
  const kolomBatch = page.getByLabel(`No. batch ${nama}`).first();
  const kolomEd = page.getByLabel(`ED ${nama}`).first();
  await expect(kolomBatch).toHaveValue("LOT9");
  await expect(kolomEd).toHaveValue("12/28");
  await kolomBatch.fill("LOT9X");
  await expect(kolomBatch).toHaveValue("LOT9X");
  await kolomBatch.fill("LOT9");
  await kolomEd.fill("1129");
  await expect(kolomEd).toHaveValue("11/29");
  await kolomEd.fill("1228");

  for (const ed of await page.getByLabel(/^ED /).all()) if (!(await ed.inputValue())) await ed.fill("1228");
  await page.getByRole("button", { name: "Terima & masukkan stok" }).first().click();
  await selesaikanDialog(page, /^Terima /, "Ya, terima");
  await expect(page.getByText("Selesai").first()).toBeVisible();

  await page.goto("/stok");
  await page.getByLabel("Cari obat atau no. batch…").fill("LOT9");
  await page.locator(".orow").first().click();
  await expect(page.getByRole("complementary", { name: "Batch obat" })).toContainText("LOT9");
});

test("Foto label: tombol mati dengan alasan tanpa kunci layanan; API menolak tanpa izin dan tanpa kunci", async ({ browser, baseURL }) => {
  // ponytail: kesiapan baca label ditentukan server dari ANTHROPIC_API_KEY, jadi jalur hasil baca (mock route) tidak terjangkau tanpa mengubah kode app.
  test.skip(!!process.env.ANTHROPIC_API_KEY, "lingkungan ini punya kunci layanan");
  const asal = new URL(baseURL!).origin;
  const kirim = async (username: string) => {
    const konteks = await browser.newContext({ baseURL: asal });
    const halaman = await konteks.newPage();
    await masukSebagai(halaman, username);
    const csrf = (await konteks.cookies()).find((k) => /sedia_csrf$/.test(k.name))!.value;
    const r = await halaman.request.post("/api/v1/stok/label", { headers: { Origin: asal, "X-CSRF-Token": csrf }, multipart: { foto: { name: "label.png", mimeType: "image/png", buffer: PNG_KECIL } } });
    const badan = (await r.json().catch(() => null)) as { error?: { pesan?: string } } | null;
    await konteks.close();
    return { status: r.status(), pesan: badan?.error?.pesan ?? "" };
  };
  expect((await kirim("wisnu")).status).toBe(403);
  const perawat = await kirim("laila");
  expect(perawat.status).toBeGreaterThanOrEqual(400);
  expect(perawat.pesan).toContain("kunci layanan");
  const tamu = await browser.newContext({ baseURL: asal });
  expect([401, 403]).toContain((await tamu.request.post("/api/v1/stok/label", { multipart: { foto: { name: "label.png", mimeType: "image/png", buffer: PNG_KECIL } } })).status());
  await tamu.close();
});

test("Keuangan: dialog belajar tanpa tombol simpan dan API tambah barcode ditolak", async ({ page, browser, baseURL }) => {
  const idParasetamol = await (async () => {
    await masukSebagai(page, "laila");
    return idObat(page, "Parasetamol 500 mg");
  })();
  const konteks = await browser.newContext({ baseURL: new URL(baseURL!).origin });
  const keuangan = await konteks.newPage();
  await masukSebagai(keuangan, "wisnu", "/katalog?tab=obat");
  await keuangan.getByRole("searchbox", { name: "Cari" }).fill(EAN_SAH_LAIN);
  await keuangan.keyboard.press("Enter");
  const dialog = keuangan.getByRole("dialog", { name: "Barcode belum dikenal" });
  await expect(dialog).toContainText("Minta perawat pemegang hak stok");
  await expect(dialog.getByRole("button", { name: "Simpan" })).toHaveCount(0);
  expect((await postBarcode(keuangan, "tambah", idParasetamol, EAN_SAH_LAIN)).status()).toBe(403);
  await konteks.close();
});
