import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const PIN_SEED = "123456";
/** PNG 1×1 piksel yang sah. */
const PNG_KECIL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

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
  const gabungan = page.getByRole("button", { name: /^Belanja gabungan/ });
  if (await gabungan.count()) await gabungan.click(); // bila ada obat mendesak, pilihan awalnya "Hari ini"
  const pilihan = page.getByRole("button", { name: /7 hari lagi/ });
  await expect(pilihan).toBeVisible();
  await pilihan.click();
  await expect(pilihan).toHaveAttribute("aria-pressed", "true");
  const tombol = page.getByRole("button", { name: /Jadwalkan belanja gabungan/ });
  await expect(tombol).toContainText((await pilihan.locator("b").innerText()).trim());
});

test("batalkan pengajuan: draf dibatalkan perawat, tampil Dibatalkan dan tidak ada tombol batal lagi", async ({ page }) => {
  await masukSebagai(page, "laila", "/belanja");
  await page.getByRole("button", { name: "+ Pengajuan rutin" }).first().click();
  await expect(page).toHaveURL(/buka=/);
  await page.getByRole("button", { name: "Batalkan pengajuan" }).click();
  await selesaikanDialog(page, "Batalkan pengajuan?", "Ya, batalkan");
  await expect(page.getByText("Pengajuan ini dibatalkan.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Batalkan pengajuan" })).toHaveCount(0);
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
  // Tanpa kunci layanan, ✦ Foto nota → isi otomatis mati dengan alasan terbaca; alur manual tetap penuh.
  if (!process.env.ANTHROPIC_API_KEY) {
    await nota.getByRole("button", { name: "✦ Foto nota", exact: true }).click();
    await expect(nota.getByRole("button", { name: "✦ Foto nota → isi otomatis" })).toBeDisabled();
    await expect(nota.getByText("Butuh internet dan kunci layanan baca foto belum diisi. Isi nota manual.")).toBeVisible();
    await nota.getByRole("button", { name: "Tempat beli", exact: true }).click();
  }
  await nota.getByLabel("Beli di mana?").selectOption({ index: 1 });
  for (const kotak of await nota.getByRole("checkbox").all()) await kotak.check();
  await nota.locator("input[type=file]:not([capture])").setInputFiles({ name: "nota.png", mimeType: "image/png", buffer: PNG_KECIL });
  await expect(nota.getByText("nota.png tersimpan bersama nota.")).toBeVisible();
  await selesaikanDialog(keuangan, "Catat nota", "Simpan nota");

  await keuangan.context().close();

  // Perawat: terima barang, isi ED, stok bertambah.
  await page.goto(urlBerkas);
  await page.getByRole("button", { name: "Lihat foto nota" }).first().click();
  const fotoNota = page.getByRole("dialog", { name: /^Foto nota NT-/ });
  await expect(fotoNota).toBeVisible();
  await expect.poll(() => fotoNota.getByRole("img", { name: "Foto nota" }).evaluate((g: HTMLImageElement) => g.naturalWidth)).toBeGreaterThan(0);
  await fotoNota.getByRole("button", { name: "Tutup" }).click();
  await expect(fotoNota).toHaveCount(0);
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

test("API foto nota: Perawat dan tamu ditolak, isi yang bukan gambar ditolak, foto tidak terbuka tanpa masuk", async ({ browser, baseURL }) => {
  const asal = new URL(baseURL!).origin;
  const kirimFoto = async (username: string, berkas: { name: string; buffer: Buffer }) => {
    const konteks = await browser.newContext({ baseURL: asal });
    const halaman = await konteks.newPage();
    await masukSebagai(halaman, username);
    const csrf = (await konteks.cookies()).find((k) => /sedia_csrf$/.test(k.name))!.value;
    const r = await halaman.request.post("/api/v1/nota/foto", { headers: { Origin: asal, "X-CSRF-Token": csrf }, multipart: { foto: { ...berkas, mimeType: "image/png" } } });
    const hasil = { status: r.status(), pesan: ((await r.json().catch(() => null)) as { error?: { pesan?: string } } | null)?.error?.pesan ?? "" };
    await konteks.close();
    return hasil;
  };
  expect((await kirimFoto("laila", { name: "nota.png", buffer: PNG_KECIL })).status).toBe(403);
  const palsu = await kirimFoto("wisnu", { name: "nota.png", buffer: Buffer.from("<html>bukan gambar</html>") });
  expect(palsu.status).toBe(422);
  expect(palsu.pesan).toContain("bukan foto");
  expect((await kirimFoto("wisnu", { name: "nota.png", buffer: PNG_KECIL })).status).toBe(200);
  const tamu = await browser.newContext({ baseURL: asal });
  expect((await tamu.request.get("/api/v1/nota/00000000-0000-4000-8000-000000000000/foto")).status()).toBe(401);
  await tamu.close();
});
