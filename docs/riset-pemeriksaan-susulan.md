# Riset: riwayat pemeriksaan, input susulan, dan impor catatan tulis tangan

Status: tahap 0–7 selesai. Q-S1–Q-S4 memakai usulan (disetujui Fariq 27 Nov 2026). Mockup: `docs/mockup/pemeriksaan-susulan/pemeriksaan-susulan.html`.
Tanggal: 2026-11-27. Branch: `riset-kewenangan-klinis`.

**Tiga fitur wajib, tidak boleh hilang di tahap mana pun:**
1. **Riwayat pemeriksaan** (siapa diperiksa kemarin/minggu lalu, apa diagnosis & obatnya).
2. **Input susulan** (kunjungan yang terjadi kemarin/di kamar, dicatat belakangan dengan tanggal sebenarnya).
3. **Impor catatan tulis tangan** (buku/lembar kunjungan → SEDIA tanpa ketik ulang satu per satu).

## 0. Batasan

- Stack: Next.js + Postgres (`web/`), worker Python (OCR RapidOCR sudah ada, `POST /ocr`). Mockup: satu HTML statis, gaya `docs/mockup/sedia-mockup.html`.
- Peran: hanya Perawat (Ns. Laila). Keuangan tidak melihat diagnosis.
- Sudah ada, dipakai ulang: riwayat per orang di laci Mahasiswi (`prd-ukk/halaman/mahasiswi.md` blok F, saringan Hasil/Penyakit/Tanggal); Koreksi kunjungan (isi lama dicoret, tidak dihapus); impor data akademik (pola: tebak kolom → pratinjau → bentrok → Terapkan); baca foto nota/label (OCR + model teks).
- Celah: Pemeriksaan hanya "hari ini"; `kunjungan.tanggal` tidak bisa diisi mundur; impor riwayat (`POST /impor/riwayat`, `riwayat_kunjungan`) hanya untuk data lama perkiraan, bukan kerja harian.
- Aturan rekam medis (Permenkes 24/2022): pencatatan boleh terlambat bila waktu pelayanan dan waktu pencatatan disimpan terpisah dan jejaknya jelas; koreksi tidak menghapus.

## 1. Pengguna

**Utama: perawat UKK asrama putri** (Ns. Laila). Satu orang, kadang dua shift. Bukan orang IT, terbiasa HP dan buku.

Rutinitas (asumsi, perlu divalidasi):
- Pagi–siang: mahasiswi datang ke UKK, antre, diperiksa di meja → pola yang sudah dilayani SEDIA.
- Sore–malam / jam kuliah: dipanggil ke kamar (demam, pingsan, haid berat). Bawa tas obat. Pasien tidak bawa HP/KTM. **Catat di buku saku/kertas.**
- Malam atau besok pagi: salin catatan ke laptop UKK. Saat ini tidak ada tempat untuk tanggal kemarin.
- Kapan saja: musyrifah/wali bertanya "anak ini kemarin sakit apa?", "minggu ini siapa saja yang ke UKK?".

Sekunder: musyrifah (menanyakan, tidak membuka aplikasi), pengelola (Laporan; butuh data lengkap termasuk kunjungan kamar).

Keluhan (kata pengguna, dari Fariq): "masih hanya on the spot aja", "belum bisa melihat siapa yang datang kemarin, riwayat apa", "keliling kamar, mereka ga bawa hp", "ditulis tangan dulu", "agak ribet".

### Kosakata

| Pakai | Jangan |
|---|---|
| Pemeriksaan, kunjungan | visit, encounter, sesi |
| Riwayat pemeriksaan | log, histori, rekam jejak |
| Catat susulan | backdate, post-date, entri retroaktif |
| Tanggal periksa | tanggal transaksi, timestamp |
| Dicatat pada | created_at, waktu input |
| Periksa di kamar / di UKK | mode lapangan, kunjungan rumah |
| Salin dari buku / Foto catatan | impor OCR, ekstraksi |
| Kemarin, minggu ini | H-1, periode |

## 2. JTBD

| Kode | Pekerjaan | Hambatan sekarang | Hasil | Ukuran berhasil |
|---|---|---|---|---|
| R1 | Saat ditanya musyrifah "kemarin siapa saja yang ke UKK?", saya ingin melihat daftar per hari, supaya bisa menjawab tanpa membuka buku | Pemeriksaan hanya hari ini; riwayat hanya per orang | Daftar pemeriksaan tanggal mana pun | Jawab dalam < 30 detik |
| R2 | Saat memeriksa, saya ingin tahu kunjungan terakhirnya, supaya tahu keluhan berulang atau obat yang sudah diberi | Harus buka laci profil | 3 kunjungan terakhir di kartu pasien | Terlihat tanpa klik tambahan |
| S1 | Setelah keliling kamar semalam, saya ingin mencatat kunjungan dengan tanggal & jam sebenarnya, supaya stok, laporan, dan surat benar | Tanggal terkunci hari ini; tidak masuk antrean | Kunjungan tersimpan dengan tanggal periksa lampau, tanda "susulan" | Satu kunjungan < 1 menit, tanpa memakai antrean |
| S2 | Saat mencatat susulan, saya ingin obat yang saya berikan mengurangi stok, supaya isi tas obat dan stok cocok | Obat keliling tidak tercatat → stok selisih | Stok berkurang, kartu stok bertanggal periksa | Opname tidak selisih karena keliling |
| I1 | Saat buku saku berisi 5–15 kunjungan, saya ingin memasukkan semuanya sekaligus, supaya tidak mengetik satu per satu | Tidak ada alat | Tabel banyak baris atau foto halaman buku → pratinjau → simpan | 10 kunjungan < 5 menit |
| I2 | Saat ada data lama (Excel/buku tahun lalu), saya ingin memasukkannya, supaya riwayat dan perkiraan lengkap | `POST /impor/riwayat` belum punya layar perawat | Impor berkas dengan pratinjau | Tanpa bantuan teknisi |
| A1 | (Pengelola) Saat membaca laporan, saya ingin tahu mana yang dicatat susulan, supaya tidak curiga data dimanipulasi | — | Penanda + Catatan aktivitas | Setiap susulan bisa dilacak |

Fitur tanpa JTBD: tidak ada.

## 3. HMW dan ide

**HMW-1: Bagaimana perawat bisa melihat pemeriksaan hari lain tanpa meninggalkan Pemeriksaan?**

| Ide | Paham | Dampak | Usaha |
|---|---|---|---|
| a. Pemilih tanggal + ‹ › di judul panel Antrean ("Hari ini" → "Kamis, 26 Nov") | tinggi | tinggi | rendah |
| b. Tab "Riwayat" baru di panel kiri, daftar beberapa hari dikelompokkan | sedang | tinggi | sedang |
| c. Halaman Laporan saja | rendah | sedang | rendah |
| **Pilih a+b ringan**: tombol "Riwayat" membuka daftar dikelompokkan per hari (Hari ini, Kemarin, 25 Nov…), dengan saringan tanggal/penyakit/kamar. Mirip membalik halaman buku. |

**HMW-2: Bagaimana mencatat kunjungan yang sudah terjadi tanpa mengacaukan antrean & stok?**

| Ide | Paham | Dampak | Usaha |
|---|---|---|---|
| a. Tombol "+ Catat susulan" di kepala → formulir Pemeriksaan yang sama + isian "Tanggal & jam periksa" + "Tempat: Di UKK / Di kamar" | tinggi | tinggi | rendah |
| b. Ubah tanggal di formulir biasa | tinggi | sedang | rendah — tapi mudah salah & tidak terlacak |
| c. Antrean khusus "keliling" | rendah | sedang | tinggi |
| **Pilih a.** Formulir sama (tidak belajar ulang), tidak masuk antrean/Layar TV, langsung Selesai. Batas mundur (usul 7 hari) jadi pengaturan. |

**HMW-3: Bagaimana memindahkan isi buku saku ke SEDIA secepat menulisnya?**

| Ide | Paham | Dampak | Usaha |
|---|---|---|---|
| a. "Rekap keliling": tabel banyak baris (nama/kamar, jam, keluhan, diagnosis, obat+jumlah) | tinggi | tinggi | sedang |
| b. Foto halaman buku → OCR + model teks mengisi tabel (a) → perawat cek | sedang | tinggi | sedang (OCR sudah ada) |
| c. Lembar cetak bergaris dengan urutan kolom sama layar | tinggi | sedang | sangat rendah |
| d. Impor Excel/CSV (data lama) dengan pola impor akademik | sedang | sedang | sedang |
| **Pilih a + b + c, dan d untuk data lama.** Semua berakhir di satu layar pratinjau yang sama: tiap baris dicocokkan ke mahasiswi (nama/kamar), baris ragu ditandai kuning, tidak ada yang tersimpan sebelum perawat menekan "Simpan semua". |

### Prinsip desain

1. Satu formulir pemeriksaan untuk semua cara (antre, susulan, rekap). Tidak ada formulir kedua yang berbeda isinya.
2. Tanggal periksa ≠ dicatat pada. Keduanya disimpan, keduanya terlihat di riwayat.
3. Susulan dan impor tetap mengurangi stok dan tercatat di Catatan aktivitas.
4. Meniru buku: daftar per hari, dibalik dengan ‹ ›.
5. Foto/OCR hanya mengisi; manusia yang memutuskan (tidak ada simpan otomatis).

## Keputusan (dulu pertanyaan terbuka)

- Q-S1: Batas mundur 7 hari; lebih dari itu wajib alasan. **Diputuskan.**
- Q-S2: Obat keliling dari stok UKK yang sama. **Diputuskan.**
- Q-S3: Isi buku saku: diasumsikan tanggal, jam, nama, kamar, keluhan, obat+jumlah. **[ASUMSI]**, minta foto satu halaman asli.
- Q-S4: Surat dari susulan bertanggal hari diperiksa; nomor urut menurut waktu dicatat. **Diputuskan.**
- Q-S5: Kewenangan: pemeriksaan di kamar tanpa dokter mengikuti batas `riset-kewenangan-klinis.md` §6.4b — sama dengan di UKK.

## 4. Audit (rancangan sekarang + mockup)

| Kode | Temuan | Berat | Bukti |
|---|---|---|---|
| A1 | Tidak ada cara melihat pemeriksaan hari lain dari Pemeriksaan | Tinggi | Panel "Antrean hari ini", tab Selesai hanya hari ini |
| A2 | Kunjungan di kamar tidak bisa dicatat: `tanggal` terkunci, wajib lewat antrean | Tinggi | `pemeriksaan.md` §3.3, alur Panggil → Selesai |
| A3 | Obat yang dibagikan saat keliling tidak mengurangi stok → opname selisih, perkiraan kurang | Tinggi | `kurangiStok` hanya dipanggil dari `selesai()` |
| A4 | Tidak ada jalan dari buku saku ke SEDIA selain mengetik satu per satu | Tinggi | — |
| A5 | `POST /impor/riwayat` tidak punya layar perawat; hanya untuk perkiraan | Sedang | `07-api-spec.md:211`, Q41 |
| A6 | Kartu pasien hanya "Belum pernah berobat"/teks pendek, riwayat butuh klik ke laci | Sedang | Tangkapan layar 27 Nov |
| A7 | Bila tanggal bisa diubah bebas, laporan bisa dimanipulasi tanpa jejak | Tinggi (risiko) | Permenkes 24/2022 |
| A8 | Pencarian pasien bergantung KTM; di kamar KTM tidak ada | Sedang | Tombol Pindai KTM dominan |
| A9 (mockup) | Nama ganda dari foto (mis. 3 "Maryam") bisa salah orang | Tinggi | Pratinjau baris 4 → dibuat wajib dipilih |
| A10 (mockup) | Antrean dan Riwayat jadi dua tab sejajar; perawat bisa lupa kembali ke antrean | Rendah | Diberi tombol "‹ Kembali ke antrean" |

## 5. Konsep solusi

Menu tidak bertambah. Semua di dalam **Pemeriksaan**:

| Temuan | Solusi | Letak |
|---|---|---|
| A1 | Tab **Riwayat** di samping Menunggu: daftar per hari, ‹ ›, rentang (Satu hari/7/30 hari), cari nama/kamar/penyakit, saring tempat. Ringkasan "N pemeriksaan · N di kamar · N dicatat susulan" | Panel kiri / halaman Riwayat |
| A6 | Kotak **Kunjungan terakhir** (3 baris) di kartu pasien + "Lihat semua riwayat" ke laci Mahasiswi. Tanda bila teman sekamar sakit serupa dalam 3 hari | Kartu Berikutnya |
| A2, A7 | **+ Catat susulan**: formulir pemeriksaan yang sama + Tanggal periksa, Jam, Tempat (Di UKK/Di kamar). Maks 7 hari tanpa alasan; > 7 hari wajib alasan; tidak boleh masa depan. Label "susulan · dicatat …" di semua riwayat | Kepala Pemeriksaan |
| A3 | Mutasi stok susulan bertanggal periksa (FEFO terhadap batch yang ada saat itu = batch sekarang; [ASUMSI] cukup) | Server |
| A4, A9 | **Salin dari buku**: tiga cara (ketik banyak baris, foto halaman, Excel/CSV) → satu tabel pratinjau; baris ragu kuning; nama ganda wajib dipilih; "Simpan semua" menolak bila ada baris kuning tanpa pilihan | Kepala Pemeriksaan |
| A5 | Cara Excel/CSV memakai jalur `riwayat_kunjungan` untuk data > 7 hari (data lama), dan `kunjungan` susulan untuk ≤ 7 hari | Server |
| A8 | Di susulan dan rekap, cari dengan nama/kamar; KTM tidak ditawarkan | Susulan |

## 7. PRD untuk agen

### 7.1 Ringkasan
Perawat UKK memeriksa juga di kamar asrama, tanpa KTM/HP pasien, dan mencatat di buku saku. SEDIA harus menerima pemeriksaan yang dicatat belakangan, menunjukkan riwayat per hari, dan menyalin isi buku. **Ketiga fitur (Riwayat, Catat susulan, Salin dari buku) wajib; jangan dihapus atau ditunda tanpa keputusan pemilik.**

### 7.2 Kosakata
Lihat §1 Kosakata. Semua teks UI WAJIB memakai kolom "Pakai". Jangan diterjemahkan.

### 7.3 Data
| Tabel / kolom | Isi |
|---|---|
| `kunjungan.tanggal` (timestamptz) | Waktu periksa sebenarnya. Boleh lampau ≤ `BATAS_SUSULAN_HARI` (pengaturan, bawaan 7) tanpa alasan |
| `kunjungan.dibuat_pada` | Waktu dicatat, otomatis, tidak bisa diubah |
| `kunjungan.tempat` | `ukk` / `kamar`, bawaan `ukk` |
| `kunjungan.sumber` | `antrean` / `susulan` / `salin_buku` / `impor_berkas` |
| `kunjungan.alasan_terlambat` | Wajib bila `dibuat_pada − tanggal > BATAS_SUSULAN_HARI` |
| `mutasi_stok.tanggal` | = `kunjungan.tanggal` untuk susulan |

Aturan:
- `sumber ≠ antrean` → tidak mendapat nomor antrean, tidak tampil di Layar TV, status langsung Selesai.
- `tanggal > sekarang` ditolak (server).
- Setiap susulan/salin menulis Catatan aktivitas: "Pemeriksaan susulan ${nama} ${tanggal}" atau "Salin dari buku: N pemeriksaan".
- Surat dari susulan: tanggal surat = `tanggal`; nomor urut menurut `dibuat_pada`.
- Koreksi tetap lewat alur Koreksi kunjungan yang ada (tidak ada ubah tanggal diam-diam).
- Agregat harian (`agg_pemakaian_harian`) dihitung ulang untuk tanggal susulan.

### 7.4 Halaman (perubahan pada Pemeriksaan)
1. **Tab Riwayat** — tujuan: jawab "siapa saja tanggal X". Isi: kelompok per hari terbaru dulu; baris = jam · nama · kamar · diagnosis · obat · hasil · label "Di kamar" · label "susulan · dicatat …". Kosong: "Tidak ada pemeriksaan pada rentang ini." Klik baris → laci profil.
2. **Kunjungan terakhir** di kartu pasien: 3 terakhir (tanggal, diagnosis, obat, hasil). Kosong: "Belum pernah berobat ke UKK."
3. **Catat susulan** — formulir pemeriksaan yang sama + Tanggal periksa, Jam, Tempat. Aksi utama "Simpan susulan".
4. **Salin dari buku** — tiga cara → tabel pratinjau (Tanggal, Jam, Tempat, Mahasiswi, Keluhan, Diagnosis, Obat · jumlah). Baris ragu kuning dengan sebab. Aksi utama "Simpan semua"; tak ada yang tersimpan sebelum itu. Foto memakai worker `POST /ocr` + model teks (pola baca foto nota). Diagnosis tebakan berlabel; perawat memastikan.

### 7.5 Kriteria terima
- Perawat menemukan semua pemeriksaan kemarin (termasuk di kamar) dalam < 30 detik.
- Satu susulan tersimpan < 1 menit tanpa KTM.
- Susulan 26 Nov mengurangi stok dan muncul di kartu stok bertanggal 26 Nov.
- Tanggal > 7 hari tanpa alasan ditolak; tanggal masa depan ditolak.
- Foto 4 baris → pratinjau; nama ganda tidak bisa disimpan sebelum dipilih.
- Riwayat dan Laporan menampilkan susulan pada tanggal periksa, dengan label susulan.
- Keuangan tidak melihat diagnosis di Riwayat (tab hanya untuk Perawat).

### 7.6 Jangan
- Jangan menyediakan ubah tanggal bebas di formulir biasa.
- Jangan simpan otomatis hasil OCR.
- Jangan masukkan susulan ke antrean atau Layar TV.
- Jangan salin angka antar halaman; jumlah di Riwayat dihitung dari `kunjungan`.

### 7.7 Asumsi
- Isi buku saku (Q-S3) [ASUMSI]; validasi dengan foto asli.
- FEFO susulan memakai batch yang ada sekarang [ASUMSI].
- Mode offline/PWA tetap di luar lingkup; susulan adalah jalan keluarnya untuk sekarang.

Mockup: `docs/mockup/pemeriksaan-susulan/pemeriksaan-susulan.html` (diverifikasi di browser: daftar riwayat 9 pemeriksaan/4 hari, tolak > 7 hari tanpa alasan, tolak nama ganda, HP 375px tanpa gulir samping; belum diuji dengan perawat).
