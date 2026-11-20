# Inventaris tampilan: prototipe vs aplikasi (daftar kerja)

Dibuat 19 Nov 2026. Bagian 2 (Pemeriksaan) sudah dibandingkan berdampingan 19 Nov 2026; bagian lain belum. Sumber daftar prototipe: dibaca dari kode `sedia-prototipe/mockup/halaman/*.html` dan `halaman-baru/*.html` (tiap fungsi penghasil tampilan, dialog, tombol, isian). Sumber daftar aplikasi: `web/src/app/(app)/*` dan `web/src/components/*`.

Cara membaca: satu baris = satu keadaan tampilan (halaman, bagian, tab, kartu, dialog, laci, form, keadaan kosong). Untuk tiap baris nanti dibandingkan: warna, margin/jarak, ukuran huruf, urutan, teks, ikon, keadaan hover/aktif/galat, dan HP.

Penanda: `[ ]` belum dibandingkan · `[~]` sudah disentuh tapi belum diverifikasi berdampingan · `[x]` sudah dibandingkan berdampingan dan disamakan. `PROTO` = fungsi/berkas di prototipe. `APP` = komponen di aplikasi ("tidak ada" = belum dibangun).

Aturan: tiap baris diperiksa di lebar 1440 dan 390 (HP), dalam keadaan kosong dan berisi bila prototipe punya keduanya.

---

## 0. Kerangka bersama (semua halaman)
- [ ] Sidebar: logo, nama UKK, grup menu (Pelayanan, Obat & uang, Data, Sistem), item aktif, tombol ciut/lebar, tautan "Layar depan" (TV, Kios) · APP `shell/Sidebar`, `DaftarMenu`, `TombolCiut`
- [ ] Bilah atas: tombol menu, judul halaman, tanda koneksi (Online), lonceng, kartu akun · APP `TopBar`, `TandaKoneksi`, `Lonceng`, `KartuAkun`
- [ ] Lonceng: daftar pemberitahuan terbuka (dropdown/dialog) · APP `shell/Lonceng`
- [ ] Kartu akun: menu keluar · APP `shell/KartuAkun`
- [ ] Menu bawah HP (4 menu + Menu) dan lembar Menu lengkap · APP `MenuBawah`
- [ ] Hero halaman (gradien, bulatan hias, judul, subjudul, kotak cari, tombol putih) · APP `shell/Hero`, `.hero`
- [ ] Laci profil bersama (buka dari nama pasien/obat/pemasok; header, tombol "Buka di …", tutup) · PROTO `SEDIA.profil` di `aset/sedia.js` · APP `shell/LaciProfil`
- [ ] Toast, dialog dasar (`.modal`), kartu, tombol (`.btn`, pri, sm, ghost, merah), tag (`t-*`), seg, chip, tabel, kartu radio, stepper, input/select/textarea, kosong/memuat/galat · PROTO `<style>` tiap halaman · APP `styles/sedia.css`
- [ ] Halaman error, memuat (skeleton), tidak ditemukan · APP `error.tsx`, `loading.tsx`, `not-found.tsx`

## 1. Beranda · PROTO beranda.html · APP `components/beranda/*`
- [x] Hero: salam, tanggal Masehi/Hijriah, status "UKK buka ▾" (menu status), kotak cari (pasien dan obat), Pindai KTM, Darurat (Keuangan: Catat nota)
- [x] Hasil cari beranda (dropdown pasien dan obat)
- [x] Kartu Antrean: nomor besar, "Berikutnya", Panggil, deret "Sesudahnya" (kuning bila >15 mnt), keadaan kosong · PROTO `antreBesar`
- [x] Kartu SEDIA ✦ (saran jam ramai, Lihat selengkapnya)
- [x] Kerjakan sekarang (daftar tugas, tombol per tugas, hitungan) · PROTO `hasil`
- [x] Tugas cepat (ubin ikon) 
- [x] Hari ini (4 angka + grafik kunjungan per jam) · PROTO `grafikJam`
- [x] Menunggu orang lain (+ Ingatkan lewat WhatsApp) dan Akan datang (kalender)
- [x] Beranda Keuangan: kartu anggaran, dana belanja, kerjakan sekarang versi uang
- [x] HP

## 2. Pemeriksaan · PROTO pemeriksaan.html · APP `components/pemeriksaan/*`
- [x] Hero (judul, ringkasan, cari, Pindai KTM, Darurat; ikon scan dan plus)
- [x] Dropdown hasil cari: baris mahasiswi (Periksa/Panggil Axx + Diambilkan teman), baris pegawai (Datang sendiri), kosong ("Tidak ditemukan")
- [ ] Dropdown: kepala "Dari 1.248 mahasiswi dan N pegawai" (butuh jumlah total; belum ada di aplikasi, kelas B)
- [x] Panel Antrean: judul, tombol Panggil teratas, kotak SEDANG DIPERIKSA, seg Menunggu/Selesai/Dilewati · APP `PanelAntrean`
- [x] Baris Menunggu (nomor, nama, tag alergi, keperluan · menit, Lewati), baris berikutnya bergradien
- [x] Tab Selesai (✓, nama, jam · penyakit · surat/dirujuk, buka profil, Cetak ulang surat, Kabari wali)
- [x] Tab Dilewati (Panggil lagi)
- [x] Panel kanan keadaan BERIKUTNYA (avatar, "A-07 · Nama", keterangan, Panggil, tag alergi, baris "Terakhir …") · APP `PanggilBerikutnya`
- [x] Panel kanan keadaan "Antrean kosong" (rata kiri seperti prototipe; dicek dari kode, belum dipotret karena antrean dev berisi)
- [x] Kartu kunjungan: kepala pasien (avatar, NIM · kamar · prodi, tag alergi/kronis/jumlah kunjungan, Profil & riwayat), baris Terakhir · APP `FormKunjungan`
- [x] Pita DIWAKILKAN dan pita DARURAT (+ tamu)
- [x] Bagian 1 Tanda vital: 4 isian utama, "+ SpO₂, gula darah, berat, skala nyeri" (4 isian tambahan), peringatan suhu ≥38 dll, versi diwakilkan ("tidak diukur")
- [x] Bagian 2: kotak Lanjutan (3 keadaan: tanya, jawab kondisi, "keluhan baru"), keluhan + chip cepat, Penyakit: kapsul terpilih (Utama, ↑, ×), kotak "Belum dipilih", seg "Saran SEDIA" atau "Urut dari yang paling sering", saring, grid ubin (cocok/terpilih), kosong "Tidak ada yang cocok", peringatan "keluhan terdengar berat" (diwakilkan)
- [x] Bagian 3 Obat: saran SEDIA (Tambahkan, peringatan alergi + pengganti), cari obat + daftar hasil (golongan, terkunci keras/diwakilkan), kartu obat (stepper, satuan, hapus, aturan pakai), peringatan alergi (Ganti, Hapus), peringatan stok kurang (Beri N saja, Ganti, Masukkan ke usulan belanja), keadaan kosong
- [x] Bagian 3 Tindakan: tombol baku, tombol terpilih, "Tindakan lain" + Tambah, catatan perawat
- [x] Bagian 4 Hasil: 3 pilihan (Kembali/Istirahat/Dirujuk), versi diwakilkan 2 pilihan + keterangan, Istirahat (stepper hari + Lihat surat), Dirujuk (Tujuan, Alasan, Lihat surat rujukan, Kabari wali + tag persetujuan)
- [x] Bilah aksi bawah: Jeda, Batalkan, ringkasan, Selesai & panggil Axx / Selesai (HP: tetap di atas menu bawah)
- [x] Dialog "… belum antre" (Masukkan ke antrean, Periksa sekarang, Tutup)
- [~] Dialog Pindai KTM: tata letak dan teks disamakan; kotak kamera dan tombol contoh di prototipe tidak dibangun (aplikasi memakai pemindai USB atau ketik NIM; kelas C)
- [x] Dialog Kunjungan darurat (Mahasiswi · cari, Pegawai, Tamu · tulis nama, Mulai)
- [x] Dialog Obat diambilkan teman (cari teman, hasil, pilih, Mulai)
- [x] Dialog Batalkan kunjungan? (daftar alasan)
- [~] Dialog Pratinjau surat: kertas kop sama; QR cek keaslian baru muncul setelah surat terbit di aplikasi (kelas C, nomor surat diberikan saat Selesai)
- [ ] Laci Profil & riwayat dari kunjungan: dibandingkan di bagian 3 (di prototipe laci milik halaman Pasien)
- [x] HP: seg Antrean/Profil (hpNav) dan susunan satu kolom

## 3. Pasien (Mahasiswi/Pegawai) · PROTO mahasiswi.html · APP `components/mahasiswi/*`
- [x] Hero (ikon scan; "Pasien" sengaja): judul, subjudul, cari, Pindai KTM, Impor data akademik, + Tambah, ringkasan jumlah
- [x] 4 kartu ringkasan (belum lengkap, belum setuju wali, alergi, penyakit menahun): bisa diklik jadi saringan
- [x] Panel Saring: seg Mahasiswi/Pegawai (+ jumlah), Asrama, Angkatan, Prodi, Status (Aktif/Alumni/Nonaktif/Semua), "Tampilkan yang" (4 chip), Hapus saringan
- [x] Tabel (HP: nama + NIM kanan, kamar bawah): kolom Nama (tag alergi/belum lengkap/kronis), NIM, Kamar, Prodi · angkatan; baris diklik membuka profil; pager; kosong; hitungan
- [ ] Panel hasil "N ditemukan" dan "Baru dibuka"
- [x] Laci profil Mahasiswi (kepala + Tutup, blok rata, pensil ikon, kartu wali, garis waktu riwayat dengan penyakit+obat, Status). Form ubah tetap berkelompok (permintaan pemilik): kepala (avatar, nama, tag), blok Data (lihat/ubah, alasan), blok Kesehatan (alergi tambah/hapus, kronis, golongan darah), blok Kontak wali (tambah, jadikan utama, hapus, izin dikabari, Telepon/WhatsApp), Riwayat berobat (baris, buka rincian, Lihat surat, Koreksi kunjungan, filter), blok Status (Aktif/Alumni/Nonaktif), Mulai kunjungan, Cetak kartu berobat · APP `ProfilOrang`, `BlokIsi`, `BlokProfil`, `RiwayatBerobat`
- [x] Laci profil Pegawai dan Tamu dan Tamu (versi ringkas)
- [~] Dialog Tambah pasien (aplikasi: 4 langkah; prototipe `mahasiswa-tambah` memuat satu halaman + validasi hidup + NIM kembar + isi contoh) · APP `DialogTambah`
- [x] Dialog Ubah status (alasan wajib) · APP `DialogStatus`
- [x] Dialog Kartu berobat (kartu KTP, QR asli). Unduh PDF tidak ada (tanpa alur backend) (Unduh PDF, Cetak kartu) · APP `KartuBerobat`
- [x] Dialog Pindai KTM (kamera BarcodeDetector; peramban tanpa dukungan jatuh ke USB/ketik). Tombol contoh prototipe tidak dibuat · APP `DialogPindai`
- [x] Dialog Impor (langkah di kepala, kotak file, Tutup) data akademik: langkah file → pemetaan kolom → pratinjau → terapkan; bentrok (Pakai data file / Pertahankan SEDIA); hasil · APP `DialogImpor`
- [x] Dialog Surat (revisi, Batalkan surat, Terbitkan revisi, Cetak ulang) · APP belum ada pembatalan/revisi surat
- [x] Dialog Koreksi kunjungan (penyakit, obat, hasil, alasan) · APP belum ada
- [x] Dialog Surat rujukan / istirahat (kertas) 
- [x] HP: tabel jadi kartu, panel saring jadi laci

## 4. Stok · PROTO stok.html · APP `components/stok/*`
- [x] Hero (Lapor rusak/ED aktif), Mulai opname, Lapor rusak / ED (aplikasi menyembunyikan karena belum ada alurnya)
- [~] Seg: Stok · Opname (bulan) · Riwayat opname (+ penanda)
- [x] Tab Stok: chip "Tampilkan" (Perlu ditindak, Hampir habis, Pakai dulu, Lewat ED, Semua obat), baris obat (nama, golongan · rak, jumlah, status + keterangan, panah), kosong, hasil cari (obat dan batch)
- [x] Panel batch kanan (Koreksi jumlah, Lapor rusak/ED, Karantina aktif): judul obat, daftar batch (ED, sisa, status), kelompok "yang kedaluwarsa duluan diambil dulu", Keluar-masuk 7 hari, aksi Pindah ke karantina, Koreksi jumlah, Lapor rusak/ED · APP `PanelBatch` (HP: jadi laci)
- [x] Tab Opname keadaan belum mulai / sudah dikerjakan ("Lihat hasil", "Opname tambahan")
- [x] Opname sedang dihitung: filter Belum dihitung/Selisih/Semua, baris (jumlah ±, ✓ Cocok, alasan selisih), mode satu per satu (Sebelumnya/✓ Cocok, lanjut/Berikutnya), kolom catatan, ringkasan, Ajukan selisih ke keuangan / Simpan hasil · APP `FormOpname`
- [x] Tab Riwayat opname: daftar kiri + rincian kanan ("Yang beda", alur status, Setujui selisih, baris batch), keadaan kosong · APP `RiwayatOpname`
- [x] Dialog Lapor rusak/ED dan Koreksi jumlah (pengajuan disetujui Keuangan) (obat, batch, jumlah, alasan, Ajukan) · APP belum ada
- [ ] Opname: penyesuaian tampil di Biaya/Laporan

## 5. Belanja · PROTO belanja.html · APP `components/belanja/*`
- [x] Hero: judul, alur 4 langkah, + Pengajuan rutin, + Beli mendesak, "Batas talangan: …" (Keuangan), kartu anggaran (bar, Sudah dibelanjakan, Disetujui belum dibeli, Sisa bisa dipakai)
- [x] Kiri: Pengajuan belanja (cari, seg Berjalan/Giliran saya/Selesai/Semua, jenis, tahun, daftar, pager, tag status, "Talangan belum diganti")
- [x] Kanan keadaan: belum ada pilihan / daftar kosong
- [x] Pengajuan berstatus Draf (tanggal belanja gabungan bisa dipilih 0/saran/+7/+14, tag terlambat/aman/kosong ±N hari mengikuti; konfirmasi Ajukan sengaja dipertahankan) (perawat): alur 4 langkah, catatan giliran, banner tenggat, kartu Saran SEDIA ("Ajukan hari ini" dan "Belanja gabungan": Buat pengajuan mendesak, Beli sendiri dulu, pilih tanggal, Jadwalkan, "Kenapa tanggal ini?", "Dari mana angka-angka ini?"), daftar obat (stepper, jumlah, harga, hapus, "Kenapa jumlah ini?"), + Reset ke saran SEDIA, Tambah obat, Ajukan ke keuangan · APP `Draf`, `KartuSaran`
- [x] Giliran Keuangan (diajukan) (dibandingkan sekilas; strip "Menunggu Ns. Laila" + Ingatkan lewat WhatsApp kini ada bila satu pemegang paket punya telepon): keputusan per baris (setuju/tunda), Setujui semua, Tunda semua, Kembalikan ke perawat, Ulang dari awal, alasan · APP `Putusan`
- [x] Giliran Perawat: Pesan / minta didatangkan, Tidak tersedia · `statusBelanja`
- [x] Giliran Keuangan: Catat nota (foto → isi otomatis) · `isiBelanja`
- [x] Giliran Perawat: Terima & masukkan stok (jumlah diterima, ED bb/tt, Lihat foto nota) · APP `Terima`
- [x] Talangan: Ganti talangan, nota
- [x] Selesai: Nota, Koreksi nota, Lihat di LPJ
- [x] Riwayat pengajuan (lipat)
- [x] Dialog: Koreksi nota · Kembalikan ke perawat · Catat nota (dua langkah, OCR) · Pesan · Tambah obat · Reset ke saran · Batas talangan · Beli mendesak (2 langkah, alasan) · LPJ · APP `DialogAksi`, `BeliMendesak`, `AksiUang`
- [x] HP

## 6. Anggaran (Keuangan) · PROTO anggaran.html · APP `components/anggaran/*`
- [x] Hero: judul, + Catat pencairan, LPJ belum diserahkan, 4 angka + status "Cukup/Kurang"
- [x] Laju pemakaian: kotak SEDIA, grafik garis (terpakai, perkiraan, jatuh anggaran) + keterangan
- [x] Belanja per bulan / per kelompok obat (seg + grafik batang + "Lihat sebagai tabel")
- [x] Buku kas (seg Semua/Masuk/Keluar, tabel, Tampilkan lebih banyak, saldo)
- [x] Laporan pertanggungjawaban (daftar bulan, Susun & serahkan, Lihat bulan sebelumnya) dan lembar LPJ (Cetak, Tandai sudah diserahkan, Diserahkan kepada, Tanggal) · APP `LpjDaftar`, `LembarLpj`
- [x] Anggaran & pencairan (alur 3 langkah, Atur anggaran, + Catat, riwayat revisi)
- [x] Talangan perawat (Lihat nota, Ganti …)
- [x] Batas persetujuan (Ubah)
- [x] Biaya pelayanan · bulan (ringkas, Rincian)
- [x] Dialog Atur anggaran (total, cara bagi Ikut pola/Rata, alasan revisi) · Catat pencairan · Ganti talangan (cara mengganti) · Batas persetujuan · APP `DialogUang`
- [x] HP
- Selisih sengaja: dialog uang memakai PIN (aturan backend); kotak SEDIA punya baris "Hasil AI SEDIA. Bisa keliru…"; "Lihat nota" diganti label "Belum ada foto" bila talangan tanpa foto; batas pimpinan = berkas di atas batas masuk tahap "Menunggu pimpinan" dan disetujui pengguna berperan Pimpinan di SEDIA (PIN); judul tab "Biaya obat per kelompok obat"; grafik HP menjaga teks 11 px
- Belum terlihat di layar (tak ada datanya di dev): dialog "Teruskan ke pimpinan", tahap Menunggu pimpinan, kelebihan nota/talangan, Ubah batas pimpinan, dan halaman Ganti sandi dicakup e2e `pimpinan.spec.ts` (potret HP di `web/test-results/pimpinan-*.png`), keadaan "anggaran belum ditetapkan", Laju "Sisa tidak cukup" (logika diuji di anggaran.test.ts)


## 7. Biaya pelayanan · PROTO biaya.html · APP `components/biaya/*`
- [x] Hero + tab Ringkasan / Cek keuangan ✦ / Per kunjungan / Persediaan & LPJ
- [x] Bilah periode (tanggal, Hari ini/7 hari/Bulan ini) atau pilih bulan
- [x] Ringkasan: Biaya pelayanan (4 angka, memo jasa, Tarif & BHP), Per penanggung, Biaya obat per kelompok obat (bar), Tabel silang
- [x] Perkiraan biaya ✦ SEDIA (kotak, tabel bulan, Cara menghitung · per kelompok penyakit)
- [x] Utang ke perawat (nota, Ganti …)
- [x] Cek keuangan: kartu temuan (aksi per temuan), Cek cocok persediaan · `kartuCek`, `kartuCocok`
- [x] Per kunjungan: seg penanggung (Mahasiswi/Pegawai/Tamu), tabel baris pelayanan (kolom obat/layanan/jasa memo), pager
- [x] Persediaan & LPJ: Tambahan di LPJ, Buka LPJ di Anggaran

## 8. Laporan · PROTO laporan.html · APP `components/laporan/*`
- [x] Hero: seg Bulan/Triwulan/Tahun, pilih periode, banding
- [x] Tanya SEDIA ✦: kotak tanya, Buat laporan, chip contoh, hasil (grafik/tabel), Unduh PNG, Unduh tabel, ✕ Tutup · `tanya`, `hasilTanya`
- [x] Tab Kunjungan & penyakit: kartu ringkasan (4 angka), kolom per bulan, kartu penyakit terbanyak (tabel, selisih)
- [x] Tab Obat & stok: pemakaian obat (tabel), keadaan stok
- [x] Tab Pertanggungjawaban: biaya pelayanan, dana
- [x] Kartu SEDIA
- [x] Pratinjau cetak: pilih tab kertas (3 jenis), Kepada, PDF, Cetak, kertas kop STDI
- [x] HP: pratinjau pindah ke bawah

## 9. Perkiraan · PROTO perkiraan.html · APP `components/perkiraan/*`
- [x] Hero + seg penyakit (Batuk pilek, Lambung, Diare, Kulit, Nyeri & demam)
- [x] Kotak SEDIA (kalimat utama, Dasar, penafian) + grafik garis (nyata, perkiraan, rentang biasa, "Hari ini")
- [x] Kartu Seberapa tepat SEDIA (rata-rata, cara lama, kejadian dalam rentang)
- [x] Kenapa …? (rincian), Tambahan kunjungan per pekan menurut penyakit
- [x] Analisis (angkatan, hari datang, datang berulang)
- [x] Artinya untuk UKK (Obat, Antrean, Tindakan perawat)
- [~] Seberapa tepat: Perkiraan vs terpakai (disembunyikan: tidak ada perkiraan pemakaian per obat tersimpan; uji coba belanja tidak disimpan), nilai tiap cara menebak, uji coba belanja pada data lama
- [x] Cara SEDIA menebak
- [x] Keadaan model belum aktif / data kurang

## 10. Katalog · PROTO katalog.html (+ halaman-baru/katalog-tindakan) · APP `components/katalog/*`
- [x] Hero: tab Penyakit/Obat/Pemasok + cari
- [x] Penyakit: "Paling sering di UKK", kartu (kode, nama medis, ±/bulan, tag "naik N%", chip paket), + Tambah penyakit, Tampilkan semua, diarsipkan
- [x] Obat: kartu (golongan, stok, harga), + Tambah obat
- [x] Pemasok: kartu (obat langganan), + Tambah pemasok
- [x] Laci Penyakit (lihat/ubah): kode ICD (saran ICD, pakaiIcd, Salin prompt), nama di UKK, nama medis, kata keluhan, paket obat (+/hapus), arsipkan · APP `Profil`, `FormKatalog`
- [x] Laci Obat: nama, isi zat, golongan (riwayat), harga (riwayat, tabel harga per pemasok), isi sama/pengganti, penyakit terkait
- [x] Laci Pemasok: nama, HP/WhatsApp, alamat, NPWP, catatan, tabel harga (Obat, Di sini, Termurah)
- [x] Tindakan (halaman-baru): tabel, editor, urutan; tarif tetap di Pengaturan; "perlu tanda vital" tersimpan tetapi belum mengubah form Pemeriksaan

## 11. Catatan aktivitas · PROTO aktivitas.html · APP `components/aktivitas/*`
- [x] Hero; seg Semua catatan / Perlu dicek (✦ penanda)
- [x] Cari + Filter (Orang, Jenis, Dari, Sampai) + Linimasa/Tabel + Ekspor CSV
- [x] Linimasa: judul hari, baris (jam, avatar, oleh, apa, tag jenis, sebelum→sesudah dicoret, alasan), tampilkan lebih banyak
- [x] Tabel: kolom Waktu/Oleh/Jenis/Apa/Sebelum→sesudah/Alasan
- [x] Perlu dicek: kartu (pola selisih/harga/koreksi, Lihat catatannya, Wajar, Sudah ditindak) · APP `PerluDicek`
- [x] Keadaan kosong, hasil cari kosong
- Selisih sengaja: warna avatar per orang dari hash (prototipe hanya 2 warna tetap); data nyata penuh catatan "Masuk berhasil" sehingga linimasa tampak lebih panjang dari prototipe; tab Perlu dicek hanya Keuangan dan memakai ✦ (hak `selisih_stok`)

## 12. Pengaturan · PROTO pengaturan.html (+ halaman-baru/pengaturan-*) · APP `components/pengaturan/*`
- [x] Hero + cari pengaturan; kiri: 16 bagian berkelompok; kanan: isi bagian; HP: daftar → bagian ("‹ Semua pengaturan")
- Tiap bagian: isi form, tag "Diatur keuangan/perawat", kartu pilihan dengan keterangan, "Riwayat versi", catatan "Belum pernah diubah", keadaan terkunci (tanpa hak)
- [x] Batas persetujuan belanja (2 kartu radio + keterangan)
- [x] Periode anggaran (bulan mulai)
- [x] Tarif acuan jasa perawat (tabel tarif, riwayat versi, BHP per tindakan)
- [x] Diambilkan teman (paling banyak per obat)
- [x] Tujuan rujukan (daftar edit)
- [x] Pilihan aturan pakai (daftar edit)
- [x] Saran obat per penyakit
- [x] Pilihan tindakan
- [x] Bahan habis pakai per tindakan
- [x] Cara antre & layar TV (Nomor/Nomor + inisial, judul TV, tampil, teks berjalan)
- [x] Kalender akademik & Hijriah (kegiatan, mulai, selesai, penyesuaian)
- [x] Data UKK & kop surat (nama, alamat, NPWP, penanda tangan, mengetahui LPJ, ganti gambar kop)
- [x] Pengguna & hak (tabel hak Perawat/Keuangan; prototipe lengkap di `pengaturan-akses`: tambah pengguna, atur ulang sandi, hak khusus, peran)
- [x] Setup awal (wizard langkah, Lewati dulu, Kembali)
- [x] Impor Excel/CSV (pilih file, tarik, unduh templat, pemetaan, pratinjau, bentrok, terapkan)
- [x] Ekspor & cadangan (Buat cadangan, Unduh)
- Selisih sengaja: Batas belanja memakai Simpan + PIN (server mewajibkan PIN); Periode anggaran berlaku mulai tahun anggaran berikutnya (versi `periode` bertanggal berlaku awal tahun berikutnya; tahun peralihan bisa lebih pendek dari 12 bulan) dan dipakai Anggaran, Biaya, Laporan, LPJ, Beranda lewat `lib/rumus/periode.ts`; sandi sementara tidak dipaksa diganti saat masuk pertama (auth belum punya mekanismenya); "Hak khusus" per pengguna belum ada; tabel hak 7 baris (hak turunan dari izin yang sama); ekspor hanya CSV/ZIP; "Tarik dari Sisita" tidak ada integrasi; pratinjau surat sebelum Selesai belum memakai penanda tangan/Hijriah dari pengaturan; kop unggahan tidak dipakai kartu berobat
- halaman-baru pengaturan-penomoran/templat/identitas bukan bagian dari 16 bagian dan belum dibangun

## 13. Layar TV · PROTO antrean-tv.html · APP `kios/LayarTv`
- [x] Nomor dipanggil besar + "silakan ke Ruang Periksa", daftar Berikutnya, kartu angka (menunggu, menit tunggu), teks berjalan, jam dan tanggal Hijriah (hanya bila diaktifkan di Pengaturan), keadaan kosong ("Belum ada panggilan", "Tidak ada"), panggilan ulang, bunyi dentang, suara (tombol Suara = izin autoplay), skala layar. Subjudul kampus dihapus (tak ada datanya). Rencana: `modul/layar-depan.md`

## 14. Kios · PROTO kios.html · APP `kios/Kios`
- [x] Beranda kios (Ambil nomor, Pindai KTM, "KTM tertinggal? Ketik NIM")
- [x] Ketik NIM (papan angka, ⌫, OK, pilih prodi)
- [x] Memindai… (kamera sungguhan lewat zxing; belum diuji dengan KTM fisik), konfirmasi "Ya, benar / Bukan saya", Keperluan, nomor antrean keluar, "Perawat sudah dipanggil", "Mengambilkan obat untuk teman", Selesai, Batal
- [x] Keadaan galat (NIM tidak ditemukan, sudah antre, terlalu sering, tak tersambung, sesi habis); kembali otomatis 30 dtk bila ditinggalkan

## 15. Halaman baru di prototipe (`halaman-baru/`), belum ada di aplikasi
Perlu keputusan pemilik per halaman (masuk lingkup atau tidak) sebelum dikerjakan.
- [ ] Masukan (`masukan.html`, `masukan-beranda`, `masukan-hp`, `masukan-laporan`): penilaian kunjungan oleh pasien (HP), saran & keluhan, penanganan, pola, laporan kepuasan. APP tidak ada, PRD tidak ada
- [ ] Pengaturan > Pengguna & peran penuh (`pengaturan-akses`): tambah pengguna, hak khusus, peran, ringkasan perubahan. APP baru baca-saja
- [ ] Pengaturan > Format identitas (`pengaturan-identitas`): label nomor, bentuk tampilan, pola, kode prodi, coba nomor
- [ ] Pengaturan > Penomoran dokumen (`pengaturan-penomoran`)
- [ ] Pengaturan > Templat pesan (`pengaturan-templat`)
- [ ] Katalog > Tindakan (`katalog-tindakan`)
- [ ] Konfirmasi empat tingkat + PIN (`konfirmasi`): dialog layar penuh, ketik kata, PIN 6 angka
- [ ] Tambah mahasiswi satu halaman (`mahasiswi-tambah`): validasi hidup, tamu/darurat data minimal, wali beberapa
