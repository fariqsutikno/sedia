# SEDIA Rencana 2b (AI dari data nyata) — Pemeriksaan penerimaan

Lingkup: cabang `r2b-ai-data-nyata`, basis `bc4ee14`, rencana `docs/superpowers/plans/2026-11-12-sedia-r2b-ai-data-nyata.md`. Belum di-push. Belum diberi tag.

Keadaan tes:

- Worker, suite penuh di `1cc5d8e`: 135 lulus, 3 dikecualikan (bertanda lambat), exit 0, 6,5 menit (dijalankan agen perbaikan). Lari penuh pengendali di `623b10b`: 133 lulus, 3 dikecualikan, exit 0. `ruff check` bersih.
- Web: 112 tes unit lulus, eslint dan tsc bersih. Tidak perlu migrasi baru setelah penggantian nama properti.
- Tiga tes bertanda lambat (AC-AI-4 multi-seed, dua muat demo panjang bawaan) terakhir lulus saat dijalankan terpisah lebih awal di cabang ini. Tidak dijalankan ulang di HEAD.

## Kriteria

| Kriteria | Bukti | Status |
|---|---|---|
| AC-2b-1 Cakupan impor (tanpa nama) | Putri: 9.548 baris terbaca (sama dengan baris pengeluaran obat di buku kerja), 96,8% terklasifikasi. Putra: 1.944 baris, 95,9% terklasifikasi, 4,0% di antaranya dikenali sebagai gerakan non-klinis, jadi 91,9% mendapat kode ICD-10, di bawah target 93% bila "terpetakan" dibaca ketat. Nama: 3.306 string berbeda dari kolom pasien kedua buku kerja dicari di semua berkas teks yang dilacak git. Kecocokan hanya string bukan-orang yang diketik di kolom itu (nama obat, "obat ed", "stok dapur") dan dua nama depan umum yang sudah ada di data contoh mockup. Tidak ada nama pasien di repo. Temuan di luar repo: catatan diagnosa teks bebas di log putra memuat nama petugas; pemuat demo tidak lagi memuat teks diagnosa mentah dan memetakan kategori pasien ke tiga nilai tetap (Q66) | Putri terpenuhi. Putra terpenuhi hanya bila "terpetakan" berarti "terklasifikasi" — keputusan pemilik produk |
| AC-2b-2 Model memenuhi galat jumlah 4 minggu | Di agregat mingguan yang dikomit, galat jumlah 4 minggu `glm` untuk total 27% lawan 45% untuk naif. Untuk kelompok kecil Gigi & mulut, pemilihan memakai rata-rata bergerak. `test_glm_riwayat_pendek_tanpa_fourier`, `test_kelompok_kecil_kalah_dari_ma` | Terpenuhi |
| AC-2b-3 AC-AI-2/3/4 tetap berlaku di profil `kampus` | Suite bawaan mencakup AC-AI-2 dan AC-AI-3. Tes AC-AI-4 multi-seed bertanda lambat dan terakhir lulus di `b30953b`. Perubahan model sesudahnya hanya memengaruhi riwayat di bawah 104 minggu, dan data `kampus` punya 156 | Terpenuhi pada `b30953b`, belum dijalankan ulang di HEAD |
| AC-2b-4 Klinik demo profil stdi; halaman Perkiraan menampilkan tahap "Perkiraan SEDIA" | Pemuat dicakup tes DB, termasuk panjang bawaan 156 minggu. Halaman TIDAK dibuka. DB dev yang ada masih berisi enam kelompok penyakit lama (migrasi hanya skema dan seed berhenti lebih awal untuk klinik yang sudah ada), jadi harus di-seed ulang lebih dulu, dan itu perlu persetujuan pemilik | Belum diverifikasi |
| AC-2b-5 Notebook jalan dari atas ke bawah di lingkungan bersih | `nbconvert --execute` exit 0 dalam 113 detik di lingkungan uv proyek pada `e45ab27`. Jalur Colab belum pernah dijalankan karena repositori tidak publik | Terpenuhi di lingkungan proyek. Jalur Colab belum diverifikasi |

## Hasil utama

Angka impor (dijalankan pengendali pada kedua log, commit `2ed5294`): klinik putri 9.548 baris pengeluaran menjadi 5.727 kunjungan, 2 baris dilewati; klinik putra 1.944 baris menjadi 910 kunjungan, 0 dilewati. Sebelum pembaca impor mengenali tanggal yang diketik sebagai teks, 110 baris putri dan 78 baris putra (188 baris) tidak terbaca.

Data klinik nyata, 47 minggu (2025-12-15 sampai 2026-11-02), dari `docs/backtest/backtest-report.md`:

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

Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan. Tabel ini dihitung dari data klinik nyata. Aturan model (musim tahunan dimatikan, batas ramalan, minimum riwayat) disetel pada 47 minggu yang sama, jadi angka ini bukan uji pada data yang belum pernah dilihat. Naif (pakai minggu lalu) hanya pembanding, bukan kandidat model; di beberapa kelompok ia lebih tepat daripada model terpilih.

Simulasi kebijakan pesan di data replika (26 minggu terakhir):

| Kebijakan | Hari kosong | Unit tak terlayani | Kedaluwarsa Rp | Rata-rata stok Rp | Pesanan |
|---|---|---|---|---|---|
| Metode lama | 2 | 17 | Rp 199.500 | Rp 5.766.390 | 196 |
| SEDIA (layanan 95%) | 20 | 193 | Rp 199.500 | Rp 3.856.878 | 104 |
| SEDIA (layanan 98%) | 10 | 100 | Rp 199.500 | Rp 3.916.392 | 108 |
| SEDIA (layanan 99%) | 8 | 90 | Rp 199.500 | Rp 3.988.552 | 105 |

Hari kosong dihitung per obat per hari. Model SEDIA untuk simulasi dipilih sekali per kelompok lewat uji ulang data sampai awal jendela simulasi; faktor dihitung ulang tiap tanggal pesan dari data sebelum tanggal itu. Layanan lebih tinggi = hari kosong lebih sedikit, nilai stok lebih besar. Akurasi di data replika bukan bukti kemampuan model; angka rupiah memakai harga buatan.

## Yang belum beres

- Q62: izin klinik sebelum agregat dipublikasikan. Ini menahan push ke remote publik.
- Q64: rentang 80% terlalu sempit di riwayat pendek.
- Q65: stok kosong akibat kebijakan di replika.
- Q66: teks diagnosa mentah.
- Q58: ketepatan kamus belum ditinjau.
- DB dev perlu di-seed ulang (butuh persetujuan pemilik).
- Jalur Colab belum dijalankan.
- Lama suite tes (6,5 menit).
- Re-review terbatas atas gelombang perbaikan terakhir masih harus dijalankan.
