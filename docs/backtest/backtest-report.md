# Laporan uji ulang SEDIA

Data sintetis (profil stdi, seed 42): 2023-11-06 sampai 2026-11-01, 156 minggu.

## Ketepatan model per kelompok

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan.

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | snaive | 81% | 83% | +0% |  |
| Batuk pilek (ISPA) | ma | 66% | 74% | -18% |  |
| Batuk pilek (ISPA) | hw | 53% | 85% | -35% |  |
| Batuk pilek (ISPA) | glm | 50% | 84% | -38% |  |
| Batuk pilek (ISPA) | gbq | 47% | 84% | -42% | ✓ |
| Lambung | snaive | 56% | 87% | +0% |  |
| Lambung | ma | 65% | 84% | +16% |  |
| Lambung | hw | 46% | 95% | -18% |  |
| Lambung | glm | 37% | 88% | -33% | ✓ |
| Lambung | gbq | 41% | 89% | -27% |  |
| Diare | snaive | 133% | 53% | +0% |  |
| Diare | ma | 113% | 63% | -16% |  |
| Diare | hw | 89% | 73% | -34% |  |
| Diare | glm | 92% | 65% | -31% |  |
| Diare | gbq | 71% | 77% | -46% | ✓ |
| Kulit | snaive | 50% | 96% | +0% |  |
| Kulit | ma | 63% | 73% | +25% | ✓ |
| Kulit | hw | 52% | 87% | +4% |  |
| Kulit | glm | 47% | 87% | -7% |  |
| Nyeri & demam | snaive | 38% | 82% | +0% |  |
| Nyeri & demam | ma | 52% | 71% | +37% |  |
| Nyeri & demam | hw | 32% | 94% | -17% |  |
| Nyeri & demam | glm | 30% | 78% | -21% |  |
| Nyeri & demam | gbq | 29% | 86% | -24% | ✓ |
| Anemia & haid | snaive | 43% | 96% | +0% |  |
| Anemia & haid | ma | 51% | 79% | +20% |  |
| Anemia & haid | hw | 35% | 97% | -18% |  |
| Anemia & haid | glm | 31% | 90% | -27% | ✓ |
| Luka & cedera | snaive | 98% | 76% | +0% |  |
| Luka & cedera | ma | 83% | 78% | -15% |  |
| Luka & cedera | hw | 69% | 87% | -30% | ✓ |
| Luka & cedera | glm | 73% | 83% | -26% |  |
| Gigi & mulut | snaive | 82% | 87% | +0% |  |
| Gigi & mulut | ma | 54% | 89% | -34% |  |
| Gigi & mulut | hw | 61% | 91% | -26% |  |
| Gigi & mulut | glm | 49% | 91% | -40% | ✓ |

`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); "—" bila snaive belum layak (< 56 minggu).

## Simulasi kebijakan pesan (26 minggu terakhir)

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Metode lama | 0 | 0 | Rp 159.000 | Rp 6.730.400 | 186 |
| SEDIA (layanan 95%) | 0 | 0 | Rp 159.000 | Rp 4.681.629 | 105 |
| SEDIA (layanan 98%) | 0 | 0 | Rp 159.000 | Rp 4.768.880 | 110 |
| SEDIA (layanan 99%) | 0 | 0 | Rp 159.000 | Rp 4.838.554 | 111 |

Stock-out days dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu.

Metode lama: pesan tiap awal bulan sebanyak pemakaian 30 hari terakhir. SEDIA: belanja rutin tiap 36 hari (EOQ multi-barang) sampai isi-sampai, ditambah usulan mendesak bila stok ≤ titik pesan (cadangan pengaman per tingkat layanan, kuantil Poisson untuk obat jarang). Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar; ringkasan memakai layanan 95% (bawaan kelas E).

## Minggu pencilan

- Batuk pilek (ISPA): 2024-01-29, 2025-09-01, 2025-09-08, 2025-09-15
- Lambung: 2024-09-16, 2024-10-14, 2024-12-23, 2025-02-10, 2025-02-17, 2025-09-22, 2026-02-09, 2026-04-20
- Diare: 2024-02-05, 2024-02-19, 2025-04-21, 2025-09-08, 2025-10-06, 2025-10-13, 2025-10-20, 2025-10-27, 2025-11-03, 2025-11-10, 2025-11-17, 2025-11-24, 2025-12-08, 2026-05-25, 2026-06-01, 2026-06-22
- Kulit: 2024-04-29
- Nyeri & demam: 2025-05-26
- Anemia & haid: 2025-06-09
- Luka & cedera: 2024-02-05, 2024-02-26, 2024-03-11, 2024-03-18, 2024-05-06, 2024-05-27, 2024-07-01, 2025-06-09
- Gigi & mulut: 2024-08-26, 2024-10-07

## Ringkasan

Di data replika (pola yang ditanam sendiri): Dari 8 kelompok yang modelnya bukan snaive, 7 lebih tepat dari cara lama (perkiraan musim lalu). Pada simulasi 26 minggu terakhir, SEDIA lebih baik pada 1 dari 4 ukuran. Rinciannya: hari kosong: 0 untuk SEDIA lawan 0 metode lama (sama); unit tak terlayani: 0 untuk SEDIA lawan 0 metode lama (sama); obat kedaluwarsa: Rp 159.000 untuk SEDIA lawan Rp 159.000 metode lama (sama); rata-rata nilai stok: Rp 4.681.629 untuk SEDIA lawan Rp 6.730.400 metode lama (lebih baik). Jumlah pesanan 105 (SEDIA) lawan 186 (lama).

## Data nyata

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan. Tabel ini dihitung dari data klinik nyata.

Pemilihan model, jendela MA dan pita 80% hanya memakai 39 minggu pengembangan; 8 minggu terakhir tertahan dan dinilai sekali. Batas: aturan struktural lama (musim tahunan dimatikan, batas ramalan, minimum riwayat) disetel sebelum ada pemisahan ini, pada seluruh 47 minggu.

Data klinik nyata: 47 minggu, 2025-12-15 sampai 2026-11-02; tertahan mulai 2026-09-14.

### Ketepatan titik

| Kelompok | Model terpilih | WAPE h1–4 pengembangan | WAPE h1–4 tertahan | WAPE jumlah 4 minggu tertahan | Naif (jumlah 4 minggu) | Baseline terbaik (jumlah 4 minggu) |
|---|---|---|---|---|---|---|
| Batuk pilek (ISPA) | glm | 43% | 58% | 70% | 40% | ma 58% |
| Lambung | glm | 59% | 35% | 39% | 30% | naif 30% |
| Diare | glm | 74% | 53% | 36% | 29% | naif 29% |
| Kulit | glm | 50% | 116% | 137% | 92% | naif 92% |
| Nyeri & demam | glm | 34% | 20% | 18% | 23% | naif 23% |
| Anemia & haid | ma | 110% | 48% | 54% | 36% | naif 36% |
| Luka & cedera | ma | 106% | 67% | 31% | 66% | ma 31% |
| Gigi & mulut | ma | 110% | 44% | 28% | 28% | naif 28% |

Naif (pakai minggu lalu) hanya pembanding, bukan kandidat model; di beberapa kelompok ia lebih tepat daripada model terpilih. Musim lalu (snaive) butuh 56 minggu: belum bisa.

### Pita 80%

| Kelompok | Cakupan pengembangan | Skor interval pengembangan | Cakupan tertahan | Skor interval tertahan |
|---|---|---|---|---|
| Batuk pilek (ISPA) | 74% | 2.28 | 69% | 4.05 |
| Lambung | 72% | 2.44 | 85% | 1.49 |
| Diare | 74% | 4.85 | 100% | 9.01 |
| Kulit | 74% | 2.57 | 58% | 8.83 |
| Nyeri & demam | 70% | 1.93 | 100% | 1.57 |
| Anemia & haid | 67% | 8.49 | 85% | 2.03 |
| Luka & cedera | 74% | 4.34 | 88% | 2.24 |
| Gigi & mulut | 48% | 8.70 | 100% | 3.30 |

Cakupan tertahan semua kelompok: 86% dari 208 ramalan (sasaran 70–90%).

### Latih lawan validasi (h=1)

| Kelompok | Model | WAPE latih (dalam sampel) | WAPE validasi (rolling pengembangan) | WAPE tertahan |
|---|---|---|---|---|
| Batuk pilek (ISPA) | glm | 27% | 43% | 43% |
| Lambung | glm | 28% | 47% | 30% |
| Diare | glm | 36% | 69% | 53% |
| Kulit | glm | 26% | 45% | 70% |
| Nyeri & demam | glm | 19% | 26% | 22% |
| Anemia & haid | ma | 76% | 76% | 40% |
| Luka & cedera | ma | 100% | 100% | 68% |
| Gigi & mulut | ma | 66% | 66% | 43% |

### Uji Diebold–Mariano (minggu tertahan)

| Kelompok | Baseline | p |
|---|---|---|
| Batuk pilek (ISPA) | ma | 0.53 |
| Lambung | naif | 0.87 |
| Diare | naif | 0.96 |
| Kulit | naif | 0.17 |
| Nyeri & demam | naif | 0.91 |
| Anemia & haid | naif | 0.46 |
| Luka & cedera | ma | — |
| Gigi & mulut | naif | 0.38 |
| Gabungan | — | 0.97 |

Rata-rata selisih galat gabungan -0.004 × rata-rata kelompok (negatif = SEDIA lebih tepat), n = 64.

Skor interval = skor Winkler pita 80% (lebar + 10 × jarak keluar pita) dibagi rata-rata kunjungan; lebih kecil lebih baik, pita yang sekadar lebar tidak dihadiahi. DM = uji Diebold–Mariano dengan koreksi Harvey–Leybourne–Newbold, galat h=1 di minggu tertahan, lawan baseline terbaik di minggu pengembangan; gabungan = galat dibagi rata-rata kelompok, korelasi antarkelompok di minggu yang sama diabaikan.

---
Dibuat oleh `tools/backtest/report.py --seed 42 --weeks 156 --profil stdi --log-nyata` pada 2026-11-01 (tanggal akhir data).
