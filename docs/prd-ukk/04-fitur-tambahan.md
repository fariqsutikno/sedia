# Fitur tambahan dan aturan lintas halaman (keputusan Fariq, 15 Nov 2026)

Fitur di berkas ini **tidak ada di prototipe**, tetapi diminta Fariq. Bila berkas ini bertentangan dengan PRD halaman, berkas ini yang berlaku. Tampilan mengikuti gaya prototipe: kartu biru muda, tombol utama biru, saran SEDIA teal ✦, sentuhan ≥ 44px, satu tombol utama per layar.

Isi:
1. Peran dan hak yang bisa diatur
2. Konfirmasi berlapis (PIN, ketik ulang)
3. Penomoran dokumen yang bisa diatur
4. Format nomor identitas (NIM) lewat regex
5. Templat pesan WhatsApp
6. Daftar tindakan
7. Penilaian layanan dan saran/keluhan
8. Data mahasiswi wajib lengkap
9. Kesiapan SaaS multi-tenant
10. Fleksibilitas: yang harus bisa diatur, bukan ditulis di kode


## Cakupan MVP lomba (keputusan Fariq, 15 Nov 2026)

Untuk lomba, bangun versi ringkas. Setiap bagian di bawah diberi label **MVP lomba** atau **Sesudah lomba**. Yang berlabel *Sesudah lomba* **jangan dibangun** sekarang; struktur data boleh disiapkan hanya bila disebut di kolom MVP. Mockup lengkap tetap jadi acuan versi produk (`sedia-prototipe/mockup/halaman-baru/`).

| § | Fitur | MVP lomba | Sesudah lomba |
|---|---|---|---|
| 1 | Peran dan hak | Tiga peran bawaan (Perawat, Keuangan, **Pimpinan**: hanya melihat Beranda, Belanja, Anggaran & kas, Laporan, Catatan aktivitas tanpa rincian kesehatan, dan memutuskan berkas di atas batas pimpinan; tanpa pengguna otomatis, Keuangan menambahkannya) dengan hak tetap seperti `00-README.md`; aturan §1.4 tetap ditegakkan | Halaman Pengguna/Peran, buat peran, matriks hak, hak khusus |
| 2 | Konfirmasi berlapis | Tingkat 0–2: dialog + **PIN** untuk uang dan persetujuan | Tingkat 3 (ketik ulang), ambang yang bisa diatur, kunci layar 5 menit |
| 3 | Penomoran dokumen | Format tetap seperti prototipe (konstanta) | Penyunting pola, pil, pengulangan |
| 4 | Format NIM | Pola STDI tetap (konstanta) + normalisasi pemindai | Regex yang bisa diatur, peta grup, uji di tempat |
| 5 | Templat WhatsApp | Teks tetap; batas privasi wali tetap berlaku | Penyunting templat dan variabel |
| 6 | Daftar tindakan | 7 tindakan prototipe sebagai seed | Katalog tindakan, BHP, tarif berversi |
| 7 | Penilaian dan keluhan | **§7.1 diringkas:** satu sentuhan bintang 1–5 lewat QR/tautan sesudah kunjungan (token sekali pakai, tanpa diagnosis) + satu baris "% puas" di Laporan (sembunyi bila < 5 penilaian) | Pilihan cepat, komentar, §7.2 saran & keluhan, §7.3 halaman Masukan, kartu Beranda, Laporan kepuasan lengkap |
| 8 | Data mahasiswi wajib lengkap | §8.1 isian wajib + validasi browser dan server + validasi impor per baris | Skor kelengkapan, peringatan data ganda, kartu "belum lengkap", berkas perbaikan impor |
| 9 | Multi-tenant | **Tidak diterapkan**, hanya arsitektur yang siap: semua data berkunci `klinik_id`, konteks klinik dari sesi lewat satu lapisan akses data, layanan luar dan penyimpanan berkas lewat modul batas (§9.1 butir 2, 7, 8) | Tabel `tenant`, RLS, tanda modul, katalog global/lokal, ekspor per fasilitas, §9.2 |
| 10–11 | Fleksibilitas, kesiapan apoteker | Tidak diubah oleh tabel ini; ikuti isi bagiannya | — |

---

## 1. Peran dan hak yang bisa diatur

> **MVP lomba:** dua peran bawaan dengan hak tetap; aturan §1.4 tetap. Sisanya **sesudah lomba**.

Pengganti `pengaturan.md` §3.13 (Pengguna & hak) dan tabel `HAK` yang tetap.

**Halaman:** Pengaturan › UKK & akses › **Pengguna** dan **Peran & hak**. Hanya pengguna dengan hak `akses.kelola`.

### 1.1 Pengguna
- Daftar pengguna: nama, jabatan, peran (bisa lebih dari satu), status (Aktif · Nonaktif), terakhir masuk.
- **+ Tambah pengguna**: nama lengkap, nama pendek, jabatan, username, HP, peran (centang satu atau lebih). Sandi awal dibuat sekali dan ditampilkan sekali. PIN diatur sendiri oleh pengguna saat pertama masuk.
- Per pengguna tersedia: Ubah · Atur ulang sandi · Atur ulang PIN · Nonaktifkan (dengan alasan). Tidak ada Hapus.
- **Hak khusus per pengguna**: centang tambahan atau pencabutan di atas perannya, dengan alasan. Tampil sebagai "Peran + 2 hak tambahan − 1 hak dicabut".

### 1.2 Peran
- Peran bawaan: **Perawat**, **Keuangan**, **Admin**. Di UKK, Keuangan juga memegang peran Admin, sesuai prototipe. Peran bawaan siap pakai untuk skala klinik tetapi tidak aktif: Dokter, Dokter gigi, Apoteker, Pendaftaran.
- **+ Buat peran**: nama, keterangan, salin dari peran lain (opsional), lalu matriks centang.
- Matriks: baris = hak (dikelompokkan per area), kolom = peran. Setiap hak punya keterangan satu kalimat. Tingkat per area: Tidak ada · Lihat · Kerjakan · Setujui.

### 1.3 Daftar hak (awal; ditegakkan di server untuk setiap API)

| Area | Hak |
|---|---|
| Pemeriksaan | `periksa.lihat`, `periksa.kerjakan`, `periksa.surat`, `periksa.koreksi`, `periksa.batal`, `periksa.obat_keras` (hanya peran berlisensi, mis. Dokter) |
| Antrean | `antrean.panggil`, `antrean.darurat` |
| Pasien | `pasien.lihat`, `pasien.ubah_identitas`, `pasien.ubah_kesehatan`, `pasien.ubah_status`, `pasien.impor`, `pasien.lihat_klinis` |
| Stok | `stok.lihat`, `stok.opname_hitung`, `stok.opname_setujui`, `stok.karantina`, `stok.musnah`, `stok.koreksi` |
| Belanja | `belanja.usul`, `belanja.setujui`, `belanja.catat_nota`, `belanja.terima`, `belanja.talangan`, `belanja.ganti_talangan` |
| Anggaran | `anggaran.lihat`, `anggaran.tetapkan`, `anggaran.revisi`, `anggaran.dana_masuk`, `anggaran.lpj` |
| Laporan | `laporan.lihat`, `laporan.lihat_rupiah`, `laporan.ekspor`, `laporan.ekspor_kesehatan` |
| Katalog | `katalog.ubah_obat`, `katalog.ubah_penyakit`, `katalog.ubah_pemasok`, `katalog.ubah_tindakan` |
| Masukan | `masukan.lihat`, `masukan.tindak_lanjut` |
| Pengaturan | `pengaturan.pemeriksaan`, `pengaturan.uang`, `pengaturan.fasilitas`, `pengaturan.penomoran`, `pengaturan.templat`, `pengaturan.keamanan` |
| Akses | `akses.kelola`, `data.cadangan`, `data.pulihkan` |
| Aktivitas | `aktivitas.lihat`, `aktivitas.lihat_klinis` |

Peran bawaan Perawat dan Keuangan diisi persis seperti tabel `HAK` di prototipe (`pengaturan.html:121`), ditambah hak turunan yang perlu.

### 1.4 Aturan yang tidak bisa dilanggar oleh pengaturan apa pun
1. Pengaju tidak boleh menyetujui usulannya sendiri, dan penerima barang tidak boleh sama dengan pencatat nota bila fasilitas punya ≥ 2 pengguna aktif. Untuk fasilitas satu pengguna, aksi tetap boleh, tetapi diberi tanda "disetujui sendiri" di Catatan aktivitas dan LPJ.
2. Tidak ada yang bisa mengubah haknya sendiri.
3. Selalu harus ada minimal satu Admin aktif.
4. `pasien.lihat_klinis` dan `aktivitas.lihat_klinis` tidak bisa diberikan ke peran yang juga memegang `anggaran.tetapkan`, kecuali Admin memberi alasan; pemberiannya tercatat dan memakai konfirmasi tingkat 3.
5. Hak diperiksa di server. Menyembunyikan tombol hanya kenyamanan.
6. Setiap perubahan peran, hak, dan pengguna tercatat (sebelum → sesudah, alasan).

---

## 2. Konfirmasi berlapis

> **MVP lomba:** tingkat 0–2 (PIN untuk uang dan persetujuan). Tingkat 3, ambang yang bisa diatur, dan kunci layar **sesudah lomba**.

Aksi dibagi ke empat tingkat. Pembangun memakai satu komponen `KonfirmasiAksi` dengan tingkat sebagai parameter.

| Tingkat | Bentuk | Dipakai untuk |
|---|---|---|
| 0 | Langsung, lalu toast atau kartu hasil | Aksi kecil yang bisa dibatalkan (panggil, simpan draf, saring) |
| 1 | Dialog ringkas: apa yang terjadi, tombol "Ya, {aksi}" | Aksi yang mengubah data dan bisa dikoreksi (selesai kunjungan, ajukan usulan, catat nota, tandai LPJ diserahkan) |
| 2 | Dialog ringkas + **PIN** | Uang, persetujuan, dan data orang lain: setujui belanja, ganti talangan, catat dana masuk, setujui opname, terbitkan/batalkan surat, ubah status pasien, terapkan impor, ekspor data kesehatan, transaksi ≥ **ambang besar** |
| 3 | Dialog berisi akibat dalam kalimat + **ketik ulang teks konfirmasi** + **PIN** | Berbahaya atau tidak bisa dibalik: musnahkan obat, revisi/tetapkan anggaran, tutup periode, nonaktifkan pengguna, ubah peran/hak Admin, memberi hak klinis ke peran keuangan, pulihkan cadangan, impor yang menimpa > 20 baris, transaksi ≥ **ambang sangat besar**, batalkan kunjungan yang sudah selesai, ubah format penomoran |

Aturan:
- **Teks yang diketik ulang** bergantung pada aksi. Uang: nilai rupiah tanpa titik, mis. `2470700`. Musnah: nama obat dan jumlah. Lainnya: kata kerja huruf besar, mis. `NONAKTIFKAN`. Tombol mati sampai teks persis sama, dan tempel (paste) ditolak di kotak itu.
- **PIN** 6 digit, berbeda dari sandi. Salah 5 kali → PIN terkunci 15 menit dan tercatat. PIN tidak pernah dicatat dan tidak dikirim ke log.
- Dialog tingkat 2–3 selalu menulis kalimat akibatnya, misalnya "Sisa anggaran menjadi Rp 2.884.900. Keuangan tidak bisa membatalkan persetujuan setelah nota dicatat."
- **Ambang besar** (bawaan Rp 1.000.000) dan **ambang sangat besar** (bawaan Rp 5.000.000) diatur di Pengaturan › Keamanan. Tingkat aksi boleh dinaikkan di pengaturan tetapi tidak boleh diturunkan di bawah tabel ini.
- Layar terkunci setelah 5 menit diam dan dibuka dengan PIN, tanpa keluar sesi (keputusan A8).
- Setiap konfirmasi tingkat 2–3 tercatat dengan tingkatnya.

---

## 3. Penomoran dokumen yang bisa diatur

> **Sesudah lomba.** MVP memakai format tetap seperti prototipe.

**Halaman:** Pengaturan › Fasilitas › **Penomoran dokumen** (`pengaturan.penomoran`).

- Satu baris per jenis dokumen: Surat keterangan istirahat · Surat rujukan · Kunjungan · Berkas belanja · Nota · Opname · LPJ · Berita acara musnah. Fasilitas bisa menambah jenis surat baru.
- Penyusun format berupa **pil yang bisa diseret**:

| Pil | Contoh |
|---|---|
| Teks bebas | `SK` |
| Kode fasilitas | `UKK` |
| Tahun (4 digit / 2 digit) | `2026` / `26` |
| Bulan (angka / Romawi) | `11` / `XI` |
| Tanggal | `09` |
| Nomor urut (jumlah digit 2–6, isi nol di depan) | `0043` |
| Kode peran pembuat | `PRW` |
| Tahun Hijriah | `1448` |

- Pemisah di antara pil dipilih: `/` `-` `.` atau tanpa pemisah.
- Nomor urut diulang: tiap tahun · tiap bulan · tidak pernah.
- Pratinjau langsung dengan tiga contoh nomor berikutnya.
- Bawaan: Surat keterangan `SK-UKK/{tahun4}/{bulan}/{urut4}` (prototipe), Berkas belanja `PB-{tahun2}{bulan}-{urut2}`, Nota `NT-{tahun2}{bulan}-{urut2}`, Kunjungan `K-{tahun2}{bulan}-{urut3}`, Opname `OP-{tahun2}{bulan}`.
- Mengubah format = versi baru yang berlaku mulai tanggal tertentu. Nomor lama tidak berubah. Perubahan memakai konfirmasi tingkat 3.
- Nomor diambil di server secara atomik dari tabel `nomor_dokumen` (sudah ada), saat dokumen terbit, bukan saat draf dibuat. Nomor tidak pernah dipakai ulang. Dokumen yang dibatalkan tetap memegang nomornya.

---

## 4. Format nomor identitas (NIM) lewat regex

> **Sesudah lomba.** MVP memakai pola STDI tetap + normalisasi pemindai.

**Halaman:** Pengaturan › Fasilitas › **Data pasien** (`pengaturan.fasilitas`).

- Per jenis pasien (Mahasiswi · Pegawai · Tamu · jenis lain yang ditambah fasilitas) ada isian berikut:
  - **Label nomor** (mis. "NIM", "NIS", "No. pegawai").
  - **Pola (regex)**.
  - **Contoh**.
  - **Bentuk tampilan** (mis. `####.##.####`).
  - **Peta grup**: grup tangkapan regex dihubungkan ke kolom angkatan, kode unit/prodi, dan nomor urut.
- Tabel **kode unit/prodi** yang bisa diubah: kode → nama prodi.
- Uji di tempat: kotak "Coba nomor" menunjukkan sah/tidak sah dan hasil pemetaannya ("angkatan 2023, Hukum Keluarga Islam, urut 2532").
- Bawaan STDI: `^(\d{4})\.([0-9A-Z]{2})\.(\d{4})$`, grup 1 = angkatan, grup 2 = kode prodi (03, 33, 38, 13, MB), grup 3 = urut (dari `sedia.js` `KODE_PRODI`, `formatNim`).
- Pemindai: masukan dinormalkan dulu (huruf besar, buang spasi), lalu disisipi pemisah sesuai bentuk tampilan. Kode huruf seperti "MB" harus lolos (lihat `03-belum-jelas.md` A12).
- Keamanan: panjang pola maks 200 karakter dan panjang masukan maks 40. Regex dijalankan dengan mesin tanpa backtracking (RE2 atau setara) atau dengan batas waktu, supaya tidak bisa membuat server macet. Validasi berlaku di server, impor, kios, dan Pemeriksaan.
- Mengubah pola tidak membatalkan data lama. Data lama yang tidak cocok dengan pola baru masuk daftar "Perlu dicek".

---

## 5. Templat pesan WhatsApp

> **Sesudah lomba.** MVP memakai teks tetap; batas privasi wali tetap berlaku.

**Halaman:** Pengaturan › **Templat pesan** (`pengaturan.templat`).

| Templat | Dipakai di | Penerima |
|---|---|---|
| Kabari wali: dirujuk | Pemeriksaan › Hasil Rujuk | wali yang disetujui |
| Kabari wali: darurat | Kunjungan darurat | wali yang disetujui |
| Kabari wali: istirahat di asrama | Hasil Istirahat + surat (opsional) | wali |
| Ingatkan persetujuan | Belanja obat, mode baca | Keuangan |
| Ingatkan ganti talangan | Belanja obat / Anggaran | Keuangan |
| Daftar belanja ke apotek | Belanja obat › Disetujui | tempat beli |
| Lapor musyrifah (wabah per kamar) | Perkiraan › Tindakan | pengurus asrama |

- Penyunting teks dengan **pil variabel** yang disisipkan dengan sekali ketuk: `{sapaan_wali}`, `{nama_wali}`, `{nama_pasien}`, `{nama_panggilan}`, `{tujuan_rujukan}`, `{jam}`, `{tanggal}`, `{nama_ukk}`, `{nama_perawat}`, `{hp_ukk}`, `{jumlah_hari}`, `{nomor_surat}`, `{daftar_obat}`, `{total}`.
- Pratinjau memakai contoh data, plus hitungan karakter.
- **Batas privasi:** templat untuk wali tidak boleh memuat `{kode_penyakit}` atau `{keluhan}` kecuali ada izin per kunjungan. Penyunting menolak pil itu dan menulis alasannya.
- Kirim lewat tautan `wa.me/{hp}?text=…` (keputusan A11). Pengiriman tercatat di Catatan aktivitas dan riwayat pasien: siapa, kapan, ke siapa, dan templat apa (isi pesan tidak disimpan ulang). Integrasi WhatsApp API menyusul; templat yang sama tetap dipakai.
- Templat berversi. Templat lama tetap tercatat untuk pesan yang sudah terkirim.

---

## 6. Daftar tindakan

> **Sesudah lomba.** MVP memakai 7 tindakan prototipe sebagai seed.

Prototipe **sudah punya** daftar ini, tetapi hanya berupa nama: Pengaturan › Pemeriksaan › "Pilihan tindakan", ditambah "Bahan habis pakai per tindakan" dan "Tarif acuan jasa perawat" (`pengaturan.md` §3.5, §3.7, §3.8). Daftar ini dinaikkan menjadi katalog tindakan yang lengkap, di **Katalog › Tindakan** (tab ke-4, hak `katalog.ubah_tindakan`). Pengaturan tetap menautkan ke sana.

| Kolom | Isi |
|---|---|
| Nama | "Rawat luka" |
| Kategori | Umum · Gigi · Pemeriksaan penunjang |
| Kode ICD-9-CM | opsional, untuk laporan dan skala klinik |
| Bahan habis pakai | daftar barang dari Katalog obat/alkes dengan jumlah per tindakan; **mengurangi stok** saat kunjungan selesai |
| Biaya BHP | dihitung dari harga batch barang di atas; isian manual hanya bila barang belum dikatalogkan (perilaku prototipe) |
| Tarif acuan jasa | berversi (`02-rumus.md` §5) |
| Boleh dikerjakan | peran/hak (mis. tindakan gigi hanya Dokter gigi) |
| Perlu tanda vital | ya/tidak |
| Tampil sebagai tombol cepat | ya/tidak + urutan |
| Status | Aktif · Arsip |

Isi awal: 7 tindakan prototipe, ditambah tindakan gigi dari sesi katalog penyakit (scaling, tambal, cabut, dll.) yang diarsipkan sampai fitur klinik gigi aktif.

---

## 7. Penilaian layanan dan saran/keluhan

> **MVP lomba:** hanya §7.1 versi ringkas (bintang 1–5, satu sentuhan, token sekali pakai) dan satu baris "% puas" di Laporan. §7.2, §7.3, pilihan cepat, dan komentar **sesudah lomba**.

Fitur baru. Halaman baru **Masukan** (grup Data, setelah Laporan). Bisa dilihat semua yang punya `masukan.lihat`; ditindaklanjuti oleh `masukan.tindak_lanjut` (bawaan: Admin/Keuangan).

### 7.1 Penilaian sesudah kunjungan
- **Jalan masuk:**
  - QR di surat keterangan.
  - QR di layar kios sesudah selesai.
  - Tautan di pesan WhatsApp (opsional, templat sendiri).
  - Tablet kios dengan mode "Nilai layanan", yang muncul 1 menit setelah kunjungan selesai.
- **Isi:**
  - Skor **1–5** (bintang besar, ≥ 44px).
  - Chip cepat: Ramah · Cepat · Penjelasan jelas · Obat tersedia · Menjaga privasi. Bila skor ≤ 2, chip berganti ke versi masalahnya.
  - Komentar opsional, maks 500 karakter.
  - Centang "Kirim tanpa nama".
- Satu penilaian per kunjungan, dijaga oleh token sekali pakai di QR/tautan yang berlaku 7 hari.
- Data yang disimpan: kunjungan (untuk mencegah dobel), skor, chip, komentar, waktu. **Tanpa diagnosis.** Bila tanpa nama, tautan ke pasien diputus sesudah token dipakai.

### 7.2 Saran dan keluhan di luar pelayanan
- **Jalan masuk:** QR tetap di dinding UKK dan asrama, serta tombol "Saran & keluhan" di kios.
- **Isi:**
  - Kategori: Pelayanan · Fasilitas · Obat · Privasi · Antrean · Lainnya.
  - Isi (wajib, 10–1.000 karakter).
  - Foto (opsional).
  - Kontak untuk dibalas (opsional) dan "Kirim tanpa nama".
- Anti-spam: batas 3 kiriman per perangkat per hari, dan captcha ringan bawaan server tanpa layanan luar.

### 7.3 Halaman Masukan
- Kepala halaman: rata-rata skor 30 hari, jumlah penilaian, dan perbandingan dengan bulan lalu. ✦ SEDIA meringkas keluhan yang berulang, sebagai aturan di atas chip, bukan LLM.
- Tab **Penilaian** · **Saran & keluhan**.
- Status keluhan: Baru → Ditinjau → Ditindaklanjuti → Selesai, dengan catatan tindak lanjut dan balasan bila ada kontak.
- **Keluhan Privasi** langsung ditandai merah, dan Beranda Admin menampilkan kartu "Kerjakan sekarang".
- Petugas yang dinilai tidak bisa mengubah atau menyembunyikan masukan. Semua perubahan status tercatat.
- Laporan mendapat bagian "Kepuasan layanan": skor per bulan, sebaran 1–5, dan chip terbanyak. Bagian ini tidak ditampilkan bila jumlah penilaian dalam periode itu kurang dari 5 (aturan kelompok kecil).

---

## 8. Data mahasiswi wajib lengkap

> **MVP lomba:** §8.1 dan validasi di §8.2 (browser, server, impor per baris). Skor kelengkapan, peringatan data ganda, dan berkas perbaikan impor **sesudah lomba**.

Memperketat `mahasiswi.md` §5 dan impor. Alasannya: data yang kosong membuat analisis perkiraan, wabah per kamar, dan sebaran angkatan menjadi buruk.

### 8.1 Isian dan tingkat wajib

| Isian | Tingkat | Aturan |
|---|---|---|
| NIM | wajib | Pola regex fasilitas (§4); unik |
| Nama lengkap | wajib | 3–100 huruf; tanpa gelar/sapaan; huruf awal kapital dirapikan otomatis |
| Jenis kelamin | wajib | Diisi otomatis bila fasilitas hanya satu jenis (asrama putri) |
| Tanggal lahir | wajib | Usia 15–60 tahun |
| Prodi | wajib | Pilih dari tabel kode prodi; terisi otomatis dari NIM |
| Angkatan | wajib | Terisi otomatis dari NIM; 4 digit; tidak di masa depan |
| Asrama | wajib bila tinggal di asrama | Pilih dari daftar asrama (Pengaturan) |
| Kamar | wajib bila tinggal di asrama | Format per asrama (mis. `B-12`); huruf pertama sesuai asrama (`sedia.js` `ASRAMA`) |
| HP mahasiswi | wajib | Format `08…`, 10–13 angka |
| Wali (minimal 1) | wajib | Hubungan + nama + HP sah; centang izin dikabari wajib dijawab Ya/Tidak (tidak boleh kosong) |
| Alergi obat | wajib dijawab | Pilih "Tidak ada" atau isi daftar obat dari katalog. Kosong ≠ tidak ada |
| Kondisi kronis | wajib dijawab | "Tidak ada" atau isi |
| Golongan darah | disarankan | A/B/AB/O/"Belum tahu" |
| Alamat asal, tempat lahir | disarankan | — |

### 8.2 Aturan
- Validasi berjalan di browser (galat langsung di bawah isian, teks pendek) **dan di server**.
- Galat ditampilkan berurutan dari atas, fokus pindah ke isian pertama yang salah, dan tombol Simpan aktif hanya bila semua wajib terisi.
- Pencegahan dobel: NIM kembar ditolak. Nama + tanggal lahir yang mirip dengan pasien lain memunculkan peringatan "Mungkin sama dengan …" dengan pilihan "Buka data itu" / "Tetap simpan" (alasan).
- **Skor kelengkapan** per pasien (0–100%) tampil di profil. Daftar Mahasiswi punya saringan "Data belum lengkap". Beranda Perawat menampilkan kartu "{n} mahasiswi datanya belum lengkap", dan analisis menyebut berapa persen data yang dipakai.
- **Darurat dan tamu** boleh disimpan dengan data minimal (nama + keterangan), tetapi otomatis masuk daftar "Lengkapi data" dan diingatkan sampai lengkap.
- **Impor:**
  - Setiap baris diperiksa dengan aturan yang sama.
  - Baris yang tidak sah tidak diterapkan; tampil di daftar "Ditolak" dengan alasan per isian, dan bisa diunduh sebagai berkas perbaikan.
  - Baris sah tetap bisa diterapkan.
  - Kolom wajib yang tidak dipetakan menghentikan impor dengan pesan jelas.
- Pilihan daftar (prodi, asrama, hubungan wali, golongan darah) selalu dari pengaturan, tidak diketik bebas.

---

## 9. Kesiapan SaaS multi-tenant

> **MVP lomba: multi-tenant tidak diterapkan.** Yang wajib hanya kesiapan arsitektur, supaya nanti tidak perlu bongkar: (a) semua tabel data berkunci `klinik_id` dan tidak ada query tanpa itu; (b) `klinik_id` hanya dari sesi di server, lewat satu lapisan akses data (butir 2); (c) penyimpanan berkas dan layanan luar lewat satu modul batas masing-masing (butir 7, 8); (d) nilai yang beda per fasilitas ditaruh sebagai konstanta bernama di satu tempat, bukan tersebar di layar. Butir 1, 3, 4 (sebagai pengaturan), 5, 6, 9, 10 dan §9.2 **sesudah lomba**.

Belum diimplementasikan sebagai layanan berbayar, tetapi arsitekturnya **tidak boleh menghalangi**. Satu basis kode untuk dua cara pasang: **server LAN di lembaga** (satu tenant) dan **cloud** (banyak tenant).

### 9.1 Dikerjakan sekarang
1. **Hierarki:** `tenant` (lembaga/yayasan pelanggan) → `klinik` (fasilitas: UKK, klinik pratama, klinik gigi). Tambah tabel `tenant` dan kolom `klinik.tenant_id`. Semua tabel data tetap berkunci `klinik_id` (sudah begitu).
2. **Konteks tenant hanya dari sesi** di server, tidak pernah dari parameter URL/body yang dikirim klien. Semua query lewat satu lapisan akses data yang wajib menerima `klinik_id`.
3. **Penjaga kedua di database:** Postgres Row Level Security per `klinik_id`, dengan variabel sesi `app.klinik_id` yang diset tiap transaksi. Dinyalakan di tes sejak awal supaya bocor antar-tenant ketahuan.
4. **Semua yang berbeda per fasilitas adalah data, bukan kode:**
   - label (Mahasiswi/Santri/Pasien);
   - pola nomor identitas, prodi, asrama;
   - penomoran dokumen, templat pesan, kop surat;
   - peran dan hak, tindakan, katalog, kalender, ambang konfirmasi;
   - zona waktu dan mata uang (IDR).
5. **Modul sebagai tanda fitur per fasilitas:** `ukk_dasar` (bawaan), `klinik_pratama` (dokter, resep, kasir, penjamin), `klinik_gigi` (odontogram, tindakan gigi), `ai_lanjut` (baca foto nota, Tanya laporan LLM). Menu dan API membaca tanda ini. Modul yang belum dibangun = mati.
6. **Katalog global vs lokal:** katalog penyakit (ICD-10), obat, dan tindakan punya baris **global** (milik platform, hanya baca) dan baris **lokal** (milik fasilitas, bisa menimpa nama/paket/harga). Data seed dari `docs/data/` menjadi katalog global.
7. **Penyimpanan berkas** (foto nota, kop, lampiran keluhan) lewat satu modul dengan jalur berawalan `tenant/klinik/`. Lokal: disk; cloud: penyimpanan objek.
8. **Layanan luar** (LLM, OCR, cuaca) lewat satu modul batas per layanan, dengan kunci API per platform atau per tenant. Lisensi harus memadai untuk pemakaian komersial: Open-Meteo gratis hanya nonkomersial, jadi versi jual memakai ERA5 dari Copernicus atau langganan (`docs/riset-cuaca-musim.md` §2).
9. **Cadangan dan ekspor per fasilitas:** satu fasilitas bisa diekspor utuh dan dipulihkan tanpa menyentuh fasilitas lain.
10. **Catatan aktivitas** mencatat `tenant_id`, `klinik_id`, pengguna, dan alamat IP.

### 9.2 Nanti (tidak dibangun sekarang)
Pendaftaran tenant mandiri, paket langganan dan tagihan, admin platform, sinkronisasi LAN ↔ cloud (`docs/07-api-spec.md` §15.9 lama bisa dipakai sebagai bahan), domain per tenant, dan pemisahan database per tenant untuk pelanggan besar.

---

## 10. Fleksibilitas: yang harus bisa diatur, bukan ditulis di kode

Keputusan Fariq: "buat semua agar lebih fleksibel". Semua di bawah ini diatur di Pengaturan atau Katalog, berversi bila memengaruhi dokumen lama, dan tercatat:

- Teks klinis di Perkiraan (tindakan per penyakit, ambang waspada, tanda bahaya rujuk) → Katalog › Penyakit, per penyakit. Teks bawaan berlabel "perlu ditinjau tenaga kesehatan".
- Ambang: hampir habis (rumus), ED dekat (bawaan 90 hari), waspada wabah (mis. ≥ 3 kasus diare dalam 2 hari), kelompok kecil privasi (5), konfirmasi (§2).
- Paket saran obat, kata keluhan pemicu, pengganti obat, VEN, kemasan, dan stok minimum.
- Daftar pilihan: keperluan antrean, tujuan rujukan, aturan pakai, tindakan, alasan selisih opname, alasan batal, kategori keluhan.
- Kalender akademik, Hijriah, jam buka.
- Konstanta rumus pesan: jarak belanja, hari setuju, cara kirim → hari, biaya per belanja, biaya simpan, tingkat layanan V/E/N (`02-rumus.md` §3).

## 11. Kesiapan apoteker

Sekarang perawat memberi obat langsung. Bagian ini menyiapkan fasilitas yang nanti punya apoteker, tanpa mengubah alur UKK hari ini.

### 11.1 Tinjau katalog obat (dibangun sekarang, wajib sebelum pilot)

- Setiap obat di katalog fasilitas punya `status_tinjau`: `usulan` (bawaan untuk seed `docs/data/katalog-obat.csv`) → `disetujui` / `perlu_ubah`. Yang disimpan bersama status: peninjau, waktu, dan catatan.
- Yang ditinjau: dosis dewasa, dosis maksimal harian, aturan pakai bawaan, `boleh_diberi_perawat`, golongan, kontraindikasi, interaksi.
- Hak baru: `tinjau_katalog_obat`. Di UKK tanpa apoteker, hak ini diberikan kepada tenaga kesehatan yang ditunjuk fasilitas.
- Di Pemeriksaan, obat berstatus `usulan` tetap bisa diberikan, tetapi dosisnya diberi tanda "belum ditinjau". Bila fasilitas menyalakan `wajib_katalog_ditinjau`, obat seperti itu tidak bisa diberikan sama sekali.
- Mengubah dosis obat yang sudah `disetujui` mengembalikan statusnya ke `usulan`. Setiap perubahan tercatat di Catatan aktivitas.
- Katalog › Obat mendapat saringan "Belum ditinjau" dan angka berapa obat yang sudah ditinjau dari seluruh katalog.

### 11.2 Pemeriksaan dosis saat memberi obat (dibangun sekarang)

- Saat Selesai, server memeriksa: jumlah per hari tidak melebihi `dosis_maks_harian`, obat dengan `boleh_diberi_perawat = tidak` tidak bisa diberikan oleh peran tanpa hak `beri_obat_keras`, dan interaksi antarobat dalam kunjungan yang sama.
- Hasilnya peringatan yang bisa dilewati dengan alasan, kecuali `boleh_diberi_perawat` (ini ditolak). Alasan melewati peringatan tercatat.

### 11.3 Dirancang sekarang, dibangun bersama modul `klinik_pratama`

1. **Telaah resep dan penyerahan.** Resep dokter → telaah apoteker (administrasi, farmasetik, klinis) → siapkan → serahkan dengan informasi obat. Setiap langkah punya status dan pelaku sendiri.
2. **Apoteker penanggung jawab.** Memakai kolom `apotekerPj` yang sudah ada. Namanya dan nomor SIPA tampil di laporan obat dan etiket.
3. **Narkotika, psikotropika, dan prekursor.** Golongan ini punya buku catatan tersendiri: masuk, keluar, sisa, dan nomor resep. Hanya peran dengan hak `kelola_obat_golongan_khusus` yang boleh mengeluarkannya. Laporan bulanan bentuknya mengikuti format pelaporan resmi (akan ditentukan saat modul dibangun).
4. **Etiket obat.** Dicetak dari aturan pakai.
5. **`kode_kfa`.** Diisi saat integrasi SATUSEHAT. Kolomnya sudah ada di katalog.

Peran Apoteker bawaan (§1) mendapat hak `tinjau_katalog_obat`, `beri_obat_keras`, dan `kelola_obat_golongan_khusus`.
