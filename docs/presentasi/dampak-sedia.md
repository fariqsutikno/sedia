# Dampak SEDIA: tanpa dan dengan SEDIA

Bahan pendukung presentasi untuk juri. Setiap angka di bawah disertai berkas sumbernya di repositori.

## Apa yang diukur

SEDIA membantu klinik kampus STDI Imam Syafi'i, Jember, menentukan berapa obat yang perlu dipesan. Ia memperkirakan jumlah kunjungan per minggu untuk tiap kelompok penyakit dari catatan klinik sendiri dan kalender akademik, lalu perkiraan itu menaikkan atau menurunkan usulan pesanan; keputusan tetap di tangan petugas. Kami mengukur dua hal. Pertama, pada data nyata satu klinik (47 minggu, 15 Desember 2025 sampai 8 November 2026, 9.548 baris pengeluaran obat, 5.727 kunjungan): seberapa jauh perkiraan meleset dibanding cara sederhana. Kedua, pada data replika (tiga tahun data buatan yang disetel dari angka agregat klinik nyata, dengan harga buatan): apa yang terjadi pada stok bila pesanan mengikuti SEDIA dibanding cara lama, selama 26 minggu.

Ukuran ketepatan yang dipakai adalah WAPE: rata-rata meleset, dalam persen dari jumlah kasus. Makin kecil makin baik.

## Tanpa SEDIA dan dengan SEDIA

| Ukuran | Tanpa SEDIA | Dengan SEDIA | Mana lebih baik | Sumber |
|---|---|---|---|---|
| **Data nyata.** Diagnosa bisa dihitung per penyakit | Teks bebas: 166 ejaan di satu klinik, 473 di klinik lain; tidak bisa dihitung per penyakit | Kamus ±210 kunci mengelompokkan 96,8% baris di satu klinik dan 95,9% di klinik lain, tanpa LLM (cakupan, belum ketepatan) | SEDIA | `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (§5, §6); `docs/09-open-questions.md` (Q58) |
| **Data nyata.** Meleset perkiraan 1–4 minggu pada 8 minggu terakhir yang tidak dipakai memilih model (WAPE) | Cara naif (minggu lalu terulang): Batuk pilek 44%, Lambung 35%, Diare 61%, Kulit 82%, Nyeri & demam 30% | SEDIA memilih naif di 7 kelompok (angkanya sama); hanya Nyeri & demam memakai model kalender: 20% lawan 30%. Selisih itu belum terbukti nyata (Diebold–Mariano p = 0,91; gabungan p = 0,90) | Sama; SEDIA belum terbukti lebih tepat dari cara naif | `docs/backtest/backtest-report.md` (Data nyata); `docs/09-open-questions.md` (Q64) |
| **Replika.** Stok kosong (obat × hari) dan unit tak terlayani | Cara lama: 0 hari, 0 unit | Layanan 95%, 98%, 99% dan per kelas VEN: masing-masing 0 hari, 0 unit | Sama | `docs/backtest/backtest-report.md`; `docs/09-open-questions.md` (Q65, per kelas VEN) |
| **Replika.** Rata-rata nilai stok, jumlah pesanan, obat kedaluwarsa (harga buatan) | Rp 6.730.400; 186 pesanan; Rp 159.000 | Layanan 95%: Rp 4.681.629; 105 pesanan; Rp 159.000. Layanan 99%: Rp 4.838.554; 111 pesanan. Per kelas VEN: Rp 4.708.789; 107 pesanan | SEDIA untuk nilai stok dan jumlah pesanan; kedaluwarsa sama | `docs/backtest/backtest-report.md`; `docs/09-open-questions.md` (Q65) |
| **Replika.** Aturan pesan SEDIA yang sama, perkiraan dimatikan lawan dinyalakan | Semua faktor = 1 (layanan 95%): 3 hari kosong, 11 unit | Dengan perkiraan: 0 hari kosong, 0 unit | SEDIA | `docs/09-open-questions.md` (Q65, uji kontrol); `docs/backtest/backtest-report.md` |

"Cara lama" di simulasi adalah aturan yang kami tetapkan (tiap awal bulan pesan sebanyak pemakaian 30 hari terakhir), bukan kebiasaan klinik yang diukur.

## Tiga hal yang bisa diklaim

1. **"Catatan klinik yang tadinya tidak bisa dihitung sekarang bisa dihitung per penyakit."** Kamus ±210 kunci mengelompokkan 96,8% dan 95,9% baris di dua klinik tanpa LLM; di klinik kedua 91,9% mendapat kode ICD-10 dan sisanya dikenali sebagai pengeluaran stok non-klinis. Pembaca impor juga menyelamatkan 188 baris yang tanggalnya diketik sebagai teks dan semula akan hilang. Sumber: `docs/09-open-questions.md` (Q58), `docs/superpowers/laporan/r2b-acceptance.md` (angka impor), `docs/catatan-impor-data-lama.md`.

2. **"Kalender akademik menggeser kunjungan dengan pola yang bisa dihitung; tetapi pada klinik ini perkiraan titik belum terbukti lebih tepat dari cara naif."** Libur semester membuat kunjungan ×0,22, libur Ramadan ×0,04, tiga minggu awal kuliah ×1,22 (sekitar ×1,04 bila wabah diare dikeluarkan), UTS tidak berpengaruh (×1,01). Namun pada 8 minggu yang tidak dipakai memilih model, SEDIA tidak lebih tepat dari "minggu lalu terulang" di kelompok mana pun secara bermakna. Karena itu klaim ketepatan (dulu "meleset 27%") dicabut. Sumber: `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (§5), `docs/backtest/backtest-report.md` (bagian Data nyata), `docs/09-open-questions.md` (Q64).

3. **"Dengan aturan pesan yang sama, perkiraan SEDIA mengurangi stok kosong; dibanding cara lama, SEDIA menyimpan sekitar sepertiga lebih sedikit stok dengan hampir separuh jumlah pesanan."** Perkiraan menurunkan hari kosong dari 3 ke 0 dan unit tak terlayani dari 11 ke 0; nilai stok rata-rata Rp 4.681.629 lawan Rp 6.730.400, pesanan 105 lawan 186. Ini replika dengan harga buatan, dan cara lama pun tidak kehabisan stok di replika ini. Sumber: `docs/backtest/backtest-report.md`, `notebooks/sedia_perkiraan.ipynb` (bagian 10).

Yang juga bisa disebut: sistem tidak memaksakan model. Ia mulai dari cara paling sederhana dan hanya naik ke model lebih rumit bila terbukti lebih tepat (uji Diebold–Mariano satu sisi, p < 0,10, pada minggu pengembangan). Hasil di data nyata: naif untuk 7 kelompok, model kalender hanya untuk Nyeri & demam. Layar menandainya Dasar atau AI. Sumber: `docs/backtest/backtest-report.md`, `notebooks/sedia_perkiraan.ipynb` (bagian 10).

## Yang jujur harus disebut

- Data nyata baru 47 minggu dari satu klinik; 8 minggu terakhir dipakai sebagai uji tertahan, jadi tiap kelompok hanya 26 ramalan di sana.
- Aturan struktural model (musim tahunan dimatikan, batas ramalan, riwayat minimum) ditetapkan dari 47 minggu yang sama sebelum pemisahan, jadi uji tertahan melindungi pemilihan model dan rentang, bukan aturan itu.
- Ketepatan titik SEDIA belum terbukti lebih baik dari cara naif di kelompok mana pun.
- Ketepatan di replika hanya membuktikan rantai hitung berjalan, bukan bahwa modelnya bagus: replika dibangun dari pola yang juga dicari model.
- Harga dan tanggal kedaluwarsa di replika buatan; semua angka rupiah adalah ilustrasi.
- Cakupan rentang 80%: di 8 minggu tertahan 93% dari 208 ramalan (sedikit di atas target 70–90%, rentang agak lebar, sisi konservatif); di rolling 47 minggu 75,5%, dan Lambung (65%) serta Diare (67%) masih di bawah 70%.
- Aplikasi sendiri masih menampilkan "rata-rata pemakaian" untuk klinik ini sampai datanya genap 12 bulan.

## Perubahan terbaru: Sebelum → Sesudah → Kenapa

Isi slide per perubahan. Angka dari `docs/09-open-questions.md` (Q64, Q65, Q67) dan `docs/backtest/backtest-report.md`.

### 1. Rentang perkiraan dikalibrasi ulang
- **Sebelum:** untuk riwayat pendek rentang 80% memakai ±15% dan model kalender hanya memuat 26–31% hasil sebenarnya di 47 minggu nyata (target 70–90%).
- **Sesudah:** rentang dari galat nyata tiap kelompok dengan koreksi konformal; bila galat belum cukup dipakai ±50%. Cakupan rolling 47 minggu kini 75,5% untuk semua kelompok.
- **Kenapa:** rentang ini menentukan stok pengaman. Rentang terlalu sempit membuat obat kehabisan sebelum pesanan datang.

### 2. Rentang per kelompok
- **Sebelum:** satu aturan lebar untuk semua kelompok.
- **Sesudah:** tiap kelompok memakai galat relatif miliknya, dan batas bawah-atas tidak pernah lebih sempit dari sebaran Poisson (hitungan kunjungan tidak mungkin kurang tersebar dari itu). Cakupan semua kelompok 72,4% → 73,4%; Kulit 62% → 71%.
- **Kenapa:** kelompok kecil dan besar menyebar berbeda; satu angka salah untuk keduanya.

### 3. Tingkat layanan per kelas VEN
- **Sebelum:** satu tingkat layanan (95%) untuk semua obat.
- **Sesudah:** obat vital 99%, esensial 98%, non-esensial 95%. Di replika: 0 hari kosong, 0 unit tak terlayani, rata-rata stok Rp 4.708.789 (cara lama Rp 6.730.400), 107 pesanan (cara lama 186). Layanan seragam 95% sudah 0 hari kosong dan Rp 4.681.629, jadi tambahan biaya perlindungan obat vital sekitar 0,6% nilai stok.
- **Kenapa:** kehabisan obat vital lebih berbahaya daripada kehabisan obat biasa. Kelas VEN pada replika masih [ASUMSI] yang perlu ditinjau apoteker.

### 4. Kalibrasi replika (Q67)
- **Sebelum:** bila lonjakan satu kelompok menutup seluruh peristiwa pendek, pengali peristiwa se-klinik ikut tertarik naik (uji coba pemeriksa: ujian 0,86 menjadi lebih dari 2).
- **Sesudah:** satu regresi Poisson gabungan dengan intersep per kelompok, yang membuang baris kelompok yang sedang melonjak. Di log nyata pengali hanya bergeser sedikit (ujian 0,962 → 0,965; Ramadan 0,668 → 0,676).
- **Kenapa:** replika harus jujur terhadap klinik nyata. Ini hanya memperbaiki replika demo, bukan model perkiraan.

### 5. Validasi yang ketat
- **Sebelum:** model dipilih dan dinilai pada minggu yang sama; ketepatan terlihat bagus ("meleset 27%").
- **Sesudah:** 8 minggu terakhir ditahan dan dinilai sekali; ada uji kebocoran data; selisih galat diuji dengan Diebold–Mariano; rentang dinilai dengan skor interval. Hasil: SEDIA tidak lebih tepat dari naif secara bermakna (p gabungan 0,90).
- **Kenapa:** angka yang bagus pada data yang dipakai menyetel adalah angka yang menipu. Lebih baik klaim kecil yang benar.

### 6. Model paling sederhana menang, dan Mode Dasar atau AI
- **Sebelum:** model dengan galat terkecil menang, disaring cakupan rentang; pilihan ISPA bisa berbalik hanya karena satu minggu pindah sisi batas.
- **Sesudah:** naik dari naif → musim lalu → rata-rata → Holt-Winters → model kalender → LightGBM hanya bila terbukti lebih tepat (DM satu sisi p < 0,10). Hasil: naif di 7 kelompok, model kalender di Nyeri & demam. Layar menampilkan lencana Dasar atau ✦ AI dengan alasan.
- **Kenapa:** SEDIA tahu kapan datanya belum cukup; AI aktif otomatis saat terbukti lebih tepat. Dengan 47 minggu, jujur memakai cara dasar lebih baik daripada berpura-pura memakai AI.

### 7. Faktor hujan belum dipakai
- **Sebelum:** musim hujan masuk model sebagai faktor.
- **Sesudah:** dimatikan. 47 minggu tidak cukup memisahkan pengaruh cuaca dari kebetulan (`docs/riset-cuaca-musim.md`); ia aktif lagi bila ada dua tahun data.
- **Kenapa:** faktor yang tidak bisa dibuktikan hanya menambah angka palsu.

### 8. Batas yang harus disebut
- 47 minggu dari satu klinik; uji tertahan hanya 8 minggu, jadi cakupan per kelompok goyah (sekitar ±15 poin).
- Cakupan tertahan 93% sedikit di atas target: rentang agak lebar. Itu sisi konservatif (stok pengaman sedikit lebih tebal), dan tidak dipersempit memakai minggu tertahan karena akan membocorkan data.
- Titik perkiraan belum terbukti lebih tepat dari cara naif; klaim yang aman hanyalah rentang yang jujur, pilihan model yang tidak memaksa, dan simulasi stok di replika.
