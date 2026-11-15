# Dampak SEDIA: tanpa dan dengan SEDIA

Bahan pendukung presentasi untuk juri. Setiap angka di bawah disertai berkas sumbernya di repositori.

## Apa yang diukur

SEDIA membantu klinik kampus STDI Imam Syafi'i, Jember, menentukan berapa obat yang perlu dipesan. Ia memperkirakan jumlah kunjungan per minggu untuk tiap kelompok penyakit dari catatan klinik sendiri dan kalender akademik, lalu perkiraan itu menaikkan atau menurunkan usulan pesanan; keputusan tetap di tangan petugas. Kami mengukur dua hal. Pertama, pada data nyata satu klinik (47 minggu, 15 Desember 2025 sampai 8 November 2026, 9.548 baris pengeluaran obat, 5.727 kunjungan): seberapa jauh perkiraan meleset dibanding cara sederhana. Kedua, pada data replika (tiga tahun data buatan yang disetel dari angka agregat klinik nyata, dengan harga buatan): apa yang terjadi pada stok bila pesanan mengikuti SEDIA dibanding cara lama, selama 26 minggu.

Ukuran ketepatan yang dipakai adalah WAPE: rata-rata meleset, dalam persen dari jumlah kasus. Makin kecil makin baik.

## Tanpa SEDIA dan dengan SEDIA

| Ukuran | Tanpa SEDIA | Dengan SEDIA | Mana lebih baik | Sumber |
|---|---|---|---|---|
| **Data nyata.** Diagnosa bisa dihitung per penyakit | Teks bebas: 166 ejaan di satu klinik, 473 di klinik lain; tidak bisa dihitung per penyakit | Kamus ±210 kunci mengelompokkan 96,8% baris di satu klinik dan 95,9% di klinik lain, tanpa LLM (cakupan, belum ketepatan) | SEDIA | `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (§5, §6); `docs/09-open-questions.md` (Q58) |
| **Data nyata.** Meleset perkiraan total kunjungan 4 minggu ke depan (21 titik uji) | "Pakai minggu lalu" 45%; rata-rata 4 minggu 54% | Model kalender SEDIA 27% | SEDIA | `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (§5.3) |
| **Replika.** Stok kosong (obat × hari) dan unit tak terlayani | Cara lama: 0 hari, 0 unit | Layanan 95%, 98%, 99% dan per kelas VEN: masing-masing 0 hari, 0 unit | Sama | `docs/backtest/backtest-report.md`; `docs/09-open-questions.md` (Q65, per kelas VEN) |
| **Replika.** Rata-rata nilai stok, jumlah pesanan, obat kedaluwarsa (harga buatan) | Rp 6.730.400; 186 pesanan; Rp 159.000 | Layanan 95%: Rp 4.681.629; 105 pesanan; Rp 159.000. Layanan 99%: Rp 4.838.554; 111 pesanan. Per kelas VEN: Rp 4.708.789; 107 pesanan | SEDIA untuk nilai stok dan jumlah pesanan; kedaluwarsa sama | `docs/backtest/backtest-report.md`; `docs/09-open-questions.md` (Q65) |
| **Replika.** Aturan pesan SEDIA yang sama, perkiraan dimatikan lawan dinyalakan | Semua faktor = 1 (layanan 95%): 3 hari kosong, 11 unit | Dengan perkiraan: 0 hari kosong, 0 unit | SEDIA | `docs/09-open-questions.md` (Q65, uji kontrol); `docs/backtest/backtest-report.md` |

"Cara lama" di simulasi adalah aturan yang kami tetapkan (tiap awal bulan pesan sebanyak pemakaian 30 hari terakhir), bukan kebiasaan klinik yang diukur.

## Tiga hal yang bisa diklaim

1. **"Catatan klinik yang tadinya tidak bisa dihitung sekarang bisa dihitung per penyakit."** Kamus ±210 kunci mengelompokkan 96,8% dan 95,9% baris di dua klinik tanpa LLM; di klinik kedua 91,9% mendapat kode ICD-10 dan sisanya dikenali sebagai pengeluaran stok non-klinis. Pembaca impor juga menyelamatkan 188 baris yang tanggalnya diketik sebagai teks dan semula akan hilang. Sumber: `docs/09-open-questions.md` (Q58), `docs/superpowers/laporan/r2b-acceptance.md` (angka impor), `docs/catatan-impor-data-lama.md`.

2. **"Kalender akademik menjelaskan sebagian besar naik-turun kunjungan, dan perkiraan yang memakainya meleset 27%, dibanding 45% dan 54% untuk dua cara sederhana."** Libur semester membuat kunjungan ×0,22, libur Ramadan ×0,04, tiga minggu awal kuliah ×1,22 (sekitar ×1,04 bila wabah diare dikeluarkan), UTS tidak berpengaruh (×1,01). Per kelompok, perkiraan 4 minggu meleset: ISPA 66% (lawan 74% dan 66%; model terpilih kini rata-rata, sebelumnya kalender 39%), Nyeri & demam 27% (44% dan 54%), Lambung 42% (47% dan 59%), Kulit 56% (68% dan 66%). Sumber: `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (§5), `docs/backtest/backtest-report.md` (bagian Data nyata).

3. **"Dengan aturan pesan yang sama, perkiraan SEDIA mengurangi stok kosong; dibanding cara lama, SEDIA menyimpan sekitar sepertiga lebih sedikit stok dengan hampir separuh jumlah pesanan."** Perkiraan menurunkan hari kosong dari 3 ke 0 dan unit tak terlayani dari 11 ke 0; nilai stok rata-rata Rp 4.681.629 lawan Rp 6.730.400, pesanan 105 lawan 186. Ini replika dengan harga buatan, dan cara lama pun tidak kehabisan stok di replika ini. Sumber: `docs/backtest/backtest-report.md`, `notebooks/sedia_perkiraan.ipynb` (bagian 10).

Yang juga bisa disebut: sistem tidak memaksakan model. Tiap minggu ia menguji lima metode dan hanya memakai yang lebih rumit bila mengalahkan cara sederhana minimal 10%. Untuk Diare, Anemia & haid, Luka & cedera, serta Gigi & mulut ia memilih rata-rata biasa karena model kalender tidak lebih baik. Di replika tiga tahun kelima metode bersaing dan kelompok berbeda mendapat pemenang berbeda. Sumber: `docs/backtest/backtest-report.md`, `notebooks/sedia_perkiraan.ipynb` (bagian 5).

## Yang jujur harus disebut

- Data nyata baru 47 minggu dari satu klinik.
- Aturan model disetel pada 47 minggu yang sama, jadi angka 27% bukan uji pada data yang belum pernah dilihat.
- Ketepatan di replika hanya membuktikan rantai hitung berjalan, bukan bahwa modelnya bagus: replika dibangun dari pola yang juga dicari model.
- Harga dan tanggal kedaluwarsa di replika buatan; semua angka rupiah adalah ilustrasi.
- Rentang 80% terlalu sempit pada riwayat pendek: untuk model kalender ia memuat hasil sebenarnya pada 59–82% kasus per kelompok setelah perbaikan 15 Nov (sebelumnya sekitar seperempat sampai sepertiga; target 70–90%); Diare, Kulit, dan Gigi & mulut masih di bawah 70%.
- Aplikasi sendiri masih menampilkan "rata-rata pemakaian" untuk klinik ini sampai datanya genap 12 bulan.
- Pemetaan diagnosa baru diukur cakupannya; belum ada tenaga kesehatan yang memeriksa ketepatannya.
- Data cuaca belum dipakai (riset sedang berjalan).
- "Cara lama" di simulasi adalah aturan yang kami tetapkan, bukan praktik klinik yang diukur.

## Pertanyaan juri yang mungkin muncul

**"Di simulasi Anda sendiri, apakah SEDIA lebih sering kehabisan stok daripada cara lama?"**
Tidak: di replika (setelah dikalibrasi ulang 15 Nov) SEDIA 0 hari kosong dan 0 unit tak terlayani di layanan 95%, 98%, 99% maupun per kelas VEN, sama dengan cara lama; nilai stok Rp 4.681.629 (95%) sampai Rp 4.838.554 (99%) lawan Rp 6.730.400 (28–30% lebih kecil), pesanan 105–111 lawan 186. Versi awal aturan pesan masih kalah (20 hari kosong) karena dua hal yang sudah diperbaiki 15 Nov: pemakaian harian dari rata-rata 90 hari tertinggal saat pemakaian naik (kini diambil yang lebih besar dari rata-rata 90 dan 28 hari), dan titik pesan tidak menghitung jeda cek stok harian (kini lama tunggu + 1 hari).

**"Kenapa hanya 47 minggu?"**
Itu seluruh log pengeluaran obat dari klinik ini yang kami terima, dan kami tidak mencampur data buatan ke angka nyata. Karena itu aplikasi sendiri baru memakai model setelah 12 bulan data, dan sampai saat itu ia jujur menampilkan rata-rata pemakaian.

**"Apakah meleset 27% itu bagus?"**
Itu lebih baik daripada dua cara sederhana pada minggu-minggu yang sama (45% dan 54%), tetapi aturan model disetel pada minggu-minggu itu juga, jadi ini belum uji pada data baru. Kami juga memasang batas: perkiraan tidak boleh melebihi 3 kali minggu tersibuk yang pernah tercatat, karena versi awal model meleset ratusan persen di riwayat sependek ini, dan uji pada data nyata menangkapnya sebelum dipakai klinik.

**"Bagaimana dengan cuaca?"**
Belum dipakai; satu tahun data tidak cukup untuk memisahkan musim hujan dari jadwal libur yang jatuh pada bulan yang sama. Risetnya sedang berjalan, dan sementara itu kalender akademik sudah menjelaskan sebagian besar naik-turun kunjungan (libur semester ×0,22, libur Ramadan ×0,04).

**"Apakah ini bisa dipakai institusi lain?"**
Kamus diagnosa sudah dicoba pada log klinik kedua dengan cara menulis yang sangat berbeda (473 ejaan, berupa kalimat keluhan) dan mengelompokkan 95,9% barisnya. Tetapi perkiraan baru diuji di satu klinik, dan pembaca impor baru mengenal satu tata letak Excel, jadi klaim untuk institusi lain belum bisa kami buat.

## Cara memeriksa sendiri

- Notebook, semua angka dihitung ulang dengan kode aplikasi: `notebooks/sedia_perkiraan.ipynb` (cara menjalankan di `notebooks/README.md`). Simulasi di notebook hanya memakai dua kelompok, jadi angkanya berbeda dari laporan; laporan menjalankan semua kelompok.
- Laporan uji ulang lengkap, data replika dan data nyata: `docs/backtest/backtest-report.md`.
