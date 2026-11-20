import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { E2E_DATABASE_URL } from "./baseDatos";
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
  await expect(kartu.getByText(/Riwayat versi \(\d+\)/)).toBeVisible();

  await page.goto("/pengaturan?bagian=periode");
  const periode = page.getByRole("region", { name: "Periode anggaran" });
  await expect(periode).toContainText("Januari");
  // Data awal sudah punya anggaran tahun berjalan: tidak bisa langsung berlaku.
  await expect(periode.getByLabel("Berlaku mulai sekarang")).toBeDisabled();
  await periode.getByLabel("Mulai bulan").selectOption({ label: "Juli" });
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  // Berlaku mulai tahun anggaran berikutnya: yang berjalan tetap Januari–Desember.
  await expect(periode).toContainText(/Januari \d{4} – Desember \d{4}/);
  await expect(periode).toContainText(/Mulai .*: Januari \d{4} – Juni \d{4} \(\d{4}\)/);
  await expect(periode).toContainText("Riwayat versi (2)");
  await page.goto("/anggaran");
  await expect(page.getByText(/Anggaran obat \d{4} \(Jan–Des\)/)).toBeVisible();

  // Kembali ke Januari sebelum berlaku: tidak ada lagi tahun peralihan.
  await page.goto("/pengaturan?bagian=periode");
  await periode.getByLabel("Mulai bulan").selectOption({ label: "Januari" });
  await expect(page.locator(".toast")).toHaveText("Tersimpan. Tercatat di Catatan aktivitas.");
  await expect(periode).not.toContainText(/Mulai \d/);

  await page.context().clearCookies();
  await masukSebagai(page, "laila", "/pengaturan?bagian=periode");
  await expect(page.getByRole("region", { name: "Periode anggaran" })).toContainText("yang bisa mengubah bagian ini");
  await expect(page.getByLabel("Mulai bulan")).toBeDisabled();
});

test("Bulan mulai Juli yang sudah berlaku: Anggaran, Biaya, dan Laporan memakai tahun anggaran Juli–Juni; lalu kembali ke Januari", async ({ page }) => {
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [tahun, bulan] = hari.split("-").map(Number);
  const awal = bulan >= 7 ? tahun : tahun - 1;
  const nama = `${awal}/${awal + 1}`;
  const sql = postgres(E2E_DATABASE_URL);
  // Riwayat versi tambah-saja dan bertahan antar-proses seed: versi uji ditulis untuk tiap tanggal berlaku yang sudah ada supaya yang terbaru di tiap tanggal itu sama.
  const ubahPeriode = async (bulanMulai: number) => {
    const [pengguna] = await sql`select klinik_id, id from pengguna where username = 'wisnu'`;
    const sudah = await sql`select distinct berlaku_mulai::text as tanggal from pengaturan_versi where klinik_id = ${pengguna.klinik_id} and kunci = 'periode'`;
    for (const tanggal of new Set(["2000-07-01", ...sudah.map((r) => r.tanggal as string)])) {
      await sql`insert into pengaturan_versi (klinik_id, kunci, nomor, berlaku_mulai, isi, apa, oleh)
        select ${pengguna.klinik_id}, 'periode', coalesce(max(nomor), 0) + 1, ${tanggal}, ${sql.json({ bulanMulai })}, 'uji e2e', ${pengguna.id}
        from pengaturan_versi where klinik_id = ${pengguna.klinik_id} and kunci = 'periode'`;
    }
  };
  try {
    await ubahPeriode(7);
    await masukSebagai(page, "wisnu", "/anggaran");
    await expect(page.getByText(`Anggaran obat ${nama} (Jul–Jun)`)).toBeVisible();
    await expect(page.getByText(`Anggaran ${nama} belum ditetapkan`)).toBeVisible();
    await expect(page.getByText(/Sampai Juni/).first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Belanja" }).locator(".ag-kol").first()).toContainText("Jul");

    await page.goto("/biaya?tab=lpj");
    const bilah = page.getByRole("region", { name: "Bulan" }).getByLabel("Bulan");
    const bulanBerjalan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][bulan - 1];
    await expect(bilah.locator("option").first()).toHaveText(`${bulanBerjalan} (berjalan)`);
    await expect(bilah.locator("option")).toHaveCount(((bulan - 7 + 12) % 12) + 1);

    await page.goto("/laporan?jenis=tahun");
    await expect(page.getByLabel("Pilih periode")).toContainText(`${nama} (Jul–`);
  } finally {
    await ubahPeriode(1);
    await sql.end();
  }
  await page.goto("/anggaran");
  await expect(page.getByText(/Anggaran obat \d{4} \(Jan–Des\)/)).toBeVisible();
});
