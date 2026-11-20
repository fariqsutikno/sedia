# Pengaturan

- Berkas sumber: `sedia-prototipe/mockup/halaman/pengaturan.html` (377 baris). Data bersama: `aset/sedia.js` (`tarif`, `riwayatTarif`, `simpanTarif`, `catatAktivitas`, `formatNpwp`, `npwpSah`, `baca/tulis`).
- Peran yang boleh membuka: Perawat dan Keuangan (`index.html:147`, `'laila sari'`). Isi tiap bagian hanya bisa diubah oleh pemiliknya (bagian 6).
- Grup menu: Sistem (`index.html:150`, header "Sistem" ada di item Catatan aktivitas; Pengaturan ada di bawahnya).
- Rute usulan: `/pengaturan`. Bagian tertentu lewat `/pengaturan?bagian=<id>` (id di bagian 3). Prototipe memakai "perintah" `{bagian:id}` (`pengaturan.html:374`); halaman Biaya memanggil `{bagian:'jasa'}` (`biaya.html:227`).
- Dokumen ini ikut keputusan pemilik 13 Nov (`audit-prototipe-vs-kode.md` bagian 9). Perbedaan dengan prototipe dicatat di bagian 10 dan 13.

## 1. Tujuan dan JTBD

Kalimat kepala halaman: "Tiap bagian diatur satu orang. Semua perubahan tercatat." (`:367`)

| Kode | Pekerjaan | Bagian Pengaturan |
|---|---|---|
| D1 | Memasukkan data lama dan mengeluarkan data dalam Excel | Impor Excel/CSV, Ekspor & cadangan, Setup awal |
| D2 | Data bisa dipulihkan bila server rusak | Ekspor & cadangan (riwayat cadangan, Buat cadangan) |
| K8 | Menelusuri siapa mengubah apa dan kapan | Semua bagian menulis ke Catatan aktivitas; kartu bagian menunjukkan "Terakhir: …" |
| K1/K2 | Persetujuan belanja dan anggaran punya aturan yang jelas | Batas persetujuan belanja, Periode anggaran |
| K5 | Biaya per kunjungan tercatat otomatis | BHP per tindakan, Tarif acuan jasa perawat |
| P1/P3/P8 | Perawat menyetel pilihan cepat pemeriksaan | Diambilkan teman, Tujuan rujukan, Aturan pakai, Tindakan |
| P9 | Antrean dan layar TV | Cara antre & layar TV |
| (F2) | Kalender akademik dan Hijriah | Kalender akademik & Hijriah |
| (F7) | Kop dan penanda tangan surat | Data UKK & kop surat |

Pekerjaan inti halaman: satu tempat untuk semua aturan yang bisa diubah pemakai, dengan jejak dan versi, tanpa membuat pemakai bingung siapa yang boleh mengubah apa.

## 2. Tata letak

Struktur halaman (`:366-369`, `:350-355`):
1. Kepala biru bergradasi (`.hero`): judul "Pengaturan" (22px/30px, 800), sub "Tiap bagian diatur satu orang. Semua perubahan tercatat.", kotak cari (tinggi 48px, ikon kaca pembesar di kiri).
2. Dua kolom (`.vA .lay`): navigasi kiri 260px (sticky, `top:12px`) + isi satu kartu bagian (kolom fleksibel). Jarak antarkolom 16px (`:93`).
3. Isi = satu `section.card` untuk bagian yang dipilih: kepala (judul h2 + keterangan + tanda pemilik) → catatan kunci (bila dikunci) → isian bagian → "Riwayat versi" (bila berversi) → garis putus "jejak" (Terakhir diubah).

Laptop (> 800px): navigasi kiri dan isi tampil bersamaan. Bagian pertama yang cocok terbuka otomatis. Saat halaman pertama dibuka bagian terbuka = `batas` (`:123`, `cur:'batas'`).

HP (≤ 800px, `:101-109`):
- Padding halaman 12px 16px 32px. `.g2` jadi satu kolom.
- Dua keadaan: (a) daftar bagian saja (`isi=false`: navigasi tampil, isi tersembunyi) dan (b) isi satu bagian (`isi=true`: navigasi tersembunyi, tombol "‹ Semua pengaturan" di atas kartu). Halaman dibuka di keadaan (a).
- Menekan satu bagian di daftar membuka (b) dan menggulir ke atas (`scrollTo(0,0)`).
- Tabel bertanda `lebar` (Kalender, Pemetaan kolom, Pratinjau impor) membuang kepala tabel dan menumpuk tiap baris jadi satu kolom (`:107-108`).
- Pil daftar boleh turun baris (`flex-wrap`).
- Wizard varian B (daftar vertikal) jadi satu kolom di ≤ 800px (`:91`).

Catatan: titik pindah halaman ini 800px, bukan 760/899px seperti halaman lain. Bangun memakai 800px untuk halaman ini. Kerangka aplikasi memakai 899px (lihat `kerangka.md`).

## 3. Isi per bagian

### 3.1 Navigasi, pencarian, kartu

Navigasi kiri (`:364`): judul grup huruf kapital 12px, tebal, `text-transform:uppercase`, `letter-spacing:.04em`, warna abu (`--mut`). Tiap bagian = tombol berisi judul dan tanda "›". Bagian terpilih: latar `--biru-t`, teks `--biru-ink`, tebal. Tombol punya `aria-current`.

Urutan grup dan bagian (diambil dari urutan tampil pertama di `BAGIAN`, `:143-160`):

| Grup | Bagian (id) | Judul persis | Pemilik | Keterangan persis (`:145-160`) |
|---|---|---|---|---|
| Uang | `batas` | Batas persetujuan belanja | Keuangan | Di atas batas, talangan perlu disetujui dulu. |
| Uang | `periode` | Periode anggaran | Keuangan | Tahun anggaran dan LPJ bulanan mengikuti ini. |
| Uang | `jasa` | Tarif acuan jasa perawat | Keuangan | Hanya memo LPJ, bukan beban. |
| Pemeriksaan | `wakil` | Diambilkan teman | Perawat | Yang sakit tidak diperiksa, jadi dibatasi. |
| Pemeriksaan | `rujukan` | Tujuan rujukan | Perawat | Muncul di surat rujukan. |
| Pemeriksaan | `aturan` | Pilihan aturan pakai | Perawat | Pilihan cepat di kartu obat. |
| Pemeriksaan | `paket` | Saran obat per penyakit | Perawat | Pindah ke Katalog. |
| Pemeriksaan | `tindakan` | Pilihan tindakan | Perawat | Tombol cepat di form periksa. |
| Pemeriksaan | `bhp` | Bahan habis pakai per tindakan | Perawat | Biaya layanan tiap tindakan; dipakai Biaya pelayanan. |
| Antrean & TV | `antre` | Cara antre & layar TV | Perawat | Berlaku di kios dan layar TV. |
| Kalender | `kalender` | Kalender akademik & Hijriah | Keuangan | Dipakai perkiraan kunjungan dan tanggal surat. |
| UKK & akses | `ukk` | Data UKK & kop surat | Keuangan | Muncul di surat, laporan, dan LPJ. |
| UKK & akses | `pengguna` | Pengguna & hak | Keuangan | Siapa boleh mengerjakan apa. |
| Data & setup awal | `setup` | Setup awal | Sesuai peran | Tujuh langkah menyiapkan SEDIA. Boleh dilewati dulu. |
| Data & setup awal | `impor` | Impor Excel/CSV | Sesuai peran | Kolom dicocokkan, hasilnya dilihat dulu sebelum diterapkan. |
| Data & setup awal | `ekspor` | Ekspor & cadangan | Sesuai peran | Contoh saja: tidak ada berkas yang diunduh. (teks demo, lihat bagian 10) |

Urutan sumber `BAGIAN` adalah batas, periode, wakil, rujukan, aturan, paket, tindakan, bhp, jasa, antre, … Karena navigasi dikelompokkan per grup (`:358,364`), `jasa` tampil di grup Uang setelah `periode`, bukan setelah `bhp`.

Pencarian (`:368`, `:189`): kotak `type="search"`, placeholder "Cari pengaturan… (mis. rujukan, TV, batas)". Cocok bila teks (huruf kecil) berisi kata yang diketik, dicari pada gabungan: nama grup, judul, kata cari tambahan (kolom ke-5 `BAGIAN`), keterangan, dan isi nilai bagian itu (`JSON.stringify(S.v[id])`). Bagian tanpa nilai di `S.v` (`paket`, `bhp`, `jasa`, `setup`, `impor`, `ekspor`, `pengguna`) hanya cocok lewat empat teks pertama. Nilai tarif tidak ikut dicari.
Kata cari tambahan per bagian (`:145-160`, salin persis):

| id | Kata cari tambahan |
|---|---|
| batas | talangan limit plafon rupiah setuju |
| periode | tahun anggaran januari desember lpj |
| wakil | wakil diwakilkan obat bebas jumlah maksimal |
| rujukan | rujuk puskesmas rs klinik igd |
| aturan | dosis 3x1 sesudah makan |
| paket | paket sedia icd resep |
| tindakan | kompres nebulizer rawat luka |
| bhp | bhp biaya layanan kasa kapas plester alkohol strip gula darah tindakan |
| jasa | tarif jasa perawat memo lpj nilai layanan gratis |
| antre | antrian nomor kios pindai ktm tv teks berjalan |
| kalender | semester uas libur ramadhan hijriah tanggal |
| ukk | nama alamat kop penanda tangan ttd |
| pengguna | peran akses perawat keuangan laila sari |
| setup | wizard langkah mulai pertama kali awal |
| impor | impor excel csv unggah file mahasiswi pegawai stok batch katalog pemasok kolom bentrok |
| ekspor | ekspor unduh cadangan backup excel csv |

Kata kunci "laila" dan "sari" adalah nama peran demo; di build ganti dengan nama pengguna sebenarnya (bagian 13).

Sorotan hasil cari (`:190`): kata yang cocok pertama (tanpa peduli huruf besar-kecil) dalam teks dibungkus `<mark>` (latar `#FFF2B3`, radius 3px). Dipakai pada: judul di navigasi, judul kartu, pil daftar, nama obat di Diambilkan teman, nama tindakan di BHP dan Tarif jasa, nama kegiatan kalender, nama hak di tabel hak.

Saat mengetik: bila ada hasil dan bagian terpilih tidak ada di hasil, bagian terpilih pindah ke hasil pertama (`:359`). Bila kotak cari dikosongkan di HP, tampilan kembali ke daftar (`S.isi=!!this.value&&S.isi`, `:368`). Fokus dan posisi kursor kotak cari dipertahankan saat render ulang (`:360,370`).
Tidak ada hasil: kartu `.kosong` "Tidak ada pengaturan berisi “{kata}”." (`:362`).

Tanda pemilik di kepala kartu (`:351`): "Diatur perawat" (hijau `t-ok`), "Diatur keuangan" (biru `t-biru`), "Sesuai peran" (hijau, untuk setup, impor, ekspor).
Catatan kunci bila peran bukan pemilik (`:352`): kotak abu `.kunci`: "Hanya {nama pemilik} yang bisa mengubah bagian ini." Nama pemilik: "Ns. Laila Rahmawati" atau "Wisnu Jatmiko, S.E., M.M." (`:120`). Semua isian bagian itu tampil tetapi nonaktif.
Jejak di dasar kartu (`:355`): "Terakhir: {apa} oleh {Ns. Laila | Pak Wisnu}, {kapan}. " bila ada catatan untuk bagian itu; bila tidak, "Belum pernah diubah. " Sumber di prototipe: log halaman `S.log` (satu per bagian, cocok lewat judul bagian). Contoh awal (`:140`): Periode anggaran, "Periode ditetapkan", Pak Wisnu, "2 Jan 2026 08.14"; Pilihan tindakan, "Tambah tindakan", Ns. Laila, "14 Okt 2026 10.02".

Riwayat versi (`:186-187`) untuk bagian berversi (semua kecuali `paket`, `bhp`, `jasa`, `setup`, `impor`, `ekspor`, `:182`): `<details>` berjudul "Riwayat versi (N)". Isi: kalimat abu kecil "Versi lama tidak dihapus. Keputusan, surat, dan LPJ lama memakai versi yang berlaku saat itu." Lalu satu baris per versi, terbaru di atas: kiri "Berlaku mulai {tanggal}" (versi pertama: "Nilai awal"), tag hijau "berlaku" di versi terbaru, baris kedua abu = teks perubahan; kanan = nama pengubah (versi awal "—"). Versi disimpan sebagai salinan lengkap nilai bagian saat itu (`isiBagian`, `:183-185`).

### 3.2 Batas persetujuan belanja (`batas`, `:201-205`)
Dua kartu pilihan bulat (`name="bt"`), satu terpilih bergaris biru 2px:
1. **Tidak dibatasi** + tag abu "bawaan". Keterangan: "Perawat boleh menalangi berapa pun; keuangan tetap mengganti setelah melihat nota."
2. **Perlu persetujuan di atas**. Keterangan: "Di atas batas, tombol talangan mati dan perawat minta persetujuan dulu." Bila terpilih, di bawahnya baris: "Rp" + isian angka (min 0, langkah 10000, placeholder "Belum ditentukan").
Bila "Perlu persetujuan" terpilih dan nilai kosong, muncul teks kuning kecil: "Nilai belum diisi. Sampai diisi, talangan tetap tidak dibatasi."
Nilai awal: mode `tidak`, nilai kosong (`:128`). Nilai tidak dihapus bila pindah kembali ke "Tidak dibatasi" (tetap tersimpan, tersembunyi).

### 3.3 Periode anggaran (`periode`, `:206-208`)
Dua kolom: pilihan "Mulai bulan" (Januari … Desember; awal Januari) dan kotak abu "Periode berjalan" berisi `periodeTeks()`: "{Bulan mulai} 2026 – {bulan ke-12} {2026|2027}" (contoh "Januari 2026 – Desember 2026", "Juli 2026 – Juni 2027"; `:162`). Di bawah: "Mengubah periode tidak memindah nota lama; berlaku mulai tahun anggaran berikutnya." Tahun 2026 ditulis tetap di prototipe (bagian 10).

### 3.4 Diambilkan teman (`wakil`, `:209-212`)
- Isian angka "Paling banyak per obat" (lebar maks 260px, min 1, maks 20, awal 6).
- Judul "Obat yang boleh". Tabel dua kolom: kotak centang + nama obat (kiri), tag golongan (kanan):
  - golongan bebas: tag hijau "bebas".
  - bebas terbatas: tag kuning "bebas terbatas".
  - keras: tag abu "obat keras · terkunci"; kotak centang nonaktif dan tidak pernah bisa dicentang.
- Awal: semua obat golongan bebas tercentang (Parasetamol, Antasida doen, Oralit, Zinc, Vitamin C: 5 obat).
- Catatan: "Obat keras tidak pernah bisa dipilih: tidak ada pelimpahan dokter."
- Daftar obat di prototipe (`OBAT`, `:118`, 14 obat): Parasetamol 500 mg (tablet, bebas), Ambroksol 30 mg (tablet, terbatas), Setirizin 10 mg (tablet, terbatas), Antasida doen (tablet, bebas), Ibuprofen 400 mg (tablet, terbatas), Oralit (sachet, bebas), Zinc 20 mg (tablet, bebas), Dekstrometorfan 15 mg (tablet, terbatas), Klorfeniramin (CTM) 4 mg (tablet, terbatas), Mikonazol krim 2% (tube, terbatas), Vitamin C 50 mg (tablet, bebas), Asam mefenamat 500 mg (tablet, keras), Amoksisilin 500 mg (kapsul, keras), Permetrin krim 5% (tube, keras). Di build daftar ini diambil dari Katalog obat (bagian 7), bukan ditulis tetap.

### 3.5 Tujuan rujukan, Pilihan aturan pakai, Pilihan tindakan (`rujukan`, `aturan`, `tindakan`, `:193-196`)
Satu komponen daftar (`daftarEdit`): pil putih berisi teks dan tombol bulat "✕" (aria-label "Hapus {teks}"), lalu baris "Tambah…" + tombol "Tambah" (Enter juga menambah). Nilai awal (`:130-132`):
- Tujuan rujukan: Puskesmas Sumbersari · Klinik Pratama Al-Huda · RS Citra Husada · IGD RSD dr. Soebandi.
- Pilihan aturan pakai: 3×1 sesudah makan · 2×1 sesudah makan · 1×1 malam · bila perlu, maks 3×1 · oles 2×sehari.
- Pilihan tindakan: Kompres · Rawat luka · Nebulizer · Cek gula darah · Cek tensi ulang · Istirahat di ruang UKK · Edukasi.

### 3.6 Saran obat per penyakit (`paket`, `:222`)
Satu baris: teks abu kecil "Paket obat per penyakit diatur bersama daftar obat dan pemasok." dan tombol tautan "Atur di Katalog › Penyakit" (ke halaman Katalog). Tidak ada nilai yang disimpan di sini. Tautan terbuka tanpa perintah tab (lihat bagian 13).

### 3.7 Bahan habis pakai per tindakan (`bhp`, `:217-218`)
Tabel dua kolom "Tindakan" | "BHP per tindakan" (kanan). Satu baris per tindakan di Pilihan tindakan (urutan sama). Sel kedua = isian angka (langkah 500, min 0, lebar maks 140px, rata kanan, aria-label "BHP {tindakan}"). Nilai awal dari `TARIF_AWAL.bhp` (`sedia.js:195`): Kompres 1.500 · Rawat luka 6.500 · Nebulizer 9.000 · Cek gula darah 7.500 · Cek tensi ulang 0 · Istirahat di ruang UKK 2.000 · Edukasi 0.
Teks di bawah: "Kasa, kapas, plester, alkohol, strip gula darah. Tindakan baru di Pilihan tindakan otomatis muncul di sini (Rp 0)." Lalu teks biru tebal: "Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama." Lalu "Riwayat versi (N)" tarif (bagian 3.9).

### 3.8 Tarif acuan jasa perawat (`jasa`, `:219-221`)
Tabel "Untuk" | "Tarif acuan" (kanan). Baris pertama "Setiap kunjungan" (aria-label "Tarif per kunjungan", awal 15.000 = `jasaDasar`). Lalu satu baris per tindakan dengan awalan "+ " (aria-label "Tarif {tindakan}"; awal Kompres 5.000 · Rawat luka 10.000 · Nebulizer 15.000 · Cek gula darah 5.000 · Cek tensi ulang 0 · Istirahat di ruang UKK 5.000 · Edukasi 0; `sedia.js:196`).
Teks: "Nilai jasa = memo di LPJ (\"layanan senilai Rp X diberikan gratis\"). Gaji perawat dibayar terpisah; bukan beban." Lalu teks biru tebal yang sama dengan BHP, lalu riwayat versi tarif.

### 3.9 Riwayat versi tarif (`riwayatTarifHtml`, `:178`)
`<details>` "Riwayat versi (N)". Baris terbaru di atas: "Berlaku mulai {tgl}" + tag hijau "berlaku" (hanya baris terbaru) + baris abu `apa` ("Nilai awal" bila kosong) dan di kanan nama pengubah. Contoh isi `apa`: "BHP Kompres: Rp 1.500 → Rp 2.000", "Tarif jasa per kunjungan: Rp 15.000 → Rp 16.000". Versi awal berlaku mulai 1 Jan 2026 dengan pengubah "Nilai awal" (`sedia.js:200`).

### 3.10 Cara antre & layar TV (`antre`, `:223-229`)
- Dua kartu pilihan bulat (`name="ca"`):
  1. **Langsung masuk** + tag abu "bawaan": "Perawat memindai KTM saat mahasiswi masuk. Tidak ada nomor dipanggil."
  2. **Ambil nomor di depan**: "Mahasiswi memindai KTM di kios, dapat nomor A-08. Dipanggil lewat TV."
- Dua kolom: "Judul di TV" (teks, awal "UKK Asrama Putri") dan "Yang tampil saat dipanggil" (pilihan: "Nomor saja" · "Nomor + inisial"; awal "Nomor saja").
- "Teks berjalan" (area teks 2 baris, awal "Mohon menunggu dengan tenang. Darurat? Langsung ketuk pintu.").
- Catatan: "Nama lengkap dan keluhan tidak pernah tampil di TV."
Nilai awal cara = `masuk` (`:133`).

### 3.11 Kalender akademik & Hijriah (`kalender`, `:230-233`)
- Tabel "Kegiatan" | "Mulai" | "Selesai" | (kosong). Nama kegiatan tebal. Tanggal format id-ID "9 Nov 2026" (`tgl`, `:169`). Kolom terakhir: tombol kecil "Hapus" (hanya bila boleh mengubah).
- Awal (`:135`): Kuliah semester ganjil 1 Sep 2026 – 19 Des 2026 · UAS ganjil 7 Des 2026 – 19 Des 2026 · Libur semester 21 Des 2026 – 31 Jan 2027.
- Form tambah (hanya bila boleh): teks placeholder "Kegiatan (mis. Ramadan)"; dua isian tanggal (aria-label "Mulai", "Selesai"); tombol "Tambah".
- Dua kolom di bawah: kartu centang "Tampilkan tanggal Hijriah" (keterangan "Di surat dan laporan, mis. 18 Jumadil Awal 1448 H."; awal tercentang) dan pilihan "Penyesuaian Hijriah" ("Mundur 1 hari" · "Sesuai hitungan" · "Maju 1 hari"; awal "Sesuai hitungan"; nilai simpan "-1" · "0" · "1") dengan teks bantu "Ikuti ketetapan awal bulan yang dipakai kampus."

### 3.12 Data UKK & kop surat (`ukk`, `:234-238`)
- "Nama UKK" (awal "UKK Asrama Putri STDI Imam Syafi'i Jember") dan "Alamat" (awal "Jl. Ciliwung No. 1, Jember").
- "NPWP lembaga": isian teks numerik, placeholder "15 atau 16 angka". Teks bantu: "Tampil di LPJ dan sebagai pembeli di nota. " + bila kosong, tebal kuning "Belum diisi." + " Tanyakan ke bagian keuangan kampus." Format tampil mengikuti `formatNpwp` (bagian 8).
- Judul "Kop surat": gambar kop (`kop-stdi.png`, lebar penuh maks 640px) dan, bila boleh, tombol kecil "Ganti gambar kop".
- Dua pilihan: "Penanda tangan surat & laporan" (awal Ns. Laila) dan "Mengetahui (LPJ)" (awal Pak Wisnu). Pilihan = nama semua pengguna (`:234`).
- Teks: "Surat lama tidak berubah; hanya surat baru yang memakai data ini."

### 3.13 Pengguna & hak (`pengguna`, `:239-241`)
- Kartu per pengguna: nama tebal; baris abu "{Perawat|Keuangan}" + " · Anda" untuk akun yang sedang masuk. Bila boleh mengubah: tombol kecil "Atur ulang sandi".
- Pengguna awal: "Ns. Laila Rahmawati" (Perawat), "Wisnu Jatmiko, S.E., M.M." (Keuangan).
- Tabel hak: kolom "Hak" | satu kolom per peran (Perawat, Keuangan, **Pimpinan**; kotak centang; aria-label "{hak} · {peran}"). Peran Pimpinan ditambahkan di SEDIA: ia memegang hanya "Menyetujui belanja di atas batas pimpinan" dan "Laporan (melihat)". Hak "Menyetujui belanja di atas batas pimpinan" tidak wajib punya pemegang selama batas pimpinan tidak diatur (tidak ada berkas yang menunggunya); setelah batas diatur, pemegang terakhirnya tidak boleh dicabut atau dinonaktifkan. Pengguna baru menetapkan PIN-nya sendiri (kata sandi akun sebagai bukti). **Sandi sementara wajib diganti**: akun baru dan akun yang sandinya diatur ulang orang lain memakai bendera `wajib_ganti_sandi`; semua halaman dialihkan ke /ganti-sandi dan semua API menolak (`WAJIB_GANTI_SANDI`) kecuali `POST /api/v1/me/sandi`, `/me` (baca), dan keluar. Mengganti sandi mengakhiri sesi lain dan membuat sandi sementara tak berlaku. PIN baru bisa ditetapkan sesudahnya. Dialog sandi sementara untuk peran Pimpinan memuat petunjuk: serahkan langsung, penggunanya masuk dan mengganti segera. **Hak pimpinan** (centang/cabut, atau memindahkan orang ke/dari peran yang memegangnya) hanya bisa diubah pemegang hak itu selama ada (`HAK_PIMPINAN_DIKUNCI`); tanpa pemegang boleh, dengan jejak yang masuk Perlu dicek. Pola pengawasan di Perlu dicek tidak bisa ditandai pemegang hak Keuangan maupun akun pimpinan yang disorot. **Risiko sisa yang hanya tertutup secara prosedural**: orang yang membuat akun bisa masuk dan mengganti sandi lebih dulu sebelum pimpinan asli; pembuatan/pengaturan ulang/perubahan peran akun tercatat dan pola Perlu dicek menandai persetujuan pimpinan atas berkas yang disetujui orang yang sama. 12 hak, awal (`HAK`, `:121`):

| Hak | Pemegang awal |
|---|---|
| Memeriksa & menulis surat | Perawat |
| Mengubah alergi & data kesehatan | Perawat |
| Stok & opname (menghitung) | Perawat |
| Menyetujui selisih opname | Keuangan |
| Menyusun usulan belanja & talangan | Perawat |
| Menyetujui belanja & mengganti talangan | Keuangan |
| Anggaran & LPJ | Keuangan |
| Laporan (melihat) | Perawat dan Keuangan |
| Pengaturan pemeriksaan & antrean | Perawat |
| Pengaturan uang, kalender, UKK, pengguna | Keuangan |
| Impor mahasiswi, katalog & stok | Perawat |
| Ekspor data kesehatan | Perawat |

- Catatan: "Satu hak minimal dipegang satu orang. Menyetujui dan mengajukan sebaiknya tidak di orang yang sama."

### 3.14 Setup awal (`setup`, `:322-340`)
Teks di dalam kartu (urut dari atas):
1. Kotak "Pilih tampilan:" dengan tombol "A · Chip langkah", "B · Daftar vertikal", "C · Garis langkah" (alat pembanding desain, bagian 10).
2. Baris ringkasan: kiri "{n} dari 7 selesai" (tebal), kanan abu "{m} dilewati · " (hanya bila m > 0) + "Boleh lompat atau lewati dulu." Di bawah: bilah kemajuan (tinggi 8px, isi gradasi biru, lebar = n/7), `role="progressbar"`.
3. Penunjuk langkah (varian A: kotak tombol, `auto-fit minmax(150px,1fr)`): tiap tombol = lingkaran bernomor + judul langkah. Lingkaran: nomor; ceklis bila Selesai; "–" bila Dilewati. Langkah terpilih: garis biru 2px, latar `#F4F8FF`, huruf 800.
4. Kartu langkah: judul "{no}. {judul langkah}" (h3) + tag hijau "Selesai" atau tag kuning "Dilewati"; isi langkah (atau kotak kunci).
5. Tombol bawah: kiri "Kembali" (nonaktif di langkah 1); kanan "Lewati dulu" dan tombol utama.

Tujuh langkah, urutan persis (`LANGKAH`, `:322-327`):

| No | Judul | Pemegang (yang boleh mengerjakan) | Isi |
|---|---|---|---|
| 1 | Data UKK & kop | Keuangan (hak bagian `ukk`) | Teks abu "Muncul di surat, laporan, dan LPJ." Tiga kotak baca-saja: "Nama UKK", "Alamat", "NPWP lembaga" (isi atau "Belum diisi"). Gambar kop (maks 420px). Tombol kecil "Ubah di Data UKK & kop surat" |
| 2 | Pengguna & peran | Keuangan (hak bagian `pengguna`) | Satu kotak per pengguna (nama tebal, peran abu). Tombol kecil "Atur di Pengguna & hak" |
| 3 | Mahasiswi & pegawai | Pemegang hak "Impor mahasiswi, katalog & stok" | Form impor `mhs` (bagian 3.15) |
| 4 | Stok awal per batch | sama | Form impor `stok` |
| 5 | Katalog & pemasok | sama | Form impor `katalog` |
| 6 | Anggaran tahun berjalan | Keuangan (hak bagian `periode`) | Dua kotak baca-saja: "Periode" ({periodeTeks}) dan "Anggaran obat 2026" (Rp 15.000.000, `ANGGARAN_TAHUN`, `sedia.js:136`). Tombol kecil "Ubah periode" dan "Buka Anggaran" |
| 7 | Kalender akademik | Keuangan (hak bagian `kalender`) | Satu baris per kegiatan (nama tebal, "{mulai} – {selesai}" abu). Tombol kecil "Atur di Kalender akademik" |

Bila peran tidak berhak mengerjakan langkah itu, isi diganti kotak kunci: "Langkah ini dikerjakan {nama pemegang}. Boleh dilewati dulu." (`:339`).
Teks tombol utama: "Sudah benar, lanjut" (langkah 1, 2, 6), "Lanjut" (langkah impor 3-5), "Selesai setup" (langkah 7). Tombol utama nonaktif bila peran tidak berhak atau bila langkah impor belum selesai diimpor (`siap`, `:335`). Langkah impor yang belum bisa dikerjakan hanya bisa dilewati.
Status langkah: "selesai" (diberi lewat tombol utama, atau otomatis bila impor langkah itu sudah diterapkan), "lewat" (diberi lewat "Lewati dulu"), kosong. Status eksplisit mengalahkan status otomatis (`:329`).

Varian tampilan (`:83-91`, `:336-340`): A = kotak tombol langkah di atas kartu; B = daftar vertikal 230px di kiri kartu (kolom tunggal di ≤ 800px); C = garis langkah: lingkaran 36px bernomor dengan garis tipis di antaranya. Warna lingkaran C: terpilih biru penuh, Selesai hijau (ikon ceklis), Dilewati kuning.

### 3.15 Impor Excel/CSV (`impor`, `:266-313`, `:341-342`)
Di atas: tiga tombol pil "Mahasiswi & pegawai" · "Stok awal per batch" · "Katalog obat & pemasok" (awal Mahasiswi & pegawai). Lalu form impor jenis itu. Di bawah: `<details>` "Riwayat impor (N)": baris "{judul} · {tgl}" + abu `teks`, kanan nama pengimpor. Awal: "Mahasiswi & pegawai · 2 Sep 2026", "38 baru, 12 diperbarui", "Ns. Laila Rahmawati".

Bila peran tidak memegang hak "Impor mahasiswi, katalog & stok": hanya kotak kunci "Impor {judul huruf kecil} hanya untuk {pemegang}." (pemegang digabung " atau "). Contoh Keuangan: "Impor mahasiswi & pegawai hanya untuk Ns. Laila Rahmawati."

Form impor (`formImpor`, `:288-309`): kepala = judul "Impor {judul huruf kecil}" + penunjuk langkah (chip) "1 · Pilih file", "2 · Cocokkan kolom", "3 · Pratinjau" (langkah aktif latar biru penuh). Baris tombol di kanan bawah.

Langkah 1, Pilih file: teks intro jenis itu. Tombol: "Pilih file…" (utama sebelum file dipilih, dengan ikon berkas), "Tarik dari Sisita" (hanya jenis mahasiswi), "Unduh templat" (tombol teks biru, ikon unduh). Setelah file dipilih: baris "**{nama file}** · {jumlah baris} · {jumlah kolom}". Tombol "Lanjut" nonaktif sampai ada file.

Langkah 2, Cocokkan kolom: teks "SEDIA menebak dari nama kolom. Kolom yang tidak dikenal dipetakan ke Abaikan. Ubah bila salah." Tabel "Kolom di file" | "Contoh isi" | "Masuk ke" (pilihan, aria-label "Kolom {nama} masuk ke"). Peringatan kuning kecil: "{daftar isian}, dipisah koma dipetakan lebih dari sekali." (bila isian selain Abaikan dipakai > 1 kolom) dan "Kolom {kunci} wajib dipetakan." (bila kolom kunci tidak dipetakan). Tombol "Kembali", "Lanjut" (nonaktif bila ada peringatan).

Langkah 3, Pratinjau: lima kotak angka (`auto-fit minmax(120px,1fr)`, angka 18px/26px tebal, format id-ID): `{baru}` "baru" · `{sama}` "sama, dilewati" · `{ubah}` "diperbarui" · `{dup}` "duplikat di file" · `{jumlah bentrok}` "bentrok, perlu dipilih". Tabel "Status" | "Data" | "Keterangan". Kolom Data: nama tebal + baris kedua abu. Keterangan: teks; untuk baris bentrok ada dua tombol pil "Pakai yang lama" / "Pakai yang baru" (terpilih biru penuh). Teks bawah: "Menampilkan contoh. Daftar lengkap bisa digulir di aplikasi. Yang diperbarui jadi versi baru; yang lama tetap tersimpan." Tombol: "Kembali" (kembali ke langkah 1 bila data ditarik dari Sisita, selain itu ke langkah 2) dan tombol utama "Terapkan", atau saat masih ada bentrok belum dipilih: nonaktif berlabel "Pilih {n} bentrok dulu".

Tag status baris (`JENIS_IMP`, `:286`): "Baru" (biru), "Diperbarui" (kuning), "Duplikat" (abu), "Bentrok" (merah).

Setelah diterapkan (`:291`): kotak `.grup`: tag hijau "✓ Selesai" + judul tebal; teks hasil; abu kecil "Yang diperbarui disimpan sebagai versi baru; versi lama tidak dihapus. Tercatat di Catatan aktivitas."; tombol kecil "Impor lagi" (mengosongkan keadaan impor jenis itu).

Tiga jenis impor (data demo, bagian 10; struktur dan teks tetap dibangun). Nama berkas dan jumlah baris adalah isi contoh.

Mahasiswi & pegawai (`:268-273`): sumber API "Sisita"; kunci "NIM"; intro: "Excel (.xlsx) atau CSV dari bagian akademik. Kunci: NIM (format 2023.03.2532: tahun masuk, kode prodi, nomor urut). Kamar, alergi, dan persetujuan tidak ada di file; tidak ditimpa." Isian: NIM · Nama · Program studi · Angkatan · Alamat rumah · Nama wali · No. HP wali · Status · Abaikan. Pemetaan tebakan awal:

| Kolom file | Contoh | Masuk ke |
|---|---|---|
| NIM | 2022.03.1811 | NIM |
| Nama Mahasiswa | Aisyah Rahmawati | Nama |
| Prodi | HKI | Program studi |
| Thn Masuk | 2022 | Angkatan |
| Alamat Asal | Jl. Kenanga No. 1, Sumbersari | Alamat rumah |
| Nama Ortu | Halimah | Nama wali |
| HP Ortu | 6281233011011 | No. HP wali |
| Kelas | A | Abaikan |
| Status Akademik | Aktif | Status |

Contoh berkas: "mahasiswa-aktif-ganjil-2026.xlsx", "1.262 baris · 9 kolom". Hitungan contoh: 41 baru, 1.198 sama, 18 diperbarui, 5 duplikat. Baris contoh pratinjau:

| Status | Data | Keterangan |
|---|---|---|
| Baru | Afifah Najwa / NIM 2026.03.4003 · HKI 2026 | Baru, belum ada di SEDIA |
| Baru | Hilya Ramadhani / NIM 2026.38.4017 · IH 2026 | Baru, belum ada di SEDIA |
| Diperbarui | Fatimah Az-Zahra / NIM 2022.33.1854 · HES 2022 | Alamat berubah. Disimpan sebagai versi baru |
| Diperbarui | Ummu Salamah / NIM 2021.33.1166 · HES 2021 | Status: Aktif → Alumni. Disimpan sebagai versi baru |
| Duplikat | Khadijah Nur / NIM 2024.03.3019 · HKI 2024 | NIM muncul 2× di file (baris 88 & 412); dipakai sekali |
| Bentrok | Siti Aminah Zahro / NIM 2023.38.2427 · IH 2023 | Lama (SEDIA): "Siti Aminah". Baru (file): "Siti Aminah Zahro" |
| Bentrok | Maryam Husna / NIM 2024.13.3071 · BSA 2024 | No. HP wali beda dengan di SEDIA (lama diubah perawat 3 Okt) |

Stok awal per batch (`:274-279`): tanpa tombol Sisita; kunci "No. batch"; intro: "Satu baris per batch: obat, no. batch, ED, jumlah, harga beli. Kunci: obat + no. batch." Isian: Obat · No. batch · ED · Jumlah · Harga beli · Abaikan. Pemetaan: Nama Barang (Parasetamol 500 mg) → Obat; No Batch (PCT2603) → No. batch; Exp (2027-09) → ED; Qty (2000) → Jumlah; Harga (200) → Harga beli; Lokasi Rak (A) → Abaikan. Berkas "stok-awal-per-batch.xlsx", "86 baris · 6 kolom". Hitungan: 12 baru, 68 sama, 3 diperbarui, 1 duplikat. Baris contoh:

| Status | Data | Keterangan |
|---|---|---|
| Baru | Vitamin C 50 mg / Batch VIT2611 · ED 2028-03 · 500 tablet | Batch baru |
| Baru | Omeprazol 20 mg / Batch OME2611 · ED 2028-01 · 200 kapsul | Batch baru |
| Diperbarui | Parasetamol 500 mg / Batch PCT2603 · ED 2027-09 | Harga beli Rp 200 → Rp 220. Versi harga baru; stok lama tetap bernilai Rp 200 |
| Duplikat | Ambroksol 30 mg / Batch AMB2604 | Batch muncul 2× di file (baris 14 & 31); dipakai sekali |
| Bentrok | Setirizin 10 mg / Batch CTZ2511 | ED lama (SEDIA) 2027-02, baru (file) 2027-05 |
| Bentrok | Antasida doen / Batch ANT2509 | Jumlah lama (SEDIA) 420, baru (file) 450. SEDIA sudah berkurang oleh pemeriksaan |

Katalog obat & pemasok (`:280-285`): kunci "Obat"; intro "Daftar obat dengan satuan, golongan, pemasok, dan harga beli. Kunci: nama obat." Isian: Obat · Satuan · Golongan · Pemasok · Harga beli · Abaikan. Pemetaan: Nama Barang (Ambroksol 30 mg) → Obat; Sat (tablet) → Satuan; Gol (Bebas terbatas) → Golongan; Supplier (Apotek Sejahtera) → Pemasok; Harga Beli (250) → Harga beli; Telp (081234560210) → Abaikan. Berkas "katalog-obat-pemasok.xlsx", "34 baris · 6 kolom". Hitungan: 6 baru, 20 sama, 5 diperbarui, 1 duplikat. Baris contoh:

| Status | Data | Keterangan |
|---|---|---|
| Baru | Loratadin 10 mg / tablet · Bebas terbatas | Obat baru di katalog |
| Baru | Apotek Sehat Jember / Pemasok | Pemasok baru |
| Diperbarui | Ambroksol 30 mg / tablet | Harga beli Rp 250 → Rp 275. Versi harga baru; nota lama tetap Rp 250 |
| Duplikat | Zinc 20 mg / tablet | Muncul 2× di file (baris 9 & 22); dipakai sekali |
| Bentrok | Ibuprofen 400 mg / tablet | Golongan lama (SEDIA) Bebas terbatas, baru (file) Bebas. Menentukan siapa boleh diambilkan teman |
| Bentrok | Apotek Al-Falah / Pemasok | No. HP lama (SEDIA) 081234564412, baru (file) beda |

Hasil terapan (`:310-313`): teks `"{baru} baru, {diperbarui + jumlah bentrok dipilih 'baru'} diperbarui, {bentrok sisanya} bentrok memakai yang lama"`. Contoh: "41 baru, 19 diperbarui, 1 bentrok memakai yang lama".

### 3.16 Ekspor & cadangan (`ekspor`, `:315-319`, `:343-347`)
- Baris "Format" (tebal) + dua tombol pil "Excel" · "CSV" (awal Excel, `aria-pressed`).
- Sembilan baris ekspor (`EKSPOR`, `:316`): nama tebal, tag abu "data kesehatan" untuk dua pertama, keterangan abu, tombol kecil "Ekspor" (ikon unduh):

| id | Nama | Keterangan | Data kesehatan |
|---|---|---|---|
| mhs | Mahasiswi & pegawai | "{mahasiswi + pegawai} baris" (contoh 1.250 baris) | ya |
| kunjungan | Kunjungan | riwayat pemeriksaan, diagnosis, obat | ya |
| stok | Stok per batch | "{n} obat, tiap batch dengan ED" | tidak |
| katalog | Katalog obat | "{n} obat, golongan, harga beli" | tidak |
| pemasok | Pemasok | "{n} pemasok" | tidak |
| belanja | Belanja & nota | usulan, persetujuan, nota | tidak |
| kas | Buku kas | pemasukan dan pengeluaran | tidak |
| aktivitas | Catatan aktivitas | semua perubahan, siapa dan kapan | tidak |
| biaya | Biaya pelayanan | BHP, obat, tarif jasa per kunjungan | tidak |

- Bila peran tidak memegang hak "Ekspor data kesehatan": dua baris berdata kesehatan nonaktif (tombol nonaktif) dengan keterangan "Hanya {pemegang}."; baris "Catatan aktivitas" berketerangan "Rincian kesehatan disembunyikan.".
- Kotak "Cadangan": judul tebal "Cadangan lengkap" (pemegang hak ekspor kesehatan) atau "Cadangan tanpa data kesehatan"; abu: "Satu berkas berisi semua data di atas" + (bila tanpa kesehatan) ", kecuali data kesehatan" + ". Contoh ±47 MB." atau ". Contoh ±9 MB."; tombol utama "Buat cadangan".
- "Riwayat cadangan" (tebal): satu baris per cadangan, terbaru di atas: "{tgl} · {ukuran}" tebal-awal, abu "{jenis} · {oleh}", tombol kecil "Unduh". Awal: "2 Nov 2026 02.00 · 46,8 MB / Lengkap · Otomatis" dan "26 Okt 2026 02.00 · 46,1 MB / Lengkap · Otomatis".

## 4. Tombol dan aksi

Semua aksi yang mengubah nilai memakai satu aturan (`catat`, `:188`): simpan nilai, tambah satu versi (bila bagian berversi), tulis satu baris Catatan aktivitas, tambah satu entri jejak, render ulang, tampilkan toast "Tersimpan. Tercatat di Catatan aktivitas." Catatan aktivitas: jenis `pengaturan`, apa = "{judul bagian} · {aksi}", sebelum, sesudah, bukan klinis (`SEDIA.catatAktivitas('pengaturan', …, klinis=false)`, `sedia.js:231`). Nilai sebelum/sesudah ditulis sebagai teks manusia lewat tabel label (`teks`, `:174-175`): "Tidak dibatasi", "Perlu persetujuan", "Langsung masuk", "Ambil nomor di depan", "Nomor saja", "Nomor + inisial", "Ns. Laila", "Pak Wisnu", "Ya", "Tidak", "Mundur 1 hari", "Sesuai hitungan", "Maju 1 hari"; nilai kosong ditulis "—". Aksi tidak menulis apa pun bila nilai baru sama dengan nilai lama (`:198`).

Kolom Peran: yang boleh = pemilik bagian (Keuangan: batas, periode, jasa, kalender, ukk, pengguna; Perawat: wakil, rujukan, aturan, tindakan, bhp, antre) atau sesuai hak di tabel hak (setup, impor, ekspor).

| # | Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|---|
| 1 | Cari pengaturan… (mis. rujukan, TV, batas) | Kepala halaman | Keduanya | selalu | Menyaring navigasi (bagian 3.1) |
| 2 | {judul bagian} › | Navigasi kiri | Keduanya | selalu | Membuka bagian; di HP pindah ke tampilan isi dan gulir ke atas |
| 3 | ‹ Semua pengaturan | Atas kartu, hanya HP | Keduanya | HP | Kembali ke daftar bagian |
| 4 | Tidak dibatasi (radio) | Batas persetujuan belanja | Keuangan | pemilik | `batas.mode='tidak'`. Catatan: "Ubah batas · Perlu persetujuan → Tidak dibatasi" (aksi "Ubah batas") |
| 5 | Perlu persetujuan di atas (radio) | sama | Keuangan | pemilik | `batas.mode='ada'`; kolom Rp muncul. Catatan "Ubah batas" |
| 6 | Rp [angka] | sama | Keuangan | mode "ada" | `batas.nilai`. Catatan "Ubah nilai batas": sebelum "Rp {x}" atau "—", sesudah "Rp {y}" atau "—" |
| 7 | Mulai bulan | Periode anggaran | Keuangan | pemilik | `periode.mulai`. Catatan "Ubah bulan mulai": {bulan lama} → {bulan baru} |
| 8 | Paling banyak per obat | Diambilkan teman | Perawat | pemilik | `wakil.maks`. Catatan "Ubah jumlah maksimal": {lama} → {baru} |
| 9 | [kotak centang obat] | Diambilkan teman | Perawat | pemilik dan obat bukan keras | Tambah/buang dari `wakil.obat`. Catatan "Izinkan obat": "—" → {nama obat} atau "Larang obat": {nama obat} → "—" |
| 10 | ✕ (Hapus {teks}) | Rujukan, Aturan pakai, Tindakan | Perawat | pemilik | Buang item (tanpa konfirmasi). Catatan "Hapus pilihan": {teks} → "—" |
| 11 | Tambah… + Tambah (Enter juga) | sama | Perawat | pemilik | Bila teks (dipangkas) kosong atau sudah ada (sama persis): tidak terjadi apa-apa, tanpa pesan. Selain itu tambah ke akhir daftar. Catatan "Tambah pilihan": "—" → {teks} |
| 12 | Atur di Katalog › Penyakit | Saran obat per penyakit | Keduanya | selalu | Pindah ke halaman Katalog (bukan perubahan) |
| 13 | [angka BHP per tindakan] | Bahan habis pakai | Perawat | pemilik | `ubahTarif('bhp', …)`: nilai dipaksa ≥ 0; bila beda, versi tarif baru berlaku mulai hari ini; Catatan "Versi baru {tindakan}": "Rp {lama}" → "Rp {baru}"; teks versi "BHP {tindakan}: Rp {lama} → Rp {baru}" |
| 14 | [angka Tarif per kunjungan] | Tarif acuan jasa | Keuangan | pemilik | Sama; teks versi "Tarif jasa per kunjungan: Rp {lama} → Rp {baru}"; Catatan "Versi baru tarif per kunjungan" |
| 15 | [angka Tarif {tindakan}] | sama | Keuangan | pemilik | Sama; "Tarif jasa {tindakan}: …"; Catatan "Versi baru {tindakan}" |
| 16 | Riwayat versi (N) | Kartu bagian berversi dan tarif | Keduanya | selalu | Membuka/menutup daftar versi |
| 17 | Langsung masuk (radio) | Cara antre | Perawat | pemilik | `antre.cara='masuk'`. Catatan "Ubah cara antre": {lama} → "Langsung masuk" |
| 18 | Ambil nomor di depan (radio) | sama | Perawat | pemilik | `antre.cara='depan'`. Catatan "Ubah cara antre" |
| 19 | Judul di TV | sama | Perawat | pemilik | `antre.judul` (saat fokus lepas). Catatan "Ubah judul TV": {lama} → {baru} |
| 20 | Yang tampil saat dipanggil | sama | Perawat | pemilik | `antre.tampil`. Catatan "Ubah tampilan panggilan": "Nomor saja" ↔ "Nomor + inisial" |
| 21 | Teks berjalan | sama | Perawat | pemilik | `antre.jalan`. Catatan "Ubah teks berjalan" |
| 22 | Hapus | Kalender, per kegiatan | Keuangan | pemilik | Buang kegiatan (tanpa konfirmasi). Catatan "Hapus kegiatan": "{nama} ({mulai}–{selesai})" → "—" |
| 23 | Tambah | Kalender | Keuangan | pemilik | Validasi (bagian 5.2); tambah, urutkan menurut tanggal mulai (teks `AAAA-BB-HH`). Catatan "Tambah kegiatan": "—" → "{nama} ({mulai}–{selesai})" |
| 24 | Tampilkan tanggal Hijriah | Kalender | Keuangan | pemilik | `hijri.tampil`. Catatan "Ubah tampil Hijriah": "Ya"/"Tidak" (bagian dicatat sebagai Kalender akademik & Hijriah) |
| 25 | Penyesuaian Hijriah | Kalender | Keuangan | pemilik | `hijri.geser`. Catatan "Ubah penyesuaian Hijriah" |
| 26 | Nama UKK / Alamat | Data UKK | Keuangan | pemilik | `ukk.nama` / `ukk.alamat`. Catatan "Ubah nama UKK" / "Ubah alamat" |
| 27 | NPWP lembaga | Data UKK | Keuangan | pemilik | Validasi NPWP (bagian 5.3). Simpan angka saja. Catatan "Ubah NPWP lembaga": angka lama → angka baru. Juga menulis `npwpLembaga` yang dibaca nota Belanja |
| 28 | Ganti gambar kop | Data UKK | Keuangan | pemilik | Prototipe: catat saja "Ganti kop surat": "kop-stdi.png" → "(contoh) kop-baru.png". Build: unggah gambar nyata (bagian 10) |
| 29 | Penanda tangan surat & laporan | Data UKK | Keuangan | pemilik | `ukk.ttdSurat`. Catatan "Ubah penanda tangan" |
| 30 | Mengetahui (LPJ) | Data UKK | Keuangan | pemilik | `ukk.ttdTahu`. Catatan "Ubah mengetahui" |
| 31 | Atur ulang sandi | Pengguna & hak, per pengguna | Keuangan | pemilik | Toast "Tautan atur ulang sandi dikirim ke {nama}. Tercatat." Prototipe tidak menulis catatan aktivitas walau toast berkata "Tercatat" (bagian 10, 13) |
| 32 | [kotak centang hak × peran] | Tabel hak | Keuangan | pemilik | Ubah pemegang hak (aturan "minimal satu orang", bagian 5.4). Catatan "Ubah hak: {hak}": "Perawat" / "Keuangan" / "Perawat & Keuangan" → nilai baru |
| 33 | Pilih tampilan: A · Chip langkah / B · Daftar vertikal / C · Garis langkah | Setup awal | Keduanya | selalu | Ganti tampilan wizard. Hanya demo (bagian 10) |
| 34 | [chip/lingkaran langkah] | Setup awal | Keduanya | selalu | Pindah ke langkah itu (tanpa mengubah status) |
| 35 | Kembali | Setup awal | Keduanya | langkah > 1 | Mundur satu langkah |
| 36 | Lewati dulu | Setup awal | Keduanya | selalu | Status langkah = "lewat"; maju satu langkah; di langkah terakhir menjalankan "Setup awal ditandai selesai" |
| 37 | Sudah benar, lanjut / Lanjut / Selesai setup | Setup awal | Keduanya | peran berhak atas langkah, dan (langkah impor) impor selesai | Status langkah = "selesai"; maju satu langkah; di langkah terakhir: Catatan "Setup awal · Setup awal ditandai selesai": "—" → "{n} selesai, {m} dilewati"; toast "Setup awal ditandai selesai. Langkah yang dilewati bisa dikerjakan nanti." |
| 38 | Ubah di Data UKK & kop surat | Setup langkah 1 | Keuangan | berhak | Buka bagian `ukk` (keluar dari wizard) |
| 39 | Atur di Pengguna & hak | Setup langkah 2 | Keuangan | berhak | Buka bagian `pengguna` |
| 40 | Ubah periode | Setup langkah 6 | Keuangan | berhak | Buka bagian `periode` |
| 41 | Buka Anggaran | Setup langkah 6 | Keuangan | berhak | Pindah ke halaman Anggaran & kas |
| 42 | Atur di Kalender akademik | Setup langkah 7 | Keuangan | berhak | Buka bagian `kalender` |
| 43 | Mahasiswi & pegawai / Stok awal per batch / Katalog obat & pemasok | Impor, pil jenis | Keduanya | selalu | Ganti jenis impor |
| 44 | Pilih file… | Impor langkah 1 | pemegang hak impor | hak | Prototipe: langsung memilih berkas contoh. Build: pemilih berkas .xlsx/.csv (bagian 10) |
| 45 | Tarik dari Sisita | Impor mahasiswi | pemegang hak impor | hak | Prototipe: berkas = "Sisita (ditarik langsung)", lompat ke langkah 3. Build: tarik data dari sistem akademik (bagian 10, 13) |
| 46 | Unduh templat | Impor langkah 1 | pemegang hak impor | hak | Prototipe: toast "Contoh: tidak diunduh di mockup." Build: unduh templat Excel jenis itu |
| 47 | Lanjut | Impor langkah 1 dan 2 | pemegang hak impor | langkah 1: ada file; langkah 2: kolom kunci terpetakan dan tidak ada isian ganda | Maju satu langkah |
| 48 | Kembali | Impor langkah 2 dan 3 | pemegang hak impor | selalu | Mundur satu langkah (langkah 3 dari Sisita kembali ke 1) |
| 49 | [pilihan Masuk ke] per kolom | Impor langkah 2 | pemegang hak impor | hak | Ubah pemetaan satu kolom; periksa ulang peringatan |
| 50 | Pakai yang lama / Pakai yang baru | Impor langkah 3, per baris bentrok | pemegang hak impor | hak | Catat pilihan baris itu |
| 51 | Terapkan / Pilih {n} bentrok dulu | Impor langkah 3 | pemegang hak impor | semua bentrok sudah dipilih | Terapkan impor; riwayat impor bertambah; Catatan "Impor Excel/CSV · Impor {judul huruf kecil}": "—" → "{teks hasil}. Yang diperbarui jadi versi baru", alasan = nama berkas; toast "Impor selesai: {teks hasil}. Tercatat di Catatan aktivitas." |
| 52 | Impor lagi | Hasil impor | pemegang hak impor | hasil ada | Mengosongkan hasil, kembali ke langkah 1 |
| 53 | Excel / CSV | Ekspor | Keduanya | selalu | Pilih format ekspor |
| 54 | Ekspor | Ekspor, per baris | Keduanya | baris bukan data kesehatan, atau pemegang hak ekspor kesehatan | Prototipe: Catatan "Ekspor & cadangan · Ekspor {nama huruf kecil} ({format})": "—" → "Contoh, tidak diunduh"; toast "Contoh: tidak diunduh di mockup. Tercatat di Catatan aktivitas." Build: buat berkas dan unduh, catat nyata |
| 55 | Buat cadangan | Ekspor | Keduanya | selalu | Tambah baris Riwayat cadangan ({tgl sekarang}, ukuran, nama pembuat, jenis "Lengkap" bila memegang hak ekspor kesehatan, jika tidak "Tanpa data kesehatan"); Catatan "Cadangan {jenis huruf kecil}": "—" → "{ukuran} (contoh)"; toast "Contoh: tidak diunduh di mockup. Tercatat di Catatan aktivitas." |
| 56 | Unduh | Riwayat cadangan | Keduanya | selalu | Prototipe: toast "Contoh: tidak diunduh di mockup." Build: unduh berkas cadangan itu |

Jumlah aksi terdata: 56 baris. Satu (nomor 33) hanya alat demo; enam (12 dan 38 sampai 42) hanya pindah tampilan atau halaman.

## 5. Dialog, laci, lembar, modal

Halaman ini tidak memakai dialog atau laci. Umpan balik lewat toast dan teks di tempat.

### 5.1 Toast (`:167`)
Satu toast pada satu waktu (yang baru menggantikan yang lama). Muncul di tengah bawah, 20px dari bawah, latar `--ink`, teks putih, radius 14px, padding 10px 16px, lebar maks min(560px, 92vw), hilang sesudah 3,2 detik. Daftar semua toast di halaman ini:
- "Tersimpan. Tercatat di Catatan aktivitas."
- "NPWP harus 15 atau 16 angka."
- "Isi nama, tanggal mulai, dan selesai."
- "Tanggal selesai sebelum mulai."
- "Hak ini harus dipegang minimal satu orang."
- "Tautan atur ulang sandi dikirim ke {nama}. Tercatat."
- "Contoh: tidak diunduh di mockup." (Unduh templat; Unduh cadangan)
- "Contoh: tidak diunduh di mockup. Tercatat di Catatan aktivitas." (Ekspor; Buat cadangan)
- "Impor selesai: {41 baru, 19 diperbarui, 1 bentrok memakai yang lama}. Tercatat di Catatan aktivitas."
- "Setup awal ditandai selesai. Langkah yang dilewati bisa dikerjakan nanti."

### 5.2 Validasi per isian
| Isian | Aturan | Pesan / perilaku |
|---|---|---|
| Kalender: Kegiatan, Mulai, Selesai | Ketiganya wajib; selesai tidak boleh lebih awal dari mulai (sama hari boleh); nama dipangkas spasi | "Isi nama, tanggal mulai, dan selesai." / "Tanggal selesai sebelum mulai." |
| Batas nilai (Rp) | angka ≥ 0, kelipatan 10.000 (`step`) | Tidak ada pesan di prototipe; nilai kosong boleh (bagian 3.2) |
| Diambilkan teman: Paling banyak per obat | 1 sampai 20 (atribut `min`/`max`) | Tidak ada pesan; prototipe tidak memeriksa nilai di luar rentang (bagian 13) |
| BHP / Tarif | angka ≥ 0; nilai tak sah jadi 0 (`Math.max(0,+v||0)`) | langsung dipakai |
| Daftar pilihan | pangkas; kosong atau sudah ada (sama persis, peka huruf besar) diabaikan | tanpa pesan |

### 5.3 NPWP (`ubahNpwp`, `:197`)
Saat mengetik: isian diformat otomatis. Saat selesai (fokus lepas): ambil angka saja; bila ada isi dan bukan 15 atau 16 angka, toast "NPWP harus 15 atau 16 angka." dan isian dikembalikan ke nilai tersimpan terformat. Isian kosong sah (mengosongkan NPWP).

### 5.4 Hak minimal satu pemegang (`togHak`, `:248-252`)
Bila perubahan membuat satu hak tidak punya pemegang: tidak disimpan, kotak centang dikembalikan, toast "Hak ini harus dipegang minimal satu orang."
Nilai simpan per hak: `laila`, `sari`, atau `both` (Perawat, Keuangan, atau keduanya). Di build ganti dengan daftar peran (bagian 7).

## 6. Keadaan

- Kosong: pencarian tanpa hasil (bagian 3.1). Daftar pilihan kosong tidak punya teks khusus (hanya baris "Tambah…"). Kalender tanpa kegiatan: tabel tanpa baris, tanpa teks khusus. Riwayat impor/cadangan kosong tidak diatur di prototipe (selalu ada isi awal).
- Belum ada data: "Belum pernah diubah. " di jejak; NPWP "Belum diisi."; batas "Nilai belum diisi…".
- Per peran: lihat tabel di bagian 3.1 dan bagian 4. Ringkas:
  - Perawat: mengubah semua bagian grup Pemeriksaan dan Antrean & TV, impor, serta ekspor menurut hak. Melihat (nonaktif) semua bagian Uang, Kalender, UKK & akses. Tidak bisa mengubah hak, tarif jasa, NPWP.
  - Keuangan: mengubah Uang, Kalender, UKK & akses. Melihat (nonaktif) grup Pemeriksaan dan Antrean & TV. Tidak bisa impor (kotak kunci), tidak bisa mengekspor data kesehatan, cadangannya "tanpa data kesehatan".
  - Dua peran memakai bagian setup; langkah yang bukan haknya hanya bisa dilewati.
- Privasi: Keuangan tidak mengekspor "Mahasiswi & pegawai" dan "Kunjungan" (berdata kesehatan). Ekspor Catatan aktivitas untuk Keuangan menyembunyikan rincian kesehatan (`:345`). Cadangan Keuangan tidak memuat data kesehatan. Layar TV tidak pernah menampilkan nama lengkap dan keluhan (teks di bagian Antrean).
- Offline: prototipe tidak menyebut perilaku offline di halaman ini. Lihat bagian 13.
- Kerangka: halaman ikut `kerangka.md` untuk bilah atas, notifikasi, dan laci profil.

## 7. Data

Label khusus UKK ditulis apa adanya dari prototipe: "Mahasiswi", "NIM", "asrama", "kamar", "UKK", "Sisita", "Program studi". Semua adalah label per fasilitas (keputusan 13 Nov bagian 9 butir 9): simpan di pengaturan fasilitas, jangan dikunci di kode. Kolom identitas pasien dibuat umum (nomor identitas + jenis). Semua tabel berkunci `klinik_id`. Peran disimpan sebagai data (dua peran bawaan: Perawat dan Keuangan); jangan menulis kode `if peran === 'laila'`.

| Entitas | Kolom (nama domain, tipe, contoh) | Dibaca/ditulis |
|---|---|---|
| Pengaturan fasilitas (satu baris per klinik per bagian) | `bagian` (teks: batas, periode, wakil, rujukan, aturan, tindakan, antre, kalender, ukk, pengguna); `isi` (JSON); versi saat ini | dibaca semua halaman yang memakai aturan itu; ditulis halaman ini |
| Versi pengaturan | `bagian`; `berlaku_mulai` (tanggal-waktu); `oleh` (pengguna); `apa` (teks "{aksi}: {lama} → {baru}"); `isi` (salinan lengkap) | ditulis tiap ubah; dibaca "Riwayat versi" dan siapa pun yang menilai keputusan/surat lama dengan versi saat itu |
| `batas` | `mode` ("tidak" \| "ada"), `nilai` (rupiah bulat atau kosong) | Belanja (tombol talangan) |
| `periode` | `mulai` (nama bulan; sebaiknya angka 1-12) | Anggaran, LPJ, Belanja |
| `wakil` | `obat` (daftar id obat), `maks` (bilangan 1-20, awal 6) | Pemeriksaan (diambilkan teman) |
| `rujukan`, `aturan`, `tindakan` | daftar teks berurut | Pemeriksaan (surat rujukan, kartu obat, form periksa), Biaya |
| `antre` | `cara` ("masuk" \| "depan"), `judul`, `jalan`, `tampil` ("nomor" \| "inisial") | Kios, Layar TV, Pemeriksaan |
| `kalender` | daftar kegiatan: `nama`, `mulai` (tanggal), `selesai` (tanggal); `hijri_tampil` (bool), `hijri_geser` (-1, 0, 1) | Perkiraan, surat |
| `ukk` | `nama`, `alamat`, `npwp` (15 atau 16 angka, hanya angka), `kop` (gambar), `ttd_surat` (pengguna), `ttd_tahu` (pengguna) | Surat, Laporan, LPJ, nota Belanja (pembeli) |
| Hak | `hak` (teks, 12 baris), `pemegang` (daftar peran) | Semua halaman yang memeriksa hak; prototipe hanya memeriksa "Impor mahasiswi, katalog & stok" dan "Ekspor data kesehatan" (`:258-260`) |
| Pengguna | `nama`, `peran` ("Perawat", "Keuangan"), `username`; kata sandi dan PIN (lihat `kerangka.md` bagian Masuk) | Pengaturan > Pengguna, Masuk |
| Versi tarif | `berlaku_mulai` (tanggal), `oleh`, `apa`, `bhp` (tindakan → rupiah), `jasa_dasar` (rupiah), `jasa_tindakan` (tindakan → rupiah) | Biaya pelayanan membaca tarif yang berlaku pada tanggal kunjungan (`tarifPada`, `sedia.js:202`) |
| Impor | `jenis` (mahasiswi, stok, katalog), `berkas`, `sumber` (berkas \| sistem akademik), `pemetaan_kolom` (daftar isian per kolom), `baris_hasil` (status baru/sama/diperbarui/duplikat/bentrok + pilihan lama/baru), `hasil` (teks), `oleh`, `waktu` | Riwayat impor; Catatan aktivitas |
| Riwayat cadangan | `waktu`, `ukuran`, `oleh` ("Otomatis" atau nama), `jenis` ("Lengkap" \| "Tanpa data kesehatan"), berkas | Ekspor & cadangan |
| Status setup | per langkah (1-7): "selesai" \| "lewat" \| kosong; per klinik | Setup awal |
| Catatan aktivitas | lihat `kerangka.md`; jenis "pengaturan" | semua aksi di bagian 4 |

Daftar tindakan dan tarif dikunci per nama tindakan (teks). Tindakan baru otomatis memiliki BHP dan tarif Rp 0 (`T.bhp[t]||0`, `:217`, `:220`).
Status dan transisi:
- Langkah setup: kosong → "selesai" atau "lewat"; "lewat" ↔ "selesai" boleh (status eksplisit terakhir menang); tidak ada status "setup tuntas" yang menyimpan; lihat bagian 13.
- Impor: langkah 1 → 2 → 3 → hasil ("Selesai"); "Impor lagi" kembali ke langkah 1. Keadaan hanya di layar; tidak ada impor "dibatalkan" (bagian 13).
- Baris impor: baru, sama (dilewati dan tidak ditampilkan di contoh), diperbarui, duplikat, bentrok (menunggu pilihan "lama"/"baru").

## 8. Rumus dan aturan

| Aturan | Rumus / nilai | Sumber |
|---|---|---|
| Periode berjalan | `awal = indeks bulan mulai (0-11)`; akhir = bulan ke `(awal+11) mod 12`; tahun akhir = 2026 bila awal=0, selain itu 2027 | `:162` (tahun ditulis tetap) |
| Batas persetujuan | bila mode "ada" dan nilai kosong, talangan tetap tidak dibatasi; bila ada nilai, di atas nilai itu tombol talangan mati dan perawat meminta persetujuan | `:203,205` (aturan pemakai ada di Belanja) |
| Diambilkan teman | maks per obat 1-20 (awal 6, `BATAS_WAKIL=6` di `pemeriksaan.html:254`); hanya golongan bebas dan bebas terbatas boleh dicentang; keras terkunci | `:209-212` |
| Tarif BHP/jasa | nilai = `max(0, angka)`; versi baru berlaku mulai tanggal ubah; kunjungan memakai versi dengan `berlaku_mulai` paling akhir yang ≤ tanggal kunjungan | `:176`, `sedia.js:202-203` |
| NPWP | sah bila 15 atau 16 angka. Format tampil: 15 angka = `XX.XXX.XXX.X-XXX.XXX` (pola 2-3-3-1-3-3, tanda hubung sebelum kelompok ke-5, titik di antara lainnya); 16 angka = `XXXX XXXX XXXX XXXX` (pola 4-4-4-4, spasi). Simpan angka saja | `sedia.js:112-116` |
| Format NIM (dipakai kunci impor mahasiswi) | `tahun.kodeprodi.urut` mis. 2023.03.2532; kode prodi: HKI 03, IH 38, HES 33, BSA 13, Idad Lughawiy MB; hapus selain huruf/angka, maks 10 karakter, titik setelah 4 dan 6 karakter | `sedia.js:75-79` |
| Hak minimal | satu hak minimal satu pemegang | `:250` |
| Hak impor/ekspor | pemegang dibaca dari tabel hak, bukan dikunci ke satu orang | `:257-260` |
| Syarat "Lanjut" pemetaan | kolom kunci harus dipetakan; satu isian (selain Abaikan) tidak boleh dipetakan ke > 1 kolom | `:299,303` |
| Syarat "Terapkan" | semua baris bentrok sudah dipilih | `:304,308` |
| Hasil impor | `diperbarui = ubah + jumlah bentrok bermilih "baru"`; `bentrok memakai yang lama = jumlah bentrok − bermilih "baru"` | `:310-311` |
| Kemajuan setup | `selesai / 7 × 100%` | `:337` |
| Ukuran cadangan contoh | 47,2 MB bila memegang hak kesehatan, 9,4 MB bila tidak | `:318` |
| Pencarian | cocok huruf kecil pada gabungan grup+judul+kata cari+keterangan+nilai | `:189` |
| Format tanggal | id-ID `{hari} {bulan 3 huruf} {tahun}` (mis. 1 Sep 2026, 21 Des 2026); waktu `{tgl} {HH.mm}` | `:169-170` |
| Versi tidak dihapus | setiap perubahan bagian berversi menyimpan salinan lengkap; keputusan, surat, LPJ lama dinilai dengan versi yang berlaku saat itu | `:179-185` |

Ambang warna: tag peran (hijau perawat, biru keuangan); status impor (biru baru, kuning diperbarui, abu duplikat, merah bentrok); tag golongan (hijau bebas, kuning bebas terbatas, abu keras).

## 9. Teks dan saran SEDIA ✦

Halaman ini tidak punya kartu bertanda ✦. Satu klaim "kecerdasan": langkah Cocokkan kolom berkata "SEDIA menebak dari nama kolom. Kolom yang tidak dikenal dipetakan ke Abaikan." (`:300`).
- Jenis: aturan (pencocokan nama kolom ke isian; sinonim seperti "Nama Mahasiswa" → Nama, "Thn Masuk" → Angkatan, "Kelas" → Abaikan, `:271`).
- Masukan: baris judul berkas. Keluaran: isian per kolom. Prototipe memakai tebakan tetap (`IMPOR[j].kolom[k][2]`); aturan penebakannya tidak ditulis (bagian 13).
- Pratinjau (baru/sama/diperbarui/duplikat/bentrok) adalah hasil aturan pembandingan data, bukan model.

## 10. Hanya demo — jangan dibangun · Disimulasikan — harus dibangun asli

Hanya demo (jangan dibangun):
- "Pilih tampilan: A · Chip langkah / B · Daftar vertikal / C · Garis langkah" (`:334,337`). Bangun satu tampilan. Usulan: A (chip langkah); keputusan pemilik di bagian 13.
- Teks "Contoh saja: tidak ada berkas yang diunduh." (`:159`) dan semua toast "Contoh: tidak diunduh di mockup." dan "(contoh)" (`:296,317,319,347`).
- Data impor contoh (nama berkas, jumlah baris, hitungan, baris pratinjau, `:268-285`), "Menampilkan contoh. Daftar lengkap bisa digulir di aplikasi." (`:307`): di build pratinjau tampil nyata dengan daftar bergulir.
- Nama berkas contoh `mahasiswa-aktif-ganjil-2026.xlsx` dst., 1.262/86/34 baris.
- Cadangan awal "2 Nov 2026 02.00" dan "26 Okt 2026 02.00" (`:125`), riwayat impor awal (`:126`), log awal jejak (`:140`).
- Tanggal tetap "9 Nov 2026" di versi pengaturan (`:185`) dan jam `kini()` dari jam browser. Build memakai waktu server.
- Tahun "2026" tetap di periode dan "Anggaran obat 2026" (`:162,326`).
- Nilai awal 5 pil aturan, 4 rujukan, dst. dan nilai awal seluruh bagian (`:127-139`) adalah isi contoh/bawaan klinik ini; sebagian jadi nilai bawaan seed (lihat 11).
- Ketergantungan ke `PENGGUNA` dua orang tetap (`:120`) dan kata cari "laila" "sari".

Disimulasikan (harus dibangun asli):
- Penyimpanan: semua nilai di `S.v` dan `S.log`, `VERSI`, `S.cadangan`, `S.riwayatImpor`, `S.wiz`, `S.imp` hanya di memori halaman; hilang saat muat ulang (hanya NPWP lewat `SEDIA.tulis('npwpLembaga')` dan tarif lewat `tarif-riwayat` yang bertahan). Build: simpan semua di basis data dengan versi (bagian 7).
- Pengaturan tidak dibaca halaman lain di prototipe (hanya NPWP dan tarif). Build: Belanja membaca `batas`; Pemeriksaan membaca `wakil`, `rujukan`, `aturan`, `tindakan`; Kios/TV membaca `antre`; Perkiraan dan surat membaca `kalender`; surat/LPJ/nota membaca `ukk`; Anggaran membaca `periode`; Biaya membaca tarif; semua cek hak membaca tabel hak.
- Tabel hak: di prototipe hanya dua hak yang memengaruhi layar (impor dan ekspor kesehatan). Aturan siapa mengubah bagian ditentukan oleh kolom pemilik `BAGIAN` yang tetap (`:171`). Lihat bagian 13.
- Versi pengaturan: tiap ubah menyimpan salinan; build harus memakai versi itu saat menilai keputusan dan surat lama.
- "Atur ulang sandi": toast saja. Build: pengiriman tautan atau penyetelan sandi nyata, tercatat (bagian 13).
- Impor: pilih berkas, baca .xlsx/.csv sungguhan, tebak kolom, hitung pratinjau, tandai bentrok, terapkan, tulis versi data lama, simpan riwayat; "Tarik dari Sisita" (integrasi); "Unduh templat" (berkas Excel nyata).
- Ekspor: buat berkas Excel/CSV nyata dan unduh; Cadangan nyata (berkas, ukuran sebenarnya, daftar, unduh); cadangan otomatis ("Otomatis", 02.00).
- "Ganti gambar kop": unggah dan simpan gambar.
- Tidak ada komentar `ponytail:` di berkas ini selain pemuat skrip (`:114`, tidak dibangun). Komentar `ponytail:` di `sedia.js` dan `index.html` ada di `kerangka.md`.

## 11. Kasus tepi yang ditangani

- Bagian tanpa hak ubah: semua isian nonaktif, catatan kunci, tidak ada tombol hapus/tambah (`:193-194,230-231,236,239`).
- Bila hasil cari tidak mencakup bagian terpilih, pindah ke hasil pertama (`:359`).
- Obat keras tidak bisa dicentang di Diambilkan teman (`:211`).
- Menambah pilihan yang sudah ada atau kosong: diabaikan diam-diam (`:195`).
- Nilai batas kosong sambil "Perlu persetujuan": teks kuning peringatan (`:205`).
- NPWP salah: ditolak dan dikembalikan; NPWP dikosongkan boleh (`:197`).
- Tanggal kalender selesai sebelum mulai: ditolak (`:247`).
- Hak tanpa pemegang: ditolak, centang dikembalikan (`:250`).
- Tindakan baru otomatis muncul di BHP dan Tarif jasa dengan Rp 0 (`:218,220`).
- Mengubah tarif ke nilai sama: tidak membuat versi (`:176`).
- Mengubah tarif ke nilai tak sah: jadi 0.
- Mengganti peran di tengah: halaman render ulang dengan hak peran baru (`:373`); perubahan tarif dari tab lain memuat ulang riwayat (`:375`).
- Impor: tombol Lanjut mati tanpa file; kolom kunci wajib; isian ganda ditolak; Terapkan mati sampai semua bentrok dipilih; pengguna tanpa hak hanya melihat kotak kunci (`:289-308`).
- Setup: langkah yang bukan haknya hanya bisa dilewati; langkah impor hanya "Lanjut" bila impor jadi (`:335,339-340`).
- Pencarian: sorotan tidak merusak HTML (teks diloloskan `esc`, `:166,190`).
- Riwayat versi tarif: baris pertama "Nilai awal" dengan pengubah "Nilai awal" (`sedia.js:200`).
- Tombol cepat kembali ke atas halaman di HP saat membuka bagian (`:264,364`).

## 12. Kriteria terima

- [ ] Halaman `/pengaturan` ada untuk Perawat dan Keuangan; judul "Pengaturan"; sub "Tiap bagian diatur satu orang. Semua perubahan tercatat."
- [ ] Navigasi menampilkan 16 bagian dalam 6 grup dengan urutan dan judul persis (bagian 3.1).
- [ ] Pencarian menyaring bagian, menyorot kata, dan menampilkan "Tidak ada pengaturan berisi “{kata}”." bila kosong.
- [ ] Di ≤ 800px: daftar dulu, lalu isi dengan tombol "‹ Semua pengaturan".
- [ ] Tanda pemilik dan catatan "Hanya {nama} yang bisa mengubah bagian ini." tepat; isian nonaktif untuk non-pemilik.
- [ ] Tiap perubahan nilai menulis satu baris Catatan aktivitas (jenis pengaturan) dan toast "Tersimpan. Tercatat di Catatan aktivitas."; tidak ada tulis bila nilai sama.
- [ ] Riwayat versi: tiap ubah bagian berversi menambah satu versi; versi lama tidak hilang; keputusan/surat lama memakai versi lama.
- [ ] Batas: dua pilihan, kolom Rp, peringatan nilai kosong; nilai dibaca Belanja (talangan).
- [ ] Periode: pilihan bulan dan "Periode berjalan" benar untuk 12 bulan mulai (mis. Juli → "Juli {tahun} – Juni {tahun+1}").
- [ ] Diambilkan teman: maks 1-20; obat keras terkunci; golongan dari Katalog; nilai dibaca Pemeriksaan.
- [ ] Daftar rujukan/aturan/tindakan: tambah, hapus, duplikat diabaikan, nilai dibaca Pemeriksaan.
- [ ] BHP dan Tarif jasa: tiap baris per tindakan; ubah membuat versi tarif berlaku hari ini; kunjungan lama tetap tarif lama; riwayat tarif tampil dengan tag "berlaku".
- [ ] Antre: dua cara, judul, tampilan panggilan, teks berjalan; Kios dan Layar TV mengikuti.
- [ ] Kalender: tambah (validasi dua pesan), hapus, urut tanggal mulai; opsi Hijriah dan penyesuaian tersimpan.
- [ ] Data UKK: NPWP 15/16 angka diformat otomatis, salah ditolak dengan pesan; NPWP tampil sebagai pembeli di nota; pilihan penanda tangan dan "Mengetahui".
- [ ] Pengguna & hak: tabel 12 hak; satu hak tidak bisa kehilangan semua pemegang; hak "Impor mahasiswi, katalog & stok" dan "Ekspor data kesehatan" benar-benar membatasi impor, ekspor, dan jenis cadangan.
- [ ] Setup awal: 7 langkah, kemajuan "{n} dari 7 selesai", "Lewati dulu", "Kembali", kotak kunci untuk langkah yang bukan hak, tombol utama sesuai langkah, "Selesai setup" mencatat hasil.
- [ ] Impor: tiga jenis; tiga langkah; pemetaan kolom dengan validasi kunci dan isian ganda; pratinjau lima hitungan; bentrok harus dipilih; hasil "Selesai"; riwayat impor bertambah; Catatan aktivitas ditulis; data lama tersimpan sebagai versi.
- [ ] Ekspor: sembilan jenis; format Excel/CSV; data kesehatan terkunci bagi bukan pemegang hak; Catatan aktivitas menyembunyikan rincian kesehatan bagi bukan pemegang hak; ekspor tercatat.
- [ ] Cadangan: tombol "Buat cadangan" membuat berkas nyata dan baris riwayat; jenis "Tanpa data kesehatan" bagi bukan pemegang hak; Unduh berfungsi.
- [ ] Bagian dapat dibuka dari halaman lain dengan `?bagian=jasa` (Biaya) dan dari wizard.

## 13. Belum jelas

1. Titik beda "diperbarui" dan "bentrok" pada impor tidak tertulis (`:273,279,285`). Contoh: alamat berubah = diperbarui, nama beda atau HP beda = bentrok. Dugaan (belum dipastikan): bentrok bila nilai di SEDIA sudah diubah manual setelah impor terakhir atau diturunkan dari kegiatan (stok); aturan pastinya perlu dari pemilik.
2. Aturan menebak kolom ("SEDIA menebak dari nama kolom") dan "Tarik dari Sisita": apakah ada API sistem akademik, kredensialnya, dan jadwalnya, tidak disebut.
3. Pembatalan impor: analisis-ux F1 menyebut impor bisa dibatalkan sebagai satu kesatuan, tetapi prototipe tidak punya tombol itu.
4. Tabel hak: dari 12 hak, prototipe hanya memberlakukan dua. Apakah 10 lainnya harus memengaruhi halaman lain (dan memengaruhi siapa bisa mengubah bagian Pengaturan) tidak jelas. Keputusan 13 Nov bagian 9 butir 9 meminta peran sebagai data; cakupan penegakan perlu keputusan.
5. "Atur ulang sandi": cara kirim tautan (WhatsApp, surel) tidak ditentukan; toast berkata "Tercatat" tetapi prototipe tidak menulis catatan. Juga tidak ada "Atur ulang PIN", "Ubah PIN", atau tambah/nonaktifkan pengguna.
6. Varian wizard terpilih (A/B/C) belum diputuskan. Ringkasan: A paling sederhana.
7. Setelah "Selesai setup": tidak ada keadaan "setup tuntas" yang disimpan, tidak ada kartu di Beranda, tidak ada penanda bahwa setup baru dilakukan. Apakah wizard muncul otomatis pada login pertama tidak disebut.
8. Penegakan pengaturan lintas halaman (bagian 10) belum ada contohnya di prototipe; pesan galat di halaman lain (mis. talangan di atas batas) ada di halaman Belanja.
9. Tautan "Atur di Katalog › Penyakit" membuka Katalog tanpa perintah `tab` (`:222`); tampaknya maksudnya tab Penyakit.
10. Batas nilai "Diambilkan teman" di luar 1-20 (mis. dihapus lalu kosong menjadi 0) tidak diperiksa; build perlu pesan galat (usulan: tolak dan kembalikan nilai lama).
11. Aturan jejak "Terakhir": hanya satu entri terakhir per bagian di sesi; di build sumbernya Catatan aktivitas. Jenis bagian "Impor", "Ekspor & cadangan" dan "Setup awal" juga muncul dengan judul bagian itu.
12. Nama pemakai di prototipe ditulis tiga bentuk: "Ns. Laila Rahmawati" (Pengaturan), "Ns. Laila Rahmawati, S.Kep." (kerangka) dan "Ns. Laila" / "Pak Wisnu" (label). Bentuk mana tampil di tiap tempat perlu dijaga sama seperti prototipe (lihat `kerangka.md`).
13. Pengaturan periode: "berlaku mulai tahun anggaran berikutnya" tetapi tampilan periode berubah seketika; aturan peralihan (kapan tepatnya berlaku) tidak ditulis.
14. Frekuensi dan jadwal cadangan otomatis (contoh: dua cadangan "Otomatis" pada tanggal 26 Okt dan 2 Nov 02.00, selang 7 hari) dan masa simpan tidak tertulis; analisis-ux F4 menyebut harian, 7 harian + 4 mingguan + 12 bulanan, "Uji pulihkan", dan kartu mendesak bila gagal 2 malam. Prototipe tidak memuat "Uji pulihkan".
15. Format dan batas gambar kop (jenis berkas, ukuran maksimum) tidak ditulis.
16. Kata cari "laila" dan "sari" di bagian Pengguna adalah nama demo.
17. Bagian ekspor menyebut "Buku kas" dan "Belanja & nota"; kolom dan isi tiap berkas ekspor (nama kolom, urutan) tidak ditulis di prototipe.
