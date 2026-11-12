# Laporan uji ulang SEDIA

Data sintetis (profil stdi, seed 42): 2023-11-06 sampai 2026-11-01, 156 minggu.

## Ketepatan model per kelompok

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan.

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | snaive | 81% | 74% | +0% |  |
| Batuk pilek (ISPA) | ma | 66% | 62% | -18% |  |
| Batuk pilek (ISPA) | hw | 53% | 74% | -35% |  |
| Batuk pilek (ISPA) | glm | 50% | 78% | -38% |  |
| Batuk pilek (ISPA) | gbq | 47% | 78% | -42% | ✓ |
| Lambung | snaive | 51% | 79% | +0% |  |
| Lambung | ma | 70% | 88% | +37% |  |
| Lambung | hw | 38% | 80% | -25% | ✓ |
| Lambung | glm | 41% | 73% | -19% |  |
| Lambung | gbq | 46% | 67% | -9% |  |
| Diare | snaive | 117% | 46% | +0% |  |
| Diare | ma | 108% | 56% | -8% |  |
| Diare | hw | 76% | 51% | -35% |  |
| Diare | glm | 93% | 41% | -20% |  |
| Diare | gbq | 69% | 56% | -41% | ✓ |
| Kulit | snaive | 54% | 65% | +0% |  |
| Kulit | ma | 62% | 58% | +16% |  |
| Kulit | hw | 46% | 73% | -15% | ✓ |
| Kulit | glm | 46% | 50% | -14% |  |
| Nyeri & demam | snaive | 42% | 64% | +0% |  |
| Nyeri & demam | ma | 45% | 69% | +9% |  |
| Nyeri & demam | hw | 39% | 71% | -7% |  |
| Nyeri & demam | glm | 31% | 72% | -27% | ✓ |
| Nyeri & demam | gbq | 37% | 56% | -11% |  |
| Anemia & haid | snaive | 47% | 74% | +0% |  |
| Anemia & haid | ma | 61% | 67% | +30% |  |
| Anemia & haid | hw | 38% | 77% | -18% | ✓ |
| Anemia & haid | glm | 39% | 56% | -16% |  |
| Luka & cedera | snaive | 88% | 78% | +0% |  |
| Luka & cedera | ma | 75% | 64% | -15% |  |
| Luka & cedera | hw | 67% | 80% | -24% |  |
| Luka & cedera | glm | 48% | 88% | -45% | ✓ |
| Gigi & mulut | snaive | 90% | 63% | +0% |  |
| Gigi & mulut | ma | 70% | 73% | -22% | ✓ |
| Gigi & mulut | hw | 90% | 66% | +0% |  |
| Gigi & mulut | glm | 75% | 55% | -17% |  |

`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); "—" bila snaive belum layak (< 56 minggu).

## Simulasi kebijakan pesan (26 minggu terakhir)

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Metode lama | 0 | 0 | Rp 351.900 | Rp 5.829.763 | 194 |
| SEDIA (layanan 95%) | 13 | 139 | Rp 351.900 | Rp 4.244.036 | 102 |
| SEDIA (layanan 98%) | 10 | 132 | Rp 351.900 | Rp 4.306.377 | 104 |
| SEDIA (layanan 99%) | 10 | 123 | Rp 351.900 | Rp 4.376.393 | 102 |

Stock-out days dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu.

Metode lama: pesan tiap awal bulan sebanyak pemakaian 30 hari terakhir. SEDIA: belanja rutin tiap 37 hari (EOQ multi-barang) sampai isi-sampai, ditambah usulan mendesak bila stok ≤ titik pesan (cadangan pengaman per tingkat layanan, kuantil Poisson untuk obat jarang). Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar; ringkasan memakai layanan 95% (bawaan kelas E).

## Minggu pencilan

- Batuk pilek (ISPA): 2024-01-29, 2025-09-01, 2025-09-08, 2025-09-15
- Lambung: 2024-09-16, 2024-10-14, 2024-12-23, 2025-02-10, 2025-02-17, 2025-09-22, 2026-02-09
- Diare: 2024-02-12, 2024-09-23, 2024-12-16, 2025-10-06, 2025-10-13, 2025-10-20, 2025-10-27, 2025-11-10, 2025-11-17, 2025-11-24, 2026-05-18, 2026-05-25, 2026-06-08, 2026-06-22, 2026-06-29
- Kulit: 2024-01-01, 2024-12-23
- Nyeri & demam: tidak ada
- Anemia & haid: tidak ada
- Luka & cedera: 2024-04-29, 2025-12-01
- Gigi & mulut: 2024-07-01, 2024-07-08, 2024-10-28

## Ringkasan

Dari 8 kelompok yang modelnya bukan snaive, 8 lebih tepat dari cara lama (perkiraan musim lalu). Pada simulasi 26 minggu terakhir, SEDIA lebih baik pada 1 dari 4 ukuran. Rinciannya: hari kosong: 13 untuk SEDIA lawan 0 metode lama (lebih buruk); unit tak terlayani: 139 untuk SEDIA lawan 0 metode lama (lebih buruk); obat kedaluwarsa: Rp 351.900 untuk SEDIA lawan Rp 351.900 metode lama (sama); rata-rata nilai stok: Rp 4.244.036 untuk SEDIA lawan Rp 5.829.763 metode lama (lebih baik). Jumlah pesanan 102 (SEDIA) lawan 194 (lama).

## Data nyata

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan. Tabel ini dihitung dari data klinik nyata.

Data klinik nyata: 47 minggu, 2025-12-15 sampai 2026-11-08.

| Kelompok | Model terpilih | WAPE h1–4 | WAPE jumlah 4 minggu | Cakupan 80% | Naif (jumlah 4 minggu) | Rata-rata (jumlah 4 minggu) |
|---|---|---|---|---|---|---|
| Batuk pilek (ISPA) | glm | 56% | 44% | 27% | 74% | 66% |
| Lambung | glm | 48% | 44% | 22% | 47% | 59% |
| Diare | ma | 67% | 56% | 31% | 48% | 56% |
| Kulit | glm | 62% | 57% | 24% | 68% | 66% |
| Nyeri & demam | glm | 34% | 26% | 29% | 44% | 54% |
| Anemia & haid | ma | 67% | 66% | 73% | 56% | 66% |
| Luka & cedera | ma | 86% | 58% | 53% | 86% | 58% |
| Gigi & mulut | ma | 72% | 65% | 67% | 63% | 65% |

---
Dibuat oleh `tools/backtest/report.py --seed 42 --weeks 156` pada 2026-11-01 (tanggal akhir data).
