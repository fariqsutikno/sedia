# Katalog penyakit SEDIA (data seed)

Tiga berkas CSV (UTF-8, pemisah koma, nilai ganda dalam satu sel dipisah `|`):

| Berkas | Isi | Baris |
|---|---|---|
| `katalog-penyakit.csv` | penyakit, layanan, dan kode gigi | 447 |
| `kelompok-penyakit.csv` | 12 kelompok dan rentang awalan ICD-10 | 12 |
| `paket-saran-obat.csv` | saran obat per kode, tersambung ke `katalog-obat.csv` lewat `id_obat` | 546 (225 kode) |

Dipakai untuk saran kode saat mengetik keluhan (`kata_keluhan`), paket saran obat, dan pengelompokan perkiraan kunjungan (`kelompok`, `diramal`).

## Sumber

| `sumber` | Arti | Jumlah |
|---|---|---|
| `data_ukk` | Kode ada di `worker/sedia_worker/data/kamus_diagnosa.csv` (data nyata klinik STDI; kata kuncinya masuk `kata_keluhan`) | 121 |
| `prototipe` | Kode hanya ada di prototipe (`KODE`, `PAKET`, `ICD_BANTU`): A90, B35.4, E86, R69 | 4 |
| `tambahan` | Disusun untuk skala klinik: penyakit asrama/sekolah, gigi dan mulut (K00–K14 rinci), penyakit lazim klinik pratama, dan 26 kode yang hanya disebut di indikasi `katalog-obat.csv` | 322 |

Kode yang ada di kamus dan prototipe dihitung `data_ukk`. Semua 41 kode prototipe ada; 37 di antaranya juga ada di kamus.

Tiga baris kamus tanpa kode ICD ("Bukan kunjungan: isi ulang P3K / perlengkapan kerja / pengeluaran inventaris") tidak dimasukkan karena bukan penyakit. Kamus tetap menanganinya.

**Sumber eksternal: tidak ada yang disalin.** Nama medis dan kode ditulis tangan dalam bahasa Indonesia dengan mengacu pada struktur ICD-10 WHO versi 2019 (kode adalah fakta; tidak ada tabel atau teks dataset yang disalin). Tidak ada sumber yang diunduh, jadi tidak ada lisensi yang dilekatkan.
Bila nanti mengambil nama resmi dari sumber luar, catat di sini URL dan lisensinya, mis. ICD-10 WHO (<https://icd.who.int/browse10/2019/en>, ketentuan penggunaan WHO; tidak boleh disalin utuh) atau data Kemenkes/SATUSEHAT (periksa lisensi saat itu).

## Kolom penting

- `kata_keluhan`: kata yang diketik perawat atau pasien, termasuk salah ketik umum (mis. `mencrit`, `deman`, `gastrits`). Gabungan kata kunci kamus nyata, nama sehari-hari, dan tambahan.
- `spesialisasi`: `gigi` untuk kelompok `gigi_mulut` dan beberapa layanan gigi (S01.5, Z01.2, Z46.3, Z46.4, Z98.8); selain itu `umum`.
- `tanda_bahaya_rujuk`: teks singkat; kosong bila tidak ada tanda khusus. Ini pengingat bagi perawat, bukan pengganti penilaian klinis.
- `catatan` yang berbunyi "Layanan" berarti baris ini bukan penyakit (skrining, surat, kontrol). Kelompoknya tetap mengikuti rentang §6.3 sehingga sebagian ("Layanan" di Z32, Z39, Z54, Z73–Z76, Z88, Z91, Z98) jatuh ke `lainnya`.

## Kelompok dan jumlah baris

| Kode | Nama | Baris | Diramal |
|---|---|---|---|
| `gigi_mulut` | Gigi & mulut | 89 | ya |
| `ispa` | Batuk pilek (ISPA) | 16 | ya |
| `lambung` | Lambung | 13 | ya |
| `diare` | Diare | 11 | ya |
| `kulit` | Kulit | 42 | ya |
| `nyeri_demam` | Nyeri & demam | 15 | ya |
| `anemia_haid` | Anemia & haid | 11 | ya |
| `luka_cedera` | Luka & cedera | 26 | ya |
| `kronis` | Penyakit kronis | 10 | tidak |
| `mata_telinga` | Mata & telinga | 22 | tidak |
| `layanan` | Layanan & skrining | 20 | tidak |
| `lainnya` | Lainnya | 172 | tidak |

Kode kelompok sama dengan kolom `kelompok_penyakit` di `profil-obat.csv` (`gigi_mulut`, `nyeri_demam`, `anemia_haid`, `luka_cedera`, `mata_telinga`, dst.).
Aturan: baris pertama yang cocok di `kelompok-penyakit.csv` menang; `lainnya` adalah sisanya. `S02.5`, `S03.2`, `A69.0`, `B37.0`, `F45.8`, `R19.6` ditaruh di `gigi_mulut` meski kode di luar K00–K14.

## Cara memperbarui

1. Tambah baris di `katalog-penyakit.csv`: satu kode ICD-10 satu baris (jangan ganda), `sumber` = `tambahan`, dan isi `kata_keluhan` dengan kata yang benar-benar diucapkan.
2. Bila kode baru jatuh di rentang kelompok yang ada, isi `kelompok` sesuai `awalan_icd10`; bila perlu kelompok baru, tambah dulu di `kelompok-penyakit.csv`.
3. Tambah obat di `paket-saran-obat.csv` (nama generik; obat keras boleh dicatat).
4. Cek: CSV valid (Python `csv`), jumlah kolom sama tiap baris, kode tidak ganda, setiap kode paket ada di katalog.
5. Setelah data nyata bertambah, tambahkan kata keluhan baru dari kamus dan tinjau ulang kelompok.

## Perlu ditinjau tenaga kesehatan

Semua isi adalah usulan awal, belum dikaji dokter/apoteker.

1. **Kode ICD-10** terutama yang saya tambahkan: kesesuaian kode dengan nama (khususnya K02.5 karies dengan pulpa terbuka dan K10.3 dry socket, yang bergantung pada versi ICD-10 yang dipakai SATUSEHAT; K05.2 mencakup perikoronitis akut; B54, A27.9, J09 untuk kasus wajib lapor).
2. **Perbedaan nama kamus dan katalog**: kamus memakai satu kode untuk beberapa nama (T14.0 lecet, memar, gigitan serangga; K08.8 "sakit gigi"); katalog memakai satu nama sehari-hari per kode.
3. **Tanda bahaya rujuk**: seluruh kolom, terutama ambang angka (suhu >40, luka bakar >10%, tensi ≥180/110).
4. **Paket obat**: pilihan obat, jumlah per kunjungan, dan mana yang `utama` atau `alternatif` (546 baris). Hanya untuk pasien dewasa; belum ada dosis anak, hamil, atau gangguan ginjal. Penyakit wajib rujuk (tifoid, DBD, campak, TBC) sengaja tanpa antibiotik. Dosis, golongan, dan boleh/tidaknya diberi perawat diambil dari `katalog-obat.csv` (sedang menunggu tinjauan apoteker, lihat `README-katalog-obat.md`).
5. **Golongan obat**: golongan mengikuti `katalog-obat.csv` (nilai `bebas | bebas_terbatas | keras | bukan_obat`), bukan lagi tulisan tangan di paket. Verifikasi: mikonazol krim, benzoil peroksida, bisakodil, permetrin, gentian violet.
6. **H10.9 (mata merah)**: prototipe punya paket kosong (karena obat mata keras disaring). Di sini ada kloramfenikol tetes mata (`keras`) dan air mata buatan (`bebas`); hapus bila ingin kosong.
7. **Obat keras**: baris ditandai "Obat keras: perlu dokter" (atau "perlu dokter gigi" bila kodenya `gigi`). Aturan: tidak boleh diserahkan perawat tanpa dokter.
8. **Pengelompokan**: B07 kutil, B05 campak, B26 gondongan tidak masuk `kulit` mengikuti §6.3; M10 (gout) tidak masuk `nyeri_demam`; `kronis` dan `mata_telinga` ditandai tidak diramal; tanyakan apakah kronis perlu diramal untuk klinik pratama.
9. **Maloklusi, trauma gigi, bruksisme**: F45.8 untuk bruksisme adalah pilihan ICD-10 WHO (somatoform lain); dokter gigi mungkin lebih suka kode lain.
10. **Kata keluhan** dalam bahasa daerah (Jawa, Madura) belum lengkap; minta perawat menambah dari kebiasaan nyata.

## Hubungan dengan katalog obat (satu kesatuan)

`paket-saran-obat.csv` memakai `id_obat` = kolom `id` di `katalog-obat.csv`; nama generik, satuan, aturan pakai, golongan, dan `boleh_diberi_perawat` disalin otomatis dari katalog obat sehingga tidak berbeda. Merek kembar ditemukan lewat kolom `pengganti_isi_sama` di katalog obat.

Hasil cek terakhir:
- Setiap `id_obat` di paket ada di katalog obat; setiap kode paket ada di katalog penyakit.
- Setiap kode di `indikasi_icd10` katalog obat ada di katalog penyakit (26 kode ditambahkan untuk itu).
- Semua 13 baris `PAKET` prototipe ada dengan jumlah yang sama.
- 225 dari 447 kode punya paket. Sisanya sengaja kosong: kode layanan, kode gigi tanpa obat (kelainan bentuk/susunan gigi), penyakit yang harus langsung dirujuk (stroke, serangan jantung, pneumonia, TBC, dll.), dan diagnosis jiwa.
- 81 dari 216 obat/non-alat di katalog obat belum masuk paket mana pun: kebanyakan merek kembar (dicapai lewat `pengganti_isi_sama`), obat pengulangan resep, dan 6 anestetik gigi yang adalah bahan tindakan.

Masih kurang (butuh keputusan atau data):
1. **Obat belum ada di katalog obat**: insulin (E10.9) sengaja tidak dimasukkan karena obat rantai dingin (2–8 °C); butuh keputusan pemilik dan apoteker. Permetrin 1%, benzoil peroksida, dan klindamisin gel sudah ditambahkan sesi katalog obat dan paketnya (B85.0, L70.0) sudah dibuat; ketiganya bergolongan keras dengan keyakinan rendah.
2. **Paket tindakan gigi**: sudah ada awalnya di `paket-tindakan-gigi.csv` (13 tindakan, 121 baris; `id_bahan` = `id` di `katalog-obat.csv`, bahan dasar seperti sarung tangan dan cotton roll ikut tiap tindakan). Jumlah bahan usulan dan perlu ditinjau dokter gigi; tindakan yang belum ada (mis. gigi tiruan, ortodonti) belum dimasukkan.
3. Jumlah per kunjungan adalah usulan (mis. 10 tablet untuk 3 hari). Tinjau bersama dosis di katalog obat.
