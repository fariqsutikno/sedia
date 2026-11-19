import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: tab, cari, profil obat, tambah, ubah golongan, arsip dan pulihkan; pemasok HP divalidasi", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog");
  await expect(page.getByRole("heading", { level: 1, name: "Katalog" })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Paling sering di UKK" })).toContainText("Batuk pilek");
  await page.getByRole("link", { name: /Batuk pilek/ }).first().click();
  await expect(page.getByRole("region", { name: "Profil Batuk pilek" })).toContainText("Paket saran obat");

  await page.getByRole("tab", { name: /Obat/ }).click();
  await expect(page).toHaveURL(/tab=obat/);
  await page.getByRole("searchbox", { name: "Cari" }).fill("parasetamol");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: /Parasetamol 500 mg/ }).first().click();
  const profil = page.getByRole("region", { name: "Profil Parasetamol 500 mg" });
  await expect(profil).toContainText("Stok sekarang");
  await expect(profil).toContainText("Harga per tempat beli");

  // Tambah obat, ubah golongan (tercatat), arsip, pulihkan.
  await page.goto("/katalog?tab=obat&tambah=1");
  await page.getByLabel("Nama", { exact: true }).fill("Obat Uji 10 mg");
  await page.getByLabel("Zat aktif").fill("Zat Uji");
  await page.getByRole("button", { name: "Tambah obat" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toBeVisible();
  await page.getByText("Ubah data obat").click();
  await page.getByLabel("Golongan").selectOption("keras");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Terkunci: belum ada pelimpahan dokter");
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Golongan: Obat bebas → Obat keras");
  await page.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).toContainText("Diarsipkan");
  await page.getByRole("button", { name: "Pulihkan dari arsip" }).click();
  await expect(page.getByRole("region", { name: "Profil Obat Uji 10 mg" })).not.toContainText("Diarsipkan");

  // Pemasok: HP salah ditolak.
  await page.goto("/katalog?tab=pemasok&tambah=1");
  await page.getByLabel("Nama", { exact: true }).fill("Apotek Uji");
  await page.getByLabel("No. HP / WhatsApp").fill("12345");
  await page.getByRole("button", { name: "Tambah tempat beli" }).click();
  await expect(page.locator(".toast")).toHaveText("No. HP harus diawali 08, 10–13 angka.");
});

test("Keuangan: membaca saja, tanpa tombol tambah, ubah, arsip; API menolak", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/katalog?tab=obat&q=parasetamol");
  await expect(page.getByRole("link", { name: "+ Tambah obat" })).toHaveCount(0);
  await page.getByRole("link", { name: /Parasetamol 500 mg/ }).first().click();
  const profil = page.getByRole("region", { name: "Profil Parasetamol 500 mg" });
  await expect(profil).toBeVisible();
  await expect(profil.getByText("Ubah data obat")).toHaveCount(0);
  await expect(profil.getByRole("button", { name: "Arsipkan" })).toHaveCount(0);
  const csrf = (await page.context().cookies()).find((c) => c.name.endsWith("sedia_csrf"))!.value;
  const r = await page.request.post("/api/v1/katalog/obat/tambah", { headers: { "X-CSRF-Token": csrf, Origin: "http://localhost:3100" }, ["data"]: { nama: "X", satuan: "tablet", golongan: "bebas" } });
  expect(r.status()).toBe(403);
});

test("Penyakit baru: ketik keluhan sehari-hari, pilih saran ICD, kolom terisi, lalu simpan", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog?tab=penyakit");
  await page.getByRole("link", { name: "+ Tambah penyakit" }).click();
  await expect(page.getByLabel("Kode ICD-10")).toBeFocused();
  await page.getByRole("button", { name: "Tambah penyakit", exact: true }).click();
  await expect(page.getByText("Kode ICD-10 contohnya J06.9.")).toBeVisible();
  await page.getByLabel("Kode ICD-10").fill("xyz");
  await page.getByLabel("Kode ICD-10").fill("gatal");
  await page.getByRole("group", { name: "Saran dari daftar bantu" }).getByRole("button", { name: /L29\.9/ }).click();
  await expect(page.getByLabel("Kode ICD-10")).toHaveValue("L29.9");
  await expect(page.getByLabel("Nama di UKK")).toHaveValue("Gatal");
  await expect(page.getByLabel("Nama medis")).toHaveValue("Pruritus");
  await expect(page.getByLabel("Kata keluhan pemicu")).toHaveValue("gatal");
  await page.getByLabel("Nama di UKK").fill("Gatal uji");
  await page.getByRole("button", { name: "Tambah penyakit", exact: true }).click();
  await expect(page).toHaveURL(/pilih=L29\.9/);
  await expect(page.getByRole("heading", { name: "Gatal uji" })).toBeVisible();
  await page.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByText("Diarsipkan").first()).toBeVisible();
});

test("Penyakit: Perawat menambah, mengubah kata pemicu dan paket, mengarsipkan; Keuangan hanya membaca", async ({ page }) => {
  await masukSebagai(page, "laila", "/katalog?tab=penyakit");
  await expect(page.getByText("Batuk pilek").first()).toBeVisible();
  await page.getByRole("link", { name: "+ Tambah penyakit" }).click();
  await page.getByLabel("Kode ICD-10").fill("z99.9");
  await page.getByLabel("Nama di UKK").fill("Penyakit uji");
  await page.getByLabel("Nama medis").fill("Uji medis");
  await page.getByLabel("Kata keluhan pemicu").fill("uji coba");
  await page.getByLabel("Tambah obat ke paket").selectOption({ label: "Parasetamol 500 mg" });
  await page.getByRole("button", { name: "Tambah penyakit", exact: true }).click();
  await expect(page).toHaveURL(/pilih=Z99\.9/);
  await expect(page.getByRole("heading", { name: "Penyakit uji" })).toBeVisible();
  await expect(page.getByText("uji", { exact: true })).toBeVisible();
  await expect(page.getByText(/^6 tablet$/)).toBeVisible();

  await page.getByText("Ubah penyakit").click();
  await page.getByLabel("Jumlah Parasetamol 500 mg").fill("4");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/^4 tablet$/)).toBeVisible();
  await expect(page.getByText(/Paket saran obat: Parasetamol 500 mg 6 → Parasetamol 500 mg 4/)).toBeVisible();

  await page.getByRole("button", { name: "Arsipkan" }).click();
  await expect(page.getByText("Diarsipkan").first()).toBeVisible();
  await page.goto("/katalog?tab=penyakit");
  await expect(page.getByText("Penyakit uji")).toHaveCount(0);
  await page.goto("/katalog?tab=penyakit&arsip=1");
  await expect(page.getByText("Penyakit uji")).toBeVisible();

  await page.context().clearCookies();
  await masukSebagai(page, "wisnu", "/katalog?tab=penyakit&pilih=J06.9");
  await expect(page.getByRole("heading", { name: "Batuk pilek" })).toBeVisible();
  await expect(page.getByText("Ubah penyakit")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "+ Tambah penyakit" })).toHaveCount(0);
});

test("Laci profil: nama obat di Stok membuka isi asli, tingkat dua ke pemasok, Kembali, Buka di Katalog, Esc menutup", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  await page.locator(".orow").first().click();
  await page.getByRole("complementary", { name: "Batch obat" }).locator(".nama-profil").click();
  const laci = page.getByRole("dialog", { name: "Profil" });
  await expect(laci).toContainText("Stok sekarang");
  await expect(laci.getByRole("heading", { name: "Tempat beli" })).toBeVisible();
  await expect(laci.getByText("Memuat…")).toHaveCount(0);

  await laci.locator("table .nama-profil").first().click(); // pemasok: tingkat dua
  await expect(laci.getByRole("heading", { name: "Harga per obat" })).toBeVisible();
  await expect(laci.getByRole("heading", { name: "Kontak & alamat" })).toBeVisible();
  await laci.getByRole("button", { name: "‹ Kembali" }).click();
  await expect(laci.getByRole("heading", { name: "Tempat beli" })).toBeVisible();

  await laci.getByRole("button", { name: "Buka di Katalog" }).click();
  await expect(page).toHaveURL(/\/katalog\?tab=obat&pilih=/);
  await expect(page.getByRole("dialog", { name: "Profil" })).toHaveCount(0);

  await page.goto("/stok");
  await page.locator(".orow").first().click();
  await page.getByRole("complementary", { name: "Batch obat" }).locator(".nama-profil").click();
  await expect(page.getByRole("dialog", { name: "Profil" })).toContainText("Stok sekarang");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Profil" })).toHaveCount(0);
});

test("Laci profil: galat jaringan tampil berbahasa awam dengan Coba lagi", async ({ page }) => {
  await masukSebagai(page, "laila", "/stok");
  await page.route("**/api/v1/katalog/profil/**", (r) => r.abort());
  await page.locator(".orow").first().click();
  await page.getByRole("complementary", { name: "Batch obat" }).locator(".nama-profil").click();
  await expect(page.getByRole("dialog", { name: "Profil" })).toContainText("Terjadi masalah di sistem");
  await page.unroute("**/api/v1/katalog/profil/**");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("dialog", { name: "Profil" })).toContainText("Stok sekarang");
});

test("Perawat menambah tindakan lalu muncul sebagai tombol di Pemeriksaan; diarsipkan lalu hilang", async ({ page }) => {
  const nama = `Suntik uji ${Date.now()}`;
  const mulaiKunjungan = async () => {
    await page.goto("/pemeriksaan");
    await page.getByRole("button", { name: "Darurat", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Kunjungan darurat" });
    await dialog.getByRole("button", { name: "Tamu · tulis nama" }).click();
    await dialog.getByLabel("Nama tamu").fill("Tamu uji tindakan");
    await dialog.getByRole("button", { name: "Mulai" }).click();
    return page.getByRole("region", { name: "Kunjungan" });
  };
  const batalkan = async (kunjungan: ReturnType<typeof page.getByRole>) => {
    await kunjungan.getByRole("button", { name: "Batalkan" }).click();
    await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  };

  await masukSebagai(page, "laila", "/katalog?tab=tindakan&tambah=1");
  await expect(page.getByRole("tab", { name: /Tindakan/ })).toHaveAttribute("aria-selected", "true");
  const tambah = page.getByRole("button", { name: "Tambah tindakan" });
  await expect(page.getByLabel("Nama tindakan")).toBeFocused();
  await expect(tambah).toBeDisabled();
  await page.getByLabel("Nama tindakan").fill("Kompres");
  await expect(page.getByText("Nama ini sudah ada di daftar")).toBeVisible();
  await page.getByLabel("Nama tindakan").fill(nama);
  await page.getByLabel("Kode ICD-9-CM (boleh kosong)").fill("abc");
  await expect(page.getByText("Kode tidak sah. Contoh: 86.28")).toBeVisible();
  await expect(tambah).toBeDisabled();
  await page.getByLabel("Kode ICD-9-CM (boleh kosong)").fill("99.29");
  await page.getByLabel("Nama tindakan").press("Enter");
  await expect(page.getByRole("region", { name: `Editor ${nama}` })).toContainText("Tarif berlaku sekarang");
  await expect(page.getByRole("link", { name: `Buka ${nama}` })).toBeVisible();

  let kunjungan = await mulaiKunjungan();
  await expect(kunjungan.getByRole("button", { name: nama })).toBeVisible();
  await batalkan(kunjungan);

  await page.goto("/katalog?tab=tindakan");
  await page.getByRole("link", { name: `Buka ${nama}` }).click();
  await page.getByRole("button", { name: "Arsipkan", exact: true }).click();
  await page.getByRole("button", { name: "Ya, arsipkan" }).click();
  await expect(page.getByRole("link", { name: `Buka ${nama}` })).toHaveCount(0);
  kunjungan = await mulaiKunjungan();
  await expect(kunjungan.getByRole("button", { name: "Kompres" })).toBeVisible();
  await expect(kunjungan.getByRole("button", { name: nama })).toHaveCount(0);
  await batalkan(kunjungan);
});

test("Keuangan melihat tab Tindakan tanpa tombol ubah; API menolak", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/katalog?tab=tindakan");
  await expect(page.getByRole("link", { name: "+ Tambah tindakan" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Naikkan/ })).toHaveCount(0);
  const r = await page.request.post("/api/v1/katalog/tindakan/tambah", {
    headers: { "X-CSRF-Token": (await page.context().cookies()).find((c) => c.name.endsWith("sedia_csrf"))!.value, Origin: "http://localhost:3100" },
    ["data"]: { nama: "Tidak boleh", kategori: "Umum", boleh_oleh: "perawat_dokter", perlu_vital: false, tombol_cepat: true },
  });
  expect(r.status()).toBe(403);
});
