import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

test("Perawat: navigasi 16 bagian, cari, daftar pilihan, jumlah wakil, tarif BHP berversi, bagian keuangan terkunci", async ({ page }) => {
  await masukSebagai(page, "laila", "/pengaturan");
  await expect(page.getByRole("heading", { level: 1, name: "Pengaturan" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Bagian pengaturan" }).getByRole("link")).toHaveCount(16);

  // Cari: hanya bagian yang cocok; tanpa hasil ada pesan.
  await page.getByRole("searchbox", { name: "Cari pengaturan" }).fill("talangan");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Bagian pengaturan" }).getByRole("link")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Cari pengaturan" }).fill("zzzz");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Tidak ada pengaturan berisi “zzzz”.")).toBeVisible();

  // Tujuan rujukan: tambah (duplikat diabaikan), hapus; tercatat.
  await page.goto("/pengaturan?bagian=rujukan");
  const kartu = page.getByRole("region", { name: "Tujuan rujukan" });
  await kartu.getByRole("textbox", { name: "Tambah tujuan" }).fill("Klinik Uji");
  await kartu.getByRole("button", { name: "Tambah", exact: true }).click();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await expect(kartu.locator(".pg-pilitem", { hasText: "Klinik Uji" })).toBeVisible();
  await expect(kartu).toContainText("Terakhir: Tujuan rujukan · Tambah pilihan: — → Klinik Uji oleh Ns. Laila");
  await kartu.getByRole("button", { name: "Hapus Klinik Uji" }).click();
  await expect(kartu.locator(".pg-pilitem", { hasText: "Klinik Uji" })).toHaveCount(0);

  // Diambilkan teman: nilai di luar 1–20 ditolak dan dikembalikan.
  await page.goto("/pengaturan?bagian=wakil");
  const maks = page.getByLabel("Paling banyak per obat");
  await maks.fill("25");
  await maks.blur();
  await expect(page.locator(".toast")).toHaveText("Isi 1 sampai 20.");
  await expect(maks).toHaveValue("6");

  // Obat yang boleh diambilkan: obat bebas tercentang, obat keras terkunci; centang bebas terbatas lalu lepas lagi, tercatat.
  await expect(page.getByRole("checkbox", { name: "Parasetamol 500 mg" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Amoksisilin 500 mg" })).toBeDisabled();
  const terbatas = page.getByRole("checkbox", { name: "Ambroksol 30 mg" });
  await terbatas.check();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await expect(page.getByRole("region", { name: "Diambilkan teman" })).toContainText("Ubah obat yang boleh: — → Ambroksol 30 mg");
  await terbatas.uncheck();
  await expect(page.getByRole("region", { name: "Diambilkan teman" })).toContainText("Ubah obat yang boleh: Ambroksol 30 mg → —");

  // BHP: ubah satu tarif membuat versi baru; riwayat bertambah.
  await page.goto("/pengaturan?bagian=bhp");
  const bhp = page.getByLabel("BHP Kompres");
  await bhp.fill("2000");
  await bhp.blur();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await page.reload();
  await page.getByText(/^Riwayat versi \(2\)/).click();
  await expect(page.getByText("BHP Kompres: Rp 1.500 → Rp 2.000", { exact: true })).toBeVisible();
  await page.getByLabel("BHP Kompres").fill("1500");
  await page.getByLabel("BHP Kompres").blur();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");

  // Bagian milik keuangan: tampil tetapi terkunci.
  await page.goto("/pengaturan?bagian=jasa");
  await expect(page.getByText("Hanya Wisnu Jatmiko, S.E., M.M. yang bisa mengubah bagian ini.")).toBeVisible();
  await expect(page.getByLabel("Tarif per kunjungan")).toBeDisabled();
  const r = await page.request.post("/api/v1/pengaturan/jasa", {
    headers: { "X-CSRF-Token": (await page.context().cookies()).find((c) => c.name.endsWith("sedia_csrf"))!.value, Origin: "http://localhost:3100" }, ["data"]: { dasar: 1, tindakan: {} },
  });
  expect(r.status()).toBe(403);
});

test("Keuangan: kalender (validasi), NPWP, tarif jasa; bagian perawat terkunci", async ({ page }) => {
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=kalender");
  const kal = page.getByRole("region", { name: "Kalender akademik & Hijriah" });
  await kal.getByRole("button", { name: "Tambah" }).click();
  await expect(kal.getByRole("alert")).toHaveText("Isi nama, tanggal mulai, dan selesai.");
  await kal.getByLabel("Kegiatan", { exact: true }).fill("Kegiatan uji");
  await kal.getByLabel("Mulai", { exact: true }).fill("2026-12-10");
  await kal.getByLabel("Selesai", { exact: true }).fill("2026-12-01");
  await kal.getByRole("button", { name: "Tambah" }).click();
  await expect(kal.getByRole("alert")).toHaveText("Tanggal selesai sebelum mulai.");
  await kal.getByLabel("Selesai", { exact: true }).fill("2026-12-12");
  await kal.getByRole("button", { name: "Tambah" }).click();
  await expect(kal.getByRole("cell", { name: "Kegiatan uji", exact: true })).toBeVisible();
  await kal.getByRole("button", { name: "Ubah Kegiatan uji" }).click();
  await kal.getByLabel("Kegiatan Kegiatan uji").fill("Kegiatan uji ubah");
  await kal.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(kal.getByRole("cell", { name: "Kegiatan uji ubah", exact: true })).toBeVisible();
  await kal.getByRole("row", { name: /Kegiatan uji ubah/ }).getByRole("button", { name: "Hapus" }).click();
  await expect(kal.getByRole("cell", { name: "Kegiatan uji ubah", exact: true })).toHaveCount(0);

  await kal.getByLabel("Tampilkan tanggal Hijriah").check();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await kal.getByLabel("Penyesuaian Hijriah").selectOption("1");
  await expect(kal.getByLabel("Penyesuaian Hijriah")).toHaveValue("1");
  await kal.getByLabel("Tampilkan tanggal Hijriah").uncheck();
  await kal.getByLabel("Penyesuaian Hijriah").selectOption("0");

  await page.goto("/pengaturan?bagian=ukk");
  const ukk = page.getByRole("region", { name: "Data UKK & kop surat" });
  const npwp = ukk.getByLabel("NPWP lembaga");
  await npwp.fill("123");
  await ukk.getByRole("button", { name: "Simpan" }).click();
  await expect(ukk.getByRole("alert")).toHaveText("NPWP harus 15 atau 16 angka.");
  await npwp.fill("123456789012345");
  await expect(npwp).toHaveValue("12.345.678.9-012.345");
  await ukk.getByLabel("Nama penanda tangan surat dan laporan").fill("Ns. Penanda Uji");
  await ukk.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await ukk.getByLabel("Berkas gambar kop").setInputFiles("public/kop-stdi.png");
  await expect(ukk.getByRole("button", { name: "Pakai kop bawaan" })).toBeVisible();
  await ukk.getByRole("button", { name: "Pakai kop bawaan" }).click();
  await expect(ukk.getByRole("button", { name: "Pakai kop bawaan" })).toHaveCount(0);

  await page.goto("/pengaturan?bagian=rujukan");
  await expect(page.getByText("Hanya Ns. Laila Rahmawati, S.Kep. yang bisa mengubah bagian ini.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Tambah tujuan" })).toHaveCount(0);
});

test("Antre & TV: judul dan teks berjalan tampil di layar TV; Pengguna & hak terbaca", async ({ page }) => {
  await masukSebagai(page, "laila", "/pengaturan?bagian=antre");
  const kartu = page.getByRole("region", { name: "Cara antre & layar TV" });
  await kartu.getByLabel("Judul di TV").fill("UKK Uji Putri");
  await kartu.getByLabel("Teks berjalan").fill("Sabar ya, giliranmu segera tiba.");
  await kartu.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await page.goto("/antrean-tv");
  await expect(page.getByText("UKK Uji Putri")).toBeVisible();
  await expect(page.getByText("Sabar ya, giliranmu segera tiba.")).toBeVisible();

  await page.goto("/pengaturan?bagian=antre");
  await kartu.getByLabel("Judul di TV").fill("");
  await kartu.getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");

  await page.context().clearCookies();
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=pengguna");
  const hak = page.getByRole("region", { name: "Pengguna & hak" });
  await expect(hak.getByText("Anda")).toBeVisible();
  await expect(hak.getByRole("checkbox", { name: "Menyetujui selisih opname · Keuangan" })).toBeChecked();
  await expect(hak.getByRole("checkbox", { name: "Memeriksa & menulis surat · Keuangan" })).not.toBeChecked();
  await expect(hak.getByRole("checkbox", { name: "Memeriksa & menulis surat · Perawat" })).toBeChecked();
});

test("Pengguna & hak: Keuangan menambah pengguna (sandi sementara tampil sekali), lalu menonaktifkannya; Perawat hanya membaca", async ({ page }) => {
  const username = `uji${Date.now().toString(36)}`;
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=pengguna");
  const kartu = page.getByRole("region", { name: "Pengguna & hak" });
  await kartu.getByRole("button", { name: "Tambah pengguna" }).click();
  await page.getByLabel("Nama lengkap").fill("Uji Coba Baru");
  await page.getByLabel("Nama pengguna (untuk masuk)").fill("A b");
  await page.getByRole("button", { name: "Tambah pengguna" }).last().click();
  await expect(page.getByText("Nama pengguna 3–32 karakter")).toBeVisible(); // galat di tempat, tanpa panggilan ke server
  await page.getByLabel("Nama pengguna (untuk masuk)").fill(username);
  await page.getByRole("button", { name: "Tambah pengguna" }).last().click();
  await expect(page.getByText("Pilih peran.")).toBeVisible(); // peran dipilih sengaja, bukan bawaan
  await page.getByLabel("Peran", { exact: true }).selectOption({ label: "Perawat" });
  await page.getByRole("button", { name: "Tambah pengguna" }).last().click();
  await expect(page.getByRole("dialog", { name: "Sandi sementara Uji Coba Baru" })).toBeVisible();
  await expect(page.locator(".pg-sandi code")).toHaveText(/^[A-Za-z2-9]{14}$/);
  await page.getByRole("button", { name: "Sudah saya catat" }).click();
  await expect(page.locator(".pg-sandi")).toHaveCount(0); // tidak bisa dilihat lagi
  await expect(kartu.getByText("Uji Coba Baru")).toBeVisible();
  await kartu.getByRole("button", { name: "Nonaktifkan Uji Coba Baru" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(kartu.getByText("· nonaktif")).toBeVisible();
  await expect(kartu.getByRole("button", { name: /Nonaktifkan Wisnu/ })).toHaveCount(0); // tidak bisa menonaktifkan diri sendiri

  await page.context().clearCookies();
  await masukSebagai(page, "laila", "/pengaturan?bagian=pengguna");
  await expect(kartu.getByRole("button", { name: "Tambah pengguna" })).toHaveCount(0);
  await expect(kartu.getByRole("checkbox", { name: "Laporan (melihat) · Perawat" })).toBeDisabled();
});

test("Ekspor & Setup awal: hak per berkas, CSV aman, setup dari data", async ({ page }) => {
  await masukSebagai(page, "laila", "/pengaturan?bagian=setup");
  await expect(page.getByText(/^\d dari 7 siap$/)).toBeVisible();
  await page.goto("/pengaturan?bagian=ekspor");
  const kartu = page.getByRole("region", { name: "Ekspor & cadangan" });
  await expect(kartu.getByRole("link", { name: "Ekspor" })).toHaveCount(9); // delapan berkas dan Catatan aktivitas (klinik contoh tidak berbatas rupiah)
  const mhs = await page.request.get("/api/v1/ekspor/mhs");
  expect(mhs.status()).toBe(200);
  expect(mhs.headers()["content-disposition"]).toMatch(/mahasiswi-pegawai-\d{4}-\d{2}-\d{2}\.csv/);
  expect(await mhs.text()).toContain("Nomor identitas");
  expect(await (await page.request.get("/api/v1/ekspor/stok")).text()).toContain("Harga beli"); // pembatasan rupiah diuji di tes unit (model lembaga)
  expect((await page.request.get("/api/v1/ekspor/tidak-ada")).status()).toBe(404);
  await expect(kartu.getByRole("link", { name: "Buat cadangan" })).toBeVisible(); // jangan diklik: unduhan; isinya diuji di tes unit

  await page.context().clearCookies();
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=ekspor");
  expect((await page.request.get("/api/v1/ekspor/mhs")).status()).toBe(403); // data kesehatan bukan untuk Keuangan
  expect((await page.request.get("/api/v1/ekspor/kunjungan")).status()).toBe(403);
  const nota = await page.request.get("/api/v1/ekspor/belanja");
  expect(nota.status()).toBe(200);
  expect(await nota.text()).toContain("Nilai");
  await page.goto("/aktivitas?q=Ekspor");
  await expect(page.getByText("Ekspor Belanja & nota").first()).toBeVisible();
});
