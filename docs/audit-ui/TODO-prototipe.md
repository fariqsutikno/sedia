# To-do: samakan tampilan dengan prototipe (per halaman dan per keadaan)

Dibuat 18 Nov 2026 (ringkasan; daftar lengkap per keadaan ada di [INVENTARIS.md](INVENTARIS.md)). Acuan: `sedia-prototipe/mockup/halaman/*.html` dan `halaman-baru/*.html`. Potret putaran ini ada di scratchpad sesi; ukur ulang dengan `docs/audit-ui/tangkap.cjs`.

Pelajaran: potret bagian atas halaman sudah dekat dengan prototipe, tetapi keadaan interaktif (form, dropdown, dialog, laci, keadaan berisi) belum pernah dibandingkan. Di situ kerusakan terjadi (Pemeriksaan). Jadi daftar ini per halaman DAN per keadaan.

Status: [x] selesai dibandingkan dan disamakan, [~] bagian atas dekat, keadaan lain belum, [ ] belum dibandingkan.

## Halaman utama
| # | Halaman | Prototipe | Status | Selisih yang terlihat / yang belum dicek |
|---|---|---|---|---|
| 1 | Pemeriksaan | pemeriksaan.html | [x] kartu kunjungan, dropdown cari, dialog belum antre | Belum: baris "Terakhir" di kartu BERIKUTNYA (butuh data), dialog Darurat/Pindai/Diambilkan teman/Surat/Batalkan, keadaan Diwakilkan dan Darurat |
| 2 | Beranda | beranda.html | [~] | Jarak kartu Antrean lebih lega 10-16px, kotak SEDIA punya paragraf peringatan tambahan (wajib), judul "Menunggu orang lain" tanpa garis bawah judul, grafik per jam tanpa batang karena data; keadaan berisi (antrean 7, chip kuning/biru) belum |
| 3 | Pasien | mahasiswi.html + halaman-baru/mahasiswa-tambah | [~] | Ikon Pindai KTM beda (kartu vs pemindai), hero +6px, padding kartu angka, tinggi baris tabel 41 vs 39; laci profil, dialog Impor, Tambah (sudah 4 langkah, prototipe satu halaman: perlu dibandingkan) |
| 4 | Stok | stok.html | [~] | Rak "Lemari A" belum tampil (data), tombol Lapor rusak sengaja disembunyikan, baris "Rp ... berisiko" tambahan; panel batch, Opname, Riwayat opname belum dibandingkan |
| 5 | Belanja | belanja.html | [~] | Prototipe punya kartu "Ajukan hari ini" dan "Belanja gabungan" (saran waktu), kotak SARAN dengan "Kenapa tanggal ini?"; app menampilkan keadaan draf lain. Perlu bandingkan di keadaan yang sama; dialog Pengajuan rutin/Beli mendesak/Talangan belum |
| 6 | Biaya | biaya.html | [~] | Padding sel tabel kiri 12 vs 4, tinggi baris 41 vs 39, tautan "Cara menghitung · per kelompok penyakit" belum ada; tab Cek keuangan, Per kunjungan, Persediaan & LPJ belum |
| 7 | Laporan | laporan.html | [ ] | Belum dibandingkan di putaran ini |
| 8 | Perkiraan | perkiraan.html | [ ] | Belum dibandingkan (data worker di dev) |
| 9 | Katalog | katalog.html + katalog-tindakan | [~] | Tag "naik 21%" (data perkiraan) belum ada, nama obat di chip paket lebih panjang dari prototipe ("Parasetamol 500 mg 10" vs "Parasetamol 10"); tab Obat, Pemasok, form tambah/ubah belum |
| 10 | Catatan aktivitas | aktivitas.html | [~] | Data dev didominasi "Masuk berhasil"; baris perubahan (sebelum → sesudah, Alasan) belum terlihat; Filter, Tabel, Perlu dicek belum |
| 11 | Pengaturan | pengaturan.html + pengaturan-* | [~] | Kartu pilihan tanpa baris keterangan dan tag "bawaan", teks ringkas ada di atas bukan di tiap pilihan, tidak ada "Riwayat versi", judul menu +2px; 16 bagian lain belum |
| 12 | Anggaran (Keuangan) | anggaran.html | [ ] | Belum dibandingkan di putaran ini |
| 13 | Layar TV | antrean-tv.html | [ ] | Belum dibandingkan di putaran ini |
| 14 | Kios | kios.html | [ ] | Belum dibandingkan di putaran ini |

## Komponen bersama (perbaiki sekali)
- Dialog dan laci: harus dirender di body, teks tidak mewarisi warna hero (sudah di Pemeriksaan; cek dialog lain yang berada di dalam hero).
- Dropdown cari Beranda dan Pasien.
- Tabel: padding sel, tinggi baris.
- Kartu radio pilihan (Pengaturan) dan stepper jumlah.

## Cara kerja per halaman
1. Bandingkan keadaan default, berisi, kosong, dialog, laci, dan HP.
2. Klasifikasi A (tampilan), B (butuh data baca), C (bentrok backend), D (ubah prototipe: tanya), E (bug).
3. Perbaiki, bukti (tsc, eslint, e2e, potret berdampingan), commit satu halaman per giliran.
