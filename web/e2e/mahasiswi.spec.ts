import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

// Data dari src/db/seed/mahasiswi.ts: i=0 adalah "Aisyah Rahmawati", NIM 2021.03.1000, kamar A-1, punya wali dan alergi.
const NIM_CONTOH = "2021.03.1000";

test("Laila: cari lewat NIM, URL jadi keadaan, nomor kamar harus persis", async ({ page }) => {
  await masukSebagai(page, "laila", "/mahasiswi");
  await expect(page.getByRole("heading", { name: "Pasien", level: 1 })).toBeVisible();
  const cari = page.getByLabel("Cari nama, NIM, atau kamar");

  await cari.fill("1000");
  await expect(page).toHaveURL(/q=1000/);
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody tr").first()).toContainText("Aisyah Rahmawati");

  await cari.fill("A-1");
  await expect(page.locator("tbody tr")).toHaveCount(2); // kamar A-1 persis (data contoh nomor 1 dan 25), bukan A-13, A-17, A-21
  await cari.fill("A-");
  await expect(page.getByText("Tidak ditemukan. Coba NIM, nomor kamar (mis. B-12), atau pindai KTM.")).toBeVisible();

  await cari.fill("");
  await expect(page).not.toHaveURL(/q=/); // tunggu pembaruan URL dari kotak cari selesai sebelum mengganti saringan
  await page.getByRole("button", { name: "Alumni" }).click();
  await expect(page).toHaveURL(/status=alumni/);
});

test("Laila: tambah pasien, galat validasi muncul sebelum Simpan aktif, NIM kembar ditolak", async ({ page }) => {
  await masukSebagai(page, "laila", "/mahasiswi");
  await page.getByRole("button", { name: "+ Tambah" }).click();
  const dialog = page.getByRole("dialog", { name: "Tambah pasien" });
  const lanjut = dialog.getByRole("button", { name: "Lanjut" });
  const simpan = dialog.getByRole("button", { name: "Simpan" });
  await expect(simpan).toHaveCount(0); // Simpan baru muncul di langkah terakhir

  // Langkah 1: galat langsung di bawah isian, Lanjut tidak jalan sebelum sah.
  const nim = dialog.getByLabel("NIM", { exact: true });
  await nim.fill("2026.99.4001");
  await nim.blur();
  await expect(dialog.getByText(/NIM harus berbentuk 2023\.03\.2532 \(kode prodi 03, 33, 38, 13, MB\)/)).toBeVisible();
  await lanjut.click();
  await expect(dialog.getByText("Langkah 1 dari 4 · Identitas")).toBeVisible();
  await nim.fill("2026034001"); // diformat otomatis; prodi dan angkatan terisi dari NIM
  await expect(nim).toHaveValue("2026.03.4001");
  await expect(dialog.getByLabel("Angkatan")).toHaveValue("2026");

  const nama = dialog.getByLabel("Nama lengkap");
  await nama.fill("Dr. Nadia");
  await nama.blur();
  await expect(dialog.getByText("Tulis nama tanpa gelar atau sapaan.", { exact: true })).toBeVisible();
  await nama.fill("nadia salsabila");
  await dialog.getByLabel("Tanggal lahir").fill("2007-03-04");
  await lanjut.click();

  // Langkah 2: tempat tinggal.
  await expect(dialog.getByText("Langkah 2 dari 4 · Tempat tinggal")).toBeVisible();
  await dialog.getByLabel("Kamar").fill("a-3");
  await lanjut.click();

  // Langkah 3: alergi dan kondisi kronis wajib dijawab.
  await expect(dialog.getByText("Langkah 3 dari 4 · Kesehatan")).toBeVisible();
  await lanjut.click();
  await expect(dialog.getByText("Pilih Tidak ada atau isi obatnya.")).toBeVisible();
  await dialog.getByRole("group", { name: "Alergi obat" }).getByLabel("Tidak ada").check();
  await dialog.getByRole("group", { name: "Kondisi kronis" }).getByLabel("Ada", { exact: true }).check();
  await dialog.getByPlaceholder("pisahkan dengan koma").fill("Asma ringan");
  await lanjut.click();

  // Langkah 4: kontak, izin dikabari wajib dijawab Ya/Tidak.
  await expect(dialog.getByText("Langkah 4 dari 4 · Kontak")).toBeVisible();
  await dialog.getByLabel("HP pasien").fill("6281233012345");
  await expect(dialog.getByLabel("HP pasien")).toHaveValue("0812-3301-2345");
  await dialog.getByLabel(/^Nama wali/).fill("Ibu Halimah");
  await dialog.getByLabel("No. HP / WhatsApp wali").fill("0813-4400-2000");
  await expect(simpan).toBeDisabled();
  await dialog.getByRole("button", { name: "Ke isian pertama" }).click();
  await expect(dialog.getByText("Pilih Ya atau Tidak.")).toBeVisible();
  await dialog.getByRole("group", { name: /Pasien setuju UKK/ }).getByLabel("Ya").check();
  await expect(simpan).toBeEnabled();
  await simpan.click();

  await expect(page.locator(".toast")).toHaveText("Nadia Salsabila tersimpan.");
  const laci = page.getByRole("dialog", { name: "Profil" });
  await expect(laci.getByText("Nadia Salsabila").first()).toBeVisible(); // profilnya terbuka di laci
  await expect(laci.getByText("Halimah")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(laci).toHaveCount(0);

  // NIM yang sama sekali lagi: galat langsung dengan tautan ke profil, Simpan mati.
  await page.getByRole("button", { name: "+ Tambah" }).click();
  await dialog.getByLabel("NIM", { exact: true }).fill("2026.03.4001");
  await expect(dialog.getByText("NIM sudah dipakai Nadia Salsabila.")).toBeVisible();
  await dialog.getByRole("button", { name: "Lanjut" }).click();
  await expect(dialog.getByText("Langkah 1 dari 4 · Identitas")).toBeVisible(); // NIM kembar menahan langkah 1
  await dialog.getByRole("button", { name: "Buka profilnya" }).click();
  await expect(page.getByRole("dialog", { name: "Profil" }).getByText("Nadia Salsabila").first()).toBeVisible();
});

test("Laila: profil di laci, ubah data diri tercatat sebagai versi, ubah status wajib alasan", async ({ page }) => {
  await masukSebagai(page, "laila", "/mahasiswi");
  await page.getByLabel("Cari nama, NIM, atau kamar").fill(NIM_CONTOH);
  await page.getByRole("button", { name: "Aisyah Rahmawati" }).first().click();
  const laci = page.getByRole("dialog", { name: "Profil" });
  for (const blok of ["Data pasien", "Kesehatan", "Kontak wali", "Riwayat berobat", "Status"]) await expect(laci.getByRole("region", { name: blok })).toBeVisible();
  await expect(laci.getByText("Tidak ada alergi")).toBeVisible();
  await expect(laci.getByRole("link", { name: "WhatsApp" }).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/62/);

  await laci.getByRole("button", { name: "Ubah Data pasien" }).click();
  await laci.getByLabel("Kamar").fill("A-9");
  await laci.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator(".toast")).toHaveText("Tersimpan sebagai versi baru. Nilai lama tetap di riwayat.");
  await laci.getByText(/Riwayat perubahan data \(1\)/).click();
  await expect(laci.getByText("Kamar:")).toBeVisible();

  await laci.getByRole("button", { name: "Alumni" }).click();
  const ubah = page.getByRole("dialog", { name: /Ubah status Aisyah Rahmawati\?/ });
  await expect(ubah.getByRole("button", { name: "Ubah status" })).toBeDisabled(); // alasan wajib
  await page.keyboard.press("Escape"); // menutup dialog saja, laci tetap
  await expect(ubah).toHaveCount(0);
  await expect(laci).toBeVisible();
  await laci.getByRole("button", { name: "Alumni" }).click();
  await ubah.getByLabel(/^Alasan/).fill("lulus wisuda Okt 2026");
  await ubah.getByRole("button", { name: "Ubah status" }).click();
  await expect(page.locator(".toast")).toHaveText("Status Aisyah Rahmawati: Alumni. Tercatat.");
  await expect(laci.getByRole("button", { name: "Mulai kunjungan" })).toBeDisabled();
});

test("Wisnu (Keuangan): tidak punya menu Pasien dan API profil hanya identitas dasar", async ({ page }) => {
  await masukSebagai(page, "wisnu");
  await expect(page.getByRole("link", { name: "Pasien" })).toHaveCount(0);
  await page.goto("/mahasiswi");
  await expect(page).toHaveURL(/\/beranda$/);

  const r = await page.request.get(`/api/v1/mahasiswi/${NIM_CONTOH}`);
  expect(r.status()).toBe(200);
  const badan = await r.text();
  expect(JSON.parse(badan)).toMatchObject({ nama: "Aisyah Rahmawati", alamat: null, hp: null, wali: [] });
  for (const kunci of ["klinis", "alergi", "kondisi_kronis", "golongan_darah", "riwayat", "Parasetamol"]) expect(badan).not.toContain(kunci);
});

test("Laila: surat dari riwayat dibatalkan dengan alasan dan cek publik menunjukkan dibatalkan; koreksi kunjungan menyimpan versi", async ({ page }) => {
  await masukSebagai(page, "laila", "/pemeriksaan");
  // Kunjungan istirahat dibuat lewat Pemeriksaan supaya suratnya bernomor dan berkode cek.
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("1111");
  await page.getByRole("option").first().click();
  const kunjungan = page.getByRole("region", { name: "Kunjungan" });
  await kunjungan.getByRole("button", { name: "+ batuk" }).click();
  await kunjungan.getByRole("button", { name: /Batuk pilek/ }).click();
  await kunjungan.getByRole("radio", { name: /Istirahat di asrama/ }).click();
  await kunjungan.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Selesai 1" })).toBeVisible();

  await page.goto("/mahasiswi");
  await page.getByLabel("Cari nama, NIM, atau kamar").fill("Maryam Kamila");
  await page.getByRole("button", { name: "Maryam Kamila" }).first().click();
  const laci = page.getByRole("dialog", { name: "Profil" });
  await laci.locator(".rwb").first().click();

  // Surat: kertas, nomor, QR, label Berlaku; batal wajib alasan; Esc menutup dialog saja.
  const respons = page.waitForResponse(/\/pemeriksaan\/surat\//);
  await laci.getByRole("button", { name: "Lihat surat istirahat" }).click();
  const surat = page.getByRole("dialog", { name: "Surat istirahat" });
  await expect(surat.getByText("Berlaku", { exact: true })).toBeVisible();
  await expect(surat.locator("svg")).toBeVisible();
  const kode = (await respons.then((r) => r.json())).surat.kode as string;
  await surat.getByRole("button", { name: "Batalkan surat" }).click();
  const batal = surat.getByRole("button", { name: "Batalkan surat" });
  await expect(batal).toBeDisabled();
  await expect(surat.getByText("Tombol aktif setelah alasan diisi.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(surat).toHaveCount(0);
  await expect(laci).toBeVisible();
  await laci.getByRole("button", { name: "Lihat surat istirahat" }).click();
  await surat.getByRole("button", { name: "Batalkan surat" }).click();
  await surat.getByLabel(/^Alasan membatalkan/).fill("salah orang");
  await batal.click();
  await expect(page.locator(".toast")).toContainText("Surat dibatalkan.");
  await expect(surat.getByText("DIBATALKAN", { exact: true })).toBeVisible();
  await expect(surat.getByRole("button", { name: "Cetak ulang" })).toHaveCount(0);
  await expect(surat.getByRole("button", { name: "Terbitkan revisi" })).toHaveCount(0);
  await surat.getByText(/Riwayat surat \(1\)/).click();
  await expect(surat.getByText("Alasan: salah orang")).toBeVisible();
  await surat.getByRole("button", { name: "Tutup" }).click();
  await expect(laci.getByText("Surat dibatalkan").first()).toBeVisible();

  const anonim = await page.context().browser()!.newContext({ baseURL: "http://localhost:3100" });
  const cek = await anonim.newPage();
  await cek.goto(`/cek/${kode}`);
  await expect(cek.getByText(/^DIBATALKAN · SK-UKK\/\d{4}\/\d{2}\/\d{4} · a\.n\. /)).toBeVisible();
  await anonim.close();

  // Koreksi: tombol aktif setelah alasan dan perubahan; riwayat lama tampil dicoret.
  await laci.getByRole("button", { name: "Koreksi kunjungan" }).click();
  const koreksi = page.getByRole("dialog", { name: /^Koreksi kunjungan/ });
  const simpan = koreksi.getByRole("button", { name: "Simpan koreksi" });
  await expect(simpan).toBeDisabled();
  const lain = await koreksi.getByLabel("Diagnosis").evaluate((el: HTMLSelectElement) => [...el.options].find((o) => o.value !== el.value)!.value);
  await koreksi.getByLabel("Diagnosis").selectOption(lain);
  await expect(simpan).toBeDisabled(); // alasan belum diisi
  await koreksi.getByLabel("Alasan koreksi (wajib)").fill("salah pilih kode penyakit");
  await expect(simpan).toBeEnabled();
  await simpan.click();
  await expect(page.locator(".toast")).toHaveText("Koreksi tersimpan. Isi lama tetap tercatat.");
  await expect(koreksi).toHaveCount(0);
  await expect(laci.locator(".koreksi")).toContainText("Dikoreksi");
  await expect(laci.locator(".koreksi")).toContainText("salah pilih kode penyakit");
  await expect(laci.locator(".koreksi s")).toContainText("Batuk pilek");
});
