# Belum jelas — keputusan dan perbaikan prototipe

Gabungan bagian 13 semua `halaman/*.md`. Rincian ada di halaman yang disebut.

- **Bagian A**: keputusan yang hanya bisa diambil Fariq. Sampai dijawab, pembangun memakai **usulan bawaan** di kolom kanan.
- **Bagian B**: kekurangan atau salah di prototipe. Kekurangan ini **tidak ditiru**. Aplikasi dibangun dengan perilaku yang benar, dan teks tetap mengikuti prototipe.

## A. Keputusan untuk Fariq — dijawab 15 Nov 2026

Semua butir A sudah dijawab. Ringkasan jawaban:
- **A1 dijawab: kelompok sebanyak mungkin.** Isinya gabungan data nyata, prototipe, dan yang belum ada, termasuk **gigi & mulut**. Sumbernya `docs/data/kelompok-penyakit.csv` dan `katalog-penyakit.csv` (disusun sesi katalog-penyakit). Layar tetap hanya meramal kelompok yang cukup datanya; sisanya tampil tanpa ramalan.
- **A2 dijawab: cuaca diintegrasikan** sesuai `02-rumus.md` §2.1 dan data replika §2.2. Baris musim hujan tetap tampil. Angkanya muncul hanya bila model cuaca lolos uji; bila belum, tertulis "belum terbukti".
- **A3 dijawab: ikut data.**
- **A4–A8, A10, A14, A15 dijawab: sesuai usulan bawaan.**
  - A5: Uang muka dan Tanpa nota harus bisa diakomodasi sebagai pilihan sumber uang.
  - A8: PIN dan konfirmasi berlapis diatur di `04-fitur-tambahan.md` §2.
- **A9 dijawab: semua hak ditegakkan menyeluruh.** Peran dan hak bisa dibuat Admin (`04-fitur-tambahan.md` §1).
- **A11 dijawab: usulan bawaan + templat pesan diatur di Pengaturan** (`04-fitur-tambahan.md` §5).
- **A12 dijawab: usulan bawaan + format NIM diatur lewat regex** (`04-fitur-tambahan.md` §4).
- **A13 dijawab: usulan bawaan.** Semua teks klinis dan ambang bisa diatur (`04-fitur-tambahan.md` §10).

Tabel di bawah dipertahankan sebagai catatan.

| # | Pertanyaan | Halaman | Usulan bawaan |
|---|---|---|---|
| A1 | Kelompok penyakit di layar: 5 (Perkiraan prototipe), 5 lain (biaya, `sedia.js`), atau 11 (desain 12 Nov)? | perkiraan, biaya | Satu daftar 11 kelompok dari worker. Layar menampilkan kelompok yang punya ≥ 2 kunjungan/pekan; sisanya "Lainnya" |
| A2 | Faktor musim hujan: worker menghidupkan lagi, atau layar menulis "belum terbukti"? Riset cuaca (`docs/riset-cuaca-musim.md`) tidak menemukan bukti | perkiraan | Tampil dengan label "belum terbukti di data UKK ini" sampai ada 104 pekan data |
| A3 | Faktor UAS di prototipe menaikkan kunjungan, sedangkan data nyata menunjukkan turun (×0,84) | perkiraan | Ikuti data; teks faktor dihasilkan model |
| A4 | Anggaran hanya tahunan (prototipe), atau juga jatah bulanan (konsep §6, rumus §3.7)? | belanja, anggaran | Tahunan + jatah bulan dari pembagian "Ikut pola bulan"; persetujuan menampilkan keduanya |
| A5 | Sumber uang: hanya Dana belanja dan Talangan (prototipe), atau juga Uang muka dan Tanpa nota (konsep §6.2)? | belanja | Prototipe: Dana belanja dan Talangan. "Tanpa nota" ditambah sebagai pilihan dengan alasan dan foto barang |
| A6 | "Terpakai" dicatat saat nota dicatat (prototipe) atau saat barang diterima? | belanja, anggaran | Saat nota dicatat, karena uang sudah keluar |
| A7 | Persetujuan yang melebihi sisa anggaran: diblokir, atau boleh dengan tanda "melebihi anggaran"? | belanja | Boleh, dengan tanda, dan obat V tetap bisa dibeli (konsep §6.2 Revisi) |
| A8 | PIN: kapan diminta, berapa digit, dan bagaimana mengubahnya? Prototipe tidak punya PIN | kerangka, pengaturan | 6 digit. Diminta untuk membuka kembali layar yang terkunci setelah 5 menit diam dan untuk aksi Setujui/Ganti talangan. Ubah lewat menu akun |
| A9 | Hak mana dari 12 di `HAK` yang ditegakkan? Prototipe hanya menegakkan 2 | semua | Semua 12 ditegakkan di server. Tombol tulis disembunyikan dari peran tanpa hak |
| A10 | Varian wizard Setup awal (A/B/C), dan apakah muncul otomatis saat masuk pertama? | pengaturan | Varian A; muncul otomatis sampai tuntas atau dilewati |
| A11 | Kabari wali: lewat WhatsApp apa (tautan `wa.me` atau API)? Bagaimana format pesannya? | pemeriksaan, mahasiswi | Tautan `wa.me` dengan pesan terisi; kirim tercatat di aktivitas. API menyusul |
| A12 | Barcode KTM berisi apa? Jalur pindai sekarang hanya menerima 10 angka, jadi kode prodi "MB" gagal | kios, mahasiswi | Pindai menerima format NIM lengkap termasuk huruf; dicek ke KTM asli |
| A13 | Teks klinis tetap (rujuk TB, DBD, oralit, permetrin) di Perkiraan perlu ditinjau tenaga kesehatan | perkiraan | Teks dipindah ke Katalog › Penyakit agar bisa diubah; tinjau sebelum pilot |
| A14 | Halaman awal setelah masuk | kerangka | `/beranda` |
| A15 | Tanya laporan: teks "data tidak dikirim keluar" bertentangan dengan AI-7, yang mengirim teks pertanyaan ke LLM | laporan | Ubah teks menjadi "Hanya pertanyaan Anda yang dikirim; angka dihitung di server UKK" |

## B. Kekurangan prototipe yang tidak ditiru

| # | Kekurangan di prototipe | Yang dibangun | Halaman |
|---|---|---|---|
| B1 | Tiga rumus "sisa anggaran" berbeda di Anggaran, Belanja, dan Biaya | Satu rumus: `02-rumus.md` §4 | anggaran, belanja, biaya |
| B2 | Dua tabel pakai/hari berbeda, misalnya Parasetamol 25 vs 45 | Satu `d` dari `02-rumus.md` §3.1 | stok, belanja, beranda, perkiraan |
| B3 | Hampir habis memakai 14 hari | `stok ≤ titik_pesan` (keputusan 6) | stok, beranda, laporan |
| B4 | Batas persetujuan/talangan ada dalam tiga salinan, sebagian hanya di memori | Satu pengaturan tersimpan | belanja, anggaran, pengaturan |
| B5 | Banyak aksi tidak menulis Catatan aktivitas (Selesai, Jeda, Batal, Lewati, ubah profil, Tambah/Impor mahasiswi, pencairan, ganti talangan, karantina) padahal teksnya menyebut "tercatat" | Setiap perubahan data menulis Catatan aktivitas | semua |
| B6 | Jeda menampilkan "Isian disimpan" tetapi isian dibuang | Draf kunjungan tersimpan di server | pemeriksaan |
| B7 | Lewati langsung memindah nomor, padahal teks menulis "dipanggil 2×" | Dua panggilan tanpa datang → Dilewati, bisa dipanggil lagi | pemeriksaan, antrean-tv |
| B8 | Selesai tidak menolak jumlah obat yang melebihi stok | Tolak, dan tawarkan Beri sebagian / Ganti / Rujuk / Jumlah di lemari beda? | pemeriksaan |
| B9 | Obat keras di paket dibuang tanpa catatan | Tampilkan catatan "perlu pelimpahan dokter" (konsep §4.2) | pemeriksaan |
| B10 | Pilihan "Jangan tulis keluhan" di surat, dan Batalkan & terbitkan ulang surat, tidak ada | Dibangun (konsep §4.3–4.4, PR-6) | pemeriksaan, mahasiswi |
| B11 | Baris pelayanan memuat nama dan NIM, dan Keuangan bisa melihatnya | API memotong nama, NIM, dan diagnosis untuk Keuangan | biaya, pemeriksaan |
| B12 | Keuangan melihat kolom Apa (berisi NIM) dan alasan klinis di Catatan aktivitas dan ekspor CSV | Baris `isi_klinis` untuk Keuangan hanya berbunyi "{jenis} oleh {peran}" | aktivitas |
| B13 | Kasus per kamar, "datang berulang", dan baris Tamu darurat tampil ke Keuangan | Aturan kelompok < 5 orang dan data kesehatan hanya untuk Perawat | perkiraan, biaya, belanja (alasan per asrama) |
| B14 | Kios tidak menyaring Alumni/Nonaktif, dan pegawai tidak bisa memakai kios | Kios hanya menerima pasien Aktif, termasuk pegawai | kios |
| B15 | Pengaturan Antrean & TV (judul, Nomor + inisial, teks berjalan) tidak dibaca kios dan TV | Kios dan TV membaca pengaturan | kios, antrean-tv, pengaturan |
| B16 | Antrean ditulis utuh sekaligus (localStorage), sehingga dua penulis bisa saling menimpa | Server per hari, aksi atomik, realtime SSE | kios, antrean-tv, pemeriksaan |
| B17 | Persetujuan opname menimpa jumlah batch walau stok sudah bergerak, dan tidak ada tombol Tolak | Simpan selisih sebagai mutasi; Keuangan bisa Setujui atau Tolak dengan alasan | stok |
| B18 | Talangan di berkas rutin tidak punya tombol Ganti | Ganti talangan tersedia di Belanja dan Anggaran, dengan satu alur | belanja, anggaran |
| B19 | Barang talangan masuk stok dengan ED tetap 2028-06 | ED dan jumlah diisi saat diterima | belanja |
| B20 | Isian "Diterima" diabaikan; selisih terima tidak ditangani | Jumlah diterima disimpan; kurang → "Datang sebagian" | belanja |
| B21 | Nomor PB rusak di ≥ 10; Katalog memakai skema BL- | Satu skema `PB-{yymm}-{urut 2+ digit}` dari server | belanja, katalog |
| B22 | Isian kosong tidak bisa mengosongkan nilai lama (NPWP, HP, kata keluhan) | Kosong = hapus nilai, tercatat | katalog |
| B23 | Pil "Hari ini" memakai UTC | Zona waktu fasilitas | aktivitas |
| B24 | Notifikasi berisi teks dan angka tetap | Dihitung dari data | kerangka |
| B25 | Font dimuat dari Google Fonts | Manrope di-host sendiri (CSP `font-src 'self'`) | kerangka |
| B26 | Tooltip grafik hanya muncul saat hover, jadi tidak terbaca di HP | Ketuk untuk menampilkan nilai; ada "Lihat sebagai tabel" | anggaran, laporan, perkiraan |
| B27 | Ringkasan ✦ LPJ selalu berbunyi "semua berfoto/cocok"; "tidak ada lonjakan" di Laporan tertulis tetap | Kalimat dihitung dari data | anggaran, laporan |
| B28 | Obat dengan pemakaian 0 menghasilkan NaN | Cukup hari = "tidak terpakai 90 hari" | stok, belanja |
| B29 | Edit blok di Mahasiswi langsung tersimpan tanpa Batal | Simpan / Batal | mahasiswi |
| B30 | Kartu berobat mencetak alergi dan golongan darah, padahal teksnya menyebut tanpa data kesehatan | Hanya nama, NIM, dan QR | mahasiswi |
