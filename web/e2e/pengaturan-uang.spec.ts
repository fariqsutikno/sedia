import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

const PIN_SEED = "123456";
test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Keuangan: batas persetujuan lewat kartu pilihan + PIN, periode anggaran; Perawat melihat terkunci", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=batas");
  const kartu = page.getByRole("region", { name: "Batas persetujuan belanja" });
  await expect(kartu.getByRole("radio", { name: /Tidak dibatasi/ })).toBeChecked();
  await expect(kartu.getByRole("button", { name: "Simpan" })).toBeDisabled();
  await kartu.getByRole("radio", { name: /Perlu persetujuan di atas/ }).check();
  await expect(kartu).toContainText("Nilai belum diisi");
  await kartu.getByLabel("Batas persetujuan (Rp)").fill("300000");
  await kartu.getByRole("button", { name: "Simpan" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^PIN/).fill(PIN_SEED);
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(kartu).toContainText("Terakhir: Batas persetujuan belanja · Ubah batas: Tidak dibatasi → Rp 300.000");
  await expect(kartu.getByText("Riwayat versi (2)")).toBeVisible();

  await page.goto("/pengaturan?bagian=periode");
  const periode = page.getByRole("region", { name: "Periode anggaran" });
  await expect(periode).toContainText("Januari");
  await periode.getByLabel("Mulai bulan").selectOption({ label: "Juli" });
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await expect(periode).toContainText(/Juli \d{4} – Juni \d{4}/);
  await expect(periode).toContainText("Riwayat versi (2)");

  await page.context().clearCookies();
  await masukSebagai(page, "laila", "/pengaturan?bagian=periode");
  await expect(page.getByRole("region", { name: "Periode anggaran" })).toContainText("yang bisa mengubah bagian ini");
  await expect(page.getByLabel("Mulai bulan")).toBeDisabled();
});
