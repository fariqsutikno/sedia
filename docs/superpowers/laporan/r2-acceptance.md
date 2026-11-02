# SEDIA Rencana 2 (v0.2.0) — Pemeriksaan penerimaan

Hasil akhir: `cd worker && uv run pytest` 54 lulus (+ `-m lambat` AC-AI-4 lulus, ±7 menit); `pnpm -C web test` 110 lulus; `lint` bersih; `build` berhasil; `e2e` 15 lulus. `docker compose build worker` berhasil; kontainer menjawab `/sehat`, menolak tanpa token (401), dan menjalankan job ke DB. Laporan backtest dibuat ulang dan identik byte demi byte (±3,5 menit).

## Kriteria

| Kriteria | Bukti (file · nama tes) | Status |
|---|---|---|
| AC-AI-1 Penafian di blok AI (halaman Perkiraan) | `web/e2e/perkiraan.spec.ts` · "Perkiraan: kartu AI, grafik, akurasi dari data" (`.ai::after` berisi "Hasil AI SEDIA. Bisa keliru"); API `ai_disclaimer` | Lulus (Perkiraan saja) |
| AC-AI-2 Skrip backtest jalan ujung ke ujung, enam kelompok | `worker/tests/test_report.py` · `test_report_enam_kelompok`; berkas `docs/backtest/backtest-report.md` | Lulus |
| AC-AI-3 ISPA November naik 15–35%, "naik" + "musim hujan" | `worker/tests/test_faktor.py` · `test_ispa_november` (glm terpilih, faktor 1,229) | Lulus |
| AC-AI-4 Tanpa kejadian → snaive/ma menang | `worker/tests/test_backtest.py` · `test_tanpa_kejadian_menang_sederhana` (`-m lambat`), diukur atas seed 42–46: ≥80% pilihan sederhana dan mayoritas per seed (Q50) | Lulus, dengan pembacaan Q50 |
| AC-SH-1 Perkiraan tanpa scroll mendatar 390/820/1100/1440 | `web/e2e/perkiraan.spec.ts` · "AC-SH-1: Perkiraan tanpa scroll mendatar…" | Lulus |
| Izin (yoga tanpa stok) | e2e "yoga tanpa izin"; `baca.test.ts` · `tanpa_izin_403` | Lulus |

## Review Focus

| # | Hal yang dijaga | Bukti | Status |
|---|---|---|---|
| 1 | Kelompok kosong / sedikit / semua NA → faktor 1, "terlalu sedikit untuk diperkirakan" | `test_faktor.py` · `test_kelompok_sedikit`, `test_seri_kosong_atau_semua_na`; `test_agregasi.py` · `test_minggu_tutup_null` | Lulus |
| 2 | Klinik < 3 bulan → keadaan kosong | `baca.test.ts` · `perkiraan_klinik_baru`; e2e "Perkiraan: klinik baru"; `test_jobs.py` · `test_klinik_baru_tanpa_perkiraan` | Lulus |
| 3 | Perkiraan malam gagal → baris lama tetap, `job_run` gagal, > 7 hari → Rata-rata pemakaian + notifikasi | `test_jobs.py` · `test_gagal_menyimpan_perkiraan_lama` | Lulus |
| 4 | Worker jalan dua kali sehari yang sama → tanpa duplikat | `test_jobs.py` · `test_idempoten`, `test_perkiraan_minggu_lama_dibuang` | Lulus |
| 5 | Web mati saat sapuan → `gagal`, token tidak tercatat | `test_sapu.py` · `test_sapu_web_mati`, `test_sapu_ditolak_web`; sapuan diulang tiap jam | Lulus |

## Yang perlu diketahui Fariq

- **Simulasi kebijakan: SEDIA kalah di layanan.** 54 hari-obat kosong (1.407 unit) lawan 0 untuk metode lama, dengan nilai stok rata-rata separuhnya (Rp 2,9 jt lawan Rp 5,8 jt) dan kedaluwarsa Rp 0 keduanya. Laporan menuliskannya apa adanya (§14.0 butir 5). Penyetelan (cadangan, irama pesan) adalah keputusan berikutnya, bukan bug: reviewer memeriksa kedua kebijakan memakai stok awal, isi kiriman, lama kirim, dan aturan ED yang sama tanpa melihat data masa depan.
- **Data demo 156 minggu** (keputusan Fariq): `isi-contoh` memuat 3 tahun riwayat (±2 menit). Kartu ISPA: "Kasus batuk pilek diperkirakan naik 23% (musim hujan)", meleset ±33% lawan cara lama ±39%, 9 dari 12 minggu di dalam rentang; garis Dasar menyebut 35 bulan. Tes job tetap memakai 61 minggu supaya cepat.
- **Token worker** wajib sama di `.env` (Compose) dan `web/.env.local` (web). Tanpa itu sapuan status batch gagal 401 dan tercatat `gagal` di `job_run`.
- Data contoh berakhir 2 Nov 2026 (tetap); setelah > 7 hari tanpa data baru, klinik contoh turun ke "Rata-rata pemakaian".

## Belum tercakup

- AC-AI-5…8 (Usulan, Tanya laporan, AI-8, waktu malam 3 tahun × 300 obat < 30 menit) → Rencana 4/5.
- AC-AI-1 untuk blok AI selain Perkiraan menyusul bersama halamannya.
- Impor data Excel lama (tombol dinonaktifkan) → Rencana 8.
