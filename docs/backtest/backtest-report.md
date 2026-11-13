# Laporan uji ulang SEDIA

Data sintetis (profil stdi, seed 42): 2023-11-06 sampai 2026-11-01, 156 minggu.

## Ketepatan model per kelompok

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan.

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | snaive | 81% | 74% | +0% |  |
| Batuk pilek (ISPA) | ma | 66% | 62% | -18% |  |
| Batuk pilek (ISPA) | hw | 53% | 74% | -35% |  |
| Batuk pilek (ISPA) | glm | 51% | 77% | -38% |  |
| Batuk pilek (ISPA) | gbq | 47% | 79% | -42% | ✓ |
| Lambung | snaive | 56% | 84% | +0% |  |
| Lambung | ma | 65% | 89% | +16% |  |
| Lambung | hw | 48% | 79% | -14% |  |
| Lambung | glm | 38% | 72% | -31% | ✓ |
| Lambung | gbq | 40% | 77% | -29% |  |
| Diare | snaive | 105% | 55% | +0% |  |
| Diare | ma | 107% | 51% | +2% |  |
| Diare | hw | 76% | 53% | -28% | ✓ |
| Diare | glm | 88% | 45% | -17% |  |
| Diare | gbq | 77% | 46% | -27% |  |
| Kulit | snaive | 61% | 77% | +0% | ✓ |
| Kulit | ma | 70% | 74% | +14% |  |
| Kulit | hw | 65% | 72% | +6% |  |
| Kulit | glm | 50% | 67% | -19% |  |
| Nyeri & demam | snaive | 47% | 66% | +0% |  |
| Nyeri & demam | ma | 49% | 60% | +3% |  |
| Nyeri & demam | hw | 42% | 69% | -12% |  |
| Nyeri & demam | glm | 34% | 63% | -28% | ✓ |
| Nyeri & demam | gbq | 40% | 66% | -15% |  |
| Anemia & haid | snaive | 55% | 67% | +0% |  |
| Anemia & haid | ma | 53% | 74% | -3% |  |
| Anemia & haid | hw | 48% | 80% | -13% |  |
| Anemia & haid | glm | 29% | 74% | -48% | ✓ |
| Luka & cedera | snaive | 71% | 64% | +0% |  |
| Luka & cedera | ma | 95% | 53% | +34% | ✓ |
| Luka & cedera | hw | 78% | 70% | +10% |  |
| Luka & cedera | glm | 64% | 56% | -10% |  |
| Gigi & mulut | snaive | 52% | 72% | +0% |  |
| Gigi & mulut | ma | 65% | 65% | +24% |  |
| Gigi & mulut | hw | 43% | 77% | -18% | ✓ |
| Gigi & mulut | glm | 47% | 72% | -11% |  |

`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); "—" bila snaive belum layak (< 56 minggu).

## Simulasi kebijakan pesan (26 minggu terakhir)

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Metode lama | 2 | 17 | Rp 199.500 | Rp 5.766.390 | 196 |
| SEDIA (layanan 95%) | 20 | 193 | Rp 199.500 | Rp 3.856.878 | 104 |
| SEDIA (layanan 98%) | 10 | 100 | Rp 199.500 | Rp 3.916.392 | 108 |
| SEDIA (layanan 99%) | 8 | 90 | Rp 199.500 | Rp 3.988.552 | 105 |

Stock-out days dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu.

Metode lama: pesan tiap awal bulan sebanyak pemakaian 30 hari terakhir. SEDIA: belanja rutin tiap 37 hari (EOQ multi-barang) sampai isi-sampai, ditambah usulan mendesak bila stok ≤ titik pesan (cadangan pengaman per tingkat layanan, kuantil Poisson untuk obat jarang). Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar; ringkasan memakai layanan 95% (bawaan kelas E).

## Minggu pencilan

- Batuk pilek (ISPA): 2024-01-29, 2025-09-01, 2025-09-08, 2025-09-15
- Lambung: 2024-09-16, 2024-10-14, 2024-12-23, 2025-02-10, 2025-02-17, 2025-09-22, 2026-02-09, 2026-04-20
- Diare: 2024-09-09, 2024-11-25, 2025-05-26, 2025-10-06, 2025-10-13, 2025-10-20, 2025-10-27, 2025-11-10, 2025-11-17, 2025-11-24, 2025-12-08, 2026-06-01, 2026-06-22, 2026-06-29
- Kulit: tidak ada
- Nyeri & demam: tidak ada
- Anemia & haid: tidak ada
- Luka & cedera: 2024-02-19, 2024-02-26, 2024-03-25, 2024-06-17
- Gigi & mulut: 2025-05-12

## Ringkasan

Di data replika (pola yang ditanam sendiri): Dari 7 kelompok yang modelnya bukan snaive, 6 lebih tepat dari cara lama (perkiraan musim lalu). Pada simulasi 26 minggu terakhir, SEDIA lebih baik pada 1 dari 4 ukuran. Rinciannya: hari kosong: 20 untuk SEDIA lawan 2 metode lama (lebih buruk); unit tak terlayani: 193 untuk SEDIA lawan 17 metode lama (lebih buruk); obat kedaluwarsa: Rp 199.500 untuk SEDIA lawan Rp 199.500 metode lama (sama); rata-rata nilai stok: Rp 3.856.878 untuk SEDIA lawan Rp 5.766.390 metode lama (lebih baik). Jumlah pesanan 104 (SEDIA) lawan 196 (lama).

## Data nyata

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan. Tabel ini dihitung dari data klinik nyata.

Aturan model (musim tahunan dimatikan, batas ramalan, minimum riwayat) disetel pada 47 minggu yang sama, jadi angka ini bukan uji pada data yang belum pernah dilihat.

Data klinik nyata: 47 minggu, 2025-12-15 sampai 2026-11-02.

| Kelompok | Model terpilih | WAPE h1–4 | WAPE jumlah 4 minggu | Cakupan 80% | Naif (jumlah 4 minggu) | Rata-rata (jumlah 4 minggu) |
|---|---|---|---|---|---|---|
| Batuk pilek (ISPA) | glm | 52% | 39% | 28% | 74% | 66% |
| Lambung | glm | 42% | 42% | 26% | 47% | 59% |
| Diare | ma | 67% | 56% | 31% | 48% | 56% |
| Kulit | glm | 65% | 56% | 26% | 68% | 66% |
| Nyeri & demam | glm | 31% | 27% | 31% | 44% | 54% |
| Anemia & haid | ma | 67% | 66% | 73% | 56% | 66% |
| Luka & cedera | ma | 86% | 58% | 53% | 86% | 58% |
| Gigi & mulut | ma | 72% | 65% | 67% | 63% | 65% |

Naif (pakai minggu lalu) hanya pembanding, bukan kandidat model; di beberapa kelompok ia lebih tepat daripada model terpilih.

---
Dibuat oleh `tools/backtest/report.py --seed 42 --weeks 156 --profil stdi --log-nyata` pada 2026-11-01 (tanggal akhir data).
