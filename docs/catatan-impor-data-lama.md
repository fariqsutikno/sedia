# Catatan untuk pembangun web: data lama dari Excel klinik

Ditulis 13 Nov 2026 dari pengalaman mengolah dua log pengeluaran obat klinik STDI (putri dan putra). Tujuannya supaya impor di aplikasi (Rencana 8) dan tabel pasien (Rencana 6) tidak mengulang jebakan yang sama.

## Apa yang sudah ditangani (worker, Rencana 2b)

`worker/tools/impor/log_pengeluaran.py` membaca log dan menghasilkan data yang siap dipakai model:

| Masalah di Excel | Penanganan sekarang |
|---|---|
| Satu pasien dengan tiga obat = tiga baris | Digabung jadi satu kunjungan per (tanggal, isi kolom pasien) |
| Diagnosa teks bebas dengan salah ketik atau berupa kalimat | Dipetakan ke ICD-10 lewat kamus (`sedia_worker/diagnosa.py`); yang tak dikenal dilaporkan, tidak ditebak |
| Baris "cuma buat nyetok" (isi ulang P3K, masker untuk kerja bakti) | Dikenali sebagai bukan kunjungan; tetap tercatat sebagai pemakaian obat, tidak dihitung sebagai kasus |
| Baris stok masuk | Dilewati |
| Tanggal diketik sebagai teks ("1/17/2026") | Dibaca (format bulan/hari/tahun); yang lain dihitung sebagai "dilewati" |
| Diagnosa kosong | Kunjungan tidak masuk kelompok penyakit mana pun |

Yang dipakai model dari impor hanya: tanggal, kode ICD-10, nama obat, jumlah. Itu cukup untuk perkiraan, karena model bekerja dari jumlah kasus per kelompok per minggu, bukan dari identitas orang. Berkas keluaran impor di komputer lokal (folder yang di-gitignore) juga memuat teks diagnosa asli, isi kolom keterangan apa adanya, dan daftar teks yang belum terpetakan, untuk ditinjau manusia. Ketiganya tidak dimuat ke database dan tidak masuk repo.

## Apa yang belum ditangani

1. **Kolom pasien bukan identitas.** Isinya campuran: nama saja, "nama/prodi/musyrifah", nama staf, atau keterangan seperti "kotak P3K". Tidak ada NIM. Impor memakainya hanya untuk membedakan kunjungan pada hari yang sama, lalu membuangnya. Akibatnya **data lama tidak bisa dihubungkan ke tabel pasien**: tidak ada riwayat per orang dari Excel.
2. **Ejaan nama tidak seragam.** Orang yang sama bisa tertulis berbeda di hari berbeda. Untuk perkiraan tidak masalah; untuk rekam medis per pasien ini masalah.
3. **Hanya satu tata letak Excel yang dikenal** (kolom: tanggal, keterangan, pasien, ID, obat, masuk, keluar, sisa, diagnosa). Klinik lain hampir pasti punya tata letak lain.
4. **Nama obat tidak seragam** antar klinik ("Demacoline" dan "DEMACOLIN", "Sanadryl Sirup Expectoran" dan "SANADRYL EXPECTORANT"). `docs/data/profil-obat.csv` sudah memasangkan 145 ejaan ke 124 produk, tapi belum ditinjau apoteker dan belum dipakai kode.
5. **Harga beli, tanggal kedaluwarsa, dan permintaan yang tak terlayani tidak ada** di log.
6. **Teks bebas bisa memuat nama orang.** Di log klinik putra, catatan diagnosa menyebut nama staf. Karena itu teks diagnosa asli dan kolom keterangan tidak dimuat ke database (Q66).

## Saran untuk rancangan web

- **Beri label asal data di setiap baris.** Kolom `sumber` sudah ada di `riwayat_kunjungan` (`impor`, `contoh`). Saat tabel `kunjungan` dibangun, kunjungan dari aplikasi dan dari impor harus tetap bisa dibedakan, karena mutunya berbeda: data impor tidak punya pasien, penjamin, atau petugas.
- **Jangan paksa data lama masuk ke tabel pasien.** Simpan sebagai riwayat agregat untuk perkiraan. Riwayat per pasien mulai dari hari klinik memakai aplikasi, dengan NIM atau nomor rekam medis sebagai kunci.
- **Pasien baru: kunci identitas terstruktur.** NIM/NIP sebagai pengenal, lalu nama, prodi, dan asrama/musyrifah sebagai kolom terpisah, supaya tidak terulang satu kolom berisi tiga hal.
- **Pengeluaran non-klinis butuh jalur sendiri di aplikasi** (isi ulang kotak P3K, perlengkapan kerja), supaya petugas tidak perlu menulisnya sebagai "pasien".
- **Impor butuh langkah pemetaan kolom** (pengguna menunjuk kolom mana tanggal, obat, jumlah, diagnosa), bukan satu tata letak tetap, dan layar konfirmasi untuk diagnosa serta nama obat yang belum dikenal. Hasil konfirmasi masuk `diagnosa_sinonim` per klinik.
- **Diagnosa di aplikasi dipilih dari pencarian ICD-10**, bukan diketik bebas; kamus teks hanya untuk data lama.
- **Kamus diagnosa sekarang satu file bawaan untuk semua klinik.** Tabel `diagnosa_sinonim` per klinik sudah ada di skema tapi belum dibaca worker.
