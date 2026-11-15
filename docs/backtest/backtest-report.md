# Laporan uji ulang SEDIA

Data sintetis (profil stdi, seed 42): 2023-11-06 sampai 2026-11-01, 156 minggu.

## Ketepatan model per kelompok

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan.

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | snaive | 81% | 83% | +0% |  |
| Batuk pilek (ISPA) | ma | 83% | 84% | +3% |  |
| Batuk pilek (ISPA) | hw | 53% | 85% | -35% | ✓ |
| Batuk pilek (ISPA) | glm | 50% | 84% | -38% |  |
| Batuk pilek (ISPA) | gbq | 47% | 84% | -42% |  |
| Lambung | snaive | 56% | 87% | +0% |  |
| Lambung | ma | 69% | 86% | +23% |  |
| Lambung | hw | 46% | 95% | -18% |  |
| Lambung | glm | 37% | 88% | -33% | ✓ |
| Lambung | gbq | 41% | 89% | -27% |  |
| Diare | snaive | 133% | 53% | +0% |  |
| Diare | ma | 111% | 76% | -17% |  |
| Diare | hw | 89% | 73% | -34% |  |
| Diare | glm | 92% | 65% | -31% |  |
| Diare | gbq | 71% | 77% | -46% | ✓ |
| Kulit | snaive | 50% | 96% | +0% | ✓ |
| Kulit | ma | 75% | 79% | +49% |  |
| Kulit | hw | 52% | 87% | +4% |  |
| Kulit | glm | 47% | 87% | -7% |  |
| Nyeri & demam | snaive | 38% | 82% | +0% |  |
| Nyeri & demam | ma | 52% | 71% | +37% |  |
| Nyeri & demam | hw | 32% | 94% | -17% |  |
| Nyeri & demam | glm | 30% | 78% | -21% | ✓ |
| Nyeri & demam | gbq | 29% | 86% | -24% |  |
| Anemia & haid | snaive | 43% | 96% | +0% |  |
| Anemia & haid | ma | 53% | 80% | +24% |  |
| Anemia & haid | hw | 35% | 97% | -18% | ✓ |
| Anemia & haid | glm | 31% | 90% | -27% |  |
| Luka & cedera | snaive | 98% | 76% | +0% |  |
| Luka & cedera | ma | 95% | 72% | -3% | ✓ |
| Luka & cedera | hw | 69% | 87% | -30% |  |
| Luka & cedera | glm | 73% | 83% | -26% |  |
| Gigi & mulut | snaive | 82% | 87% | +0% |  |
| Gigi & mulut | ma | 54% | 94% | -33% | ✓ |
| Gigi & mulut | hw | 61% | 91% | -26% |  |
| Gigi & mulut | glm | 49% | 91% | -40% |  |

`vs snaive` = perubahan relatif WAPE terhadap snaive (negatif = lebih baik); "—" bila snaive belum layak (< 56 minggu).

## Simulasi kebijakan pesan (26 minggu terakhir)

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Metode lama | 0 | 0 | Rp 159.000 | Rp 6.730.400 | 186 |
| SEDIA (layanan 95%) | 0 | 0 | Rp 159.000 | Rp 4.659.603 | 106 |
| SEDIA (layanan 98%) | 0 | 0 | Rp 159.000 | Rp 4.745.417 | 111 |
| SEDIA (layanan 99%) | 0 | 0 | Rp 159.000 | Rp 4.819.509 | 112 |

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

Di data replika (pola yang ditanam sendiri): Dari 7 kelompok yang modelnya bukan snaive, 7 lebih tepat dari cara lama (perkiraan musim lalu). Pada simulasi 26 minggu terakhir, SEDIA lebih baik pada 1 dari 4 ukuran. Rinciannya: hari kosong: 0 untuk SEDIA lawan 0 metode lama (sama); unit tak terlayani: 0 untuk SEDIA lawan 0 metode lama (sama); obat kedaluwarsa: Rp 159.000 untuk SEDIA lawan Rp 159.000 metode lama (sama); rata-rata nilai stok: Rp 4.659.603 untuk SEDIA lawan Rp 6.730.400 metode lama (lebih baik). Jumlah pesanan 106 (SEDIA) lawan 186 (lama).

## Data nyata

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan. Tabel ini dihitung dari data klinik nyata.

Pemilihan model, jendela MA dan pita 80% hanya memakai 39 minggu pengembangan; 8 minggu terakhir tertahan dan dinilai sekali. Batas: aturan struktural lama (musim tahunan dimatikan, batas ramalan, minimum riwayat) disetel sebelum ada pemisahan ini, pada seluruh 47 minggu.

Data klinik nyata: 47 minggu, 2025-12-15 sampai 2026-11-02; tertahan mulai 2026-09-14.

### Model terpilih

Aturan: model paling sederhana menang (naif, musim lalu, rata-rata bergerak, lalu model kalender). Anak tangga berikutnya hanya dipakai bila galat h=1-nya di minggu pengembangan lebih kecil secara bermakna: Diebold–Mariano satu sisi dengan koreksi Harvey–Leybourne–Newbold, p < 0,10.

| Kelompok | Model terpilih | Mengapa |
|---|---|---|
| Batuk pilek (ISPA) | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.36) |
| Lambung | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.42) |
| Diare | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.69) |
| Kulit | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.61) |
| Nyeri & demam | glm | mengalahkan anak tangga di bawahnya, DM p<0.10 (lawan naif p=0.07) |
| Anemia & haid | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.95) |
| Luka & cedera | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.82) |
| Gigi & mulut | naif | tak ada yang lebih rumit bermakna lebih tepat (terbaik glm: DM p=0.78) |

### Ketepatan titik lawan naif

| Kelompok | Model | WAPE h1–4 pengembangan | WAPE h1–4 tertahan | Naif h1–4 tertahan | WAPE jumlah 4 minggu tertahan | Naif jumlah 4 minggu | DM p (tertahan, lawan naif) |
|---|---|---|---|---|---|---|---|
| Batuk pilek (ISPA) | naif | 85% | 44% | 44% | 40% | 40% | — |
| Lambung | naif | 85% | 35% | 35% | 30% | 30% | — |
| Diare | naif | 88% | 61% | 61% | 29% | 29% | — |
| Kulit | naif | 76% | 82% | 82% | 92% | 92% | — |
| Nyeri & demam | glm | 34% | 20% | 30% | 18% | 23% | 0.91 |
| Anemia & haid | naif | 89% | 36% | 36% | 36% | 36% | — |
| Luka & cedera | naif | 108% | 87% | 87% | 66% | 66% | — |
| Gigi & mulut | naif | 99% | 51% | 51% | 28% | 28% | — |
| Gabungan | — | — | — | — | — | — | 0.90 |

Naif = minggu lalu terulang (ma jendela 1), anak tangga pertama. Musim lalu (snaive) butuh 56 minggu: belum bisa.

### Pita 80%

| Kelompok | Cakupan pengembangan | Skor interval pengembangan | Cakupan tertahan | Skor interval tertahan |
|---|---|---|---|---|
| Batuk pilek (ISPA) | 89% | 34.30 | 100% | 12.92 |
| Lambung | 46% | 15.19 | 100% | 12.17 |
| Diare | 50% | 7.09 | 100% | 6.01 |
| Kulit | 74% | 8.48 | 69% | 9.87 |
| Nyeri & demam | 70% | 1.93 | 100% | 1.57 |
| Anemia & haid | 63% | 11.61 | 100% | 4.34 |
| Luka & cedera | 74% | 8.63 | 77% | 6.67 |
| Gigi & mulut | 52% | 8.71 | 96% | 3.14 |

Cakupan semua kelompok: pengembangan 65% dari 368, tertahan 93% dari 208 ramalan (sasaran 70–90%).

### Latih lawan validasi (h=1)

| Kelompok | Model | WAPE latih (dalam sampel) | WAPE validasi (rolling pengembangan) | Selisih | WAPE tertahan |
|---|---|---|---|---|---|
| Batuk pilek (ISPA) | naif | 47% | 47% | +0 poin | 31% |
| Lambung | naif | 49% | 49% | +0 poin | 32% |
| Diare | naif | 58% | 58% | +0 poin | 53% |
| Kulit | naif | 41% | 41% | +0 poin | 46% |
| Nyeri & demam | glm | 19% | 26% | +7 poin | 22% |
| Anemia & haid | naif | 33% | 33% | +0 poin | 34% |
| Luka & cedera | naif | 94% | 94% | +0 poin | 109% |
| Gigi & mulut | naif | 67% | 67% | +0 poin | 61% |

Skor interval = skor Winkler pita 80% (lebar + 10 × jarak keluar pita) dibagi rata-rata kunjungan; lebih kecil lebih baik, pita yang sekadar lebar tidak dihadiahi. DM p di tabel ketepatan = dua sisi, galat h=1 di minggu tertahan lawan naif; gabungan = galat dibagi rata-rata kelompok, korelasi antarkelompok di minggu yang sama diabaikan.

---
Dibuat oleh `tools/backtest/report.py --seed 42 --weeks 156 --profil stdi --log-nyata` pada 2026-11-01 (tanggal akhir data).
