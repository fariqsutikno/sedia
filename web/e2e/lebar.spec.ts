import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { masukSebagai } from "./bantu";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });

const LEBAR = [390, 820, 1440];
const PERAWAT = [
  "/beranda", "/pemeriksaan", "/mahasiswi", "/stok", "/stok?bagian=opname", "/stok?bagian=riwayat", "/belanja", "/biaya", "/biaya?tab=lpj", "/perkiraan", "/laporan",
  "/katalog", "/katalog?tab=penyakit&pilih=J06.9", "/katalog?tab=obat", "/aktivitas", "/pengaturan", "/pengaturan?bagian=antre", "/pengaturan?bagian=bhp",
  "/pengaturan?bagian=ekspor", "/pengaturan?bagian=setup", "/kios", "/antrean-tv",
];
const KEUANGAN = ["/beranda", "/anggaran", "/biaya", "/aktivitas?tab=cek", "/pengaturan?bagian=pengguna", "/pengaturan?bagian=kalender", "/stok?bagian=riwayat", "/laporan"];

async function periksa(page: Page, daftar: string[]) {
  const lebar: string[] = [];
  for (const url of daftar) {
    await page.goto(url);
    for (const w of LEBAR) {
      await page.setViewportSize({ width: w, height: 900 });
      // Halaman layar penuh (kios, TV) menskalakan kanvasnya sendiri; yang lain tidak boleh meluber ke samping.
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) lebar.push(`${url} @${w}: ${sw}`);
      // Kotak yang memotong isinya (overflow hidden) tidak menambah lebar halaman, jadi diperiksa sendiri.
      const terpotong = await page.evaluate(() => [...document.querySelectorAll(".hero > *, .card")].filter((e) => { const induk = e.closest(".hero") ?? e; return e.getBoundingClientRect().right > induk.getBoundingClientRect().right + 1 || (!e.closest(".hero") && e.scrollWidth > e.clientWidth + 1); }).map((e) => `${e.tagName}.${e.className.toString().split(" ")[0]}`));
      if (terpotong.length) lebar.push(`${url} @${w} terpotong: ${[...new Set(terpotong)].join(",")}`);
    }
  }
  expect(lebar).toEqual([]);
}

test("Perawat: semua halaman tanpa scroll mendatar di 390, 820, 1440 px", async ({ page }) => {
  await masukSebagai(page, "laila");
  await periksa(page, PERAWAT);
});
test("Keuangan: semua halaman tanpa scroll mendatar di 390, 820, 1440 px", async ({ page }) => {
  await masukSebagai(page, "wisnu");
  await periksa(page, KEUANGAN);
});
