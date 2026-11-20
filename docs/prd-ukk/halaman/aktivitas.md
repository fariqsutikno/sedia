# Catatan aktivitas

- Berkas sumber: `sedia-prototipe/mockup/halaman/aktivitas.html` (219 baris), penulis catatan `aset/sedia.js:225-232`, kerangka `index.html`.
- Peran yang boleh: `laila sari` (Perawat dan Keuangan), `index.html:146`.
- Grup menu: `Sistem` (`index.html:150`), di atas item Pengaturan.
- Rute Next.js usulan: `/aktivitas`. Parameter `?jenis=<kunci jenis>` memilih saringan Jenis saat halaman dibuka bila kuncinya sah (`aktivitas.html:155`; tidak ada halaman prototipe yang memakainya, lihat bagian 13).
- Notifikasi Keuangan `Perlu dicek ✦ SEDIA` (`Pola uang & stok yang tidak biasa`) membuka halaman ini (`index.html:183`).

Catatan penulisan. Kunci peran prototipe `laila` (Perawat, "Ns. Laila", inisial `LR`) dan `sari` (Keuangan, "Pak Wisnu", inisial `WJ`). Di kode yang dibangun, hak disimpan sebagai data per peran, tanpa `if peran === 'laila'` (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9). Di dokumen ini hak yang dipakai: **hak lihat isi klinis** (Perawat ya, Keuangan tidak) dan **hak lihat tab Perlu dicek** (Keuangan ya, Perawat tidak di prototipe; lihat bagian 13).

## 1. Tujuan dan JTBD

- **K8** (Keuangan): "Saat angka stok/uang terasa janggal, saya ingin melihat siapa mengubah apa dan kapan, supaya bisa menelusuri tanpa menuduh." Ukuran: setiap perubahan bisa ditelusuri ke orang + alasan (`analisis-ux.md:104`, L10 di `analisis-ux.md:526`).
- Perawat memakai halaman yang sama untuk melihat perubahan yang dibuatnya (koreksi, batal, ubah alergi).
- Konsep: `konsep-solusi.md` §9 baris Catatan aktivitas (M-2, C2): temuan = pola uang dan stok saja, tanpa kata "kecurangan"; §8: untuk Keuangan "Kunjungan A-11 dikoreksi oleh perawat" tanpa isi (PR-3).
- Prinsip: catatan **tidak bisa dihapus atau diubah**. Tidak ada tombol Hapus atau Ubah (`analisis-ux.md:121`: "tidak ada tombol Hapus"). Kesalahan dikoreksi dengan catatan baru dari halaman asalnya.

## 2. Tata letak — laptop dan HP

Wadah `.wrap`: padding 16px 20px 40px (≤ 800px: 12px 16px 32px). Font Manrope 14px/22px. Di dalam kerangka, lebar tidak dibatasi.

Urutan dari atas, satu kolom:

1. **Hero** biru bergradasi (`aktivitas.html:24`): judul dan sub (tanpa baris cari/tombol; kelas `.hero-row` ada di CSS tetapi tidak dipakai).
2. **Tab** (`.seg.tabs`, lebar maks 420px).
3. Bila tab Semua catatan: **bilah alat** (cari, Filter, Linimasa/Tabel, Ekspor CSV), **panel saringan** (bila dibuka), **penghitung**, **isi** (linimasa atau tabel), **kalimat kaki**.
4. Bila tab Perlu dicek: kalimat pengantar, kartu daftar pola, `Sudah dicek (n)`.

| Lebar | Perubahan |
|---|---|
| ≤ 800px (halaman, `aktivitas.html:106`) | Padding mengecil. Panel saringan jadi 2 kolom (`1fr 1fr`) dari 4 kolom. Tabel diubah jadi daftar bertumpuk: kepala tabel disembunyikan, tiap baris jadi satu blok (`display:grid`, jarak 4px, garis bawah), sel tanpa garis, kolom Waktu boleh membungkus (`white-space:normal`). Bilah alat membungkus (`flex-wrap`); kotak cari `flex:1 1 320px`. |
| ≤ 899px (kerangka) | Menu samping jadi menu bawah. Bukan bagian halaman ini. |

Linimasa: tiap hari = satu judul + satu kartu putih (padding 6px 12px); tiap entri tiga kolom `52px | 28px | 1fr` (jam, avatar, isi). Tabel: satu kartu `.tblK` tanpa padding; kepala tabel latar `#EEF4FF`, huruf biru `#1553B8`, 13px; sel padding 11px 14px; baris disorot saat disentuh kursor (`#F8FBFF`). Kolom Waktu dan Oleh `white-space:nowrap`. Ukuran huruf tabel mengikuti teks halaman (`font:inherit`, perbaikan K-2 di `audit-mockup.md:574`).

## 3. Isi per bagian

### 3.1 Hero

- `h1`: `Catatan aktivitas`.
- Sub: `Siapa mengubah apa, kapan, dari apa menjadi apa. Catatan tidak bisa dihapus atau diubah.`

### 3.2 Tab (`role="tablist"`)

| Tab | Teks persis | Tampil untuk |
|---|---|---|
| Semua | `Semua catatan` | kedua peran |
| Perlu dicek | `Perlu dicek` + lencana jumlah (kuning, mis. `4`) | **hanya Keuangan** (`aktivitas.html:195`) |

Lencana = jumlah pola yang tampak bagi peran itu dan belum ditandai. Tab aktif: latar putih, huruf biru, bayangan; atribut `aria-selected`. Perawat hanya melihat satu tab (`Semua catatan`). Tab awal: `Semua catatan`; bagian terbuka awal di tab Perlu dicek: pola `selisih`.

### 3.3 Tab "Semua catatan" — bilah alat

Urutan kiri ke kanan (`aktivitas.html:196-199`):

1. Kotak cari (ikon kaca pembesar), `type="search"`, id `q`, placeholder `Cari isi catatan… (mis. PB-2611, Parasetamol)`, tinggi 44px. Mencari di tiga isian: **Apa**, **Sebelum + Sesudah** (hanya bila baris tidak disembunyikan, lihat 6), **Alasan**; huruf besar/kecil tidak dibedakan; berupa "memuat". Tidak mencari nama orang, jenis, atau waktu.
2. Tombol `Filter` (ikon corong) + lencana biru jumlah saringan aktif bila > 0 (`aria-expanded`). Jumlah dihitung dari tiga hal: Orang, Jenis, rentang tanggal (Dari atau Sampai dihitung satu). Kata cari tidak dihitung.
3. Pilihan tampilan bersegmen: `Linimasa` | `Tabel` (`aria-pressed`). Nilai awal `Linimasa`. Pilihan disimpan di peramban (`localStorage` kunci `aktivitas.tampil`) dan dipakai lagi saat dibuka.
4. Tombol `Ekspor CSV`; nonaktif bila tidak ada baris (daftar tersaring kosong).

### 3.4 Panel saringan (muncul saat `Filter` ditekan)

Kartu di atas penghitung. Grid 4 kolom (HP 2 kolom), alas `align-items:end`:

| Isian | Label persis | Pilihan |
|---|---|---|
| Pilihan | `Orang` | `Semua orang`, `Ns. Laila`, `Pak Wisnu`, `SEDIA` |
| Pilihan | `Jenis` | `Semua jenis`, lalu 11 jenis dalam urutan tabel `JENIS` (3.7) |
| Tanggal | `Dari tanggal` | `type="date"`, `max` = hari ini |
| Tanggal | `Sampai tanggal` | `type="date"`, `max` = hari ini |

Di bawahnya, kiri: empat pil rentang cepat `Hari ini`, `7 hari`, `30 hari`, `Semua` (pil aktif biru penuh); kanan: tautan `Hapus saringan` (muncul hanya bila ada Orang, Jenis, Dari, Sampai, atau kata cari; mengosongkan kelima isian). Pil rentang:

| Pil | Dari | Sampai |
|---|---|---|
| `Hari ini` | hari ini | hari ini |
| `7 hari` | hari ini - 6 hari | hari ini |
| `30 hari` | hari ini - 29 hari | hari ini |
| `Semua` | kosong | kosong |

Pil aktif bila Dari dan Sampai sama dengan nilainya (untuk `Semua`: keduanya kosong).

### 3.5 Penghitung dan isi

- Penghitung (kecil abu): `${tersaring} dari ${total} catatan`. Total = semua catatan yang boleh dilihat peran itu, bukan hanya yang lolos saringan.
- Bila tersaring kosong: kartu `Tidak ada catatan untuk saringan ini.` (tengah, abu, padding 24px).
- Kalimat kaki (kecil abu, di bawah isi, ada di kedua tab): `Salah catat? Buat koreksi baru dari halaman asalnya; catatan lama tetap ada.`

**Tampilan Linimasa** (`aktivitas.html:182`):

- Dikelompokkan per hari menurut urutan kemunculan baris. Judul hari (huruf kapital, 12px tebal abu, spasi huruf): `${'Hari ini · ' bila hari itu hari ini}${hari panjang, tanggal, bulan panjang, tahun}`, mis. `Hari ini · Senin, 9 November 2026`.
- Tiap entri: (1) jam `HH.MM` (12px tebal); (2) avatar 28px bulat berisi inisial (Perawat `LR` biru muda; Keuangan `WJ` ungu `#EEE7FB`/`#5B3BA8`; SEDIA `✦` hijau teal); (3) baris utama `**${nama orang}** · ${apa} [label jenis]`, baris perubahan, dan `Alasan: ${alasan}` (kecil abu, hanya bila alasan tidak kosong).
- Baris perubahan: bila baris disembunyikan (lihat 6) tulis `Rincian kesehatan hanya untuk perawat.` (kecil abu). Selain itu: bila `sebelum` bukan `—` tampil `sebelum` (abu, dicoret) lalu `→` (`aria-label="menjadi"`) lalu `sesudah` (tebal); bila `sebelum` = `—` hanya `sesudah` tebal.

**Tampilan Tabel** (`aktivitas.html:181`):

| Kolom | Isi | Catatan |
|---|---|---|
| `Waktu` | `${tanggal singkat id-ID, mis. 9 Nov} ${HH.MM}` | huruf monospasi 12px, tidak membungkus |
| `Oleh` | nama orang (`Ns. Laila`, `Pak Wisnu`, `SEDIA`) | tidak membungkus |
| `Jenis` | label berwarna (3.7) | |
| `Apa` | teks apa | |
| `Sebelum → sesudah` | baris perubahan yang sama dengan Linimasa | |
| `Alasan` | alasan, atau `—` bila kosong | kecil |

Urutan baris: baris terbaru di atas (urutan kemunculan; catatan baru disisipkan paling atas). Tidak ada pengurutan per kolom dan tidak ada halaman (semua baris tampil).

### 3.6 Tab "Perlu dicek" (Keuangan, ditandai SEDIA ✦)

Kalimat pengantar (kecil abu): `Pola yang tidak biasa dibanding kebiasaan UKK ini, ditandai SEDIA ✦. **Bukan tuduhan**; lihat dulu, lalu tandai hasilnya.` (`Bukan tuduhan` tebal.)

Daftar pola belum dicek: satu kartu tanpa padding, baris dipisah garis. Urut tingkat: Tinggi, Sedang, Rendah.

Tiap baris (tombol selebar kartu, `aria-expanded`, klik membuka/menutup; hanya satu terbuka; bagian terbuka awal `selisih`):

- Label tingkat (lebar min 64px, rata tengah): `Tinggi` (kuning), `Sedang` (biru), `Rendah` (abu).
- **Judul** tebal + ` · ${obyek}` (kecil abu), baris kedua ringkasan (kecil).
- Panah `⌄` (tertutup) / `⌃` (terbuka).

Isi terbuka: kotak hijau teal `✦ Kemungkinan penjelasan:` + penjelasan (kecil), lalu tiga tombol kecil: `Lihat catatannya`, `Wajar`, `Sudah ditindak` (yang terakhir biru utama).

Daftar pola (`aktivitas.html:148-153`; kolom: id | tingkat | judul | obyek | ringkasan | kemungkinan penjelasan | saringan saat `Lihat catatannya` | hanya perawat):

| id | Tingkat | Judul | Obyek | Ringkasan | Kemungkinan penjelasan | Saringan | Hanya perawat |
|---|---|---|---|---|---|---|---|
| `selisih` | Tinggi | `Selisih opname berulang` | `Parasetamol 500 mg` | `Kurang di 3 opname terakhir: −10, −8, −12 tablet.` | `Penghitungnya sama tiap bulan, jadi kecil kemungkinan salah hitung. Cek cara membagi obat dan pencatatan saat UKK ramai.` | cari `Parasetamol` | tidak |
| `harga` | Sedang | `Harga nota di atas biasa` | `PB-2611-02` | `Oralit Rp 4.500/sachet; biasanya Rp 3.000 (+50%).` | `Talangan mendesak, kemungkinan dibeli di apotek terdekat yang lebih mahal. Cek foto nota.` | cari `PB-2611-02` | tidak |
| `koreksi` | Sedang | `Koreksi kunjungan sering` | `Ns. Laila` | `2 kunjungan dikoreksi dalam 7 hari; biasanya 0–1 per pekan.` | `Keduanya salah pilih/ketik. Mungkin isian di form periksa membingungkan.` | jenis `kunjungan` | tidak |
| `pimpinan_akun` (SEDIA) | Tinggi | `Persetujuan pimpinan dari akun buatan penyetuju` | no. berkas | `X menyetujui PB-… di tahap Keuangan, lalu akun pimpinan Y yang disetujuinya dibuat/disetel ulang/diberi peran oleh orang yang sama dalam 30 hari terakhir.` | `Bisa wajar; pastikan pimpinan sendiri yang memutuskan.` | cari no. berkas | tidak |
| `pimpinan_habis` (SEDIA) | Tinggi | `Pimpinan terakhir dinonaktifkan` | pelaku | teks catatan | `Tanpa pimpinan aktif, batas bisa diubah Keuangan sendiri.` | cari teks | tidak |
| `batas_pimpinan` (SEDIA) | Tinggi | `Batas pimpinan diubah tanpa pimpinan` | pelaku | teks catatan | `Batas diubah Keuangan karena tidak ada Pimpinan aktif.` | cari teks | tidak |

Tiga pola SEDIA di atas adalah **pengawasan atas Keuangan**: tab Perlu dicek juga dibuka untuk pengguna Pimpinan (hanya pola ini); hanya Pimpinan yang menandai hasilnya, Keuangan hanya melihat.
| `berulang` | Sedang | `Datang berulang` | `Mahasiswi 2024.13.3102` | `4 kunjungan dalam 30 hari (dispepsia).` | `Sinyal kesehatan, bukan kesalahan. Pertimbangkan rujuk atau kabari wali.` | cari `2024.13.3102` | **ya** |
| `surat` | Rendah | `Surat diterbitkan ulang` | `SI-2611-031` | `Dibatalkan lalu diterbitkan ulang lebih panjang.` | `Wajar bila masih sakit saat kontrol; alasan sudah diisi.` | jenis `surat` | tidak |

Pola `hanya perawat` disaring dari daftar bagi peran yang tidak punya hak isi klinis. Di prototipe tab hanya terlihat oleh Keuangan, jadi pola `berulang` **tidak pernah tampil** ke siapa pun (bagian 13). Jumlah pola yang tampak bagi Keuangan di prototipe: 4.

Bagian bawah: `<details>` `Sudah dicek (${n})` (kartu kecil, ringkasan tebal, bisa dibuka) memuat per pola yang sudah ditandai: `${judul} · ${obyek} → **${Wajar|Sudah ditindak}**`. Pola yang sudah ditandai keluar dari daftar atas. Bila daftar atas kosong: `Tidak ada yang perlu dicek.` (di dalam kartu, tengah, abu).

### 3.7 Jenis, warna label, orang

Jenis (`JENIS`, `aktivitas.html:120`) dan warna label (`WARNA`, `aktivitas.html:121`):

| Kunci | Label | Warna |
|---|---|---|
| `katalog` | `Katalog` | abu `t-abu` |
| `mahasiswi` | `Data mahasiswi` | abu |
| `kunjungan` | `Kunjungan` | abu |
| `surat` | `Surat` | kuning |
| `alergi` | `Alergi` | kuning |
| `belanja` | `Belanja` | biru |
| `talangan` | `Talangan` | biru |
| `opname` | `Opname` | abu |
| `pengaturan` | `Pengaturan` | biru |
| `akses` | `Masuk & keluar` | abu |
| `cek` | `Perlu dicek` | teal `t-ai` |

Warna label: abu `#ECEFF2`/`#5B6875`; kuning `#FFF2D9`/`#8A5300`; biru `#E6F0FF`/`#1553B8`; teal `#E2F3F1`/`#0E7369`. Label tingkat pola: Tinggi `t-kuning`, Sedang `t-biru`, Rendah `t-abu`.

Orang (`ORANG`, `aktivitas.html:122`): `laila` → `Ns. Laila`, inisial `LR`; `sari` → `Pak Wisnu`, `WJ`, gaya ungu; `sistem` → `SEDIA`, `✦`, gaya teal. Tanda `✦` di avatar berarti pelaku sistem (tindakan otomatis), bukan saran AI.

## 4. Tombol dan aksi

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| `Semua catatan` | Tab | keduanya | selalu | Tampilkan tab Semua catatan. |
| `Perlu dicek ${n}` | Tab | Keuangan | selalu | Tampilkan tab Perlu dicek (menyembunyikan bilah alat dan daftar catatan). |
| (kotak cari) | Bilah alat, tab Semua | keduanya | selalu | Menyaring daftar saat mengetik; fokus dan posisi kursor tetap (`aktivitas.html:190,209`). |
| `Filter` | Bilah alat | keduanya | selalu | Membuka/menutup panel saringan (`aria-expanded`). |
| `Linimasa` / `Tabel` | Bilah alat | keduanya | selalu | Ganti tampilan, simpan pilihan di peramban. |
| `Ekspor CSV` | Bilah alat | keduanya | ada baris tersaring (≥ 1) | Mengunduh CSV (bagian 8.4) dan menambah catatan `akses` `Ekspor catatan aktivitas` (`—` → `${n} baris (CSV)`) atas nama pengguna. Tidak ada toast di prototipe. |
| `Orang` (pilihan) | Panel saringan | keduanya | panel terbuka | Menyaring menurut orang. |
| `Jenis` (pilihan) | Panel saringan | keduanya | panel terbuka | Menyaring menurut jenis. |
| `Dari tanggal`, `Sampai tanggal` | Panel saringan | keduanya | panel terbuka | Menyaring menurut tanggal (termasuk batas). |
| `Hari ini`, `7 hari`, `30 hari`, `Semua` | Panel saringan | keduanya | panel terbuka | Mengisi Dari dan Sampai (3.4). |
| `Hapus saringan` | Panel saringan | keduanya | ada saringan atau kata cari | Mengosongkan Orang, Jenis, Dari, Sampai, kata cari. |
| (baris pola) | Tab Perlu dicek | Keuangan | selalu | Buka/tutup rincian; hanya satu terbuka. |
| `Lihat catatannya` | Tab Perlu dicek, rincian pola | Keuangan | pola terbuka | Pindah ke tab Semua catatan; kosongkan semua saringan, lalu terapkan saringan pola (cari atau jenis, 3.6); gulir ke atas. Panel saringan tidak dipaksa terbuka. |
| `Wajar` | Tab Perlu dicek, rincian pola | Keuangan | pola terbuka | Tandai pola `Wajar`: pola pindah ke `Sudah dicek`; tambah catatan jenis `cek`; toast `Ditandai “Wajar”. Tercatat atas nama Anda.` |
| `Sudah ditindak` | Tab Perlu dicek, rincian pola | Keuangan | pola terbuka | Sama, nilai `Sudah ditindak`; toast `Ditandai “Sudah ditindak”. Tercatat atas nama Anda.` |
| `Sudah dicek (${n})` | Tab Perlu dicek | Keuangan | ada yang sudah dicek | Buka/tutup daftar yang sudah dicek (hanya baca; tidak ada tombol batalkan). |

Jumlah baris aksi: 16 (tidak termasuk tombol yang ada di halaman lain).

Catatan `cek` yang ditulis (`aktivitas.html:175`): `[waktu, pengguna, 'cek', '${judul} · ${obyek}', 'Perlu dicek', '${Wajar|Sudah ditindak}', '', isi klinis = kolom hanya-perawat pola]`. Di tab Semua tampil: apa = `Selisih opname berulang · Parasetamol 500 mg`, sebelum `Perlu dicek` (dicoret), sesudah `Wajar`, alasan kosong.

Toast halaman ini: `div.toast` pojok bawah tengah, `bottom:20px`, latar `#14233A`, huruf putih, lebar maks `min(560px,92vw)`, hilang setelah 3200 ms, hanya satu pada satu waktu (`aktivitas.html:160`).

Tidak ada aksi menghapus, mengedit, atau mengurutkan ulang catatan.

## 5. Dialog, laci, lembar, modal

Tidak ada dialog, laci, lembar, atau modal milik halaman ini. Yang ada: panel saringan (3.4, bukan modal), rincian pola (akordeon), dan `<details>` `Sudah dicek`. Nama mahasiswi, obat, atau pemasok di teks (mis. `Parasetamol 500 mg`, `PB-2611-02` bukan nama) bisa ditandai otomatis oleh kerangka dan membuka laci profil (`sedia.js:265-289`); tombol dan teks di dalam tombol tidak ditandai. Isian saringan (select, tanggal) tidak memiliki validasi selain `max` = hari ini; Dari > Sampai tidak dicegah dan hasilnya kosong (perilaku prototipe).

## 6. Keadaan

| Keadaan | Perilaku |
|---|---|
| Tidak ada catatan sama sekali | Prototipe selalu punya data. Tidak ditentukan; daftar kosong memakai kartu `Tidak ada catatan untuk saringan ini.` (bagian 13). |
| Saringan tidak menemukan | `0 dari ${total} catatan` dan kartu `Tidak ada catatan untuk saringan ini.`; `Ekspor CSV` nonaktif. |
| Daftar pola kosong | `Tidak ada yang perlu dicek.` |
| **Keuangan: baris dengan isi klinis** | Baris tetap tampil (waktu, orang, jenis, apa, alasan) tetapi baris perubahan diganti `Rincian kesehatan hanya untuk perawat.` Tidak masuk pencarian isi sebelum/sesudah. CSV: kolom Sebelum dan Sesudah berisi `(rahasia)`. (`aktivitas.html:165-167,170,185`) |
| Perawat | Melihat semua baris dengan isi; tidak melihat tab Perlu dicek. |
| Pola `hanya perawat` | Disaring dari daftar bagi peran tanpa hak isi klinis. |
| Privasi: yang masih terlihat Keuangan pada baris klinis | Kolom Apa (mis. `Ubah alergi · 2024.13.3102`, `Koreksi kunjungan A-11`), Oleh, Waktu, Jenis, dan **Alasan** (mis. `Gatal setelah minum (cerita wali)`). Konsep §8 berkata "tanpa isi"; alasan dan sebagian judul menunjukkan isi. Lihat bagian 13. |
| Ganti peran dalam halaman | Halaman dirender ulang (`aktivitas.html:212`). Bila tab terakhir Perlu dicek dan peran jadi Perawat: tab tidak ada, isi tampil sebagai Semua catatan tanpa tab aktif (prototipe; di aplikasi asli peran = akun, tidak ada kasus ini). |
| Offline | Tidak disebut di halaman. Tanda Online/Offline ada di bilah atas kerangka. |
| Persistensi | Catatan dari halaman lain tersimpan (`aktivitas`). Catatan `cek` dan `akses` ekspor dan tanda pola `S.cek` hanya di memori di prototipe dan hilang saat muat ulang (bagian 10). |

## 7. Data

Label khusus UKK ("Mahasiswi", "NIM", "kamar", "UKK") ditulis apa adanya di dokumen ini; itu **label per fasilitas** (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9), simpan sebagai pengaturan. Semua tabel berkunci `klinik_id`.

**Entitas `aktivitas`** (satu baris per perubahan; tuple `aktivitas.html:118`, `sedia.js:226`):

| Kolom (usulan) | Tipe | Contoh | Catatan |
|---|---|---|---|
| `id` | bilangan, naik sendiri | — | tidak ada di prototipe; dipakai untuk urutan stabil |
| `waktu` | stempel waktu (tampil `HH.MM` dengan titik) | `2026-11-09 09.21` | prototipe: teks `YYYY-MM-DD HH.MM`; dari jam server |
| `pelaku` | rujukan pengguna, atau `sistem` | Ns. Laila, Pak Wisnu, SEDIA | tampil nama dan inisial dari tabel pengguna |
| `jenis` | pilihan 11 nilai (3.7) | `kunjungan` | |
| `apa` | teks | `Koreksi kunjungan A-11` | |
| `sebelum` | teks | `Diagnosis R51 Sakit kepala` | `—` bila tidak ada |
| `sesudah` | teks | `Diagnosis K30 Dispepsia` | `—` bila tidak ada |
| `alasan` | teks | `Salah pilih kode` | boleh kosong |
| `isi_klinis` | boolean | `true` | Keuangan hanya melihat bahwa ada perubahan |

Aturan data: hanya tambah, tidak ada ubah atau hapus (hak basis data tanpa `UPDATE`/`DELETE`). Urutan tampil: terbaru dulu.

**Entitas `pola_tidak_biasa`** (`CEK`, `aktivitas.html:148`): `id` (`selisih`, `harga`, `koreksi`, `berulang`, `surat`), `tingkat` (`tinggi|sedang|rendah`), `judul`, `obyek`, `ringkasan`, `kemungkinan_penjelasan`, `saringan` (`{q}` atau `{jenis}`), `hanya_isi_klinis` (boolean). Status penandaan per pola: kosong, `Wajar`, `Sudah ditindak` (prototipe: memori; harus disimpan dengan pelaku dan waktu).

**Daftar penulis catatan (halaman lain yang menulis ke `aktivitas`)** — format teks yang dipakai (sumber `sedia.js:231` `catatAktivitas(jenis, apa, sebelum='—', sesudah='—', alasan='', klinis=false)`):

| Halaman | Jenis | Pola `apa`, sebelum, sesudah, alasan | Sumber |
|---|---|---|---|
| Katalog | `katalog` | `${Penyakit|Obat|Pemasok} ${nama atau kode} · ${apa}`; dulu → kini | `katalog.html:183` |
| Pengaturan | `pengaturan` | `${nama bagian} · ${apa}`; sebelum → sesudah; alasan (impor/ekspor memakai nama berkas di alasan) | `pengaturan.html:188,263` |
| Anggaran & kas | `pengaturan` | `Revisi anggaran 2026 (Revisi ${n})`; rupiah lama → rupiah baru; alasan | `anggaran.html:314` |
| Stok | `opname` | `Ajukan ${judul}` — `—` → `${n} selisih`; `Setujui ${judul}` — `${n} selisih menunggu` → `Disetujui · stok diperbarui`; `Ajukan koreksi jumlah ${obat}` — `—` → `${jumlah} ${satuan}`, alasan | `stok.html:326,352,365` |
| Mahasiswi | `mahasiswi` | `Ubah status · ${nim}`; status lama → status baru; alasan wajib | `mahasiswi.html:447` |
| Mahasiswi | `alergi` atau `mahasiswi` | `Ubah ${nama blok huruf kecil} · ${nim}`; daftar `kolom: nilai` dulu → kini; isi klinis bila blok kesehatan | `mahasiswi.html:470` |
| Mahasiswi | `kunjungan` | `Koreksi kunjungan ${no} · ${nim}`; diagnosis (kode) · obat · hasil dulu → kini; alasan; **isi klinis ya** | `mahasiswi.html:476` |
| Mahasiswi | `surat` | `${Batalkan|Terbitkan revisi} surat ${rujukan|istirahat} · ${nim}`; `Dibatalkan`/`Revisi n`/`Berlaku` → `Dibatalkan`/`Revisi n+1`; alasan; isi klinis tidak | `mahasiswi.html:481` |
| Belanja obat | `talangan` bila teks memuat "talangan" atau "ganti", selain itu `belanja` | `${no berkas} · ${teks langkah}` | `belanja.html:324` |
| Masuk/keluar | `akses` | `Masuk` — `—` → `${nama} masuk dari ${perangkat}`; ekspor CSV (lihat 4) | contoh seed `aktivitas.html:125`, `aktivitas.html:187` |
| Sistem | `opname` (pelaku `sistem`) | `Batch ${obat} lewat ED` — `Di lemari` → `Karantina (otomatis)`; alasan `ED ${tanggal}` | contoh seed `aktivitas.html:139` |
| Halaman ini | `cek` | lihat bagian 4 | `aktivitas.html:175` |

Pemeriksaan (batal kunjungan, selesai kunjungan) **tidak menulis** ke catatan di prototipe walau layarnya menyebut "Alasan tercatat di Catatan aktivitas" (`pemeriksaan.html:533`); contoh seed `Batal kunjungan A-02` ada (bagian 13).

**Contoh seed** (data demo, 20 baris, 30 Okt sampai 9 Nov 2026, `aktivitas.html:123-143`; pakai sebagai seed demo dan data uji, bukan data nyata). Baris ber-`isi_klinis=ya`: 5.

| Waktu | Pelaku | Jenis | Apa | Klinis |
|---|---|---|---|---|
| 2026-11-09 09.21 | laila | kunjungan | Koreksi kunjungan A-11 (Diagnosis R51 Sakit kepala → K30 Dispepsia; `Salah pilih kode`) | ya |
| 2026-11-09 09.05 | laila | kunjungan | Batal kunjungan A-02 (Menunggu → Dibatalkan; `Pulang sebelum diperiksa`) | tidak |
| 2026-11-09 08.40 | laila | akses | Masuk (— → Ns. Laila masuk dari PC UKK) | tidak |
| 2026-11-08 15.12 | sari | talangan | Ganti talangan PB-2611-02 (Belum diganti · Rp 40.500 → Diganti transfer · Rp 40.500) | tidak |
| 2026-11-08 14.30 | sari | pengaturan | Periode anggaran · bulan mulai (Juli → Januari; `Ikut tahun anggaran yayasan`) | tidak |
| 2026-11-08 11.47 | laila | surat | Terbitkan ulang surat istirahat SI-2611-031 (2 hari (8–9 Nov) → 3 hari (8–10 Nov); `Masih demam saat kontrol`) | ya |
| 2026-11-08 11.40 | laila | surat | Batalkan surat istirahat SI-2611-031 (Berlaku → Dibatalkan, diganti SI-2611-034; `Diperpanjang`) | tidak |
| 2026-11-07 16.02 | laila | talangan | Talangan PB-2611-02 (— → Rp 40.500 · Apotek Kimia Farma; `Oralit habis, mendesak`) | tidak |
| 2026-11-07 10.15 | laila | alergi | Ubah alergi · 2024.13.3102 (Tidak ada → Amoksisilin; `Gatal setelah minum (cerita wali)`) | ya |
| 2026-11-06 13.20 | sari | belanja | Kembalikan usulan PB-2611-01 (Diajukan → Dikembalikan ke perawat; `Ambroksol dikurangi dulu, stok masih 3 pekan`) | tidak |
| 2026-11-06 13.18 | sari | belanja | Kurangi Ambroksol 30 mg (PB-2611-01) (200 tablet → 100 tablet) | tidak |
| 2026-11-06 09.00 | laila | belanja | Ajukan usulan PB-2611-01 (Disusun → Diajukan · Rp 612.000) | tidak |
| 2026-11-05 14.44 | sari | opname | Setujui selisih opname OP-2610 (Parasetamol 500 mg · 2.412 tablet → 2.400 tablet (−12); `Tercecer saat dibagi`) | tidak |
| 2026-11-04 15.30 | laila | opname | Ajukan opname OP-2610 (— → 16 obat dihitung · 2 selisih) | tidak |
| 2026-11-04 10.02 | laila | pengaturan | Pilihan tindakan · tambah (— → Edukasi) | tidak |
| 2026-11-03 08.10 | sistem | opname | Batch Permetrin 5% lewat ED (Di lemari → Karantina (otomatis); `ED 31 Okt 2026`) | tidak |
| 2026-11-02 11.25 | laila | kunjungan | Koreksi kunjungan A-06 (Obat Parasetamol 10 tablet → Parasetamol 6 tablet; `Salah ketik jumlah`) | ya |
| 2026-11-01 07.58 | sari | pengaturan | Data UKK · penanda tangan (Ns. Laila → Ns. Laila (mengetahui: Pak Wisnu)) | tidak |
| 2026-10-31 16.40 | sari | belanja | Setujui usulan PB-2610-03 (Diajukan · Rp 455.000 → Disetujui · Rp 455.000) | tidak |
| 2026-10-30 09.12 | laila | alergi | Hapus alergi · 2023.38.2427 (Penisilin → Tidak ada; `Hasil tes kulit RS negatif`) | ya |

## 8. Rumus dan aturan

### 8.1 Penyaringan (`tersaring`, `aktivitas.html:169-170`)

Baris lolos bila **semua** benar:

- Orang kosong atau sama dengan pelaku baris.
- Jenis kosong atau sama dengan jenis baris.
- Dari kosong atau `tanggal baris >= Dari` (bandingkan `YYYY-MM-DD`).
- Sampai kosong atau `tanggal baris <= Sampai`.
- Kata cari kosong, atau huruf kecilnya termuat dalam gabungan (dipisah spasi): `apa`, `sebelum + sesudah` (disambung tanpa spasi; **kosong bila baris disembunyikan**), `alasan`.

Kata cari dipangkas spasi di tepi. Hasil mempertahankan urutan sumber (terbaru dulu).

### 8.2 Disembunyikan (`aktivitas.html:165`)

`disembunyikan(baris) = baris.isi_klinis && peran tidak punya hak lihat isi klinis` (prototipe: `baris[7] && user==='sari'`). Berlaku di baris perubahan (UI), pencarian, dan CSV. Tidak berlaku di kolom `apa`, `alasan`, `pelaku`, `waktu`, `jenis` (bagian 13).

### 8.3 Pola yang tampak (`cekTampak`, `aktivitas.html:176`)

Pola tampak bila `!hanya_isi_klinis` atau peran punya hak isi klinis. Urut tingkat: `tinggi`=0, `sedang`=1, `rendah`=2 (`TINGKAT`, `aktivitas.html:147`). Lencana tab = tampak dan belum ditandai.

### 8.4 Ekspor CSV (`eksporCSV`, `aktivitas.html:185-187`)

- Isi = baris **tersaring** (ikut Orang, Jenis, tanggal, kata cari, dan hak lihat). Jadi tidak mengekspor lebih dari yang terlihat.
- Kolom (judul persis): `Waktu`, `Oleh`, `Jenis`, `Apa`, `Sebelum`, `Sesudah`, `Alasan`. Isi: waktu mentah `YYYY-MM-DD HH.MM`, nama orang, label jenis, apa, sebelum, sesudah, alasan.
- Baris disembunyikan: Sebelum dan Sesudah = `(rahasia)`.
- Setiap sel diapit tanda kutip ganda; kutip di dalam digandakan; pemisah koma; baris dipisah `\n`.
- Awali berkas dengan BOM UTF-8 (`﻿`), tipe `text/csv`.
- Nama berkas `catatan-aktivitas-${tanggal hari ini YYYY-MM-DD}.csv` (prototipe: tanggal demo).
- Setelah ekspor, tambah catatan: jenis `akses`, apa `Ekspor catatan aktivitas`, sebelum `—`, sesudah `${jumlah baris data} baris (CSV)`, pelaku pengguna, alasan kosong, bukan klinis. Jumlah tidak menghitung baris judul.
- Tombol nonaktif bila tidak ada baris.

### 8.5 Tanggal

- Judul hari: `weekday panjang, tanggal, bulan panjang, tahun`, bahasa Indonesia (`Senin, 9 November 2026`).
- Waktu tabel: `tanggal bulan-singkat` + `HH.MM` (titik, bukan titik dua).
- Pil rentang: hari ini dikurangi `n` hari (0, 6, 29). Penting: hitungan memakai tanggal lokal. Kode prototipe memakai `toISOString()` yang bergeser ke UTC dan, di zona WIB, membuat `Hari ini` dimulai sehari lebih awal (`aktivitas.html:164`). Bangun dengan tanggal lokal klinik (bagian 13).
- "Hari ini" (untuk awalan `Hari ini · ` dan batas `max`): tanggal hari ini klinik; prototipe tetap `2026-11-09` (`aktivitas.html:161`).

### 8.6 Konstanta

| Nama (usulan) | Nilai | Satuan |
|---|---|---|
| `PIL_RENTANG_HARI` | `[0, 6, 29, semua]` | hari (mundur dari hari ini) |
| `LAMA_TOAST_MS` | 3200 | milidetik |
| `LEBAR_TAB_MAKS_PX` | 420 | px |
| Tampilan awal | `Linimasa` | — |
| Kunci simpan peramban | `aktivitas.tampil` | — |
| Tingkat pola | `tinggi`, `sedang`, `rendah` | urutan 0, 1, 2 |

Ambang yang membuat pola ditandai **tidak ada** di halaman ini (semua pola contoh ditulis tangan). Audit menyebut ambang 90 hari (AI-6) di `audit-prototipe-vs-kode.md` §10 butir 12; angkanya tidak diturunkan di sini (bagian 13).

## 9. Teks dan saran SEDIA ✦

Satu bagian ✦: tab **Perlu dicek** (`aktivitas.html:177-180`). Di prototipe lima pola dan kalimat penjelasannya ditulis tangan. Jenis di versi jadi (`audit-prototipe-vs-kode.md` §10 butir 12 menyebutnya "aturan + ambang 90 hari", pengganti Temuan):

| Pola | Masukan | Jenis |
|---|---|---|
| `selisih` Selisih opname berulang | selisih opname per obat dalam 3 opname terakhir (data opname, mutasi stok) | **Aturan**: obat dengan selisih negatif di opname berturut-turut. Ringkasan dari templat dengan angka. |
| `harga` Harga nota di atas biasa | harga satuan nota vs harga terakhir/biasa per obat | **Aturan**: persentase di atas biasa melewati ambang (ambang tidak ada, bagian 13). Teks memuat `+${persen}%`. |
| `koreksi` Koreksi kunjungan sering | jumlah catatan `kunjungan` (koreksi) per pelaku dalam 7 hari vs kebiasaan per pekan | **Aturan** atas catatan aktivitas. |
| `berulang` Datang berulang | kunjungan satu mahasiswi dalam 30 hari (data kesehatan) | **Aturan** atas kunjungan; **isi klinis**, hanya untuk peran dengan hak isi klinis. |
| `surat` Surat diterbitkan ulang | catatan `surat` batal lalu terbit ulang | **Aturan** atas catatan aktivitas. |

Kalimat `Kemungkinan penjelasan` per pola ditulis sebagai teks tetap per jenis pola dengan satu atau dua variabel; bukan LLM, bukan model. Label wajib: `ditandai SEDIA ✦`, `Bukan tuduhan`, penjelasan diawali `✦ Kemungkinan penjelasan:` (`konsep-solusi.md` §9: tanpa kata "kecurangan"). Tanda `Wajar` / `Sudah ditindak` oleh Keuangan dicatat atas namanya.

Pola yang disebut `audit-mockup.md:255` (M-2) tetapi tidak ada di data contoh: obat diberikan bukan dari batch ED terdekat; obat keras diberikan sebagai tindakan darurat. Tidak dibangun kecuali pemilik minta (bagian 13).

## 10. Hanya demo dan Disimulasikan

**Hanya demo — jangan dibangun**

- Isi `LOG` dan `CEK` yang ditulis tangan (`aktivitas.html:123-153`), tanggal tetap `2026-11-09` (`hariIni`), jam demo `09.30` + 1 menit per catatan (`sedia.js:229-232`), waktu `HH.MM` memakai jam peranti pada catatan `cek` dan ekspor.
- "Ganti peran", "Ulang contoh" dan "Keluar" (laci akun kerangka).
- Penarikan catatan lewat `localStorage` dan event `storage` (`aktivitas.html:214-217`, `sedia.js:141`); `SUDAH_DITARIK`.
- Pemuat `sedia.js` (`document.write`, `aktivitas.html:115`, komentar `ponytail:` soal cache). Tidak relevan di Next.js.
- Pengunduhan CSV dengan `Blob` dan `URL.createObjectURL` (di server: respons dengan `Content-Disposition`). Catatan `ekspor` di halaman Pengaturan: `Contoh, tidak diunduh` (halaman lain).

**Disimulasikan — harus dibangun asli**

| Di prototipe | Versi asli |
|---|---|
| `LOG` array dalam halaman, plus catatan dari `SEDIA.aktivitas()` | Tabel `aktivitas` di basis data; ditulis di server pada setiap perubahan (di transaksi yang sama dengan perubahannya), dengan waktu server dan pelaku dari sesi. |
| Catatan `cek` dan `akses` ekspor hanya di memori (tidak tersimpan) | Disimpan. |
| `S.cek` (tanda pola) di memori | Disimpan per pola dengan pelaku dan waktu; bagian 13 untuk pola yang muncul lagi. |
| Daftar `CEK` tetap | Pola dihitung (bagian 9). |
| "Tidak bisa dihapus atau diubah" hanya klaim teks (tidak ada tombol) | Ditegakkan di basis data: tidak ada `UPDATE`/`DELETE` untuk aplikasi; tidak ada rute ubah/hapus. |
| `siapa` = kunci peran saat itu (`baca('peran')`) | Pengguna yang masuk (id), disimpan permanen (nama tetap terbaca bila akun diganti nama). |
| `masuk dari PC UKK` contoh | Catat masuk dan keluar sungguhan dengan nama peranti; teks keluar belum ditentukan (bagian 13). |
| Pencarian dan penyaringan di klien | Di server dengan halaman bertahap (prototipe memuat semua baris). Penghitung `${tersaring} dari ${total} catatan` tetap harus benar. |
| Pilihan tampilan di `localStorage` | Boleh tetap di peramban (kenyamanan per perangkat). |
| Ekspor CSV di klien dari daftar tersaring | Ekspor di server memakai saringan dan hak lihat yang sama; pembatasan isi klinis dilakukan di server, bukan di klien. Catat ekspor ke `akses`. |

Komentar `ponytail:` di berkas ini: hanya `aktivitas.html:115` (memuat ulang `sedia.js`, tanpa batas fungsional). Di `sedia.js` terkait: `sedia.js:231` (jam demo 09.30 mulai) dan komentar bagian 8 "isiKlinis=true → keuangan hanya melihat bahwa ada perubahan, tanpa isi (§8)" (`sedia.js:227`).

## 11. Kasus tepi yang ditangani

- Pencarian tetap fokus dan posisi kursor tidak bergeser saat daftar dirender ulang (`aktivitas.html:190,209`).
- Teks isi dari data di-escape (`esc`: `& < > " '`) sebelum ditampilkan; nilai `null` jadi kosong.
- `sebelum = —` menampilkan sesudah saja, tanpa coretan dan panah.
- Alasan kosong: kolom Alasan tabel `—`; di linimasa baris `Alasan:` tidak ditampilkan.
- `Ekspor CSV` nonaktif bila tak ada baris.
- Kutip ganda di isi sel digandakan pada CSV; BOM agar Excel membaca UTF-8.
- Pencarian tidak membocorkan isi sebelum/sesudah baris klinis ke Keuangan (kata cari tidak dicocokkan dengannya).
- Catatan baru dari halaman lain tampil paling atas tanpa memuat ulang halaman; yang sudah ditarik tidak diulang (`SUDAH_DITARIK`).
- Saringan dari tombol `Lihat catatannya` mengganti semua saringan lama (bukan menambahi).
- Panel saringan menolak tanggal di masa depan lewat `max` (tidak ada validasi lain).
- Pola yang sudah ditandai tidak muncul lagi di daftar atas dan tidak dihitung di lencana.
- Peran tanpa hak melihat pola `hanya perawat` tidak melihat pola itu dan tidak ikut terhitung.
- Dari lebih besar dari Sampai: hasil kosong, tanpa pesan galat.
- Tambahan yang disarankan (**tidak ada di prototipe**): sel CSV yang diawali `=`, `+`, `-`, `@` diberi awalan `'` agar tidak dibaca sebagai rumus. Sel `−10` memakai tanda minus Unicode (bukan `-`) sehingga tidak terkena; teks bebas pengguna (alasan, nama berkas) bisa. Masukkan sebagai pengaman di batas ekspor, tandai bila pemilik tidak setuju.

## 12. Kriteria terima

- [ ] Hero menampilkan `Catatan aktivitas` dan subjudul `Siapa mengubah apa, kapan, dari apa menjadi apa. Catatan tidak bisa dihapus atau diubah.`
- [ ] Perawat hanya punya tab `Semua catatan`; Keuangan punya `Semua catatan` dan `Perlu dicek` dengan lencana jumlah pola belum dicek.
- [ ] Kotak cari menyaring isi `apa`, `sebelum+sesudah`, dan `alasan` (bukan nama orang); `PB-2611` menemukan baris belanja dan talangan PB-2611-xx.
- [ ] Tombol `Filter` membuka panel dengan `Orang`, `Jenis`, `Dari tanggal`, `Sampai tanggal`, pil `Hari ini/7 hari/30 hari/Semua`, dan tautan `Hapus saringan` yang hanya muncul bila ada saringan.
- [ ] Lencana pada tombol `Filter` menghitung Orang, Jenis, dan rentang tanggal (maksimum 3); kata cari tidak dihitung.
- [ ] Pil `Hari ini` hanya menampilkan catatan tanggal hari ini (bukan sehari sebelumnya); `7 hari` = 7 tanggal termasuk hari ini; `30 hari` = 30 tanggal.
- [ ] Penghitung `${n} dari ${total} catatan`; total tidak berubah oleh saringan.
- [ ] Linimasa dikelompokkan per hari; hari ini diawali `Hari ini · `; tiap entri berisi jam, avatar berinisial, nama, apa, label jenis berwarna, perubahan (sebelum dicoret → sesudah tebal), `Alasan: ...`.
- [ ] Tabel memiliki kolom `Waktu`, `Oleh`, `Jenis`, `Apa`, `Sebelum → sesudah`, `Alasan` (`—` bila kosong); di ≤ 800px tabel berubah jadi daftar bertumpuk.
- [ ] Pilihan `Linimasa`/`Tabel` diingat di peramban; nilai awal `Linimasa`.
- [ ] Label jenis dan warnanya sama dengan tabel 3.7 (11 jenis).
- [ ] Keuangan melihat `Rincian kesehatan hanya untuk perawat.` pada baris dengan isi klinis; pencarian tidak menemukan isi itu; CSV berisi `(rahasia)` di kolom Sebelum dan Sesudah.
- [ ] Perawat melihat sebelum → sesudah penuh untuk semua baris.
- [ ] `Ekspor CSV` menghasilkan berkas `catatan-aktivitas-YYYY-MM-DD.csv` dengan BOM, tujuh kolom berjudul `Waktu,Oleh,Jenis,Apa,Sebelum,Sesudah,Alasan`, setiap sel dikutip, hanya baris tersaring; dan menambah satu catatan `akses` bernama `Ekspor catatan aktivitas` dengan `${n} baris (CSV)`.
- [ ] `Ekspor CSV` nonaktif bila tidak ada baris.
- [ ] Tab `Perlu dicek` menampilkan kalimat pengantar (dengan `Bukan tuduhan` tebal), pola urut Tinggi, Sedang, Rendah, lencana tingkat berwarna kuning, biru, abu.
- [ ] Satu pola terbuka sekaligus; rincian berisi `✦ Kemungkinan penjelasan:` dan tombol `Lihat catatannya`, `Wajar`, `Sudah ditindak`.
- [ ] `Lihat catatannya` pindah ke `Semua catatan` dengan saringan pola (cari `Parasetamol`, `PB-2611-02`, `2024.13.3102`; jenis `kunjungan`, `surat`) dan menghapus saringan lama.
- [ ] `Wajar`/`Sudah ditindak` memindahkan pola ke `Sudah dicek (n)`, menambah catatan `Perlu dicek` atas nama pengguna, dan menampilkan toast `Ditandai “...”. Tercatat atas nama Anda.`
- [ ] Daftar pola kosong menampilkan `Tidak ada yang perlu dicek.`
- [ ] Saringan tanpa hasil menampilkan `Tidak ada catatan untuk saringan ini.`
- [ ] Catatan dari halaman lain (Belanja, Stok, Mahasiswi, Katalog, Pengaturan, Anggaran) muncul paling atas dalam format 7 tanpa muat ulang.
- [ ] Tidak ada rute atau tombol untuk mengubah atau menghapus catatan; aplikasi tidak punya hak `UPDATE`/`DELETE` ke tabel `aktivitas`.
- [ ] Kalimat kaki `Salah catat? Buat koreksi baru dari halaman asalnya; catatan lama tetap ada.` tampil di kedua tab.
- [ ] Peran dan hak disimpan sebagai data; tidak ada `if peran === 'laila'`; label "Mahasiswi", "NIM" berasal dari pengaturan fasilitas.

## 13. Belum jelas

1. **Siapa yang boleh melihat tab Perlu dicek.** Kode `cekTampak()` mengizinkan Perawat melihat pola (`S.user==='laila'`) dan memberi pola `berulang` bendera "hanya perawat", tetapi tab hanya ditampilkan untuk Keuangan (`aktivitas.html:195`). Akibatnya pola `berulang` tidak terlihat siapa pun. Tidak jelas apakah Perawat harus melihat tab dan menandai pola. Notifikasi Keuangan `Perlu dicek ✦ SEDIA` menuju halaman ini tetapi membuka tab Semua catatan, bukan tab Perlu dicek.
2. **Kebocoran isi klinis ke Keuangan.** Untuk baris klinis, hanya baris sebelum→sesudah yang disembunyikan. `Apa` (`Ubah alergi · 2024.13.3102`, `Hapus alergi · 2023.38.2427`), `Alasan` (`Gatal setelah minum (cerita wali)`, `Hasil tes kulit RS negatif`, `Masih demam saat kontrol`) dan pola `harga` tetap terlihat, dan CSV memuat `alasan` penuh. Konsep §8 dan PR-3 meminta "tanpa isi". Perlu keputusan: sembunyikan `alasan` dan sebagian `apa` pada baris klinis juga? Saya menulis perilaku prototipe di bagian 6 dan 8.2.
3. **Penentuan baris klinis tidak konsisten.** Seed: terbitkan ulang surat klinis = ya (`aktivitas.html:129`). Penulis nyata: surat tidak klinis (`mahasiswi.html:481`), alergi klinis hanya untuk blok `sehat`, koreksi kunjungan klinis ya. Perlu aturan tunggal: jenis mana yang klinis.
4. **Zona waktu pil rentang.** `geserHari` memakai `toISOString()`; di WIB `Hari ini` menjadi `dari = kemarin` (`aktivitas.html:164`). Dugaan: bug, yang dimaksud "hanya hari ini". Mohon konfirmasi.
5. **Pemeriksaan tidak menulis catatan.** Layar Pemeriksaan menyebut "Alasan tercatat di Catatan aktivitas" saat batal kunjungan, tetapi tidak memanggil `catatAktivitas`. Contoh seed `Batal kunjungan A-02` ada. Apakah selesai dan batal kunjungan harus dicatat, dan dengan teks apa, tidak ada di sumber.
6. **Teks catatan Masuk dan Keluar**: hanya `Masuk` / `Ns. Laila masuk dari PC UKK` contoh. Teks `Keluar`, penanganan gagal masuk, dan nama peranti tidak ada.
7. **Ambang pola** (selisih berturut-turut berapa kali, persen harga di atas biasa, `biasanya 0–1 per pekan`, `4 kunjungan dalam 30 hari`), serta "ambang 90 hari (AI-6)" di audit: tidak ada di kode. Tidak jelas bagaimana pola dihitung; daftar aturan tertulis belum ada (`audit-prototipe-vs-kode.md` §10 butir 12). Pola dari `audit-mockup.md` M-2 (batch bukan ED terdekat, obat keras sebagai darurat) tidak ada di data contoh.
8. **Pola ditandai lalu muncul lagi**: apakah pola yang sudah `Wajar` muncul kembali bila terulang, dan apakah tanda bisa dibatalkan. Prototipe: tidak, dan tidak ada tombol batal.
9. **Parameter `?jenis=`**: dipakai halaman mana? Di prototipe tidak ada tautan yang memakainya; kerangka tidak meneruskan query.
10. **Tidak ada halaman bertahap**: prototipe menampilkan semua baris. Batas jumlah baris, urutan stabil untuk waktu yang sama, dan retensi catatan tidak ada di sumber.
11. **Saringan tanggal**: apakah Dari > Sampai perlu pesan galat. Prototipe diam.
12. **Konflik tab saat ganti peran**: kasus tidak relevan di aplikasi asli.
13. **Pelaku `sistem`** (`SEDIA ✦`): daftar tindakan otomatis yang dicatat (contoh seed hanya karantina batch lewat ED). Apakah sapu batch, pengingat, dan impor otomatis juga dicatat belum ada.
14. **Waktu**: prototipe menampilkan `HH.MM` tanpa detik dan zona; apakah catatan perlu tampil dengan detik untuk menertibkan urutan dalam satu menit, tidak ada.
15. **Kolom Oleh** untuk akun yang diganti nama atau dihapus: tidak ada.
16. **Notifikasi**: kerangka menaruh `Perlu dicek ✦ SEDIA` di notifikasi Keuangan secara tetap; apakah muncul hanya bila ada pola belum dicek tidak jelas.
