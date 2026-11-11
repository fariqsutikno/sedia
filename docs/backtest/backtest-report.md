# Laporan uji ulang SEDIA

Data sintetis (profil kampus, seed 42): 2023-11-06 sampai 2026-10-31, 156 minggu.

## Ketepatan model per kelompok

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | snaive | 43% | 73% | +0% |  |
| Batuk pilek (ISPA) | ma | 45% | 68% | +5% |  |
| Batuk pilek (ISPA) | hw | 37% | 77% | -13% |  |
| Batuk pilek (ISPA) | glm | 33% | 72% | -24% | ✓ |
| Batuk pilek (ISPA) | gbq | 41% | 73% | -5% |  |
| Lambung | snaive | 41% | 70% | +0% | ✓ |
| Lambung | ma | 53% | 68% | +29% |  |
| Lambung | hw | 45% | 74% | +9% |  |
| Lambung | glm | 37% | 62% | -11% |  |
| Lambung | gbq | 38% | 56% | -7% |  |
| Diare | snaive | 46% | 80% | +0% |  |
| Diare | ma | 48% | 78% | +4% |  |
| Diare | hw | 36% | 72% | -20% | ✓ |
| Diare | glm | 27% | 63% | -41% |  |
| Diare | gbq | 45% | 63% | -3% |  |
| Kulit | snaive | 41% | 88% | +0% | ✓ |
| Kulit | ma | 50% | 78% | +22% |  |
| Kulit | hw | 48% | 86% | +17% |  |
| Kulit | glm | 41% | 81% | -1% |  |
| Nyeri & demam | snaive | 35% | 83% | +0% |  |
| Nyeri & demam | ma | 37% | 80% | +5% |  |
| Nyeri & demam | hw | 26% | 86% | -27% |  |
| Nyeri & demam | glm | 22% | 84% | -37% | ✓ |
| Nyeri & demam | gbq | 28% | 85% | -20% |  |
| Penyakit kronis | snaive | 41% | 79% | +0% |  |
| Penyakit kronis | ma | 38% | 68% | -7% |  |
| Penyakit kronis | hw | 31% | 83% | -23% |  |
| Penyakit kronis | glm | 27% | 80% | -34% |  |
| Penyakit kronis | gbq | 25% | 74% | -37% | ✓ |

`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); "—" bila snaive belum layak (< 56 minggu).

## Simulasi kebijakan pesan (26 minggu terakhir)

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Metode lama | 0 | 0 | Rp 0 | Rp 5.763.194 | 100 |
| SEDIA (layanan 95%) | 13 | 283 | Rp 0 | Rp 3.251.025 | 100 |
| SEDIA (layanan 98%) | 8 | 187 | Rp 0 | Rp 3.329.742 | 102 |
| SEDIA (layanan 99%) | 7 | 146 | Rp 0 | Rp 3.385.970 | 107 |

Stock-out days dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu.

Metode lama: pesan tiap awal bulan sebanyak pemakaian 30 hari terakhir. SEDIA: belanja rutin tiap 32 hari (EOQ multi-barang) sampai isi-sampai, ditambah usulan mendesak bila stok ≤ titik pesan (cadangan pengaman per tingkat layanan, kuantil Poisson untuk obat jarang). Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar; ringkasan memakai layanan 95% (bawaan kelas E).

## Minggu pencilan

- Batuk pilek (ISPA): 2024-11-25, 2025-01-13, 2026-08-31
- Lambung: 2026-02-23
- Diare: 2025-01-27, 2025-12-08
- Kulit: 2026-04-13, 2026-05-11
- Nyeri & demam: 2024-11-04, 2025-04-28, 2026-01-26
- Penyakit kronis: 2024-01-22

## Ringkasan

Dari 4 kelompok yang modelnya bukan snaive, 4 lebih tepat dari cara lama (perkiraan musim lalu). Pada simulasi 26 minggu terakhir, SEDIA lebih baik pada 1 dari 4 ukuran. Rinciannya: hari kosong: 13 untuk SEDIA lawan 0 metode lama (lebih buruk); unit tak terlayani: 283 untuk SEDIA lawan 0 metode lama (lebih buruk); obat kedaluwarsa: Rp 0 untuk SEDIA lawan Rp 0 metode lama (sama); rata-rata nilai stok: Rp 3.251.025 untuk SEDIA lawan Rp 5.763.194 metode lama (lebih baik). Jumlah pesanan 100 (SEDIA) lawan 100 (lama).

---
Dibuat oleh `tools/backtest/report.py --seed 42 --weeks 156` pada 2026-10-31 (tanggal akhir data).
