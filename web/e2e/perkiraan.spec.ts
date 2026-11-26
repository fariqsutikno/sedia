import { expect, test } from "@playwright/test";
import { execSync } from "node:child_process";
import { masukSebagai } from "./bantu";
import { ALASAN_AI, ALASAN_DASAR_AWAL, isiPerkiraan, kosongkanPerkiraan } from "./dataPerkiraan";

test.beforeAll(() => { execSync("pnpm seed", { stdio: "pipe" }); });
test.afterAll(kosongkanPerkiraan);

test.describe("dengan data worker", () => {
  test.beforeAll(isiPerkiraan);

  test("Perkiraan: semua bagian prototipe tampil dari data worker", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    await expect(page.locator(".pk-ubin a")).toHaveCount(5);
    // pita info
    await expect(page.locator(".pk-pita > div")).toHaveCount(4);
    for (const t of ["Yang diperkirakan", "Dihitung", "Belajar dari", "Ditambah"]) await expect(page.locator(".pk-pita .k", { hasText: t })).toBeVisible();
    await expect(page.locator(".pk-pita")).toContainText(/Pekan \d+–\d+/);
    await page.getByText("Rincian sumber").click();
    await expect(page.locator(".pk-pita .mini", { hasText: "Kunjungan UKK" })).toBeVisible();
    await expect(page.locator(".pk-catatan")).toContainText("bisa meleset");
    // kotak SEDIA semua penyakit dan kartu per penyakit
    await expect(page.locator(".ai .lbl").first()).toHaveText("PERKIRAAN SEDIA · 4 MINGGU KE DEPAN");
    await expect(page.locator(".ai").first()).toContainText(/Pekan depan diperkirakan ±\d+ kunjungan/);
    expect(await page.locator(".ai").first().evaluate((e) => getComputedStyle(e, "::after").content)).toContain("Hasil AI SEDIA. Bisa keliru");
    await expect(page.locator(".pk-ubin a")).toHaveCount(5);
    await expect(page.locator(".pk-ubin a.on")).toHaveCount(0);
    // grafik lebar penuh, tabel alternatif, tiga kotak
    await expect(page.getByRole("heading", { name: "Semua penyakit per pekan" })).toBeVisible();
    const grafik = page.locator(".pk-grafik");
    await expect(grafik.locator("svg text", { hasText: "Hari ini" })).toBeVisible();
    for (const t of ["Nyata", "Tebakan SEDIA", "Rentang biasa"]) await expect(page.locator(".pk-leg").getByText(t, { exact: true })).toBeVisible();
    await page.getByText("Lihat sebagai tabel").click();
    await expect(page.locator(".pk-tabel tbody tr")).toHaveCount(16);
    for (const t of ["Pekan depan", "Puncak", "Tebakan selama ini"]) await expect(page.locator(".pk-kotak3").getByText(t, { exact: true })).toBeVisible();
    await expect(page.locator(".pk-kotak3")).toContainText("meleset 11%"); // semua kelompok berisi 11%, rata-ratanya 11
    await expect(page.getByRole("heading", { name: "Tambahan kunjungan per pekan, menurut penyakit" })).toBeVisible();
    // analisis: peta panas 5 penyakit x 8 pekan
    await expect(page.getByRole("heading", { name: "Analisis", exact: true })).toBeVisible();
    await expect(page.locator(".pk-hm").first().locator("tbody tr")).toHaveCount(5);
    await expect(page.locator(".pk-hm").first().locator("tbody tr").first().locator("td")).toHaveCount(8);
    await expect(page.getByText("Yang menonjol:")).toBeVisible();
    // artinya untuk UKK, seberapa tepat, cara menebak
    await expect(page.getByRole("heading", { name: "Artinya untuk UKK" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Obat", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Seberapa tepat SEDIA" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nilai tiap cara menebak" })).toBeVisible();
    await expect(page.locator(".pk-hm-cara tbody tr")).toHaveCount(5);
    await expect(page.locator(".pk-hm-cara").getByText("11% ✓")).toHaveCount(1); // hanya kelompok pertama yang cara terpilihnya (glm) punya nilai
    await expect(page.locator(".pk-hm-cara").getByText("23%").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cara SEDIA menebak" })).toBeVisible();
    for (const t of ["Cara lama", "Rata-rata", "Pola musiman", "Ikut kalender", "Belajar banyak faktor"]) await expect(page.locator(".pk-cara b", { hasText: t })).toBeVisible();
    await page.getByText("Detail teknis").click();
    await expect(page.getByText("LightGBM")).toBeVisible();
    // bagian yang datanya tidak tersimpan tidak tampil
    const teks = await page.locator("main").innerText();
    for (const s of ["Angka contoh", "glm", "snaive", "Perkiraan vs terpakai", "Uji coba belanja"]) expect(teks).not.toContain(s);
  });

  test("Perkiraan: tooltip grafik lewat penunjuk, ketuk, dan papan ketik", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    const grafik = page.locator(".pk-grafik");
    await expect(page.locator(".pk-tip")).toHaveCount(0);
    await grafik.scrollIntoViewIfNeeded();
    const kotak = (await grafik.boundingBox())!;
    await page.mouse.move(kotak.x + kotak.width * 0.9, kotak.y + 100);
    await expect(page.locator(".pk-tip")).toContainText(/Perkiraan \d+ \(biasanya \d+–\d+\)/);
    await page.mouse.move(kotak.x + kotak.width * 0.1, kotak.y + 100);
    await expect(page.locator(".pk-tip")).toContainText(/Nyata \d+/);
    await page.mouse.move(0, 0);
    await expect(page.locator(".pk-tip")).toHaveCount(0);
    await grafik.focus();
    await expect(page.locator(".pk-tip")).toContainText("Nyata");
    await page.keyboard.press("End");
    await expect(page.locator(".pk-tip")).toContainText("Perkiraan");
    await page.keyboard.press("Escape");
    await expect(page.locator(".pk-tip")).toHaveCount(0);
  });

  test("Perkiraan: memilih penyakit mengganti rincian, analisis, dan obat", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    await page.locator(".pk-ubin a").nth(1).click();
    await expect(page).toHaveURL(/kelompok=/);
    await expect(page.locator(".pk-ubin a.on")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "‹ Semua penyakit" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Kenapa / })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Analisis .+/ })).toBeVisible();
    await expect(page.locator(".pk-kotak3")).toContainText("meleset 11%");
    await page.getByRole("link", { name: "‹ Semua penyakit" }).click();
    await expect(page).not.toHaveURL(/kelompok=/);
    await expect(page.getByRole("heading", { name: "Semua penyakit per pekan" })).toBeVisible();
  });

  test("Perkiraan: lencana mode dan popover ⓘ", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    const kasus = [{ tab: 0, lencana: "✦ AI", teks: ALASAN_AI }, { tab: 1, lencana: "Dasar", teks: ALASAN_DASAR_AWAL }];
    for (const { tab, lencana, teks } of kasus) {
      await page.locator(".pk-ubin a").nth(tab).click();
      await expect(page.locator(".pk-ubin a.on")).toHaveCount(1);
      await expect(page.locator(".lencana")).toHaveText(lencana);
      const tombolInfo = page.locator(".mode-info");
      await expect(tombolInfo).toHaveAttribute("aria-expanded", "false");
      await tombolInfo.click();
      await expect(tombolInfo).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(".mode-pop")).toHaveText(teks);
      await page.keyboard.press("Escape");
      await expect(page.locator(".mode-pop")).toHaveCount(0);
      await tombolInfo.click();
      await expect(page.locator(".mode-pop")).toBeVisible();
      await page.locator("h1, h2").first().click();
      await expect(page.locator(".mode-pop")).toHaveCount(0);
    }
  });

  test("Perkiraan: ganti tab mengganti kalimat", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    const sebelum = await page.locator(".ai").first().innerText();
    await page.locator(".pk-ubin a").nth(1).click();
    await expect(page).toHaveURL(/kelompok=/);
    await expect(page.locator(".pk-ubin a.on")).toHaveCount(1);
    await expect(page.locator(".pk-ubin a[aria-current=true]")).toHaveCount(1);
    await expect(page.locator(".ai").first()).not.toHaveText(sebelum);
  });

  test("AC-SH-1: Perkiraan tanpa scroll mendatar di 390, 820, 1100, 1440 px", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    for (const lebar of [390, 820, 1100, 1440]) {
      await page.setViewportSize({ width: lebar, height: 900 });
      await page.goto("/perkiraan");
      await expect(page.locator(".pk-grafik svg")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});

test.describe("di HP", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test.beforeAll(isiPerkiraan);

  test("Perkiraan: ketuk grafik menampilkan angka pekan dan tetap setelah jari diangkat", async ({ page }) => {
    await masukSebagai(page, "wisnu");
    await page.goto("/perkiraan");
    const grafik = page.locator(".pk-grafik");
    await grafik.scrollIntoViewIfNeeded();
    await grafik.tap({ position: { x: 60, y: 100 } });
    await expect(page.locator(".pk-tip")).toContainText(/Nyata \d+/);
    await grafik.tap({ position: { x: 300, y: 100 } });
    await expect(page.locator(".pk-tip")).toContainText(/Perkiraan \d+/);
    // satu kolom: kartu Artinya untuk UKK berada di bawah kartu Analisis
    const analisis = (await page.getByRole("heading", { name: "Analisis", exact: true }).boundingBox())!;
    const ukk = (await page.getByRole("heading", { name: "Artinya untuk UKK" }).boundingBox())!;
    expect(ukk.y).toBeGreaterThan(analisis.y);
    expect(await page.locator(".pk-ubin").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length)).toBe(2);
  });
});

test("Perkiraan: klinik baru", async ({ page }) => {
  await kosongkanPerkiraan();
  await masukSebagai(page, "wisnu");
  await page.goto("/perkiraan");
  await expect(page.getByRole("heading", { name: "Perkiraan SEDIA belum aktif" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Impor data Excel lama" })).toBeDisabled();
});
