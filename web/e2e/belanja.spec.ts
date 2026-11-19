import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const PIN_SEED = "123456";

/** Mengisi PIN bila dialog memintanya (nilai besar), lalu menekan tombol dialog. */
async function selesaikanDialog(page: Page, nama: string | RegExp, tombol: string) {
  const dialog = page.getByRole("dialog", { name: nama });
  await expect(dialog).toBeVisible();
  const pin = dialog.getByLabel(/^PIN/);
  if (await pin.count()) await pin.fill(PIN_SEED);
  await dialog.getByRole("button", { name: tombol }).click();
  await expect(dialog).toHaveCount(0);
}

test("belanja gabungan: tanggal ajuan bisa dipilih dan tombol Jadwalkan mengikutinya", async ({ page }) => {
  await masukSebagai(page, "laila", "/belanja");
  await page.getByRole("button", { name: "+ Pengajuan rutin" }).first().click();
  await expect(page).toHaveURL(/buka=/);
  const pilihan = page.getByRole("button", { name: /7 hari lagi/ });
  await expect(pilihan).toBeVisible();
  await pilihan.click();
  await expect(pilihan).toHaveAttribute("aria-pressed", "true");
  const tombol = page.getByRole("button", { name: /Jadwalkan belanja gabungan/ });
  await expect(tombol).toContainText((await pilihan.locator("b").innerText()).trim());
});

test("belanja mendesak: Laila ajukan, Wisnu setujui dan catat nota, Laila terima ke stok", async ({ page, browser }) => {
  // Perawat: pengajuan mendesak dari saran SEDIA, lalu ajukan.
  await masukSebagai(page, "laila", "/belanja");
  await expect(page.getByRole("heading", { name: "Belanja obat" }).first()).toBeVisible();
  await page.getByRole("button", { name: "+ Pengajuan rutin" }).first().click();
  await expect(page).toHaveURL(/buka=/);
  const urlRutin = page.url();
  await page.getByRole("button", { name: /^Buat pengajuan mendesak/ }).click();
  await expect(page).not.toHaveURL(urlRutin); // pindah ke berkas mendesak yang baru
  const urlBerkas = page.url();
  await expect(page.getByText("Ajukan hari ini").first()).toBeVisible();
  await page.getByRole("button", { name: "Ajukan ke keuangan" }).click();
  await selesaikanDialog(page, "Ajukan ke keuangan", "Ya, ajukan");
  await expect(page.getByText(/Menunggu|Giliran/).first()).toBeVisible();

  // Keuangan: setujui semua dengan PIN, lalu catat satu nota.
  const keuangan = await (await browser.newContext({ baseURL: new URL(urlBerkas).origin })).newPage();
  await masukSebagai(keuangan, "wisnu", new URL(urlBerkas).pathname + new URL(urlBerkas).search);
  await keuangan.getByRole("button", { name: /^Setujui · Rp/ }).click();
  await selesaikanDialog(keuangan, "Setujui belanja", "Ya, setujui");

  await keuangan.getByRole("button", { name: "Catat nota" }).click();
  const nota = keuangan.getByRole("dialog", { name: "Catat nota" });
  await nota.getByLabel("Beli di mana?").selectOption({ index: 1 });
  for (const kotak of await nota.getByRole("checkbox").all()) await kotak.check();
  await selesaikanDialog(keuangan, "Catat nota", "Simpan nota");

  await keuangan.context().close();

  // Perawat: terima barang, isi ED, stok bertambah.
  await page.goto(urlBerkas);
  const ed = page.getByLabel(/^ED /);
  await expect(ed.first()).toBeVisible();
  for (const kotak of await ed.all()) await kotak.fill("1228");
  await expect(ed.first()).toHaveValue("12/28");
  await page.getByRole("button", { name: "Terima & masukkan stok" }).first().click();
  await selesaikanDialog(page, /^Terima /, "Ya, terima");
  await expect(page.getByText("Selesai").first()).toBeVisible();
});

test("Keuangan tidak punya tombol pengajuan dan melihat batas talangan",async ({ page }) => {
  await masukSebagai(page, "wisnu", "/belanja");
  await expect(page.getByRole("button", { name: "+ Pengajuan rutin" })).toHaveCount(0);
  await expect(page.getByText(/Batas talangan/)).toBeVisible();
});
