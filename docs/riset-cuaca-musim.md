# Riset: cuaca dan musim dalam ramalan kunjungan SEDIA

Tanggal: 13 November 2026. Status: catatan riset, belum keputusan desain.

## Ringkasan

- Literatur mendukung bahwa hujan dan kelembapan ikut menggerakkan ISPA/influenza, diare, dan DBD di Indonesia. Jeda yang dilaporkan 1 minggu sampai 2 bulan. Buktinya sebagian besar studi ekologis satu kota, jadi sedang, bukan kuat.
- Untuk maag (gastritis) dan nyeri tidak ada bukti musiman yang layak. Untuk kudis (skabies) di pesantren, faktor utamanya kepadatan kamar dan kebersihan, bukan musim.
- Di data kita (47 minggu, satu klinik), cuaca **tidak terbukti** menambah ketepatan. Dari 80 uji korelasi, tidak satu pun bermakna. Dari 20 varian model dengan cuaca, hanya ISPA yang membaik, dan hasil itu sama besar dengan yang diharapkan dari kebetulan.
- Kalimat yang jujur untuk juri hari ini: *SEDIA sudah memperhitungkan kalender akademik, dan siap menguji cuaca begitu datanya cukup. Fitur cuaca hanya dipakai bila uji ulang membuktikan ia lebih tepat.*

## 1. Apa kata literatur

| Keluhan | Variabel | Jeda | Kekuatan bukti | Sumber |
|---|---|---|---|---|
| Diare | kelembapan, curah hujan, hari hujan | 1 minggu (Denpasar), 0–3 bulan (Yogyakarta), 0 bulan (Surabaya) | sedang; studi ekologis satu kota, Tana Toraja tidak menemukan hubungan kelembapan | [1], [2], [3] |
| ISPA / influenza | musim hujan, kelembapan tinggi | puncak Des–Jan di Jawa | sedang; mekanisme belum jelas (kelembapan atau orang berkumpul di dalam ruangan) | [4], [5], [6] |
| DBD | curah hujan | 7 hari (Cilacap), 1–3 bulan (studi lain) | sedang–kuat; jeda beda antarwilayah | [7], [8] |
| Kudis, jamur kulit | kelembapan kamar, kepadatan hunian | tidak ada data musiman | lemah untuk musim; studi potong lintang kecil | [9], [10] |
| Maag / dispepsia | tidak ada | — | tidak ada studi tropis; studi lama dari negara empat musim | [11] |

Catatan penting:
- Satu studi Surabaya memakai data bulanan, bukan mingguan. Jeda bulanan tidak bisa langsung dipakai untuk ramalan 1–4 minggu.
- Studi influenza global menyebut pola "lembap-hujan" di tropis, tetapi penulisnya sendiri ragu kelembapan saja cukup menjelaskan [5]. Bagi klinik asrama, faktor "orang berkumpul di dalam" sudah ada sepanjang semester.
- Klinik ini kecil (puluhan pasien per minggu). Efek cuaca yang dilaporkan di tingkat kota bisa hilang dalam derau angka sekecil itu.

## 2. Sumber data cuaca untuk Jember (−8,17; 113,70)

Semua diperiksa di laman penyedia sendiri pada 13 Nov 2026.

| Sumber | Variabel | Riwayat | Horizon ramalan | Lisensi / syarat | Kunci API | Jeda data |
|---|---|---|---|---|---|---|
| Open-Meteo Historical | hujan, suhu, RH, dll. (ERA5) | sejak 1940 | — | CC BY 4.0; API gratis **hanya nonkomersial**; 10.000 panggilan/hari | tidak, kecuali komersial | ERA5: 5 hari |
| Open-Meteo Forecast | sama | 92 hari ke belakang | sampai 16 hari | sama | sama | per jam–12 jam |
| NASA POWER | hujan, suhu, RH (MERRA-2) | tidak tertera di laman yang terbaca | — | lisensi tidak tertera di laman yang terbaca | tidak disebut | 2–3 hari |
| ERA5 (Copernicus CDS) | lengkap, grid 0,25° | sejak 1940 | — | CC BY; perlu akun CDS | perlu akun | ±5 hari |
| BMKG prakiraan cuaca | suhu, RH, deskripsi cuaca (tanpa curah hujan mm) | — | 3 hari, 3-jaman | wajib atribusi "Sumber: BMKG"; integrasi ke aplikasi pihak ketiga dan penggunaan komersial perlu izin tertulis | tidak; 60 permintaan/menit | 2× sehari |
| BMKG prakiraan musim / ENSO | awal dan sifat musim per Zona Musim | — | musiman | sama | — | bulanan |

Hal yang perlu diputuskan:
- **Lisensi Open-Meteo.** Jika SEDIA dijual atau dipakai komersial, API gratis tidak boleh dipakai; perlu langganan atau unduh ERA5 sendiri dari CDS (CC BY).
- **BMKG** adalah sumber resmi, tetapi integrasi ke aplikasi butuh izin tertulis, dan ramalannya hanya 3 hari. Untuk ramalan 4 minggu, ramalan 3 hari hampir tidak berguna.
- **Prakiraan musim BMKG** relevan untuk tahun ini: BMKG Juanda menyebut 68 dari 74 Zona Musim di Jawa Timur baru masuk musim hujan pada Desember 2026, dengan El Niño kuat [12], [13]. Data kita mengonfirmasi kemarau panjang: Juli–September 2026 rata-rata 3,7 mm/minggu, Oktober–November 25,5 mm/minggu, jauh di bawah klimatologi Des–Feb 67,8 mm/minggu (Lampiran A).

**Luring (offline):** semua sumber di atas butuh internet. Cadangannya: simpan **klimatologi per pekan-tahun** (52 baris × 4 variabel, dihitung dari ERA5 2000–2024) di dalam paket worker. Saat luring, minggu yang cuacanya belum diunduh memakai nilai klimatologi. Ini persis cara skrip uji kita memperlakukan minggu depan, jadi hasil uji berlaku juga untuk mode luring.

## 3. Uji pada data kita

### Cara

- Cuaca harian Open-Meteo Historical (ERA5), titik −8,17; 113,70, 1 Jan 2000 – 8 Nov 2026. Yang dikirim hanya koordinat dan tanggal.
- Diagregasi ke minggu Senin–Minggu: jumlah hujan (dipakai sebagai log(1+mm)), hari hujan (≥ 1 mm), suhu rata-rata, RH rata-rata. Jeda 0–3 minggu.
- Data klinik: `worker/tests/data/putri_mingguan.csv` dan `kalender_stdi(2025, 2027)`. Kelompok ispa, nyeri, lambung, diare, dan total.
- **(a) Residu.** GLM kalender dipasang persis seperti worker (`model._fit_glm`). Residu Pearson dikorelasikan (Spearman) dengan cuaca.
- **(b) Uji ulang.** Fitur cuaca ditambahkan ke GLM, satu atau dua sekaligus. Asal (origin) diambil dari `backtest.indeks_origin`. Untuk minggu yang sudah lewat saat origin dipakai cuaca nyata; untuk minggu ke depan dipakai klimatologi 2000–2024. Tidak pernah cuaca yang belum diketahui.
- Lima varian ditetapkan **sebelum** melihat hasil, dipilih dari literatur: hujan jeda 1, RH jeda 1, suhu jeda 1, hujan+RH jeda 2. Tidak ada penyetelan sesudahnya.
- Ketidakpastian: interval bootstrap 95% (blok 4 minggu, 2.000 ulangan) atas selisih galat 4-minggu terhadap GLM kalender.

### Batas data

- 46 minggu yang bisa dipakai untuk korelasi; 18 origin yang dinilai untuk galat 4-minggu.
- Satu musim hujan saja. Musim hujan bertumpuk dengan libur Januari dan libur Ramadan, yang menurunkan kunjungan ke 0,22× dan 0,04×.
- Dua wabah (ISPA pertengahan Februari 2026; diare Sep–Okt 2026, ±5 → 106 kasus/minggu). Satu wabah bisa membuat fitur apa pun tampak membantu atau merugikan.

### (a) Korelasi residu dengan cuaca

80 perbandingan (5 kelompok × 4 variabel × 4 jeda), masing-masing 46 minggu.

| Ukuran | Nilai |
|---|---|
| p < 0,05 (mentah) | 0 |
| Diharapkan dari kebetulan saja | 4,0 |
| q (Benjamini–Hochberg) < 0,10 | 0 |

Korelasi terbesar:

| Kelompok | Variabel | Jeda | ρ | IK 95% | p |
|---|---|---|---|---|---|
| ispa | suhu | 2 | −0,27 | −0,52 s.d. 0,03 | 0,08 |
| lambung | hari hujan | 3 | 0,27 | −0,03 s.d. 0,52 | 0,08 |
| total | suhu | 3 | 0,22 | −0,08 s.d. 0,48 | 0,14 |
| ispa | hari hujan | 1 | −0,22 | −0,48 s.d. 0,08 | 0,14 |
| diare | hujan | 0 | 0,17 | −0,12 s.d. 0,44 | 0,25 |

Semua interval memuat nol. Arah ISPA bahkan berlawanan dengan literatur (lebih banyak hujan, residu lebih rendah). Kesimpulan: setelah kalender, tidak ada sisa pola yang terkait cuaca yang bisa dibedakan dari derau.

### (b) Uji ulang: galat jumlah 4 minggu (e4) dan WAPE mingguan

Perbaikan = 1 − e4 varian / e4 GLM kalender. Selisih IK = interval 95% selisih e4 (varian − kalender); negatif berarti lebih baik.

| Kelompok | Model | e4 | WAPE | Perbaikan | Selisih IK 95% |
|---|---|---|---|---|---|
| ispa | ma (naif) | 0,656 | 0,723 | | |
| ispa | glm kalender | 0,391 | 0,542 | | |
| ispa | + hujan j1 | 0,293 | 0,418 | +25% | −0,27 s.d. +0,04 |
| ispa | + RH j1 | 0,304 | 0,424 | +22% | −0,31 s.d. +0,08 |
| ispa | + suhu j1 | 0,420 | 0,631 | −7% | −0,08 s.d. +0,14 |
| ispa | + hujan j2 + RH j2 | 0,221 | 0,407 | +44% | −0,29 s.d. −0,08 |
| nyeri | ma (naif) | 0,541 | 0,556 | | |
| nyeri | glm kalender | 0,266 | 0,335 | | |
| nyeri | + hujan j1 | 0,282 | 0,361 | −6% | −0,11 s.d. +0,12 |
| nyeri | + RH j1 | 0,289 | 0,377 | −9% | −0,07 s.d. +0,11 |
| nyeri | + suhu j1 | 0,332 | 0,387 | −25% | 0,00 s.d. +0,18 |
| nyeri | + hujan j2 + RH j2 | 0,257 | 0,322 | +4% | −0,10 s.d. +0,07 |
| lambung | ma (naif) | 0,592 | 0,611 | | |
| lambung | glm kalender | 0,418 | 0,456 | | |
| lambung | + hujan j1 | 0,475 | 0,509 | −14% | +0,02 s.d. +0,08 |
| lambung | + RH j1 | 0,520 | 0,552 | −24% | +0,01 s.d. +0,14 |
| lambung | + suhu j1 | 0,437 | 0,474 | −5% | +0,01 s.d. +0,03 |
| lambung | + hujan j2 + RH j2 | 0,458 | 0,503 | −9% | −0,01 s.d. +0,10 |
| diare | ma (naif) | 0,565 | 0,690 | | |
| diare | glm kalender | 0,524 | 0,614 | | |
| diare | + hujan j1 | 0,545 | 0,630 | −4% | +0,01 s.d. +0,03 |
| diare | + RH j1 | 0,599 | 0,662 | −14% | +0,01 s.d. +0,10 |
| diare | + suhu j1 | 0,581 | 0,647 | −11% | +0,03 s.d. +0,08 |
| diare | + hujan j2 + RH j2 | 0,545 | 0,642 | −4% | −0,02 s.d. +0,06 |
| total | ma (naif) | 0,535 | 0,559 | | |
| total | glm kalender | 0,273 | 0,341 | | |
| total | + hujan j1 | 0,291 | 0,359 | −7% | −0,09 s.d. +0,11 |
| total | + RH j1 | 0,297 | 0,368 | −9% | −0,06 s.d. +0,10 |
| total | + suhu j1 | 0,358 | 0,410 | −31% | 0,00 s.d. +0,23 |
| total | + hujan j2 + RH j2 | 0,252 | 0,321 | +8% | −0,11 s.d. +0,06 |

Cara membacanya:
- 20 varian cuaca diuji. 3 lolos aturan ≥ 10% (semuanya ISPA). Hanya 1 yang intervalnya seluruhnya di bawah nol: ISPA dengan hujan+RH jeda 2.
- Dengan 20 uji, satu hasil "bermakna" kira-kira yang diharapkan dari kebetulan. Ditambah lagi, korelasi residu ISPA (bagian a) tidak menunjukkan pola, dan arah hujannya negatif.
- Penjelasan yang lebih mungkin: lonjakan ISPA pertengahan Februari jatuh di puncak musim hujan, dan 18 origin terlalu sedikit untuk memisahkan "cuaca" dari "satu wabah".
- Diare justru **memburuk** dengan cuaca, padahal literatur paling kuat untuk diare. Wabah Sep–Okt 2026 terjadi di akhir kemarau El Niño; tidak ada pola hujan yang bisa menjelaskannya.
- Untuk lambung, keempat varian memburuk, tiga dengan interval seluruhnya di atas nol. Ini sesuai literatur: tidak ada alasan maag ikut cuaca.
- Catatan teknis: baris "ma (naif)" di sini adalah rata bergerak dengan jendela terbaik menurut WAPE mingguan pada 18 origin yang sama (total 53,5%). Angka naif 45% di laporan model berasal dari cara hitung lain dan tidak dibandingkan langsung di sini. Kesimpulan cuaca tidak bergantung pada baris ini, karena pembandingnya GLM kalender.
- Catatan teknis: GLM kalender di skrip ini sama dengan `backtest.uji_ulang` untuk e4 (cek di Lampiran A). WAPE mingguan sedikit berbeda (mis. ISPA 0,542 lawan 0,523) karena skrip hanya menilai origin yang keempat minggunya lengkap.

**Kesimpulan uji:** dengan 47 minggu, cuaca tidak bisa dibedakan dari derau. Tidak ada dasar untuk mengaktifkannya sekarang. Ini bukan bukti bahwa cuaca tidak berpengaruh; datanya terlalu pendek untuk menjawab.

## 4. Rekomendasi

### Yang boleh dan tidak boleh dikatakan ke juri

Boleh:
- "Literatur Indonesia menunjukkan ISPA, diare, dan DBD dipengaruhi hujan dan kelembapan dengan jeda 1 minggu sampai 2 bulan." (sitasi [1]–[8])
- "SEDIA sudah menguji cuaca nyata (ERA5) pada data klinik ini. Dengan satu tahun data, cuaca belum terbukti menambah ketepatan, jadi belum kami aktifkan. Kami tidak memasukkan fitur yang tidak lolos uji."
- "Yang paling menentukan di klinik asrama ini adalah kalender akademik: libur menurunkan kunjungan sampai 0,22×, Ramadan 0,04×."
- "Sistem disiapkan agar fitur cuaca diuji ulang otomatis setiap minggu begitu data cukup."

Tidak boleh:
- "SEDIA meramal berdasarkan cuaca" atau "AI kami membaca musim hujan" (saat ini tidak benar).
- Angka "+44% lebih tepat untuk ISPA" (hasil itu tidak bisa dibedakan dari kebetulan).
- "Cuaca tidak berpengaruh" (data kita tidak bisa membuktikan itu juga).

### Usulan untuk penulis model

1. **Kandidat fitur (tetap, tidak dicari-cari):** `hujan_l1`, `rh_l1`, `hujan_l2`, `rh_l2` (hujan sebagai log(1+mm/minggu), RH rata-rata, keduanya dikurangi rata klimatologi). Suhu tidak dibawa: variasinya kecil di Jember (25,9–27,2 °C rata kuartalan) dan di uji kita selalu memburuk. Jangan uji jeda > 3 minggu sebelum data ≥ 3 tahun.
2. **Keputusan:** satu kandidat model baru, `glm_cuaca` = GLM kalender + set fitur di atas. Ia masuk ke `backtest.pilih` seperti model lain. Aturan sama: dipakai hanya bila menang ≥ 10% atas baseline **dan** atas `glm` kalender. Tambahkan syarat bahwa ia menang pada dua tahun uji terpisah, supaya satu wabah tidak menentukan.
3. **Gerbang riwayat:** sama dengan `MIN_MINGGU_MUSIM_TAHUNAN` = 104 minggu (dua musim hujan). Di bawah itu `glm_cuaca` tidak layak. Dua musim adalah minimum agar cuaca bisa dipisahkan dari libur yang selalu jatuh di bulan yang sama; tiga tahun lebih aman.
4. **Sumber online:** Open-Meteo Historical (ERA5) untuk minggu yang sudah lewat, cukup satu panggilan per minggu per klinik, hanya koordinat dan tanggal. Tidak perlu ramalan cuaca: jeda 1–2 minggu berarti minggu h=1–2 sudah punya cuaca nyata (dengan jeda ERA5 5 hari, jeda 1 kadang belum tersedia; pakai klimatologi bila kosong). Bila produk komersial, ganti ke ERA5 langsung dari CDS (CC BY) atau beli lisensi Open-Meteo.
5. **Cadangan luring:** file `klimatologi_cuaca.csv` (52 pekan × 4 kolom) disimpan bersama worker. Minggu tanpa cuaca nyata memakai klimatologi. Cache cuaca nyata disimpan di database lokal agar sekali unduh cukup.
6. **Biaya:** satu modul batas `cuaca.py` (±60 baris: unduh, agregasi mingguan, cache, cadangan klimatologi) memakai `urllib` dari stdlib; tidak ada dependensi baru. ±10 baris di `fitur.bangun` dan `model`, satu file CSV, satu kolom/tabel cache. Tes: agregasi Senin–Minggu dan jatuh ke klimatologi saat luring.
7. **Deteksi wabah, bukan ramalan:** cuaca lebih berguna sebagai **konteks peringatan** daripada sebagai fitur ramalan. Contoh: bila diare melewati ambang dan 1–2 minggu sebelumnya hujan jauh di atas klimatologi, tampilkan "hujan lebat 2 minggu lalu; periksa air minum dan kebersihan dapur". Ini tidak mengubah angka pesanan, mudah dijelaskan ke juri, dan tidak butuh dua tahun data. Juga berguna untuk DBD jika kelompok itu nanti ditambahkan.

### Data yang paling cepat menjawab

| Data | Kenapa | Status |
|---|---|---|
| Register lama klinik putri (2023–2025) | menambah 2 musim hujan; paling murah | tanyakan ke klinik; jangan dibaca di repo karena memuat nama pasien |
| Klinik putra STDI | musim sama, kalender sama: membedakan cuaca dari derau | belum ada |
| SKDR mingguan Dinkes Jember (ISPA, diare akut, ILI) | ratusan kasus/minggu; deret bertahun | **tidak ditemukan** publikasi mingguan Dinkes Jember; kabupaten lain (Belitung) menerbitkan buletin SKDR mingguan [14]; Kemenkes menerbitkan laporan mingguan nasional [15]. Bisa diminta ke Dinkes Jember. |

## Lampiran A: skrip dan keluaran

Skrip: `/tmp/claude-1000/-home-fariqsutikno-Projects-PLAYIT-code/b51bf600-9149-4a18-a538-c95daea20606/scratchpad/uji_cuaca.py` (di luar repo). Salinan skrip dan keluaran lengkapnya (`keluaran.txt`) ada di `/home/fariqsutikno/.config/Claude/side-session-notes/local_88ec1c4c-8bbf-4583-bf13-2d284edf0f56/`.
Data cuaca: Open-Meteo Archive API, `latitude=-8.17&longitude=113.70&start_date=2000-01-01&end_date=2026-11-08&daily=precipitation_sum,temperature_2m_mean,relative_humidity_2m_mean&timezone=Asia/Jakarta`.
Perintah: `cd worker && uv run python uji_cuaca.py cuaca_harian.json`. Hasil deterministik (bootstrap seed 7); dijalankan dua kali dengan angka identik.

Keluaran kunci:

```
== Cuaca mingguan Jember per kuartal (rata mingguan), Des 2024 - Nov 2026 ==
            hari_hujan  suhu    rh  hujan_mm
2024-10-01         6.6  26.1  88.4     101.0   (hanya Desember)
2025-01-01         5.2  26.3  84.6      56.4
2025-04-01         3.3  26.6  80.2      23.2
2025-07-01         2.5  25.9  79.1      18.3
2025-10-01         6.2  26.3  84.9      52.9
2026-01-01         6.1  25.9  85.3      62.0
2026-04-01         2.5  26.5  80.4      13.4
2026-07-01         1.4  25.9  74.9       3.7
2026-10-01         5.4  27.2  79.5      25.5
klimatologi 2000-2024, hujan mm/minggu: Des-Feb 67.8 | Jun-Agu 4.6

== (a) Spearman residu Pearson glm-kalender (data penuh) vs cuaca ==
perbandingan: 80; minggu per uji: 46-46; p<0.05 mentah: 0; q_BH<0.10: 0; diharapkan kebetulan p<0.05: 4.0

== (b) backtest ==
ispa: cek backtest.uji_ulang glm kalender e4=0.391 wape=0.523
nyeri: cek backtest.uji_ulang glm kalender e4=0.266 wape=0.310
lambung: cek backtest.uji_ulang glm kalender e4=0.418 wape=0.421
diare: cek backtest.uji_ulang glm kalender e4=0.524 wape=0.626
total: cek backtest.uji_ulang glm kalender e4=0.273 wape=0.317
varian cuaca yang memperbaiki e4 >=10%: 3 dari 20; IK bootstrap selisih seluruhnya < 0: 1; diharapkan kebetulan ~0.5
```

(Tabel lengkap bagian (a) dan (b) di atas disalin dari keluaran yang sama.) Angka "diharapkan kebetulan ~0,5" menghitung hanya sisi "lebih baik" pada α = 0,05; karena origin saling tumpang tindih dan interval bootstrap dari 18 origin cenderung terlalu sempit, satu hasil dari 20 tetap tidak bisa dianggap bukti.

## Sumber

1. Denpasar 2010–2014, diare dan iklim jeda 1 minggu: https://eudl.eu/pdf/10.4108/eai.26-10-2018.2288628
2. Surabaya, suhu, kelembapan, hujan dan diare (GAM): https://mdpi.com/1660-4601/20/3/2313 ; https://pesquisa.bvsalud.org/brasil/resource/pt/mdl-36767679
3. Yogyakarta 2017–2021 dan Tana Toraja: https://journal.ugm.ac.id/v3/BKM/article/download/8273/5504 ; https://core.ac.uk/works/44672426
4. Surveilans influenza Jawa, puncak Des–Jan: https://pmc.ncbi.nlm.nih.gov/articles/PMC5779827
5. Tamerius dkk., prediktor lingkungan influenza tropis dan subtropis: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3591336/
6. Tinjauan musim influenza global: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3080923/
7. DBD Cilacap, DLNM: https://journal.hep.com.cn/apjtm/EN/10.4103/apjtm.apjtm_292_26
8. DBD 34 provinsi, jeda beda antarwilayah: https://ora.ox.ac.uk/objects/uuid:5bc0d789-c3a9-441c-bc4e-858094f8b935
9. Skabies pesantren Jambi: https://archrazi.areeo.ac.ir/article_129179.html
10. Skabies pesantren Palangka Raya: https://e-journal.upr.ac.id/index.php/medica/article/download/11896/7184/46640
11. Musim tukak peptik dan dispepsia (Norwegia): https://informahealthcare.com/doi/abs/10.3109/00365528509089290 ; tinjauan penyakit cerna musiman: https://bmcgastroenterol.biomedcentral.com/track/pdf/10.1186/1471-230X-10-37
12. BMKG: awal musim hujan Jawa Timur Desember 2026: https://www.rctiplus.com/news/detail/inews/5485714/bmkg-prediksi-musim-hujan-mulai-november-2026--ini-wilayah-yang-terdampak ; https://jatimtimes.com/amp/baca/3331348044/20260801/190200/privacy
13. BMKG: El Niño kuat, Jawa Timur: https://megapolitan.antaranews.com/berita/544871/bmkg-ingatkan-agar-waspada-el-nino-kuat-pemicu-peningkatan-potensi-karhutla-jatim
14. Contoh buletin SKDR mingguan kabupaten (Belitung): https://dinkes.belitung.go.id/wp-content/uploads/2025/09/Buletin-SKDR-minggu-ke-34_compressed.pdf
15. Kemenkes, laporan mingguan penyakit potensial KLB: https://surveilans.kemkes.go.id/assets/publikasi/laporan-mingguan-situasi-terkini-penyakit-infem-dan-potensial-klb-wabah-m15-2026.pdf
16. Open-Meteo, ketentuan (CC BY 4.0, nonkomersial, batas panggilan): https://open-meteo.com/en/terms
17. Open-Meteo Historical Weather API (sejak 1940, jeda ERA5 5 hari): https://open-meteo.com/en/docs/historical-weather-api
18. Open-Meteo Forecast API (sampai 16 hari): https://open-meteo.com/en/docs
19. NASA POWER (jeda 2–3 hari): https://power.larc.nasa.gov/docs/ ; https://power.larc.nasa.gov/docs/faqs/
20. Copernicus ERA5 (CC BY, sejak 1940, jeda ±5 hari): https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels
21. BMKG, ketentuan penggunaan (atribusi, izin tertulis untuk integrasi dan komersial): https://www.bmkg.go.id/ketentuan-penggunaan
22. BMKG data terbuka prakiraan cuaca (3 hari, 60 permintaan/menit): https://data.bmkg.go.id/prakiraan-cuaca/
