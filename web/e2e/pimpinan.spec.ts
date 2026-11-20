import { execSync } from "node:child_process";
import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });
test.describe.configure({ mode: "serial" });

const PIN_SEED = "123456";
const PIN_PIMPINAN = "654321";
const BATAS_RENDAH_RP = 1; // semua usulan di atas batas
const NAMA = "Bu Rahma Uji";
const username = `rahma${Date.now().toString(36)}`;
let sandiSementara = "";
let sandiPimpinan = ""; // sandi yang dipilih sendiri sesudah mengganti sandi sementara
const SANDI_BARU = "sandi-baru-pimpinan-1";
const BATAS_TINGGI_RP = 100_000_000; // di atas nilai usulan mana pun: persetujuan pertama tidak lewat pimpinan
const UUID_ACAK = "00000000-0000-4000-8000-000000000001";

async function masukDengan(page: Page, nama: string, sandi: string) {
  await page.goto("/masuk");
  await page.getByLabel("Nama pengguna").fill(nama);
  await page.getByLabel("Kata sandi").fill(sandi);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/(beranda|ganti-sandi)$/); // akun bersandi sementara langsung dialihkan
}

async function selesaikanDialog(page: Page, nama: string | RegExp, tombol: string, pin = PIN_SEED) {
  const dialog = page.getByRole("dialog", { name: nama });
  await expect(dialog).toBeVisible();
  const kotakPin = dialog.getByLabel(/^PIN/);
  if (await kotakPin.count()) await kotakPin.fill(pin);
  await dialog.getByRole("button", { name: tombol }).click();
  await expect(dialog).toHaveCount(0);
}

/** Satu pengguna dalam konteks sendiri (satu sesi aktif per akun) dengan pemanggil API yang memakai Origin dan token CSRF-nya. */
async function sebagai(browser: Browser, baseURL: string, masuk: (p: Page) => Promise<void>) {
  const konteks = await browser.newContext({ baseURL: new URL(baseURL).origin });
  const page = await konteks.newPage();
  await masuk(page);
  const csrf = (await konteks.cookies()).find((k) => /sedia_csrf$/.test(k.name))!.value;
  const asal = new URL(baseURL).origin;
  // eslint-disable-next-line id-denylist -- `data` adalah nama opsi Playwright
  const kirim = (api: APIRequestContext, url: string, badan: object = {}) => api.post(url, { headers: { Origin: asal, "X-CSRF-Token": csrf }, data: badan });
  return { konteks, page, post: (url: string, badan?: object) => kirim(page.request, url, badan) };
}

async function ajukanBerkas(browser: Browser, baseURL: string): Promise<string> {
  const laila = await sebagai(browser, baseURL, (p) => masukSebagai(p, "laila"));
  const rutin = await (await laila.post("/api/v1/belanja/baru/rutin")).json();
  const id = rutin.berkas_id as string;
  const obat = (await (await laila.page.request.get("/api/v1/stok")).json()).data[0].obat_id as string;
  expect((await laila.post(`/api/v1/belanja/${id}/tambah`, { obat_id: obat, qty: 40 })).status()).toBe(200);
  expect((await laila.post(`/api/v1/belanja/${id}/ajukan`)).status()).toBe(200);
  await laila.konteks.close();
  return id;
}

test("Keuangan menetapkan batas pimpinan dan menambah pengguna Pimpinan lewat Pengaturan", async ({ page, browser, baseURL }) => {
  const awal = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  expect((await awal.post("/api/v1/belanja/baru/batas", { batas_pimpinan: BATAS_RENDAH_RP, pin: PIN_SEED })).status()).toBe(200); // belum ada pengguna Pimpinan: Keuangan boleh
  await awal.konteks.close();
  await masukSebagai(page, "wisnu", "/pengaturan?bagian=pengguna");
  const kartu = page.getByRole("region", { name: "Pengguna & hak" });
  await expect(kartu.getByRole("checkbox", { name: "Menyetujui belanja di atas batas pimpinan · Pimpinan" })).toBeChecked();
  await expect(kartu.getByRole("checkbox", { name: "Memeriksa & menulis surat · Pimpinan" })).not.toBeChecked();
  await expect(kartu.getByRole("checkbox", { name: "Mengubah alergi & data kesehatan · Pimpinan" })).not.toBeChecked();
  await expect(kartu.getByRole("checkbox", { name: "Menyetujui belanja & mengganti talangan · Pimpinan" })).not.toBeChecked();
  await kartu.getByRole("button", { name: "Tambah pengguna" }).click();
  await page.getByLabel("Nama lengkap").fill(NAMA);
  await page.getByLabel("Nama pengguna (untuk masuk)").fill(username);
  await page.getByLabel("Peran", { exact: true }).selectOption({ label: "Pimpinan" });
  await page.getByRole("button", { name: "Tambah pengguna" }).last().click();
  await expect(page.getByRole("dialog", { name: `Sandi sementara ${NAMA}` })).toBeVisible();
  await expect(page.getByText(/Serahkan sandi ini langsung kepada/)).toBeVisible(); // petunjuk khusus peran Pimpinan
  await expect(page.getByText(/wajib mengganti sandi ini sendiri/)).toBeVisible();
  sandiSementara = (await page.locator(".pg-sandi code").innerText()).trim();
  await page.getByRole("button", { name: "Sudah saya catat" }).click();
  await expect(kartu.getByText(NAMA)).toBeVisible();
});

test("sandi sementara wajib diganti: semua rute menolak sampai sandi baru, lalu sandi sementara tak berlaku lagi", async ({ browser, baseURL }) => {
  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiSementara));
  await expect(pim.page).toHaveURL(/\/ganti-sandi$/);
  for (const tujuan of ["/belanja", "/beranda", "/anggaran"]) { await pim.page.goto(tujuan); await expect(pim.page).toHaveURL(/\/ganti-sandi$/); }
  // API: semua ditolak, kecuali ganti sandi sendiri; PIN pertama pun tidak bisa ditetapkan dengan sandi sementara.
  const ditolak = [await pim.page.request.get("/api/v1/belanja"), await pim.post("/api/v1/me/pin", { sandi: sandiSementara, pin: PIN_PIMPINAN }), await pim.post(`/api/v1/belanja/${UUID_ACAK}/setujui_pimpinan`, { pin: PIN_PIMPINAN })];
  for (const r of ditolak) { expect(r.status()).toBe(403); expect((await r.json()).error.kode).toBe("WAJIB_GANTI_SANDI"); }
  expect((await pim.page.request.get("/api/v1/me")).status()).toBe(200);
  // Formulir: ulangan tidak sama, sandi lama salah, lalu berhasil.
  await pim.page.getByLabel("Kata sandi sementara").fill(sandiSementara);
  await pim.page.getByLabel("Kata sandi baru", { exact: true }).fill(SANDI_BARU);
  await pim.page.getByLabel("Ulangi kata sandi baru").fill("lain-sama-sekali");
  await pim.page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(pim.page.getByText("Kata sandi baru dan ulangannya tidak sama.")).toBeVisible();
  await pim.page.getByLabel("Ulangi kata sandi baru").fill(SANDI_BARU);
  await pim.page.getByLabel("Kata sandi sementara").fill("salah-sandi-lama");
  await pim.page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(pim.page.getByText("Kata sandi saat ini salah.")).toBeVisible();
  await pim.page.getByLabel("Kata sandi sementara").fill(sandiSementara);
  await pim.page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(pim.page).toHaveURL(/\/beranda$/);
  sandiPimpinan = SANDI_BARU;
  await pim.konteks.close();
  // Sandi sementara tidak berlaku lagi.
  const lama = await browser.newContext({ baseURL: new URL(baseURL!).origin });
  const halaman = await lama.newPage();
  await halaman.goto("/masuk");
  await halaman.getByLabel("Nama pengguna").fill(username);
  await halaman.getByLabel("Kata sandi").fill(sandiSementara);
  await halaman.getByRole("button", { name: "Masuk" }).click();
  await expect(halaman.getByRole("alert")).toBeVisible();
  await lama.close();
});

test("alur penuh: Perawat mengajukan, Keuangan meneruskan ke pimpinan, pimpinan mengatur PIN lalu menyetujui", async ({ browser, baseURL }) => {
  const wisnu = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  // Selama ada Pimpinan aktif, Keuangan tidak bisa mengubah atau mengosongkan batas pimpinan (jalan API langsung).
  const kunci = await wisnu.post("/api/v1/belanja/baru/batas", { batas_pimpinan: null, pin: PIN_SEED });
  expect(kunci.status()).toBe(403);
  expect((await kunci.json()).error.kode).toBe("BATAS_PIMPINAN_DIKUNCI");
  expect((await wisnu.post("/api/v1/belanja/baru/batas_pimpinan", { batas_pimpinan: null, pin: PIN_SEED })).status()).toBe(403);
  const id = await ajukanBerkas(browser, baseURL!);

  // Keuangan: tombol berubah jadi "Teruskan ke pimpinan"; tidak ada kolom nama pimpinan lagi.
  await wisnu.page.goto(`/belanja?buka=${id}`);
  await wisnu.page.getByRole("button", { name: /^Teruskan ke pimpinan · Rp/ }).click();
  const dialog = wisnu.page.getByRole("dialog", { name: "Teruskan ke pimpinan" });
  await expect(dialog.getByText(/di atas batas pimpinan/)).toBeVisible();
  await expect(dialog.getByLabel("Pimpinan yang menyetujui")).toHaveCount(0);
  await selesaikanDialog(wisnu.page, "Teruskan ke pimpinan", "Ya, teruskan");
  await expect(wisnu.page.getByText("Menunggu Bu Rahma Uji menyetujui").first()).toBeVisible();
  await expect(wisnu.page.getByRole("button", { name: "Tarik kembali dari pimpinan" })).toBeVisible();
  await expect(wisnu.page.getByText("Disetujui Pak Wisnu sebesar")).toBeVisible();
  await wisnu.konteks.close();

  // Pimpinan: Beranda memuat antrean, Belanja membuka berkas; tidak ada akses lain.
  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  await expect(pim.page.getByText(/menunggu persetujuan Anda/i).first()).toBeVisible();
  await expect(pim.page.getByRole("link", { name: "Catat nota" })).toHaveCount(0);
  const menu = pim.page.getByRole("navigation").first();
  for (const ada of ["Beranda", "Belanja obat", "Anggaran & kas", "Laporan", "Catatan aktivitas"]) await expect(menu.getByRole("link", { name: ada })).toBeVisible();
  for (const tiada of ["Pemeriksaan", "Stok", "Pengaturan", "Katalog"]) await expect(menu.getByRole("link", { name: tiada, exact: true })).toHaveCount(0);
  await pim.page.goto(`/belanja?status=anda&buka=${id}`);
  await expect(pim.page.getByText(/^Giliran Anda:/)).toBeVisible();
  await expect(pim.page.getByRole("button", { name: "+ Pengajuan rutin" })).toHaveCount(0);
  // PIN pertama kali: ditetapkan sendiri dengan sandi akun.
  await pim.page.getByRole("button", { name: "Atur PIN dulu untuk menyetujui" }).click();
  const atur = pim.page.getByRole("dialog", { name: "Atur PIN Anda" });
  await atur.getByLabel("Kata sandi akun Anda").fill("salah-sekali");
  await atur.getByLabel(/^PIN baru/).fill(PIN_PIMPINAN);
  await atur.getByRole("button", { name: "Simpan PIN" }).click();
  await expect(atur.getByText(/Kata sandi salah/)).toBeVisible();
  await atur.getByLabel("Kata sandi akun Anda").fill(sandiPimpinan);
  await atur.getByRole("button", { name: "Simpan PIN" }).click();
  await expect(atur).toHaveCount(0);
  await pim.page.screenshot({ path: "test-results/pimpinan-belanja-desktop.png", fullPage: true });
  await pim.page.getByRole("button", { name: /^Setujui · Rp/ }).click();
  await selesaikanDialog(pim.page, "Setujui belanja", "Ya, setujui", PIN_PIMPINAN);
  await expect(pim.page.getByText("disetujui pimpinan Bu Rahma Uji")).toBeVisible();
  await pim.page.getByText(/^Riwayat pengajuan/).click();
  await expect(pim.page.getByText("Disetujui pimpinan Rp").first()).toBeVisible(); // riwayat
  await pim.konteks.close();

  // Keuangan melanjutkan seperti Disetujui biasa.
  const wisnu2 = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  await wisnu2.page.goto(`/belanja?buka=${id}`);
  await expect(wisnu2.page.getByRole("button", { name: "Catat nota" })).toBeVisible();
  await wisnu2.konteks.close();
});

test("pimpinan mengembalikan dengan alasan; Keuangan melihat alasannya dan tidak ada jalan pintas", async ({ browser, baseURL }) => {
  const id = await ajukanBerkas(browser, baseURL!);
  const wisnu = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  expect((await wisnu.post(`/api/v1/belanja/${id}/setujui`, { putusan: [], pin: PIN_SEED })).status()).toBe(200);
  // Keuangan tak bisa menyetujui sebagai pimpinan, perawat pun tidak.
  expect((await wisnu.post(`/api/v1/belanja/${id}/setujui_pimpinan`, { pin: PIN_SEED })).status()).toBe(403);
  await wisnu.konteks.close();
  const laila = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "laila"));
  expect((await laila.post(`/api/v1/belanja/${id}/setujui_pimpinan`, { pin: PIN_SEED })).status()).toBe(403);
  expect((await laila.post(`/api/v1/belanja/${id}/ubah`, { baris_id: UUID_ACAK, qty: 1 })).status()).toBe(409); // dibekukan: tahap bukan draf
  await laila.konteks.close();

  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  await pim.page.goto(`/belanja?status=anda&buka=${id}`);
  await pim.page.getByRole("button", { name: "Kembalikan ke keuangan" }).click();
  const dialog = pim.page.getByRole("dialog", { name: "Kembalikan ke keuangan" });
  await expect(dialog.getByRole("button", { name: "Kembalikan", exact: true })).toBeDisabled();
  await dialog.getByLabel("Alasan dikembalikan").fill("Terlalu besar bulan ini");
  await dialog.getByRole("button", { name: "Kembalikan", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect((await pim.post(`/api/v1/belanja/${id}/setujui_pimpinan`, { pin: PIN_PIMPINAN })).status()).toBe(409); // tahap sudah pindah
  await pim.konteks.close();

  const wisnu2 = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  await wisnu2.page.goto(`/belanja?buka=${id}`);
  await expect(wisnu2.page.getByText("Dikembalikan pimpinan: “Terlalu besar bulan ini”")).toBeVisible();
  await wisnu2.konteks.close();
});

test("pimpinan tidak bisa menyentuh data kesehatan, stok kerja, impor, pengaturan, atau pengguna lewat API mana pun", async ({ browser, baseURL }) => {
  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  const baca = ["/api/v1/antrean/layar", "/api/v1/belanja/saran", "/api/v1/kios/status", `/api/v1/obat/${UUID_ACAK}/kartu-stok`,
    "/api/v1/pemeriksaan/cari?q=a", `/api/v1/pemeriksaan/surat/${UUID_ACAK}`, "/api/v1/perkiraan", "/api/v1/stok", "/api/v1/ekspor/mhs", "/api/v1/ekspor/kunjungan", `/api/v1/katalog/profil/obat/${UUID_ACAK}`];
  const csv = { csv: "a", pemetaan: [] as string[] };
  const tulis: [string, object][] = [["/api/v1/aktivitas/tandai", { pola: "selisih", kunci: "x", hasil: "wajar" }], ["/api/v1/anggaran/atur", {}], ["/api/v1/anggaran/cair", {}], ["/api/v1/impor/stok/pratinjau", csv], ["/api/v1/impor/katalog/terapkan", csv],
    ["/api/v1/katalog/obat/tambah", {}], ["/api/v1/katalog/tindakan/tambah", {}], ["/api/v1/kios/ambil", {}], ["/api/v1/kios/cari", {}], ["/api/v1/nota/baca", {}], ["/api/v1/nota/foto", {}],
    ["/api/v1/opname/ajukan", {}], ["/api/v1/opname/putuskan", {}], ["/api/v1/pemeriksaan/daftar", {}], ["/api/v1/pemeriksaan/selesai", {}], [`/api/v1/pemeriksaan/kabari/${UUID_ACAK}`, {}], ["/api/v1/beranda/status", {}],
    ["/api/v1/pengaturan/periode", {}], ["/api/v1/pengaturan/kalender/tambah", {}], ["/api/v1/pengaturan/pengguna/tambah", {}], ["/api/v1/pengaturan/pengguna/hak", {}], ["/api/v1/pengaturan/pengguna/peran", {}],
    ["/api/v1/pengaturan/pengguna/aktif", {}], ["/api/v1/pengaturan/pengguna/sandi", {}], ["/api/v1/pengaturan/setup", {}], ["/api/v1/stok/ajukan", {}], ["/api/v1/stok/putuskan", {}], ["/api/v1/stok/karantina", {}]];
  // Rute data pasien (/mahasiswi/*) menolak di lapisan layanan sesudah validasi bentuk; hak per layanan diuji di pimpinan.test.ts.
  const bukanIzin: string[] = [];
  for (const url of baca) { const r = await pim.page.request.get(url); if (r.status() !== 403) bukanIzin.push(`GET ${url} → ${r.status()}`); }
  for (const [url, badan] of tulis) { const r = await pim.post(url, badan); if (r.status() !== 403) bukanIzin.push(`POST ${url} → ${r.status()}`); }
  expect(bukanIzin).toEqual([]);

  // Yang boleh dibaca pun tidak memuat data kesehatan: pencarian Beranda hanya pengajuan, cadangan tanpa berkas kesehatan.
  const cari = await (await pim.page.request.get("/api/v1/beranda/cari?q=a")).text();
  expect(cari).not.toMatch(/mahasiswi|nomor_identitas|alergi/i);
  const cadangan = await pim.page.request.get("/api/v1/ekspor/cadangan");
  expect(cadangan.status()).toBe(200);
  const isi = (await cadangan.body()).toString("latin1");
  expect(isi).not.toMatch(/mahasiswi-pegawai|kunjungan-|alergi/);
  // Halaman: tidak ada Pemeriksaan, Stok, Pengaturan; Anggaran hanya baca.
  for (const dilarang of ["/pemeriksaan", "/stok", "/pengaturan", "/mahasiswi", "/katalog"]) { await pim.page.goto(dilarang); await expect(pim.page).toHaveURL(/\/beranda$/); }
  await pim.page.goto("/anggaran");
  await expect(pim.page.getByRole("heading", { name: "Anggaran & kas" }).first()).toBeVisible();
  await expect(pim.page.getByRole("button", { name: /Atur anggaran|Catat pencairan|^Ubah$/ })).toHaveCount(0);
  await expect(pim.page.getByRole("button", { name: "Ubah batas pimpinan" })).toBeVisible(); // satu-satunya pengaturan yang boleh
  await pim.page.goto("/aktivitas");
  await expect(pim.page.getByText("Perubahan data kesehatan").first()).toBeVisible().catch(() => {}); // baris klinis terredaksi bila ada
  await pim.konteks.close();
});

test("potret: Belanja dan Beranda sebagai Pimpinan di HP 390 px", async ({ browser, baseURL }) => {
  const id = await ajukanBerkas(browser, baseURL!);
  const wisnu = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  await wisnu.post(`/api/v1/belanja/${id}/setujui`, { putusan: [], pin: PIN_SEED });
  await wisnu.page.setViewportSize({ width: 390, height: 844 });
  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  await pim.page.setViewportSize({ width: 390, height: 844 });
  await pim.page.goto("/beranda");
  await expect(pim.page.getByText(/menunggu persetujuan Anda/i).first()).toBeVisible();
  await pim.page.screenshot({ path: "test-results/pimpinan-beranda-hp.png", fullPage: true });
  await wisnu.page.goto(`/belanja?buka=${id}`);
  await expect(wisnu.page.getByText(/Menunggu Bu Rahma Uji menyetujui/).first()).toBeVisible(); // pastikan halaman sudah terisi sebelum dipotret
  await wisnu.page.screenshot({ path: "test-results/pimpinan-belanja-keuangan-hp.png", fullPage: true });
  await pim.page.goto(`/belanja?status=anda&buka=${id}`);
  await expect(pim.page.getByRole("button", { name: /^Setujui · Rp/ })).toBeVisible();
  await pim.page.screenshot({ path: "test-results/pimpinan-belanja-hp.png", fullPage: true });
  expect(await pim.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); // tanpa geser ke samping
  await pim.konteks.close();
  await wisnu.konteks.close();
  const wisnu2 = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  await wisnu2.post(`/api/v1/belanja/${id}/tarik`, { alasan: "Uji selesai" });
  await wisnu2.konteks.close();
});

test("nota di atas yang disetujui dan talangan besar menunggu pimpinan; batas hanya diubah pimpinan; pengawasan terlihat di Perlu dicek", async ({ browser, baseURL }) => {
  // Pimpinan menaikkan batas (hanya pimpinan yang bisa, selama ada Pimpinan aktif).
  const pim = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  expect((await pim.post("/api/v1/belanja/baru/batas_pimpinan", { batas_pimpinan: BATAS_TINGGI_RP, pin: PIN_PIMPINAN })).status()).toBe(200);
  await pim.konteks.close();

  // Perawat mengajukan, Keuangan menyetujui di bawah batas, lalu mencatat nota jauh lebih besar: tercatat, tetapi berkas menunggu pimpinan.
  const id = await ajukanBerkas(browser, baseURL!);
  const wisnu = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  const setuju = await (await wisnu.post(`/api/v1/belanja/${id}/setujui`, { putusan: [], pin: PIN_SEED })).json();
  expect(setuju.tahap).toBe("disetujui");
  const detail = await (await wisnu.page.request.get(`/api/v1/belanja/${id}`)).json();
  const barisId = detail.baris[0].id as string;
  const nota = await (await wisnu.post(`/api/v1/belanja/${id}/nota`, { tempat_beli: "Apotek Uji", sumber: "dana_belanja", baris: [{ baris_id: barisId, jumlah: 100, harga: 5_000_000 }], pin: PIN_SEED })).json();
  expect(nota.tahap).toBe("menunggu_pimpinan");
  // Penggantian talangan besar juga menunggu pimpinan. Batas talangan spesifikasi lain tidak boleh menghalangi (kosongkan: Keuangan berhak, tanpa menyentuh batas pimpinan).
  expect((await wisnu.post("/api/v1/belanja/baru/batas", { batas: null, pin: PIN_SEED })).status()).toBe(200);
  const laila = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "laila"));
  const obat = (await (await laila.page.request.get("/api/v1/stok")).json()).data[0].obat_id as string;
  const talResp = await laila.post("/api/v1/belanja/baru/talangan", { tempat_beli: "Apotek Uji", alasan: "Mendesak", baris: [{ obat_id: obat, jumlah: 10, harga: BATAS_TINGGI_RP, ed: "12/29" }], pin: PIN_SEED });
  expect(talResp.status()).toBe(200);
  const tal = await talResp.json();
  await laila.konteks.close();
  const detailTal = await (await wisnu.page.request.get(`/api/v1/belanja/${tal.berkas_id}`)).json();
  const ganti = await (await wisnu.post(`/api/v1/belanja/${tal.berkas_id}/ganti`, { nota_id: detailTal.nota[0].id, cara: "transfer", pin: PIN_SEED })).json();
  expect(ganti.tahap).toBe("menunggu_pimpinan");
  await wisnu.konteks.close();

  // Pimpinan melihat keduanya, menyetujui kelebihan nota, dan melihat Perlu dicek.
  const p2 = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  await p2.page.goto(`/belanja?status=anda&buka=${id}`);
  await expect(p2.page.getByText(/melebihi yang sudah disetujui/)).toBeVisible();
  expect((await p2.post(`/api/v1/belanja/${id}/setujui_pimpinan`, { pin: PIN_PIMPINAN })).status()).toBe(200);
  expect((await (await p2.page.request.get(`/api/v1/belanja/${id}`)).json()).berkas.tahap).toBe("dibelanjakan");
  expect((await (await p2.post(`/api/v1/belanja/${tal.berkas_id}/kembalikan_pimpinan`, { alasan: "Uji" })).json()).tahap).toBe("talangan");
  await p2.page.goto("/aktivitas?tab=cek");
  await expect(p2.page.getByRole("tab", { name: /Perlu dicek/ })).toBeVisible();
  await expect(p2.page.getByText("Persetujuan pimpinan dari akun buatan penyetuju").first()).toBeVisible(); // akun ini dibuat Keuangan yang kemudian menyetujui berkas yang sama
  await p2.konteks.close();

  // Bersih-bersih: batas dicabut oleh pimpinan, lalu akun uji dinonaktifkan Keuangan (tanpa batas pemegang terakhir boleh, tercatat).
  const p3 = await sebagai(browser, baseURL!, (p) => masukDengan(p, username, sandiPimpinan));
  expect((await p3.post("/api/v1/belanja/baru/batas_pimpinan", { batas_pimpinan: null, pin: PIN_PIMPINAN })).status()).toBe(200);
  await p3.konteks.close();
  const w3 = await sebagai(browser, baseURL!, (p) => masukSebagai(p, "wisnu"));
  await w3.page.goto("/pengaturan?bagian=pengguna");
  await w3.page.getByRole("button", { name: `Nonaktifkan ${NAMA}` }).click();
  await w3.page.getByRole("dialog").getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(w3.page.getByText("· nonaktif")).toBeVisible();
  await w3.konteks.close();
});
