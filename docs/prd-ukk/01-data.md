# Data — entitas, status, dan pemetaan ke skema

Gabungan bagian 7 semua `halaman/*.md`. Rincian kolom dan contoh nilai ada di halaman pemiliknya (kolom "Rinci di"). Skema sekarang: `web/src/db/schema/` (24 tabel). Aturan umum:

- Semua tabel punya `klinik_id` (kesiapan skala klinik, `00-README.md` §5).
- Tidak ada hapus. Data induk punya status aktif/arsip/nonaktif; transaksi punya Batal (alasan) atau Koreksi (baris baru yang merujuk baris lama).
- Rupiah disimpan sebagai bilangan bulat (`bigint`). Tanggal disimpan dengan zona waktu fasilitas (`klinik.zona_waktu`); "hari ini" dihitung di zona itu, bukan UTC (bug prototipe `aktivitas.html` pil Hari ini).
- Setiap perubahan menulis `catatan_aktivitas` (tabel sudah ada) dengan `jenis`, `apa`, `sebelum`, `sesudah`, `alasan`, dan tanda `isi_klinis` (baru) untuk privasi Keuangan.
- Label "Mahasiswi", "NIM", "Asrama", "Kamar", "Prodi", "Angkatan", "Lemari" adalah label per fasilitas; kolom memakai nama umum.

## 1. Orang dan akses

| Entitas | Kolom inti | Skema sekarang | Rinci di |
|---|---|---|---|
| **Pengguna** | nama lengkap, nama pendek ("Ns. Laila", "Pak Wisnu"), jabatan, inisial, username, sandi, PIN, peran, aktif | `pengguna` ada (sandi, PIN, kunci gagal masuk). Tambah: nama pendek, jabatan. `paket`/`izinOverride`/`lihatRupiah`/`pins`/`dokter`/`apotekerPj` tidak dipakai UI sekarang; jangan dihapus | `kerangka.md` §Masuk, `pengaturan.md` |
| **Peran** + **Hak** | dua peran bawaan; 12 hak persis `pengaturan.html:121` (`HAK`) | `paket.izin` (jsonb) bisa dipakai sebagai tabel peran; kunci izin diganti 12 hak baru | `pengaturan.md` §7 |
| **Sesi**, **Percobaan masuk** | tetap | ada | `kerangka.md` |
| **Notifikasi** | per pengguna, warna, judul, keterangan, halaman tujuan | `notifikasi` ada; tambah warna/tingkat. Isi dihitung dari data, bukan teks tetap | `kerangka.md` |

## 2. Pasien dan kunjungan (baru seluruhnya)

| Entitas | Kolom inti | Rinci di |
|---|---|---|
| **Pasien** | jenis (mahasiswi · pegawai · tamu), nomor identitas (NIM / kode pegawai `P-014`), nama, unit (prodi / jabatan), angkatan, tempat tinggal (asrama, kamar), status (Aktif · Alumni · Nonaktif), tempat & tanggal lahir, alamat, gol. darah, alergi obat, kondisi kronis, sumber (impor akademik / tambah manual), terakhir diimpor | `mahasiswi.md` §7 |
| **Wali** | pasien, urutan, hubungan (14 pilihan `HUBUNGAN`), nama tanpa sapaan, HP (`08…`, 10–13 angka), setuju dikabari | `mahasiswi.md` §7 |
| **Antrean** (per hari) | tanggal, nomor (seri A biasa · D darurat · W diambilkan teman, urut per seri), pasien, keperluan (Berobat · Kontrol · Surat keterangan · …), jam ambil, status (Menunggu · Dipanggil · Dilewati · Selesai · Batal), kali dipanggil, diambil oleh (NIM teman, untuk W) | `kios.md` §7, `pemeriksaan.md` §7 |
| **Kunjungan** | pasien, nomor antrean, mulai/selesai, tanda vital (suhu, tensi, nadi, napas, SpO₂, berat), keluhan, kode penyakit (1–2), catatan perawat, tindakan[], hasil (Pulang · Istirahat + surat · Rujuk), tujuan rujukan, kabari wali, status (Berjalan · Jeda · Selesai · Batal + alasan), darurat + alasan | `pemeriksaan.md` §7 |
| **Obat diberikan** | kunjungan, obat, batch (FEFO), jumlah, aturan pakai, asal (paket SEDIA / perawat), diberi sebagian (jumlah tak terlayani), pengganti dari obat | `pemeriksaan.md` §7 |
| **Surat keterangan** | nomor `SK-UKK/{tahun}/{bulan}/{urut}`, kunjungan, jumlah hari, mulai, keperluan, tulis keluhan ya/tidak, kode QR, status (Terbit · Dibatalkan, diterbitkan ulang sebagai nomor baru) | `pemeriksaan.md` §5, `mahasiswi.md` |
| **Baris pelayanan** | kunjungan, tanggal, penanggung, kelompok penyakit biaya, biaya obat, biaya layanan, nilai jasa — **tanpa nama dan diagnosis untuk Keuangan** (API memotong kolom) | `biaya.md` §7 |

## 3. Obat, stok, katalog

| Entitas | Kolom inti | Skema sekarang | Rinci di |
|---|---|---|---|
| **Obat** | nama, satuan, golongan (bebas · terbatas · keras), isi zat, lemari, aturan pakai bawaan, kemasan (kelipatan beli), stok minimum, VEN, kelas ABC (dihitung), kelompok obat biaya, status aktif/arsip | `obat` ada. Tambah: VEN, aturan bawaan, kelompok biaya, status arsip. `golongan` OOT dll. dan `lokasi` ruang periksa tidak dipakai | `katalog.md`, `stok.md` |
| **Pengganti** | obat → obat (isi sama / fungsi sama) | baru | `katalog.md` |
| **Batch** | obat, no batch, ED (bulan), jumlah awal, harga beli, asal (berkas belanja / opname), karantina | `batch` ada; status layar dihitung (§1.1 `02-rumus.md`) | `stok.md` |
| **Mutasi stok** | batch, jenis (diberikan · diterima · opname · rusak/ED · musnah · koreksi), jumlah bertanda, dokumen, waktu, oleh | `mutasi_stok` ada; cek enum `jenis_mutasi` | `stok.md` |
| **Opname** | judul, tanggal, lingkup (semua / per lemari), oleh, status (Menunggu persetujuan · Disetujui · Ditolak), disetujui oleh/kapan | baru | `stok.md` §7 |
| **Selisih opname** | opname, batch, menurut catatan, di lemari, alasan (5 pilihan), catatan | baru | `stok.md` |
| **Lapor rusak / ED**, **Koreksi jumlah** | batch, jumlah, alasan, status persetujuan | baru | `stok.md` §5 |
| **Penyakit** | kode ICD-10, nama UKK, nama medis, kata keluhan pemicu, status aktif/arsip | `icd10_ref` + `diagnosa_sinonim` (desain 12 Nov) | `katalog.md` |
| **Paket saran obat** | penyakit → (obat, jumlah); obat keras tidak pernah disarankan untuk perawat | baru | `katalog.md` |
| **Kelompok penyakit** | nama, awalan ICD | `kelompok_penyakit` ada; lihat `03-belum-jelas.md` B1 | `perkiraan.md` |

## 4. Uang (Belanja obat + Anggaran & kas, satu model)

| Entitas | Kolom inti | Skema sekarang | Rinci di |
|---|---|---|---|
| **Tempat beli (pemasok)** | nama, jenis (Apotek · PBF), NPWP (15/16 angka), HP/WA, alamat, cara kirim, cara pesan, cara bayar, hari & jam buka, minimal belanja, catatan, aktif/arsip | `pemasok` ada; tambah NPWP, cara kirim/pesan/bayar, jam buka | `katalog.md` |
| **Harga tempat beli** | obat, tempat beli, harga, mulai, oleh | `katalog_pemasok` ada (tambah riwayat) | `katalog.md` |
| **Berkas belanja** | nomor `PB-{yymm}-{urut}`, jenis (rutin · mendesak · talangan), judul, alasan, tahap (Draf · Diajukan · Disetujui · Dibelanjakan · Diterima · Selesai · Dibatalkan), jejak tahap (siapa, kapan), batas ajukan | baru | `belanja.md` §7 |
| **Baris belanja** | berkas, obat, jumlah usulan, asal (SEDIA ✦ / perawat), alasan, keputusan (Disetujui · Dikurangi · Ditunda) + alasan, jumlah disetujui, status beli (belum · dibeli · tidak tersedia), jumlah diterima, ED diterima | baru | `belanja.md` |
| **Nota** | nomor `NT-{yymm}-{urut}`, berkas, tempat beli, tanggal, nilai, sumber uang (Dana belanja · Talangan perawat), foto, hasil baca foto ✦ (mentah + diperiksa), koreksi dari nota | baru | `belanja.md`, `anggaran.md` |
| **Talangan** | nota, dibayar oleh, dibayar pada, diganti pada, diganti oleh | baru | `belanja.md`, `anggaran.md` |
| **Anggaran versi** | tahun, nomor (0 = awal, 1.. revisi), nilai, pembagian (ikut pola / rata), tanggal, oleh, alasan; versi lama tidak ditimpa | baru | `anggaran.md` |
| **Dana masuk** | tanggal, keterangan, jumlah, dicatat oleh | baru | `anggaran.md` |
| **LPJ bulanan** | tahun, bulan, diserahkan pada, diserahkan kepada | baru | `anggaran.md` |
| **Tarif versi** | berlaku mulai, BHP per tindakan, jasa dasar, jasa per tindakan, oleh | baru | `biaya.md` |
| **Pengaturan uang** | periode anggaran (bulan mulai), batas talangan / persetujuan (satu nilai, bukan tiga salinan) | `klinik` / tabel pengaturan baru | `pengaturan.md` |

Satu sumber untuk **terpakai, komitmen, sisa**: `02-rumus.md` §4. Semua halaman (Beranda, Belanja, Anggaran, Biaya, Laporan) membaca fungsi yang sama.

## 5. Perkiraan dan AI

Tabel worker yang sudah ada tetap: `riwayat_kunjungan`, `diagnosa_sinonim`, `kalender_kejadian`, `agg_kunjungan_mingguan`, `agg_pemakaian_harian`, `perkiraan`, `backtest`, `model_registry`, `faktor_kelompok`, `job_run`. Baru:

| Entitas | Untuk |
|---|---|
| **Kebutuhan obat** (per obat: d, σd, L, σL, cadangan, titik pesan, isi sampai, jumlah saran, batas ajukan) | Stok, Belanja, Perkiraan (`02-rumus.md` §3) |
| **Simulasi belanja** (hari kosong, nilai rata-rata stok, SEDIA vs cara lama) | Perkiraan › Seberapa tepat |
| **Pola tidak biasa** (jenis, tingkat, kalimat, tindak lanjut ditandai) | Catatan aktivitas |
| **Kalender akademik** | `kalender_kejadian` ada; Pengaturan › Kalender menulisnya |

## 6. Pengaturan fasilitas

`klinik` ada. Tambah: label fasilitas (orang, tempat tinggal), format nomor identitas, data UKK & kop surat (nama, alamat, gambar kop, penanda tangan), cara antre, teks layar TV, tampilan nomor (nomor saja / nomor + inisial), tujuan rujukan, aturan pakai, tindakan, batas diambilkan teman (obat bebas, maks jumlah), jadwal cadangan. Rinci: `pengaturan.md` §7.

## 7. Tambahan 15 Nov (`04-fitur-tambahan.md`)

| Entitas | Kolom inti | Rinci di |
|---|---|---|
| **Tenant** | nama lembaga, status, modul aktif per fasilitas | §9 |
| **Peran**, **Hak peran**, **Hak khusus pengguna** | nama peran, bawaan/buatan; (peran, hak, tingkat); (pengguna, hak, tambah/cabut, alasan) | §1 |
| **Pengaturan keamanan** | ambang besar, ambang sangat besar, tingkat per aksi, kunci layar menit | §2 |
| **Format penomoran** (berversi) | jenis dokumen, susunan pil (jsonb), pemisah, ulang tiap, berlaku mulai | §3; urut tetap di `nomor_dokumen` |
| **Format identitas** | jenis pasien, label, regex, bentuk tampilan, peta grup; tabel kode unit/prodi | §4 |
| **Templat pesan** (berversi) | kejadian, isi dengan variabel, berlaku mulai; **Pesan terkirim** (templat, penerima, oleh, kapan) | §5 |
| **Tindakan** | nama, kategori, ICD-9-CM, BHP (barang + jumlah), tarif berversi, hak, tombol cepat, status | §6 |
| **Penilaian** | token kunjungan, skor 1–5, chip, komentar, tanpa nama | §7 |
| **Keluhan** | kategori, isi, foto, kontak, tanpa nama, status, tindak lanjut, balasan | §7 |
| **Katalog global vs lokal** | baris platform (hanya baca) + penimpaan per fasilitas | §9 |
