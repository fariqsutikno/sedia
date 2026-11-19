import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Keuangan tidak punya Pemeriksaan", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/pemeriksaan");
  await expect(page).toHaveURL(/\/beranda$/);
});

test("Perawat: cari, periksa, isi kunjungan, jeda, selesai", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();

  // Antrean kosong: memilih hasil cari langsung memeriksa orang itu.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1074");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await expect(kunjungan.getByRole("heading", { name: "Khadijah Fadilah" })).toBeVisible();

  // Selesai ditolak tanpa kode penyakit.
  await kunjungan.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(page.locator(".toast")).toContainText('Pilih minimal satu penyakit');

  // Keluhan, kode, obat, hasil istirahat.
  await kunjungan.getByLabel("Suhu °C").fill("38,6");
  await expect(kunjungan.getByRole("alert")).toContainText("Suhu 38,6°C: demam");
  await kunjungan.getByRole("button", { name: "+ batuk" }).click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata pasien")).toHaveValue("batuk");
  await kunjungan.getByRole("button", { name: /Batuk pilek/ }).click();
  await expect(kunjungan.getByText("Utama: Batuk pilek J06.9")).toBeVisible();
  // Saran SEDIA: paket kode Batuk pilek, ditambahkan sekaligus.
  const saran = kunjungan.getByLabel("Saran SEDIA");
  await expect(saran).toContainText("Parasetamol 500 mg 10");
  await saran.getByRole("button", { name: "Tambahkan" }).click();
  await expect(kunjungan.getByLabel("Aturan pakai")).toHaveCount(2);
  await kunjungan.getByRole("radio", { name: /Istirahat di asrama/ }).click();
  await kunjungan.getByRole("button", { name: "Lihat surat", exact: true }).click();
  const pratinjau = page.getByRole("dialog", { name: "Pratinjau surat istirahat" });
  await expect(pratinjau).toContainText("SURAT KETERANGAN ISTIRAHAT");
  await expect(pratinjau.getByRole("button", { name: "Cetak" })).toBeDisabled(); // nomor diberikan saat Selesai
  await pratinjau.getByRole("button", { name: "Tutup" }).click();

  // Jeda menyimpan isian; dipanggil lagi, isian kembali.
  await kunjungan.getByRole("button", { name: "Jeda" }).click();
  await expect(page.getByRole("heading", { name: /^A-\d+ · Khadijah Fadilah$/ })).toBeVisible();
  await page.getByRole("button", { name: /^Panggil A-\d+$/ }).last().click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata pasien")).toHaveValue("batuk");
  await expect(kunjungan.getByText("Utama: Batuk pilek J06.9")).toBeVisible();

  await kunjungan.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
  await page.getByRole("tab", { name: /Selesai/ }).click();
  await expect(page.getByText("Khadijah Fadilah", { exact: true })).toBeVisible();

  // Surat terbit dengan nomor dan QR; halaman cek keaslian terbuka tanpa masuk.
  const respons = page.waitForResponse(/\/pemeriksaan\/surat\//);
  await page.locator(".pm-baris").filter({ hasText: "Khadijah Fadilah" }).getByRole("button", { name: "Cetak ulang surat" }).click(); // tes lain (mahasiswi.spec) juga menyelesaikan kunjungan bersurat
  const surat = page.getByRole("dialog", { name: "Surat" });
  await expect(surat.locator("svg")).toBeVisible();
  await expect(surat.getByRole("button", { name: "Cetak" })).toBeEnabled();
  const kode = (await respons.then((r) => r.json())).surat.kode as string;
  await surat.getByRole("button", { name: "Tutup" }).click();
  const anonim = await page.context().browser()!.newContext({ baseURL: "http://localhost:3100" });
  const cek = await anonim.newPage();
  await cek.goto(`/cek/${kode}`);
  await expect(cek.getByText(/^ASLI · SK-UKK\/\d{4}\/\d{2}\/\d{4} · a\.n\. Kha\*\*\*/)).toBeVisible();
  // Nomor surat berurutan bukan alamat publik: menebak nomor tidak menemukan apa pun.
  await cek.goto("/cek/SK-UKK-2026-11-0001");
  await expect(cek.getByText("Tidak ditemukan.")).toBeVisible();
  await anonim.close();
});

test("Saran: obat yang kena alergi tidak disarankan, tanpa pengganti bila yang ada obat keras; Lanjutan kunjungan kemarin", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  // Fatimah Husna alergi Parasetamol (data contoh).
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("Fatimah Husna");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await kunjungan.getByRole("button", { name: /Batuk pilek/ }).click();
  const saran = kunjungan.getByLabel("Saran SEDIA");
  await expect(saran).toContainText("Parasetamol 500 mg tidak disarankan: alergi Parasetamol");
  await expect(saran).toContainText("Tidak ada pengganti di lemari"); // Ibuprofen berstatus obat keras di data contoh
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();

  // Khadijah Fadilah sudah diperiksa di tes pertama: kunjungannya hari ini bisa dilanjutkan.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1074");
  await page.getByRole("option").first().click();
  const lanjutan = kunjungan.getByLabel("Lanjutan kunjungan");
  await expect(lanjutan).toContainText("Batuk pilek");
  await lanjutan.getByRole("button", { name: "Ya, lanjutan" }).click();
  await expect(kunjungan.getByLabel("Keluhan, dengan kata-kata pasien")).toHaveValue(/^Lanjutan batuk pilek/);
  await lanjutan.getByRole("button", { name: "Memburuk" }).click();
  await expect(lanjutan).toContainText("pertimbangkan rujuk");
  await lanjutan.getByRole("button", { name: "Pakai lagi" }).click();
  await expect(kunjungan.getByLabel("Aturan pakai")).toHaveCount(2);
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();
});

test("Darurat tamu, diambilkan teman, dan Pindai KTM", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  // Darurat · tamu: nomor D, pita DARURAT, tanpa Profil & riwayat dan tanpa chip alergi.
  await page.getByRole("button", { name: "Darurat", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Kunjungan darurat" });
  await dialog.getByRole("button", { name: "Tamu · tulis nama" }).click();
  await dialog.getByLabel("Nama tamu").fill("Ibu tamu uji");
  await dialog.getByRole("button", { name: "Mulai" }).click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await expect(kunjungan.getByRole("heading", { name: "Ibu tamu uji" })).toBeVisible();
  await expect(kunjungan.getByText("DARURAT", { exact: true })).toBeVisible();
  await expect(kunjungan.getByRole("button", { name: "Profil & riwayat" })).toHaveCount(0);
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kosong" })).toBeVisible();

  // Pindai KTM (pemindai USB mengetik NIM) memulai pemeriksaan orang itu.
  await page.getByRole("button", { name: "Pindai KTM" }).click();
  await page.getByLabel("Kode KTM atau NIM").fill("SEDIA:2023.38.1074");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await expect(kunjungan.getByRole("heading", { name: "Khadijah Fadilah" })).toBeVisible();
  await kunjungan.getByRole("button", { name: "Profil & riwayat" }).click();
  await expect(page.getByRole("dialog", { name: "Profil" })).toBeVisible();
  await page.getByRole("button", { name: "Tutup" }).click();
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Tercatat dua kali" }).click();

  // Diambilkan teman: tanpa tanda vital, hanya dua hasil, obat bebas maksimal 6.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1074");
  await page.getByRole("button", { name: "Diambilkan teman" }).first().click();
  const wakil = page.getByRole("dialog", { name: "Obat diambilkan teman" });
  await expect(wakil).toContainText("Khadijah Fadilah");
  await wakil.getByRole("searchbox", { name: "Cari yang mengambil" }).fill("1037");
  await wakil.getByRole("button", { name: /Fatimah Husna/ }).first().click();
  await wakil.getByRole("button", { name: "Mulai" }).click();
  await expect(kunjungan.getByText("DIWAKILKAN", { exact: true })).toBeVisible();
  await expect(kunjungan.getByLabel("Suhu °C")).toHaveCount(0);
  await expect(kunjungan.getByRole("radio")).toHaveCount(2);
  await kunjungan.getByRole("searchbox", { name: "Cari obat" }).fill("Setirizin");
  await expect(kunjungan.getByRole("button", { name: /Setirizin 10 mg/ })).toBeDisabled();
  await kunjungan.getByRole("button", { name: "Batalkan" }).click();
  await page.getByRole("dialog", { name: "Batalkan kunjungan" }).getByRole("button", { name: "Salah pilih orang" }).click();
});

test("HP 390 px: seg Antrean / Periksa / Profil memilih satu kolom; di desktop seg tersembunyi", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await masukSebagai(page, "laila", "/pemeriksaan");
  const bagian = page.getByRole("tablist", { name: "Bagian Pemeriksaan" });
  const antre = page.locator('section[aria-label="Antrean hari ini"]');
  await expect(bagian).toBeVisible();
  await expect(antre).toBeVisible();
  await bagian.getByRole("tab", { name: "Periksa" }).click();
  await expect(antre).toBeHidden();
  await expect(bagian.getByRole("button", { name: "Profil" })).toBeDisabled(); // belum ada yang diperiksa
  await bagian.getByRole("tab", { name: /Antrean/ }).click();
  await expect(antre).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(bagian).toBeHidden();
});
