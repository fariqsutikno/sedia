# Mahasiswi

- Berkas sumber: `mockup/halaman/mahasiswi.html` (563 baris), data dan aturan di `mockup/aset/sedia.js`, kerangka dan laci di `mockup/index.html`.
- Peran yang boleh membuka halaman: `laila` (Perawat) saja (`index.html:138`). Keuangan (`sari`) tidak punya menu ini, tetapi memakai profil yang sama lewat laci bersama (lihat bagian 2 dan 6).
- Grup menu: tanpa judul grup (di antara "Pelayanan" dan "Stok"; `index.html:150`). Judul di bilah atas: "Mahasiswi".
- Rute Next.js usulan: `/mahasiswi`. Mode laci: `/mahasiswi?laci=<nomor identitas>` (di Next.js sebaiknya komponen laci di kerangka, bukan halaman terpisah).
- Perintah dari halaman lain: `{buka: <nim>}` membuka profil lokal (`mahasiswi.html:561`). Pemeriksaan memakainya lewat "Buka di Mahasiswi".

Istilah "Mahasiswi", "NIM", "NIP", "asrama", "kamar", "Program studi", "angkatan" adalah label khusus UKK. Di bagian 7 ditandai sebagai label per fasilitas.

## 1. Tujuan dan JTBD

- Buku induk: data diri, wali, alergi, riwayat berobat, dan surat. Bukan tempat melayani (`mahasiswi.html:397`, `konsep-solusi.md` §5). Untuk melayani, tombol "Mulai kunjungan" membuka Pemeriksaan.
- JTBD terkait (`analisis-ux.md`):
  - P1: mencatat kunjungan cukup dengan memindai KTM (tombol "Pindai KTM", kartu berobat QR).
  - P6: mengabari wali saat sakit parah. Halaman ini menyimpan kontak wali dan persetujuan mahasiswi. Pengiriman pesan ada di Pemeriksaan.
  - D1: memasukkan data lama tanpa mengetik ulang ("Impor data akademik").
  - K8: setiap perubahan data bisa ditelusuri (versi data dan Catatan aktivitas).
- Pekerjaan perawat di halaman ini: mencari orang, melengkapi data yang kurang (wali, alamat), mengelola alergi dan penyakit menahun, mengubah status (aktif, alumni, nonaktif), mencetak kartu berobat, membuka ulang surat lama, mengoreksi kunjungan.

## 2. Tata letak — laptop dan HP

Satu varian saja: kelas `wrap vA2` (`mahasiswi.html:386`, `S.varian='A'` di baris 368, tidak ada tombol pengganti). Kode varian B (`vB2`, daftar "Baru dibuka", `<details>` Saringan) ada di sumber tetapi tidak terjangkau. Jangan dibangun (bagian 10).

Laptop (lebar > 1100px), dari atas ke bawah:
1. Kepala biru (hero) dengan judul, kalimat pengantar, kolom cari, tiga tombol, baris hitungan.
2. Baris Ringkasan: 4 kartu sejajar (hanya di tab Mahasiswi).
3. Dua kolom: kiri kartu "Saring" lebar 280px (menempel, `sticky top:12px`), kanan kartu hasil (sisa lebar).
4. Laci profil: lembar kanan lebar `min(480px,100%)` di atas tirai gelap (`mahasiswi.html:197-198,389`). Modal di tengah layar, lebar `min(...px,100%)`, tirai gelap, `max-height:94vh` untuk modal impor.

HP dan lebar sempit:
- ≤ 1100px: Ringkasan jadi 2 kolom (`mahasiswi.html:234`).
- ≤ 760px (`mahasiswi.html:235-243`): grid satu kolom. Hasil di atas, kartu Saring di bawah (`.kolSaring{order:2}`). Header tabel disembunyikan. Tiap baris tabel jadi grid `1fr auto`, sel prodi dan angkatan disembunyikan (`hp-sembunyi`). Isian profil (`.pf`) satu kolom. Angka Ringkasan 18px. Tombol pil minimal 44px.
- ≤ 899px (kerangka, `index.html:85-96`): laci tampil sebagai lembar dari bawah (mulai 8vh dari atas, lebar penuh, sudut atas membulat). Menu pindah ke bilah bawah. "Mahasiswi" tidak ada di bilah bawah Perawat (`UTAMA_HP`, `index.html:152`); dibuka lewat menu lembar.
- Lebar kartu berobat `min(520px,100%)` dengan rasio 85,6/54.

Mode laci (`?laci=<nim>`, `mahasiswi.html:384-385`, `index.html:217`):
- Halaman hanya menggambar satu `div.laci.laci-penuh` mengisi seluruh iframe. Daftar (`#app`) disembunyikan (`mahasiswi.html:244-246`).
- Tombol "Tutup" di kepala profil disembunyikan (kerangka punya ✕ sendiri).
- Kepala laci dari kerangka: tombol "‹ Kembali" (bila bertumpuk), judul "Profil", tombol "Buka di Mahasiswi" (disembunyikan bila peran tidak boleh membuka Mahasiswi, yaitu Keuangan), tombol ✕ (`index.html:123,225-229`). Laci boleh bertumpuk satu tingkat.
- Modal di dalam laci terpasang di dalam iframe, jadi lebarnya mengikuti laci.

## 3. Isi per bagian

### 3.1 Kepala (`mahasiswi.html:397-402`)

Urutan persis:
1. Judul "Mahasiswi".
2. Kalimat: "Buku induk: data diri, wali, alergi, riwayat, dan surat. Untuk melayani, buka Pemeriksaan."
3. Kolom cari (`type=search`, tinggi 48px, ikon kaca pembesar di kiri). Placeholder: "Cari nama, NIM, atau kamar… (tekan /)".
4. Tombol putih: "Pindai KTM" (dengan ikon pindai), "Impor data akademik", "+ Tambah".
5. Baris kecil: `${aktif} mahasiswi aktif · ${PEGAWAI.length} pegawai · impor terakhir 2 Sep 2026`.
   - `aktif` = jumlah mahasiswi berstatus `aktif`, format `id-ID` (contoh 1.100 memakai titik ribuan).
   - "2 Sep 2026" ditulis tetap di prototipe. Versi asli: tanggal impor terakhir dari data (bagian 10).
   - Jumlah pegawai = semua pegawai, tanpa menyaring status.

### 3.2 Ringkasan (`mahasiswi.html:404-406`)

Hanya tampil bila tab = Mahasiswi. Dihitung dari mahasiswi berstatus `aktif`. Format angka `id-ID`. Empat kartu tombol, urutan persis:

| # | Angka | Teks | Warna angka | Saringan yang dinyalakan |
|---|---|---|---|---|
| 1 | jumlah `belumLengkap` | `belum lengkap · ${n tanpa wali} tanpa kontak wali, ${n tanpa alamat} tanpa alamat` | kuning `#8A5300` | `belumLengkap` |
| 2 | jumlah `!setuju` | "belum setuju wali dikabari" | kuning | `belumSetuju` |
| 3 | jumlah beralergi | "punya alergi obat" | biru tua `#1553B8` | `alergi` |
| 4 | jumlah berpenyakit menahun | "punya penyakit menahun" | biru tua | `kronis` |

- Kartu aktif (saringannya menyala): garis biru 2px, latar `#E6F0FF`.
- Mengetuk kartu: status saringan dipaksa `aktif`, lalu saringan kartu itu dibalik (menyala atau padam), halaman kembali ke 1.

### 3.3 Kartu "Saring" (kolom kiri, `mahasiswi.html:415-416,409-414`)

Urutan persis:
1. Dua tombol segmen: "Mahasiswi" dengan lencana jumlah (semua mahasiswi, semua status; contoh 1.248) dan "Pegawai" dengan lencana jumlah pegawai. Berpindah tab: saringan direset ke bawaan, halaman ke 1. Teks pencarian tidak direset.
2. Judul "Saring".
3. Tab Mahasiswi:
   - Pilihan "Asrama": "Semua", lalu Asrama Khadijah, Asrama Aisyah, Asrama Fatimah, Asrama Saudah (`SEDIA.ASRAMA`).
   - Pilihan "Angkatan": "Semua", 2025, 2024, 2023, 2022, 2021.
   - Pilihan "Program studi": "Semua", Hukum Keluarga Islam, Hukum Ekonomi Syariah, Ilmu Hadis, Bahasa & Sastra Arab, Idad Lughawiy.
   - "Status" (pil): Aktif, Alumni, Nonaktif, Semua. Bawaan: Aktif.
   - "Tampilkan yang" (pil bisa dinyalakan, saat menyala berawalan "✓ "): "Ada alergi", "Penyakit menahun", "Belum setuju kabari wali", "Data belum lengkap".
   - Tombol "Hapus saringan" (bentuk teks, kecil) hanya bila ada saringan aktif (lihat 8.3).
4. Tab Pegawai: hanya "Status" dan "Hapus saringan".

### 3.4 Kartu hasil (kolom kanan, `mahasiswi.html:419-425`)

1. Judul `${jumlah hasil} mahasiswi` (tab Pegawai: `${jumlah} pegawai`), format `id-ID`. Di kanan: "Ketuk nama untuk membuka profil".
2. Tab Pegawai: kotak keterangan "Dosen, tendik, dan musyrifah. Berobat gratis, ditanggung kampus. Tamu tidak didaftarkan; hanya lewat Darurat."
3. Tabel (20 baris per halaman):
   - Tab Mahasiswi, kolom: Nama (tebal, diikuti label) · NIM · Kamar · Prodi · angkatan (`${prodi} · ${angkatan}`).
   - Tab Pegawai, kolom: Nama · Kode · Unit. Isi sel kedua = nomor pegawai (contoh P-014), sel ketiga = jabatan atau unit.
   - Seluruh baris bisa diketuk (membuka profil).
4. Label di samping nama (`tagOrang`, `mahasiswi.html:418`), urutan persis:
   - Bila status bukan aktif: "Alumni" (abu `#ECEFF2`/`#5B6875`) atau "Nonaktif (cuti)" (kuning `#FFF2D9`/`#8A5300`).
   - "alergi" (merah `#FCE8E6`/`#B3261E`) bila ada alergi.
   - Nama penyakit menahun (kuning) bila ada.
   - "belum lengkap" (kuning) bila `belumLengkap`.
5. Bila hasil > 20: baris penomoran `${awal+1}–${akhir} dari ${total}` (format `id-ID`), tombol "‹ Sebelumnya", "Berikutnya ›".
6. Kosong: kotak "Tidak ditemukan. Coba NIM, nomor kamar (mis. B-12), atau pindai KTM."

### 3.5 Profil (laci) — Perawat (`profil()` baris 288-316, `profilBukuInduk()` baris 433-438)

Urutan persis dari atas:

A. Kepala: lingkaran inisial (huruf pertama dari maksimal dua kata pertama nama), nama (18px), baris kecil `Mahasiswi · ${prodi} ${angkatan}` (pegawai: hanya jabatan atau unit). Tombol "Tutup" hanya bila laci lokal (bukan mode laci kerangka).

B. Baris label:
   - Alergi: satu label merah per alergi, teks `Alergi ${nama}`. Tanpa alergi: label hijau "Tidak ada alergi" (`#E3F3E8`/`#1A7239`).
   - Penyakit menahun: label kuning dengan teksnya, bila ada.
   - Label abu `${jumlah riwayat} kunjungan`.

C. Blok "Data mahasiswi" (pegawai: "Data pegawai"), ikon pensil di kanan judul. Dua kolom, `lebar penuh` bila ditandai:
   - Mahasiswi: NIM · Angkatan · Program studi (penuh) · Asrama · Kamar · Tempat, tanggal lahir (penuh) · Alamat rumah (penuh).
   - Pegawai: NIP (nomor pegawai) · Jabatan (penuh).
   - Nilai kosong tampil "—". NIM tidak pernah menjadi isian (kunci).

D. Blok "Kesehatan" (pensil di kanan):
   - Label kecil "Alergi obat". Tampilan: label merah per alergi, atau "Tidak ada" (tebal).
   - Mode ubah: tiap alergi sebagai kapsul merah dengan tombol "×" (aria-label `Hapus ${alergi}`), atau teks "Belum ada."; kolom "Ketik nama obat…" (daftar saran `DAFTAR_ALERGI`) dan tombol "Tambah".
   - Dua isian: "Golongan darah", "Penyakit menahun".

E. Blok "Kontak wali" (pensil di kanan). Tidak ada untuk pegawai.
   - Tampilan per wali: nama dengan sapaan (`namaWali`, mis. "Ibu Halimah"), label abu hubungan, label biru "utama" (hanya bila wali pertama dan wali lebih dari satu), nomor HP kecil, dua tombol tautan: "Telepon" (ikon telepon) dan "WhatsApp" (hijau `#0B7A3E`).
   - Kosong: kotak "Belum ada kontak."
   - Mode ubah: tiap wali berupa kotak dengan "Hubungan" (pilihan), "No. HP", "Nama" (dengan awalan sapaan); tombol "Jadikan utama" (hanya wali ke-2 dan seterusnya), "Hapus" (merah); di bawah semua: tombol "+ Tambah kontak".
   - Baris persetujuan di dasar blok: bila `setuju`: "Mahasiswi setuju wali dikabari saat dirujuk/darurat." (abu). Bila belum: "Belum ada persetujuan mahasiswi untuk mengabari wali." (kuning tebal).

F. Blok "Riwayat berobat" (tanpa pensil).
   - Kosong: kotak "Belum pernah berobat ke UKK."
   - Tiga pilihan saring: "Hasil kunjungan" (Semua · Kembali beraktivitas · Istirahat (surat) · Dirujuk), "Penyakit" (Semua + nama penyakit yang pernah ada di riwayat orang ini), "Tanggal" (Semua waktu · 30 hari terakhir · 3 bulan terakhir · Setahun terakhir).
   - Baris `${tampil} dari ${total} kunjungan`, dan tombol "Hapus filter" bila ada saringan.
   - Linimasa (urutan sesuai data, lihat 13). Tiap baris (tombol, bisa dibuka): titik biru di garis vertikal; baris kecil `${hari}, ${tgl panjang} · pukul ${jam}` (contoh "Rabu, 14 Oktober 2026 · pukul 10.38"); `${penyakit}` tebal + kode kecil; label abu "Diwakilkan" bila diambilkan teman; label hasil; teks obat kecil; panah ▾ (terbuka: ▴).
   - Label hasil (`hasilRiw`, baris 327): bila hasil mengandung "Surat": biru "Istirahat ${n} hari" (n = angka pertama di teks hasil, bawaan 1). Bila mengandung "Dirujuk": kuning, teks hasil dengan awalan "Dirujuk" diganti "Dirujuk ke" (contoh "Dirujuk ke RS Citra Husada"). Bila mengandung "Diminta datang": kuning "Diminta datang". Lainnya: hijau "Kembali beraktivitas".
   - Satu baris terbuka sekali; mengetuk baris yang sama menutup. Panel rinci (dua kolom label-nilai), urutan persis: Keluhan ("—" bila kosong) · Tanda vital ("Tidak diukur") · Penyakit (`${nama} (${kode})`) · Obat · Tindakan ("—") · Hasil ("Kembali beraktivitas" bila hasil "—") · [Alasan rujuk bila ada] · [Diambilkan oleh `${nama} (tidak diperiksa langsung)` bila ada] · Perawat (bawaan "Ns. Laila") · [kotak kuning Koreksi, terbaru dulu] · tombol "Koreksi kunjungan" · [tombol "Lihat surat istirahat" atau "Lihat surat rujukan" bila hasil surat atau rujuk].
   - Kotak koreksi (per koreksi): `Dikoreksi ${kapan}` tebal ` oleh ${nama} · ${alasan}`, baris "Sebelumnya: " dengan teks dicoret `${penyakit} (${kode}) · ${obat} · ${hasil}`.

G. Blok kecil "Riwayat perubahan data (N)" (`<details>`, hanya bila ada versi): per versi, terbaru dulu: `${nama blok}` tebal · `${kapan}` · `${oleh}`, lalu per bidang `${label}: ~~lama~~ → baru` (lama dicoret abu, baru tebal). Nama blok: "Data diri", "Kesehatan", "Kontak wali".

H. Kotak kecil khusus pegawai: "Pegawai berobat ditanggung kampus, tidak ditagih."

I. Blok "Status" (`profilBukuInduk`, hanya Perawat):
   - Judul "Status" dan label status sekarang: Aktif (hijau), Alumni (abu), "Nonaktif (cuti)" (kuning).
   - Tiga pil: "Aktif", "Alumni", "Nonaktif". Pil status sekarang menyala (`aria-current`).
   - Teks kecil: "Alumni & nonaktif tidak muncul di pencarian Pemeriksaan, tetapi riwayatnya tetap tersimpan."
   - Peringatan merah bila bukan pegawai dan ada yang kurang: `Belum ada ${kontak wali | alamat | kontak wali dan alamat}. Lengkapi lewat ikon pensil.`
   - Tombol "Mulai kunjungan" (utama) dan "Cetak kartu berobat".

### 3.6 Profil — Keuangan (laci saja, `mahasiswi.html:315,433`)

Hanya yang tampil (urutan): kepala (lingkaran inisial, nama, baris prodi dan angkatan; tanpa baris label), blok "Data mahasiswi" atau "Data pegawai" dengan pensil, blok "Kontak wali" dengan pensil (tidak untuk pegawai), kotak "Kesehatan dan riwayat berobat hanya untuk perawat.", lalu "Riwayat perubahan data" tanpa versi blok Kesehatan. Tidak ada blok Kesehatan, Riwayat berobat, label alergi atau penyakit menahun, blok Status, "Mulai kunjungan", dan "Cetak kartu berobat".

## 4. Tombol dan aksi

Semua oleh Perawat kecuali dicatat lain. "Laci" = profil di laci.

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| Kolom cari (placeholder di 3.1) | Kepala | Perawat | selalu | Setiap ketikan menggambar ulang kartu hasil saja, halaman ke 1. Cari baru berlaku bila panjang teks (setelah dipangkas) ≥ 2 (bagian 8.1). |
| Tombol "/" (papan ketik) | Halaman | Perawat | fokus bukan di isian, area teks, atau pilihan | Fokus ke kolom cari. Tidak boleh berbuat apa pun di mode laci (di prototipe galat, bagian 11). |
| Pindai KTM | Kepala | Perawat | selalu | Prototipe: mengambil mahasiswi urutan ke-401 lalu toast `Mockup: KTM terbaca · ${nama}` dan membuka profilnya. Asli: membaca KTM (bagian 10). |
| Impor data akademik | Kepala | Perawat | selalu | Membuka dialog Impor di langkah 1 (bagian 5.4). |
| + Tambah | Kepala | Perawat | selalu | Membuka dialog "Tambah mahasiswi" dengan nilai bawaan (bagian 5.3). |
| Kartu Ringkasan 1 sampai 4 (3.2) | Ringkasan | Perawat | tab Mahasiswi | Status dipaksa Aktif, saringan kartu dibalik, halaman 1. |
| Mahasiswi / Pegawai (segmen) | Kartu Saring | Perawat | selalu | Ganti tab, reset saringan, halaman 1. |
| Pilihan Asrama, Angkatan, Program studi | Kartu Saring | Perawat | tab Mahasiswi | Menyaring, halaman 1. "Semua" = tanpa saringan. |
| Aktif / Alumni / Nonaktif / Semua | Kartu Saring | Perawat | selalu | Mengatur status. "Semua" = tanpa saringan status. |
| Ada alergi / Penyakit menahun / Belum setuju kabari wali / Data belum lengkap | Kartu Saring | Perawat | tab Mahasiswi | Membalik saringan (tampil "✓ " bila menyala). |
| Hapus saringan | Kartu Saring | Perawat | ada saringan aktif (8.3) | Semua saringan kembali bawaan (status Aktif), teks cari dikosongkan. Tidak mengubah tab. |
| Baris tabel | Hasil | Perawat | selalu | Membuka profil. Di kerangka: laci kerangka (`SEDIA.profil('orang', nim)`). Berdiri sendiri: laci lokal dengan tirai. |
| ‹ Sebelumnya | Hasil | Perawat | bukan halaman 1 | Halaman mundur. |
| Berikutnya › | Hasil | Perawat | masih ada hasil di halaman berikut | Halaman maju. |
| Tutup (kepala profil) | Laci lokal | Perawat | hanya laci lokal | Menutup laci, keluar dari mode ubah. Tirai gelap dan tombol Esc melakukan hal sama. |
| Pensil "Ubah" per blok (Data, Kesehatan, Kontak wali) | Laci | Perawat; Keuangan hanya Data dan Kontak wali | selalu | Mengambil foto nilai blok, masuk mode ubah untuk blok itu (satu blok sekali). Tombol berubah menjadi "✓ Simpan". |
| ✓ Simpan | Laci | sama | blok sedang diubah | Membandingkan nilai dengan foto. Ada beda: menambah versi data, menulis Catatan aktivitas, toast "Tersimpan sebagai versi baru. Nilai lama tetap di riwayat." Tanpa beda: toast "Tidak ada perubahan." Keluar dari mode ubah. |
| Isian teks mode ubah (Data diri, Golongan darah, Penyakit menahun) | Laci | sama | mode ubah | Menulis langsung ke data saat isian lepas fokus (`onchange`), sebelum Simpan (bagian 13). |
| × (hapus alergi) | Laci Kesehatan | Perawat | mode ubah | Menghapus alergi itu dari daftar (langsung). |
| Tambah / tombol Enter di "Ketik nama obat…" | Laci Kesehatan | Perawat | mode ubah | Menambah alergi bila isian tidak kosong dan belum ada (tanpa memandang huruf besar kecil). Fokus kembali ke isian. |
| Hubungan (pilihan) | Laci Kontak wali | sama | mode ubah | Mengganti hubungan, awalan sapaan nama ikut berubah. |
| No. HP (isian) | Laci Kontak wali | sama | mode ubah | Format otomatis 0812-3301-1011 saat mengetik. Galat kecil bila belum lengkap (bagian 5.5). |
| Nama (isian) | Laci Kontak wali | sama | mode ubah | Saat lepas fokus, sapaan di depan nama dibuang (`tanpaSapaan`). |
| Jadikan utama | Laci Kontak wali | sama | mode ubah, wali ke-2 dan seterusnya | Memindahkan wali itu ke urutan pertama. |
| Hapus (wali) | Laci Kontak wali | sama | mode ubah | Menghapus kontak wali itu (langsung). |
| + Tambah kontak | Laci Kontak wali | sama | mode ubah | Menambah wali kosong `{hubungan:'', nama:'', hp:''}`. Hubungan kosong menampilkan "Pilih…" (tidak bisa dipilih ulang). |
| Telepon | Laci Kontak wali | sama | mode lihat | Prototipe: toast `Mockup: menelepon ${nama wali}`. Asli: tautan `tel:` (bagian 10). |
| WhatsApp | Laci Kontak wali | sama | mode lihat | Prototipe: toast `Mockup: WhatsApp ke ${nama wali}`. Asli: buka `https://wa.me/62${nomor tanpa 0 di depan}`. |
| Hasil kunjungan, Penyakit, Tanggal (pilihan) | Laci Riwayat | Perawat | ada riwayat | Menyaring linimasa, menutup baris yang terbuka. |
| Hapus filter | Laci Riwayat | Perawat | ada saringan riwayat | Mengosongkan tiga pilihan. |
| Baris linimasa | Laci Riwayat | Perawat | selalu | Membuka atau menutup panel rinci. |
| Koreksi kunjungan | Panel rinci | Perawat | baris terbuka | Membuka dialog koreksi (5.7). |
| Lihat surat istirahat / Lihat surat rujukan | Panel rinci | Perawat | hasil berisi "Surat" atau "Dirujuk" | Membuka dialog surat (5.6). |
| Riwayat perubahan data (N) | Laci | Perawat; Keuangan tanpa versi Kesehatan | ada versi | Membuka atau menutup daftar versi. |
| Aktif / Alumni / Nonaktif (pil Status) | Laci Status | Perawat | status berbeda dari sekarang | Membuka dialog "Ubah status" (5.1). Pil status sekarang: toast `${nama} sudah ${Aktif|Alumni|Nonaktif}. Pilih status lain untuk mengubah.` |
| Mulai kunjungan | Laci Status | Perawat | status = Aktif (jika tidak, tombol mati) | Pindah ke Pemeriksaan dengan perintah `{mulai: nim}` lalu menutup laci. |
| Cetak kartu berobat | Laci Status | Perawat | selalu | Membuka dialog "Kartu berobat" (5.2). |
| Esc | Halaman | Perawat | selalu | Menutup modal bila ada, jika tidak menutup laci. |
| Dialog: tombol di bagian 5 | Dialog | Perawat | lihat bagian 5 | lihat bagian 5 |

Catatan aktivitas yang ditulis halaman ini (`SEDIA.catatAktivitas(jenis, apa, sebelum, sesudah, alasan, klinis)`; pelaku = peran aktif, waktu = waktu sekarang):

| Pemicu | jenis | apa | sebelum → sesudah | alasan | isi klinis (disembunyikan dari Keuangan) |
|---|---|---|---|---|---|
| Ubah status (`:447`) | `mahasiswi` | `Ubah status · ${nim}` | label lama → label baru | teks alasan | tidak |
| ✓ Simpan blok Data diri atau Kontak wali (`:470`) | `mahasiswi` | `Ubah data diri · ${nim}` / `Ubah kontak wali · ${nim}` | `${label}: ${lama}; ...` → `${label}: ${baru}; ...` | kosong | tidak |
| ✓ Simpan blok Kesehatan (`:470`) | `alergi` | `Ubah kesehatan · ${nim}` | sama | kosong | ya |
| Simpan koreksi (`:476`) | `kunjungan` | `Koreksi kunjungan ${tgl} · ${nim}` | `${penyakit} (${kode}) · ${obat} · ${hasil}` lama → baru | alasan | ya |
| Batalkan surat atau Terbitkan revisi (`:481`) | `surat` | `Batalkan surat ${rujukan|istirahat} · ${nim}` / `Terbitkan revisi surat ${...} · ${nim}` | `Berlaku` atau `Revisi ${n}` → `Dibatalkan` atau `Revisi ${n+1}` | alasan | tidak |

Tidak menulis catatan di prototipe: Tambah mahasiswi, Impor (padahal toast bilang tercatat), ubah isian lain (bagian 13).

## 5. Dialog, laci, lembar, modal

Semua modal: tirai `rgba(20,35,58,.45)`, tutup dengan Esc (juga saat fokus di isian). Tidak ada penutupan dengan mengetuk tirai pada modal (hanya tirai laci).

### 5.1 "Ubah status ${nama}?" (`mahasiswi.html:441-447`)

- Dua label: status lama → status baru (warna sesuai status).
- Kotak keterangan akibat (`AKIBAT`, baris 440):
  - Aktif: "Muncul lagi di pencarian Pemeriksaan dan kios."
  - Alumni: "Tidak muncul di Pemeriksaan dan kios. Riwayat tetap tersimpan."
  - Nonaktif: "Tidak muncul di Pemeriksaan dan kios selama cuti. Riwayat tetap tersimpan."
- Isian area teks, label "Alasan (wajib, masuk Catatan aktivitas)", placeholder "mis. lulus wisuda Okt 2026 / cuti akademik semester ganjil".
- Tombol "Batal" (tutup), "Ubah status" (utama). Mati sampai alasan terisi (setelah dipangkas).
- Berhasil: status berubah, catatan aktivitas ditulis, dialog menutup, toast `Status ${nama}: ${Aktif|Alumni|Nonaktif (cuti)}. Tercatat.`

### 5.2 "Kartu berobat" (`mahasiswi.html:450-459`)

- Judul "Kartu berobat", tombol "Tutup".
- Pratinjau kartu ukuran KTP 85,6 × 54 mm. Isi: logo STDI dari `aset/kop-stdi.png`; judul "KARTU BEROBAT" dengan sub "Unit Kesehatan Kampus · Asrama Putri"; nama (tebal besar); baris:
  - Mahasiswi: "NIM", "Prodi" (`${prodi} · ${angkatan}`), "Asrama" (`${asrama atau —} · ${kamar}`), "Gol. darah" (atau "—"), "Alergi" (daftar dengan latar merah muda, atau "Tidak ada").
  - Pegawai: "NIP", "Unit" (jabatan atau unit), "Gol. darah", "Alergi".
  - QR berisi `SEDIA:${nim}` (koreksi galat M, ukuran 256).
  - Kaki kartu bergradasi emas ke biru: "✦ SEDIA · pindai QR di kios untuk ambil nomor".
- Teks bantu: "Ukuran KTP (85,6 × 54 mm). QR berisi NIM saja, tanpa data kesehatan."
- Tombol "Unduh PDF" dan "Cetak kartu" (utama): prototipe hanya toast "Contoh: kartu tidak dicetak di mockup." Asli: berkas PDF dan cetak. Gaya cetak: hanya kartu yang terlihat, lebar 85,6 mm, di pojok kiri atas (`mahasiswi.html:260`).
- Bila pustaka QR gagal dimuat, tampil teks "QR" (baris 391).

### 5.3 "Tambah mahasiswi" (`mahasiswi.html:488-504`)

Kalimat bawah judul: "Biasanya lewat impor tiap semester. Ini untuk yang belum ada di data akademik." Lebar `min(640px,100%)`. Empat kelompok:

1. "1 · Identitas":
   - "NIM": isian teks, placeholder "2026.03.4001", `maxlength` 12, diformat otomatis saat mengetik (`formatNim`). Di sebelahnya tombol "Pindai" (ikon). Saat lepas fokus, program studi dan angkatan terisi dari NIM bila NIM sah. Teks bantu: "Format tahun masuk.kode prodi.nomor urut. Prodi dan angkatan terisi dari NIM."
   - Galat langsung (merah tebal, kecil): "NIM belum lengkap atau kode prodi tidak dikenal (03, 38, 33, 13, MB)" bila NIM terisi tetapi tidak sah.
   - Galat langsung: `NIM sudah dipakai ${nama}. Buka profilnya` ("Buka profilnya" menutup dialog dan membuka profil orang itu). Selama NIM bentrok, tombol Simpan mati.
   - "Nama lengkap" (teks).
   - "Program studi" (pilihan, lima prodi, bawaan Hukum Keluarga Islam) dan "Angkatan" (pilihan 2026, 2025, 2024, 2023, 2022, 2021; bawaan 2026).
2. "2 · Tempat tinggal": "Asrama" (pilihan empat asrama, bawaan Asrama Khadijah), "Kamar" (placeholder "mis. B-12"), "Alamat rumah" (placeholder "Jl. …, Kec. …, Kab. …").
3. "3 · Kesehatan": "Alergi obat" (placeholder "pisahkan dengan koma", daftar saran `DAFTAR_ALERGI`), "Penyakit menahun" (placeholder "mis. asma").
4. "4 · Kontak wali": "Hubungan" (pilihan, bawaan "Ibu"), "No. HP / WhatsApp" (placeholder "08xx-xxxx-xxxx", format otomatis, galat "Nomor belum lengkap"), "Nama" (awalan sapaan sesuai hubungan, placeholder "Nama tanpa sapaan"), kotak centang "Mahasiswi setuju UKK mengabari wali bila dirujuk atau darurat" (bawaan tidak dicentang).

Tombol: "Batal", "Simpan" (utama).

Pemeriksaan saat "Simpan", berurutan, berhenti di galat pertama (toast):
1. NIM tidak sah: "NIM harus berbentuk 2023.03.2532 (kode prodi 03, 38, 33, 13, atau MB)."
2. Tahun atau kode prodi di NIM tidak sama dengan Program studi atau Angkatan yang dipilih: "Tahun dan kode prodi di NIM tidak sama dengan prodi atau angkatan yang dipilih."
3. Nama kosong: "Nama wajib diisi."
4. HP terisi tetapi tidak sah: "No. HP wali belum lengkap."

Berhasil: orang baru ditaruh di urutan paling atas daftar dengan `status: aktif`, `riw: []`, `goldar: ''`, `lahir: ''`, kamar huruf besar, wali satu entri bila nama atau HP terisi (jika tidak, daftar wali kosong), alergi dan penyakit menahun disimpan sebagai teks apa adanya. Dialog menutup, toast `${nama} tersimpan.`, profil terbuka (laci lokal).

### 5.4 "Impor data akademik" (`mahasiswi.html:507-536`)

Lebar `min(860px,100%)`, `max-height:94vh`, bisa digulir. Kepala: judul dan tiga langkah (kapsul, yang aktif biru): "1 · Pilih file", "2 · Cocokkan kolom", "3 · Periksa & terapkan". Bawah: "Tutup" (teks) di kiri tombol langkah.

Langkah 1:
- Kotak: "Excel (.xlsx) atau CSV dari bagian akademik. Kunci: NIM (format 2023.03.2532: tahun masuk, kode prodi, nomor urut). Simulasi: tidak ada yang diunggah." (kalimat "Simulasi…" hanya prototipe).
- Kotak putus-putus: nama file atau "Belum ada file"; tombol "Pilih file…". Setelah dipilih: "1.262 baris · 9 kolom" (prototipe tetap).
- Tombol "Lanjut": mati sampai ada file.

Langkah 2:
- Kalimat: "SEDIA menebak dari nama kolom. Ubah bila salah. Kamar, alergi, dan persetujuan tidak ada di data akademik; diisi di UKK dan tidak ditimpa."
- Tabel kolom "Kolom di file" · "Contoh isi" · "Masuk ke". Sembilan kolom contoh (isian tebakan awal):

| Kolom di file | Contoh isi | Masuk ke |
|---|---|---|
| NIM | 2022.03.1811 | NIM |
| Nama Mahasiswa | Aisyah Rahmawati | Nama |
| Prodi | HKI | Program studi |
| Thn Masuk | 2022 | Angkatan |
| Alamat Asal | Jl. Kenanga No. 1, Sumbersari | Alamat rumah |
| Nama Ortu | Halimah | Nama wali |
| HP Ortu | 6281233011011 | No. HP wali |
| Kelas | A | (Abaikan) |
| Status Akademik | Aktif | Status |

- Pilihan "Masuk ke": NIM, Nama, Program studi, Angkatan, Alamat rumah, Nama wali, No. HP wali, Status, (Abaikan).
- Peringatan merah kecil: `${bidang, bidang} dipetakan lebih dari sekali.` (bidang selain "(Abaikan)" yang dipakai > 1 kolom) dan "Kolom NIM wajib dipetakan." (bila tak ada kolom ke NIM).
- Teks: `No. HP diubah ke format 0812-3301-1011; "HKI" diubah ke nama prodi lengkap. Tahun dan kode prodi di NIM dicocokkan dengan kolom Prodi dan Angkatan; yang tidak cocok ditandai.`
- Tombol "Kembali"; "Lanjut" mati bila NIM belum dipetakan atau ada bidang ganda.

Langkah 3:
- Lima kotak ringkasan: "41 baru" · "1.198 sama, dilewati" (hijau) · "18 diperbarui" (kuning) · "5 duplikat di file" · `${n} bentrok, perlu dipilih` (kuning). Angka kecuali bentrok tetap di prototipe.
- Tabel "Status" · "NIM · nama" · "Keterangan". Label status: "Baru" (biru), "Diperbarui" (kuning, baris kuning muda), "Duplikat" (abu, baris abu), "Bentrok" (merah, baris merah muda). Tujuh baris contoh:

| Status | NIM | Nama | Prodi tahun | Keterangan |
|---|---|---|---|---|
| Baru | 2026.03.4003 | Afifah Najwa | HKI 2026 | Baru, belum ada di SEDIA |
| Baru | 2026.38.4017 | Hilya Ramadhani | IH 2026 | Baru, belum ada di SEDIA |
| Diperbarui | 2022.33.1854 | Fatimah Az-Zahra | HES 2022 | Alamat berubah |
| Diperbarui | 2021.33.1166 | Ummu Salamah | HES 2021 | Status: Aktif → Alumni |
| Duplikat | 2024.03.3019 | Khadijah Nur | HKI 2024 | NIM muncul 2× di file (baris 88 & 412); dipakai sekali |
| Bentrok | 2023.38.2427 | Siti Aminah Zahro | IH 2023 | Di SEDIA: "Siti Aminah". Nama beda, NIM sama |
| Bentrok | 2024.13.3071 | Maryam Husna | BSA 2024 | No. HP wali di file beda dengan di SEDIA (diubah perawat 3 Okt) |

  Baris Bentrok punya dua pil pilihan: "Pakai data file" dan "Pertahankan SEDIA".
- Kalimat: "Menampilkan contoh. Daftar lengkap 64 baris berubah bisa digulir di aplikasi."
- Tombol "Kembali"; tombol utama "Terapkan 59 perubahan" (mati dan berlabel `Pilih ${n} bentrok dulu` selama ada bentrok belum dipilih).
- "Terapkan": menutup dialog, toast `Impor selesai: 41 baru, 18 diperbarui, ${n bentrok} bentrok diputuskan. Tercatat di Catatan aktivitas.` Di prototipe tidak ada data yang berubah. Versi asli menerapkan data dan menulis catatan (bagian 10).
- Aturan hasil impor (dari teks, bukan kode): kamar, alergi, dan persetujuan tidak pernah ditimpa; NIM adalah kunci; NIM kembar di file dipakai sekali; bentrok harus diputuskan satu per satu sebelum menerapkan.

### 5.5 Galat isian wali dan NIM (ringkas)

- "Nomor belum lengkap": merah tebal kecil di bawah isian HP bila terisi dan bukan `08` + 8 sampai 11 angka.
- NIM dan HP diformat saat mengetik. Nama wali diseragamkan tanpa sapaan saat lepas fokus.

### 5.6 "Surat istirahat" atau "Surat rujukan" (`mahasiswi.html:544-548`, `suratHtml` baris 337-349)

- Judul `Surat ${rujukan|istirahat}` dan label di kanan: "Dibatalkan" (merah), `Berlaku · revisi ${n}` (hijau, bila n > 0), "Berlaku" (hijau).
- Isi: kertas A4 berkop (`aset/kop-stdi.png`, rasio 1414/2000), blok kanan atas "UNIT KESEHATAN KAMPUS" dengan sub "Asrama Putri".
- Nomor: `${RJ|SK}-UKK/${tahun}/${bulan 2 angka}/${urut 4 angka}` ditambah `-R${rev}` bila rev > 0. Prototipe: urut = tanggal kunjungan + 7 (palsu). Asli: nomor surat tersimpan pada kunjungan (bagian 10).
- Surat istirahat: judul "SURAT KETERANGAN ISTIRAHAT", "No. ${nomor}", paragraf "Yang bertanda tangan di bawah ini, perawat Unit Kesehatan Kampus STDI Imam Syafi'i Jember, menerangkan bahwa:", tabel identitas, paragraf `telah diperiksa di Unit Kesehatan Kampus pada ${tgl panjang} karena <b>${penyakit huruf kecil}</b>, dan perlu istirahat selama <b>${n} hari</b> (${tgl} – ${tgl akhir}).` (satu hari: hanya satu tanggal), "Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya."
  - "karena ${penyakit}" hanya bila penyakit ada.
- Surat rujukan: "SURAT RUJUKAN", "No. ${nomor}", "Kepada Yth." / "Dokter / petugas jaga **${tujuan}**" / "di tempat", "Mohon pemeriksaan dan penanganan lebih lanjut untuk:", tabel identitas lengkap, tabel "Keluhan", "Tanda vital", "Dugaan penyakit" (`${penyakit} (${kode})`), "Sudah diberikan" (obat dan tindakan dipisah "; "), "Alasan dirujuk" (tebal, "—" bila kosong), "Atas perhatian dan kerja samanya kami ucapkan terima kasih."
- Tabel identitas: "Nama" (tebal), "NIM" atau "NIP", "Prodi / angkatan" atau "Jabatan" (`${prodi} · ${angkatan}`), "Kamar" (`${asrama} ${kamar}`, hanya bila ada asrama). Khusus rujukan ditambah "Tempat, tgl lahir", "Alamat", "Alergi obat" (atau "Tidak ada").
- Kaki surat: kiri QR `https://sedia.stdiis.ac.id/cek/${nomor}` dengan teks "Pindai untuk cek keaslian"; kanan `Jember, ${tgl panjang}`, "Perawat UKK,", kotak "Ditandatangani secara elektronik" + `${tgl panjang}, ${jam atau 09.16} WIB`, nama tebal bergaris bawah "Ns. Laila, S.Kep." dan "Perawat Unit Kesehatan Kampus". Nama penanda tangan tetap di prototipe (bagian 10).
- Bila dibatalkan: cap merah miring "DIBATALKAN" menutupi kertas.
- Di bawah kertas, bila ada jejak: `<details>` "Riwayat surat (N)"; per jejak (terbaru dulu): `${apa}` tebal · `${kapan}` · `${oleh}`, baris alasan.
- Tombol (mode lihat): "Batalkan surat" dan "Terbitkan revisi" (hanya bila belum batal), "Tutup", "Cetak ulang" (utama, hilang bila batal). Prototipe "Cetak ulang": toast "Contoh: surat tidak dicetak di mockup."
- Mode alasan (setelah "Batalkan surat" atau "Terbitkan revisi"): area teks, label `Alasan ${membatalkan|menerbitkan revisi} (wajib, tercatat)`; tombol "Batal" (kembali ke mode lihat) dan "Batalkan surat" atau "Terbitkan revisi" (utama, mati sampai alasan terisi).
- Berhasil batal: status `batal`, jejak `Dibatalkan`, toast `Surat dibatalkan. Tetap tersimpan; cek QR menampilkan "dibatalkan".` Berhasil revisi: rev + 1, jejak `Revisi ${rev} terbit`, toast "Revisi terbit dengan nomor sama." Nomor sama, ditambah akhiran `-R${rev}`.
- Aturan: batal berarti status, bukan hapus. Terbit ulang = revisi bernomor sama. QR surat lama tetap bisa dicek.

### 5.7 "Koreksi kunjungan ${tanggal}" (`mahasiswi.html:549-555`)

- Judul memakai teks tanggal riwayat, mis. "Koreksi kunjungan 14 Okt". Lebar `min(480px,100%)`.
- Kotak: "Isi lama tidak dihapus: tetap tampil dicoret di riwayat, dengan alasan dan nama yang mengoreksi."
- "Penyakit": pilihan 20 baris kode (`${nama di UKK} (${kode})`), terpilih sesuai kode sekarang.
- "Obat yang diberikan" (teks, nilai sekarang), "Hasil" (teks, nilai sekarang).
- "Alasan koreksi (wajib)" (area teks, placeholder "mis. salah pilih kode penyakit").
- Tombol "Batal"; "Simpan koreksi" (utama, mati sampai alasan terisi).
- Berhasil: entri koreksi (`kapan`, `oleh`, `alasan`, nilai lama), nilai baru menggantikan, catatan aktivitas, dialog menutup, toast "Koreksi tersimpan. Isi lama tetap tercatat."

### 5.8 Laci profil (kerangka)

Lihat bagian 2. Judul laci "Profil". Esc menutup laci (kerangka). Mengganti peran menutup laci (`index.html:230`).

## 6. Keadaan

- Daftar kosong: "Tidak ditemukan. Coba NIM, nomor kamar (mis. B-12), atau pindai KTM."
- Orang tidak ditemukan di mode laci: teks abu "Tidak ditemukan." (`mahasiswi.html:384`).
- Profil Tamu: cabang kode `m.tamu` ada ("Tamu" dan "Tamu hanya dilayani lewat Darurat; tidak ada buku induk."), tetapi tidak ada data tamu di halaman ini. Tamu tidak masuk buku induk (`konsep-solusi.md` §5). Jangan dibangun sebagai layar.
- Riwayat kosong: "Belum pernah berobat ke UKK." Saringan riwayat tanpa hasil: "Tidak ada kunjungan yang cocok."
- Kontak wali kosong: "Belum ada kontak." Alergi kosong: "Tidak ada alergi" (label) atau "Tidak ada" (blok Kesehatan).
- Tab Pegawai: tanpa Ringkasan, saringan hanya Status, tanpa blok Kontak wali.
- Per peran:
  - Perawat: semuanya.
  - Keuangan (hanya laci): lihat 3.6. Disembunyikan: label alergi dan penyakit menahun, jumlah kunjungan, blok Kesehatan, Riwayat berobat, versi Kesehatan, Status, Mulai kunjungan, Cetak kartu berobat (`konsep-solusi.md` §8: Keuangan tidak melihat diagnosis).
  - Tombol "Buka di Mahasiswi" di kepala laci tidak muncul untuk Keuangan.
- Privasi:
  - QR kartu hanya berisi NIM (`SEDIA:${nim}`), teks bantu menegaskannya. Namun muka kartu mencetak golongan darah dan alergi (bagian 13).
  - Kios dan layar TV tidak membaca halaman ini kecuali lewat status mahasiswi (Aktif atau bukan).
- Offline: halaman ini tidak punya penanganan sendiri. Kerangka menampilkan "Online" atau "Offline · tersimpan di perangkat" (`index.html:177`). Asli: perubahan data diri saat offline belum didefinisikan (bagian 13).
- Penanda otomatis nama di teks (`sedia.js:265-289`): halaman ini tidak mematikannya, jadi nama orang di teks biasa (judul dialog, mis. "Ubah status Nama?") ikut jadi tautan profil bergaris putus-putus. Nama di tombol, baris tabel (`onclick`), kertas surat, dan pratinjau kartu dilewati (`data-tanpa-profil`, `.kertas`). Di mode laci, orang yang sedang dibuka tidak ditautkan ke dirinya sendiri.

## 7. Data

Label per fasilitas (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9): "Mahasiswi", "NIM", "NIP", "asrama", "kamar", "angkatan", "Program studi", "Alumni", "Nonaktif (cuti)", "wali" adalah label khusus UKK. Simpan sebagai pengaturan per fasilitas. Kolom identitas dibuat umum: nomor identitas + jenis orang (mahasiswi atau pegawai). Semua tabel berkunci `klinik_id`. Peran disimpan sebagai data; jangan menulis `if peran === 'laila'`.

Entitas Orang (satu bentuk untuk mahasiswi dan pegawai; `sedia.js:87-129`, `mahasiswi.html:352-364`):

| Kolom (nama di prototipe) | Tipe | Contoh | Catatan |
|---|---|---|---|
| `nim` | teks, unik per fasilitas | `2022.03.1811`, `P-014` | kunci, tidak bisa diubah |
| `nama` | teks | Aisyah Rahmawati | |
| `pegawai` | boolean | false | membedakan jenis |
| `prodi` | teks | Hukum Keluarga Islam; pegawai: "Dosen Ilmu Hadis" | pegawai: jabatan atau unit |
| `angkatan` | angka | 2022 | hanya mahasiswi |
| `asrama` | teks | Asrama Aisyah | A=Khadijah, B=Aisyah, C=Fatimah, D=Saudah |
| `kamar` | teks | `B-12`; pegawai `—` | huruf besar saat disimpan |
| `lahir` | teks | `Jember, 5 Mei 2003` | |
| `alamat` | teks | `Jl. Kenanga No. 1, Kec. Sumbersari, Jember` | |
| `goldar` | teks | A, B, O, AB | |
| `alergi` | teks dipisah koma | `Parasetamol, Ibuprofen` | dipecah dan dipangkas saat dibaca |
| `kronis` | teks | Asma ringan | penyakit menahun |
| `setuju` | boolean | true | persetujuan wali dikabari |
| `status` | `aktif` · `alumni` · `nonaktif` | aktif | |
| `wali` | daftar `{hub, nama, hp}` | `{hub:'Ibu', nama:'Halimah', hp:'0812-3301-1011'}` | urutan pertama = utama; nama tanpa sapaan |
| `riw` | daftar kunjungan | lihat bawah | |
| `versi` | daftar `{kapan, oleh, blok, ubah:[[label, lama, baru]]}` | | tambah-saja |

Riwayat kunjungan di prototipe berupa larik `[tanggal 'd Mon', kode ICD, nama penyakit, teks obat, teks hasil, rinci]` dengan rinci `{kel, vit, tdk, alasan, wakil, oleh, jam}`, ditambah `koreksi: [{kapan, oleh, alasan, dulu:[kode, nama, obat, hasil]}]` dan `surat: {status:'berlaku'|'batal', rev, jejak:[{apa, kapan, oleh, alasan}]}`. Versi asli: tabel Kunjungan milik Pemeriksaan, dibaca di sini. Kolom yang dibutuhkan halaman ini: waktu kunjungan lengkap (tanggal dan jam), kode dan nama penyakit, obat yang diberikan, hasil (kembali, istirahat n hari, dirujuk ke X, diminta datang), keluhan, tanda vital, tindakan, alasan rujuk, diambilkan oleh, perawat, koreksi, status dan nomor surat.

Konstanta rujukan:
- `PRODI` (urutan): Hukum Keluarga Islam, Hukum Ekonomi Syariah, Ilmu Hadis, Bahasa & Sastra Arab, Idad Lughawiy.
- `KODE_PRODI`: Hukum Keluarga Islam 03, Ilmu Hadis 38, Hukum Ekonomi Syariah 33, Bahasa & Sastra Arab 13, Idad Lughawiy MB (`sedia.js:76`). Singkatan impor yang terlihat: HKI, HES, IH, BSA (singkatan Idad Lughawiy tidak terlihat; bagian 13).
- `ASRAMA`: A Asrama Khadijah, B Asrama Aisyah, C Asrama Fatimah, D Asrama Saudah (`sedia.js:123`). Di data contoh asrama diturunkan dari huruf pertama kamar. Di dialog Tambah, asrama dipilih terpisah dari kamar.
- `HUBUNGAN` → sapaan: Ibu→Ibu, Ayah→Bapak, Kakak laki-laki→Saudara, Kakak perempuan→Saudari, Paman→Bapak, Bibi→Ibu, Kakek→Bapak, Nenek→Ibu, Suami→Bapak, Ayah mertua→Bapak, Ibu mertua→Ibu, Ipar laki-laki→Saudara, Ipar perempuan→Saudari, Wali lain→(kosong) (`sedia.js:107`).
- `DAFTAR_ALERGI` (saran): Parasetamol, Ibuprofen, Amoksisilin, Asam mefenamat, Setirizin, Antasida doen, Penisilin, Aspirin, Sulfa, Metamizol (`mahasiswi.html:352`).
- `STATUS`: aktif "Aktif" hijau; alumni "Alumni" abu; nonaktif "Nonaktif (cuti)" kuning.
- `TINDAKAN`, `RUJUKAN` ada di `sedia.js` tetapi halaman ini tidak memakainya.
- `KODE` (20 kode ICD-10 beserta nama di UKK) dipakai pilihan "Penyakit" di dialog koreksi (`sedia.js:7-27`).

Transisi status: `aktif` ⇄ `alumni` ⇄ `nonaktif` bebas arah, selalu dengan alasan wajib dan catatan aktivitas. Mulai kunjungan hanya dari `aktif`. Pencarian Pemeriksaan dan kios hanya `aktif` (kata `AKIBAT`). Tidak ada hapus orang di halaman ini.

Data yang ditulis halaman ini: Orang (tambah, ubah blok, status), versi data, koreksi kunjungan, status surat, Catatan aktivitas. Data yang dibaca: Orang, Kunjungan, Catatan peran aktif.

Sinkron antar halaman (prototipe): setiap perubahan di mode laci ditulis ke `localStorage` kunci `sedia-orang` (`simpanOrang`) dan halaman lain memakainya lewat `terapkanOrang` serta event `storage` (`sedia.js:176-178`, `mahasiswi.html:562`). Versi asli: server, halaman lain menyegarkan data saat berubah.

## 8. Rumus dan aturan

### 8.1 Pencarian (`mahasiswi.html:373-377`)

- Teks cari dipangkas, huruf kecil. Berlaku bila panjang ≥ 2.
- Cocok bila salah satu: nama (huruf kecil) memuat teks; `cocokNim(nim, teks)`; nomor kamar sama persis (huruf kecil).
- `cocokNim` (`sedia.js:80`): NIM dan teks dinormalkan ke huruf kecil dan angka/huruf saja. Panjang teks ≥ 2 dan (NIM diawali teks, atau teks ≥ 4 dan NIM memuat teks).
- Pegawai dicari dengan nama dan nomor pegawai; kamar tidak berlaku.
- Pencarian dan saringan bergabung (dan).

### 8.2 Saringan

- Status bawaan: `aktif`. "Semua" = kosong.
- Tab Mahasiswi: asrama sama, `angkatan == pilihan`, prodi sama, ada alergi (teks tidak kosong), ada penyakit menahun, `!setuju`, `belumLengkap`.
- `belumLengkap(m)` = bukan pegawai dan (tidak ada wali atau alamat kosong). `kurangApa(m)` = ["kontak wali" bila tak ada wali, "alamat" bila alamat kosong].
- Ringkasan menghitung hanya dari mahasiswi aktif.

### 8.3 Saringan aktif (`adaSaring`)

Aktif bila saringan berbeda dari bawaan (`asrama:'', angkatan:'', prodi:'', status:'aktif', alergi:false, kronis:false, belumSetuju:false, belumLengkap:false`) atau teks cari (dipangkas) panjang ≥ 2. Tombol "Hapus saringan" muncul saat aktif. Di prototipe tombol ini tidak muncul saat hanya mengetik teks cari karena kartu Saring tidak digambar ulang (bagian 13).

### 8.4 Penomoran halaman

`PER_HAL = 20` baris. Halaman dari 0. Setiap perubahan saringan, tab, atau teks cari mengembalikan ke halaman 1. Urutan daftar: urutan data (bagian 13).

### 8.5 Format dan validasi

- `formatNim(v)`: huruf besar, buang selain angka dan huruf, maksimal 10 karakter, pecah 4 · 2 · sisa dengan titik (`2023.03.2532`).
- `pecahNim`: pola `^(\d{4})\.(\w{2})\.(\d{4})$`, kode prodi harus salah satu `KODE_PRODI`; menghasilkan angkatan (angka), prodi, nomor urut. `nimSah` = bisa dipecah.
- `formatHp`: hanya angka, awalan "62" diganti "0", maksimal 13 angka, kelompok 4-4-sisa dipisah "-". `hpSah`: `^08\d{8,11}$` pada angka saja.
- `tanpaSapaan`: membuang awalan (tak peka huruf besar) ibu, ibuk, bu, buk, bapak, bpk, bpk., pak, saudara, saudari, sdr, sdr., sdri, sdri. beserta spasi.
- `namaWali(w)` = [sapaan dari `HUBUNGAN[w.hub]`, `w.nama`] tanpa yang kosong, digabung spasi.
- Tautan WhatsApp: `https://wa.me/62` + nomor (angka saja) tanpa angka pertama (0). Tautan telepon: `tel:` + angka saja.

### 8.6 Riwayat

- Hasil: lihat 3.5 F. Jenis kunjungan (`jenisRiw`): hasil memuat "Surat" → surat; memuat "Dirujuk" → rujuk; selain itu kembali. "Diminta datang" hanya mempengaruhi label, bukan jenis.
- Saringan Tanggal: lolos bila `(HARI_INI - tanggal kunjungan) / 1 hari ≤ 30 | 90 | 365`.
- Jam kunjungan: dari data; prototipe menurunkan `jam = 8 + (tanggal mod 6)` dan menit `(tanggal × 7) mod 60` bila tidak ada (palsu; asli selalu dari data).
- Tahun kunjungan tetap 2026 di prototipe (`tglRiw`); asli dari tanggal lengkap.

### 8.7 Versi data (`mahasiswi.html:464-470`)

- Blok dan bidangnya: Data diri = Angkatan, Program studi, Asrama, Kamar, Tempat, tanggal lahir, Alamat rumah. Kesehatan = Alergi obat, Golongan darah, Penyakit menahun. Kontak wali = Kontak wali (nilai: `${namaWali} ${hp}` dipisah "; ", atau "—").
- Nilai kosong dibandingkan sebagai "—". Hanya bidang yang berubah dicatat.

### 8.8 Surat

- Nomor: `${'RJ' bila rujuk, selain itu 'SK'}-UKK/${tahun}/${bulan 2 angka}/${urut 4 angka}` + `-R${rev}` bila rev > 0.
- Tanggal akhir istirahat = tanggal kunjungan + `n − 1` hari (`n` = angka pertama di teks hasil, bawaan 1).
- QR: `https://sedia.stdiis.ac.id/cek/${nomor}`.

### 8.9 Warna dan ambang

- Label: hijau = beres atau aman; kuning = perlu perhatian; merah = alergi dan galat; biru = informasi; abu = netral (kode warna di bagian 3).
- Tidak ada ambang angka di halaman ini.

## 9. Teks dan saran SEDIA ✦

- Tidak ada kartu atau kalimat AI di halaman ini. Tanda ✦ hanya muncul di kaki kartu berobat ("✦ SEDIA · pindai QR di kios untuk ambil nomor") sebagai tanda merek, bukan saran.
- "SEDIA menebak dari nama kolom" (Impor langkah 2): di prototipe isiannya tetap (`KOLOM_FILE`). Jenis: aturan (kamus nama kolom ke bidang). Belum ditentukan di sumber; bagian 13.
- Peringatan di profil ("Belum ada … Lengkapi lewat ikon pensil.") dan ringkasan "belum lengkap": aturan (8.2), bukan AI.

## 10. Hanya demo — jangan dibangun

- Data contoh: 1.248 mahasiswi buatan (nama dari daftar `DEPAN` × `BELAKANG`, NIM dan alamat buatan), 10 mahasiswi dengan riwayat lengkap, 7 pegawai, status alumni dan nonaktif yang diacak, variasi alergi, penyakit menahun, wali kosong, alamat kosong (`mahasiswi.html:357-362`, `sedia.js:87-129`).
- Teks "impor terakhir 2 Sep 2026" tetap.
- Toast berawalan "Mockup:" dan "Contoh:" (baris 304, 459, 485, 548).
- Tanggal demo tetap `HARI_INI` = 9 Nov 2026 (`sedia.js:135`) untuk saringan Tanggal dan umur. Asli: tanggal hari ini.
- Varian B (`vB2`): daftar "Baru dibuka" (`S.diubah`), `<details>` "Saringan", "Ketik nama, NIM, atau kamar di atas. Atau ketuk salah satu kotak ringkasan." (baris 426-430). Tidak terjangkau.
- Pembanding varian `.cmp` (CSS saja).
- "Ganti peran (demo)" ada di kerangka, bukan halaman ini.
- Tombol "Pilih file…" yang selalu memilih `mahasiswa-aktif-ganjil-2026.xlsx` dan angka "1.262 baris · 9 kolom".
- Jam kunjungan turunan dan nomor urut surat (tanggal + 7).
- Penanda tangan surat yang tetap "Ns. Laila, S.Kep.".
- Komentar `ponytail:` baris 268 (memuat `sedia.js` terbaru lewat `document.write` dengan parameter `Date.now()`): hanya alat demo, tidak dibangun.

### Disimulasikan — harus dibangun asli

| Di prototipe | Versi asli |
|---|---|
| "Pindai KTM" di kepala memilih orang ke-401 | Membaca kamera atau pemindai USB: KTM berisi NIM, kartu berobat berisi `SEDIA:${nim}`. Buka profil orang itu. Pemindai USB berperilaku sebagai papan ketik. |
| "Pindai" di dialog Tambah mengarang NIM `2026.03.4xxx` | Membaca NIM dari KTM, lalu mengisi prodi dan angkatan. |
| Telepon, WhatsApp hanya toast | Tautan `tel:` dan `wa.me`. |
| "Unduh PDF", "Cetak kartu", "Cetak ulang" hanya toast | Membuat PDF dan cetak. Cetak kartu: hanya muka kartu, 85,6 mm. |
| Impor: tidak ada unggahan, pratinjau tetap, tidak ada perubahan data, tidak ada catatan aktivitas | Unggah .xlsx atau CSV, baca kolom, tebak pemetaan, hitung pratinjau nyata (baru, sama, diperbarui, duplikat, bentrok), simpan keputusan bentrok, terapkan, tulis Catatan aktivitas, ringkasan jumlah nyata. |
| Surat memakai nomor palsu | Nomor surat dari Pemeriksaan, tersimpan. |
| Halaman "cek keaslian" `https://sedia.stdiis.ac.id/cek/${nomor}` tidak ada | Halaman publik yang menampilkan sah, direvisi, atau "dibatalkan". Teks toast menjanjikannya. |
| `localStorage` + event `storage` | Basis data server, penyegaran data lintas halaman (realtime atau tarik berkala). |
| Edit blok langsung menulis | Menyimpan lewat server saat Simpan (bagian 13). |
| Status "alumni dan nonaktif tidak muncul di Pemeriksaan dan kios" hanya kata-kata di halaman ini | Pemeriksaan dan kios benar-benar menyaring (lihat `kios.md`). |

## 11. Kasus tepi yang ditangani

- NIM kembar saat Tambah: galat langsung, Simpan mati, tautan "Buka profilnya".
- NIM tak sah atau prodi dan angkatan tidak cocok dengan NIM: toast sesuai 5.3.
- HP tidak sah: galat kecil di isian dan di Simpan.
- Alergi kembar (tanpa memandang huruf): diabaikan.
- Hubungan wali kosong: pilihan "Pilih…" dan tanpa awalan sapaan.
- "Jadikan utama" menukar urutan; label "utama" hanya muncul bila wali > 1.
- Orang tanpa wali atau alamat: label "belum lengkap" dan peringatan di profil.
- Hasil lebih dari 20: penomoran halaman. Mengganti saringan kembali ke halaman 1.
- Mengubah saringan riwayat menutup baris riwayat yang terbuka.
- Alumni atau nonaktif: label di baris, tombol "Mulai kunjungan" mati.
- Pil status sama dengan sekarang: toast (bukan dialog).
- Ubah status tanpa alasan: tombol mati.
- Simpan blok tanpa perubahan: toast "Tidak ada perubahan."
- Surat dibatalkan: tanpa tombol aksi kecuali "Tutup"; cap "DIBATALKAN".
- Surat istirahat satu hari: satu tanggal tanpa rentang.
- Rujukan tanpa alasan: "—".
- Pustaka QR gagal dimuat: teks "QR" pengganti.
- Esc: menutup modal dulu, baru laci.
- Mode laci dan orang tak dikenal: "Tidak ditemukan."
- Gulir laci dipertahankan saat gambar ulang (`mahasiswi.html:382,390`).
- Galat bila "/" ditekan di mode laci (tidak ada kolom cari): tidak boleh terjadi di versi asli.

## 12. Kriteria terima

- [ ] Judul "Mahasiswi", kalimat pengantar, placeholder cari, dan tiga tombol kepala persis seperti 3.1; baris hitungan memakai angka nyata.
- [ ] Hanya Perawat melihat menu Mahasiswi. Keuangan tidak.
- [ ] Empat kartu Ringkasan tampil di tab Mahasiswi, tidak di tab Pegawai; angka dari mahasiswi aktif; mengetuk menyalakan saringan dan memaksa status Aktif.
- [ ] Tab Mahasiswi/Pegawai dengan lencana jumlah; berpindah mereset saringan.
- [ ] Saringan Asrama, Angkatan, Program studi, Status, dan empat pil bekerja bergabung dengan pencarian.
- [ ] Cari ≥ 2 karakter: nama, NIM (awalan, atau memuat bila ≥ 4), kamar sama persis.
- [ ] Tabel 20 baris per halaman; "‹ Sebelumnya"/"Berikutnya ›"; teks `x–y dari n` memakai titik ribuan.
- [ ] Label di baris: status bukan aktif, "alergi", penyakit menahun, "belum lengkap".
- [ ] Di ≤ 760px: hasil di atas saringan, tanpa header tabel, kolom prodi tersembunyi.
- [ ] Profil Perawat menampilkan blok sesuai urutan 3.5, Keuangan sesuai 3.6.
- [ ] Mengubah blok Data diri, Kesehatan, atau Kontak wali lalu Simpan: versi tersimpan, Catatan aktivitas tertulis dengan jenis benar, toast persis.
- [ ] Blok Kesehatan menulis Catatan aktivitas jenis `alergi` dan ditandai isi klinis (Keuangan tidak melihat isinya).
- [ ] HP diformat dan divalidasi; nama wali tanpa sapaan.
- [ ] Riwayat: tiga saringan, label hasil sesuai aturan, satu baris terbuka sekali, panel rinci sesuai urutan, koreksi tampil dicoret.
- [ ] Koreksi kunjungan wajib alasan; riwayat lama tetap tampil; catatan aktivitas klinis.
- [ ] Surat: nomor, isi, QR, cap "DIBATALKAN", batal dan revisi dengan alasan wajib, jejak tersimpan, QR tetap sah.
- [ ] Ubah status wajib alasan; akibat ditampilkan; catatan aktivitas; toast persis; alumni dan nonaktif hilang dari pencarian Pemeriksaan dan kios.
- [ ] "Mulai kunjungan" hanya aktif untuk status Aktif dan membuka Pemeriksaan dengan orang itu terpilih.
- [ ] Kartu berobat: ukuran 85,6 × 54 mm, QR `SEDIA:${nim}`, cetak hanya muka kartu.
- [ ] Tambah mahasiswi: empat kelompok, validasi empat galat berurutan dengan teks persis, NIM kembar menonaktifkan Simpan.
- [ ] Impor: tiga langkah, pemetaan kolom dengan peringatan ganda dan NIM wajib, pratinjau nyata, bentrok wajib diputuskan, hasil tercatat.
- [ ] Mode laci menampilkan profil saja; perubahan tampak di halaman lain tanpa muat ulang.
- [ ] Esc menutup modal lalu laci; "/" memfokus cari hanya di halaman daftar.
- [ ] Label "Mahasiswi", "NIM", "asrama", "kamar" bisa diganti per fasilitas.

## 13. Belum jelas

1. Persetujuan wali (`setuju`): hanya bisa diatur di dialog Tambah. Tidak ada tempat mengubahnya di profil, dan Impor tidak menyentuhnya. Siapa dan di mana mengubahnya?
2. Isian mode ubah menulis langsung saat lepas fokus, sebelum Simpan, dan tidak ada tombol Batal. Pindah ke pensil blok lain membuang foto blok pertama (perubahannya sudah tertulis tetapi tanpa versi dan tanpa catatan). Versi asli: simpan hanya saat Simpan, ditambah Batal? Tidak bisa dipastikan.
3. Keuangan melihat pensil di Data diri dan Kontak wali di laci. Daftar hak di Pengaturan (`HAK`) hanya memuat "Mengubah alergi & data kesehatan" dan "Impor mahasiswi" untuk Perawat; hak mengubah data diri dan wali tidak ada. Bolehkah Keuangan mengubahnya?
4. Mode ubah memakai teks bebas untuk Program studi dan Asrama; dialog Tambah memakai pilihan. Sebaiknya pilihan; belum diputuskan. Edit angkatan menyimpan teks, bukan angka.
5. Tambah mahasiswi tidak menulis Catatan aktivitas. Impor menjanjikan "Tercatat di Catatan aktivitas" di toast tetapi tidak menulis. Harus dicatat?
6. Urutan daftar hasil dan linimasa tidak ditentukan; prototipe memakai urutan data (orang baru dari Tambah di paling atas, riwayat contoh terbaru dulu). Usulan: nama menaik dan kunjungan terbaru dulu. Perlu keputusan.
7. Angka impor langkah 3 tidak konsisten: 41 + 1.198 + 18 + 2 = 1.259, ditambah 5 duplikat = 1.264, tidak sama dengan "1.262 baris". Teks "64 baris berubah" = 41 + 18 + 5, sedangkan tombol "Terapkan 59 perubahan" = 41 + 18 dan dua bentrok tidak masuk. Bagaimana tepatnya menghitung? Duplikat dihitung sebagai baris atau NIM?
8. Singkatan prodi untuk impor: HKI, HES, IH, BSA terlihat. Singkatan Idad Lughawiy tidak terlihat. Bagaimana prodi di file dicocokkan (kamus nama dan singkatan)? Mekanisme tebakan kolom tidak ada di sumber (isian tetap).
9. Muka kartu berobat mencetak golongan darah dan alergi, sedangkan teks bantu menyebut "tanpa data kesehatan" (hanya QR). Apakah cetakan boleh memuat alergi?
10. Surat istirahat selalu menulis penyakit ("karena ..."). Konsep §8 menyebut pilihan "Jangan tulis keluhan" (PR-6); tidak ada di tampilan ini.
11. Koreksi kunjungan mengubah teks obat tanpa menyesuaikan mutasi stok atau catatan biaya. Apakah koreksi obat harus mengoreksi stok dan biaya?
12. Penyaringan Alumni dan Nonaktif oleh Pemeriksaan dan kios hanya tertulis di teks halaman ini (`AKIBAT`); prototipe kios tidak menyaring status (lihat `kios.md`).
13. Nomor identitas pegawai (NIP, contoh `P-014`) tidak bisa diketik di kios dan tidak bisa dipindai lewat jalur angka kios. Bagaimana pegawai mengambil nomor?
14. Pemindai kartu: apakah KTM berisi barcode NIM atau kode lain? Kartu berobat berisi QR `SEDIA:${nim}`. Bagaimana NIM dengan huruf (kode prodi MB) dipindai?
15. Bagian 8.3: tombol "Hapus saringan" tidak tampil saat hanya mengetik teks cari (kartu Saring tidak digambar ulang); sengaja atau galat?
16. Perubahan data diri saat offline: belum didefinisikan (kerangka hanya menampilkan "Offline · tersimpan di perangkat").
17. Siapa dan di mana nomor surat dibuat; tahun nomor memakai tahun kunjungan. Penanda tangan surat tetap Ns. Laila (peran lain atau perawat lain?).
18. Konsep §5 menyebut tombol "Simpan & mulai kunjungan" di dialog Tambah; prototipe hanya "Simpan".
19. Isian "Hubungan" bila kosong menampilkan "Pilih…" dan tidak dapat dipilih ulang setelah ada nilai; apakah wajib diisi sebelum Simpan blok? Prototipe tidak memvalidasi hubungan atau nama kosong.
