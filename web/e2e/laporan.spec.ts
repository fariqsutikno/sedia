import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: kepala, periode, tab, Tanya laporan, pratinjau dengan Kepada; tanpa LPJ", async ({ page }) => {
  await masukSebagai(page, "laila", "/laporan");
  await expect(page.getByRole("heading", { level: 1, name: "Laporan" })).toBeVisible();
  await expect(page.getByText("Kunjungan, penyakit, dan obat · dari catatan pemeriksaan dan stok")).toBeVisible();
  await expect(page.getByRole("link", { name: /^LPJ belum diserahkan/ })).toHaveCount(0);
  await expect(page.getByRole("tab")).toHaveText(["Kunjungan & penyakit", "Obat & stok"]);
  await expect(page.getByRole("region", { name: "Kunjungan & penyakit" })).toContainText("kunjungan");
  await expect(page.getByRole("region", { name: "Penyakit terbanyak" })).toContainText("Tanpa nama dan tanpa kamar, supaya tidak menunjuk orang.");

  // Pratinjau: kop, nomor, penerima bisa diubah.
  const kertas = page.getByRole("article", { name: "Kertas laporan" });
  await expect(kertas).toContainText("UNIT KESEHATAN KAMPUS");
  await expect(kertas).toContainText(/No\. LP-UKK\/\d{4}\/\d{2}\/01/);
  await page.getByLabel("Kepada").fill("Ketua Yayasan");
  await expect(kertas).toContainText("Kepada Yth. Ketua Yayasan");

  // Periode: Tahun mengunci pembanding.
  await page.getByRole("link", { name: "Tahun", exact: true }).click();
  await expect(page.getByLabel("Bandingkan dengan")).toBeDisabled();

  // Tanya laporan: templat, penolakan, tak dikenal.
  await page.getByRole("searchbox", { name: "Pertanyaan laporan" }).fill("kamar B-12");
  await page.getByRole("button", { name: "Buat laporan" }).click();
  await expect(page.getByText("Tidak bisa dijawab.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Pertanyaan laporan" }).fill("cuaca besok");
  await page.getByRole("button", { name: "Buat laporan" }).click();
  await expect(page.getByText("Belum bisa dijawab.")).toBeVisible();
  await page.getByRole("link", { name: "Obat paling banyak keluar" }).click();
  const hasil = page.getByRole("region", { name: "Hasil tanya laporan" });
  await expect(hasil).toContainText("Obat paling banyak keluar");
  await expect(hasil).toContainText("Bisa keliru, keputusan tetap pada Anda.");
  await hasil.getByRole("link", { name: "Tabel" }).click();
  await expect(page.getByRole("region", { name: "Hasil tanya laporan" }).getByRole("button", { name: "Unduh tabel (Excel/CSV)" })).toBeVisible();
  await page.getByRole("tab", { name: "Obat & stok" }).click();
  await expect(page.getByRole("region", { name: "Keadaan stok" })).toContainText("Nilai stok di lemari");
  await expect(page.getByRole("region", { name: "Biaya pelayanan" })).toContainText("Nilai jasa perawat (memo)");
});

test("Keuangan: tombol LPJ dan tab Pertanggungjawaban", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/laporan");
  await expect(page.getByRole("link", { name: /^LPJ belum diserahkan/ })).toBeVisible();
  await page.getByRole("tab", { name: "Pertanggungjawaban" }).click();
  await expect(page.getByRole("region", { name: "Pertanggungjawaban dana" })).toContainText("Buka LPJ di Anggaran & kas");
});
