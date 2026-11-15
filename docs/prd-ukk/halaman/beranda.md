# Beranda

- Berkas sumber: `sedia-prototipe/mockup/halaman/beranda.html` (263 baris), data bersama `aset/sedia.js`, kerangka `index.html`.
- Peran yang boleh: `laila sari` (Perawat dan Keuangan), `index.html:136`.
- Grup menu: tanpa grup (item pertama, di atas semua grup), `index.html:150` (`GRUP.beranda=''`).
- Rute Next.js usulan: `/beranda` (halaman awal setelah masuk; `/` mengalihkan ke sini). Peran yang tidak boleh membuka halaman dialihkan ke Beranda (`index.html:202`).
- Menu bawah HP: Perawat `beranda, pemeriksaan, stok, belanja`; Keuangan `beranda, belanja, anggaran, laporan` (`index.html:151`).

Catatan penulisan. Nama peran di prototipe adalah kunci `laila` (Perawat, "Ns. Laila") dan `sari` (Keuangan, "Pak Wisnu"). Di kode yang dibangun, jangan menulis `if peran === 'laila'`. Tulis hak per peran sebagai data (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9). Di dokumen ini "Perawat" berarti peran dengan isi `ROLE.laila`, "Keuangan" berarti peran dengan isi `ROLE.sari`.

## 1. Tujuan dan JTBD

Beranda menjawab "apa yang harus saya kerjakan sekarang" dalam 5 detik (`konsep-solusi.md` §2, masalah B-1 sampai B-5).

| Kode | Pekerjaan | Bagian Beranda yang melayani |
|---|---|---|
| P1 | Perawat: catat kunjungan cukup dengan memindai KTM | Tombol Pindai KTM (hero, Tugas cepat) |
| P9 | Perawat: panggil mahasiswi sesuai urutan | Kartu Antrean, Panggil berikutnya |
| P6 | Perawat: kunjungan darurat | Tombol Darurat, Kunjungan darurat |
| P2, P3 | Perawat: tahu stok, batch dipakai dulu, pengganti | Tugas stok, Cek obat & pengganti |
| P4 | Perawat: usulan belanja (apa, kapan, berapa) | Tugas tenggat, Tinjau usulan, Susun usulan belanja |
| K1 | Keuangan: setujui usulan dengan yakin | Tugas Setujui usulan belanja |
| K2 | Keuangan: sudah terpakai berapa | Kartu Hari ini (angka anggaran), Anggaran terpakai |
| K3 | Keuangan: perkiraan anggaran tahun depan | Perkiraan anggaran 2027, kartu ✦ |
| K4 | Keuangan: laporan | Buka laporan |
| K7 | Keuangan: catat nota belanja | Catat nota |
| T1 | Keuangan: seberapa tepat SEDIA | Ketepatan SEDIA |

Komentar prototipe di `beranda.html:148` menyebut pemetaan: P1, P9, P6, P2+P3, P4, K4 untuk enam Tugas cepat Perawat; `beranda.html:159`: K7, K2, K4, K3, T1 + talangan untuk Keuangan.

## 2. Tata letak — laptop dan HP

Wadah `.wrap`: padding 16px 20px 40px (HP ≤ 760px: 10px 12px 40px). Font Manrope 14px/22px. Latar `#EDF4FF`.

Urutan dari atas: **Hero** (kepala biru bergradasi, `beranda.html:26`), lalu satu `.grid` dua kolom. Prototipe punya tiga varian tata letak (A, B, C) tetapi hanya **B** yang aktif (`S.varian:'B'`, `beranda.html:186`) dan tidak ada tombol untuk mengganti varian (blok `.cmp` hanya ada di CSS, tidak dirender). Bangun **hanya varian B**. A dan C ada di bagian 10 sebagai kode mati.

**Perawat, varian B** (`beranda.html:235`), kolom `380px | 1fr` (`.vB .grid`, `beranda.html:113`):

- Kolom kiri (380px): kartu **Antrean**, lalu kartu **SEDIA ✦**.
- Kolom kanan: kartu **Kerjakan sekarang** (tanpa tugas antrean, `mulai=1`), kartu **Tugas cepat**, lalu grid dalam `repeat(auto-fit,minmax(260px,1fr))` berisi kartu **Hari ini** (dengan grafik per jam) dan satu tumpukan (**Menunggu orang lain**, **Akan datang**).

**Keuangan** memakai markup varian A di dalam kelas `vB` (`beranda.html:236`: `VARIAN.A(d)`), jadi kolomnya juga `380px | 1fr`:

- Kolom kiri (380px): **Kerjakan sekarang** (tugas pertama menonjol, biru gradasi), **Tugas cepat**.
- Kolom kanan (lebar): **Hari ini**, **SEDIA ✦**, **Menunggu orang lain**, **Akan datang**.

Ini bentuk yang tampil di prototipe (kolom sempit berisi tugas, bukan kolom sempit berisi angka). Ikuti persis.

Titik henti:

| Lebar | Perubahan |
|---|---|
| ≤ 1100px | Grid jadi `1fr 1fr` (dua kolom sama lebar). Kelas `.lebar` (satu kolom penuh) tidak dipakai elemen mana pun. Grid dalam di kolom kanan Perawat tetap `auto-fit`. |
| ≤ 760px | Satu kolom (`1fr`). Urutan Perawat dari atas: Antrean, SEDIA ✦, Kerjakan sekarang, Tugas cepat, Hari ini, Menunggu orang lain, Akan datang. Urutan Keuangan: Kerjakan sekarang, Tugas cepat, Hari ini, SEDIA ✦, Menunggu orang lain, Akan datang. Hero: kotak cari selebar baris (`flex-basis:100%`), tombol `.hbtn` berbagi lebar (`flex:1`), judul 20px, sub 12px/18px. Tombol `.btn.sm` tingginya 44px (`min-height:44px`). Kartu tugas dibungkus: tombol selebar kartu (`width:100%`), isi `calc(100% - 56px)`. Tugas cepat jadi 3 kolom (`repeat(3,1fr)`), tinggi kotak 92px, huruf 13px. |
| ≤ 899px (kerangka) | Menu samping jadi menu bawah 5 tombol (4 halaman utama + Menu). Bukan bagian halaman ini. |

Kartu: `.card` radius 22px, padding 16px, bayangan lembut, gradasi atas `#F4F8FF` ke putih 64px. Jarak antarkartu 12px dalam tumpukan, 16px antarkolom.

## 3. Isi per bagian

### 3.1 Hero (kedua peran)

Teks persis (`beranda.html:200-204`):

- Judul `h1`: `Selamat pagi, ${sapa}` — Perawat `Selamat pagi, Ns. Laila`; Keuangan `Selamat pagi, Pak Wisnu`.
- Sub: `Senin, 9 November 2026 · 28 Jumadilawal 1448 H · ${peran}` — peran `Perawat UKK` atau `Keuangan kampus`.
- **Hanya Perawat**: tombol status UKK di kanan atas (lihat 3.2).
- Baris bawah: kotak cari lalu tombol.

| Elemen | Perawat | Keuangan |
|---|---|---|
| Kotak cari, placeholder | `Cari mahasiswi (nama, NIM, kamar) atau obat…` | `Cari nota, obat, atau pemasok…` |
| Tombol | `Pindai KTM` (ikon ktm), `Darurat` (ikon segitiga, huruf merah `#B3261E`, garis `#FFD2CC` 2px) | `Catat nota` (ikon nota) |

Kotak cari: tinggi 48px, radius 14px, ikon kaca pembesar di kiri, `type="search"`, `aria-label="Cari"`, `autocomplete="off"`. Tombol hero tinggi 48px, putih, huruf biru `#1553B8`, tebal 800.

### 3.2 Tombol status UKK (Perawat)

Pil di hero: titik warna + teks `UKK ${status huruf kecil} ▾`, `title="Ganti status UKK"`. Status berputar `Buka → Istirahat → Tutup → Buka` (`STATUS_URUT`, `beranda.html:187`). Titik: Buka hijau `#7CE3A0`, Istirahat kuning `#FFD27A`, Tutup merah muda `#FF9C94`. Nilai awal `Buka`.

### 3.3 Hasil cari (dropdown di bawah kotak cari)

Muncul bila teks cari (dipangkas, huruf kecil) tidak kosong (`beranda.html:206-211`). Kotak putih, radius 14px, bayangan, di atas kartu lain (z-index 30).

- Kepala: `Hasil teratas` bila ada hasil; `Tidak ada yang cocok` bila tidak.
- Obat: `OBAT` = semua baris stok `[nama, satuan, stok sekarang]`. Cocok bila nama (huruf kecil) memuat kata cari. Maksimum 3 baris. Baris: **nama** tebal + `sisa ${stok pemisah ribuan id} ${satuan}` (kecil abu) + label hijau `Obat`.
- Mahasiswi (**hanya Perawat**): cocok bila nama memuat kata cari, atau NIM cocok (aturan `cocokNim`, bagian 8), atau kamar sama persis (huruf kecil, mis. `b-12`). Maksimum `MAKS_HASIL - jumlah obat` baris (`MAKS_HASIL=6`, `beranda.html:197`). Baris: **nama** tebal + `${nim} · ${kamar}` + label biru `Periksa`.
- Urutan: mahasiswi dulu, lalu obat.
- Keuangan hanya melihat hasil obat, walau placeholder menyebut nota dan pemasok (lihat bagian 13).
- Tinggi tiap baris ≥ 48px.

### 3.4 Kartu "Antrean" (Perawat, kolom kiri)

`beranda.html:222-225`. Isi:

- Judul `Antrean`; label biru `${n} menunggu` (n = jumlah antrean).
- Blok nomor: kotak gradasi biru 84×72px berisi nomor **tanpa awalan huruf** (`A-07` tampil `07`); di sebelahnya `Berikutnya` (kecil abu), nama (17px tebal), `${keperluan} · menunggu ${menit} mnt`.
- Tombol utama (biru, ikon panggil): `Panggil ${nomor}`, mis. `Panggil A-07`.
- `Sesudahnya` (kecil abu), lalu deretan bulatan 34px berisi nomor tanpa awalan untuk antrean ke-2 dan seterusnya. Bulatan **kuning** bila menunggu > 15 menit, biru bila tidak. `title` bulatan: `${nomor} · ${nama} · ${menit} mnt`.
- Keterangan: `Kuning = menunggu lebih dari 15 menit`.

Data: antrean hidup dari `SEDIA.antrean().antri`, baris `[nomor, nim, keperluan, jam datang 'HH.MM']`. Nama dari buku induk (`SEDIA.orang(nim)?.nama`, jika tidak ada pakai NIM). Menit menunggu = `max(1, MENIT_KINI - jam datang)`; di prototipe `MENIT_KINI = 9*60+16` (jam demo tetap 09.16). Contoh awal prototipe (jam 09.16): A-07 Aisyah Rahmawati Berobat 24 mnt; A-08 Fatimah Az-Zahra Berobat 18; A-09 Nurul Hidayah Berobat 13; A-10 Ruqayyah Hasna Surat keterangan 10; A-11 Zahra Aulia Berobat 8; A-12 Khadijah Nur Kontrol 5; A-13 Ummu Salamah Berobat 2. Jadi `7 menunggu`, bulatan kuning untuk 08 saja (A-07 ada di kotak besar; 18 > 15).

Kartu dirender ulang saat `antrean-demo` berubah (Pemeriksaan, Kios, Layar TV menulisnya). Bangun: antrean bersama lewat server, Beranda ikut berubah tanpa muat ulang halaman (lihat bagian 8).

### 3.5 Kartu "Kerjakan sekarang" (kedua peran)

`beranda.html:213-215`. Judul `Kerjakan sekarang`, label biru berisi jumlah tugas yang tampil. Tiap tugas: ikon 44px berwarna, judul tebal 15px, keterangan kecil abu, satu tombol.

Aturan tampil:
- **Tugas pertama paling menonjol**: latar biru gradasi, huruf putih, judul 18px, tombol putih. Tugas lain: kartu putih, tombol kecil.
- Perawat (varian B): tugas antrean tidak ikut di daftar karena sudah jadi kartu Antrean (`kerja(d,1)`). Jadi tidak ada tugas menonjol; semua kecil, label jumlah = `jumlah tugas - 1`.
- Keuangan: semua tugas, yang pertama menonjol.
- Tidak ada batas jumlah di kode, walau `konsep-solusi.md` §2 menyebut "paling banyak 3 hal, urut menurut kapan harus selesai". Lihat bagian 13.

**Tugas Perawat** (dihitung dari data; urutan: tenggat belanja, lalu stok hampir habis, lalu kedaluwarsa; `beranda.html:250`):

1. **Tenggat belanja** (nol sampai banyak), satu per berkas rutin/mendesak yang belum diajukan (`beranda.html:249`):
   - Ikon kalender, warna kuning.
   - Judul: `Ajukan “${judul berkas}” ke keuangan`.
   - Keterangan: bila `n <= 0` → `Batas ajukan hari ini, supaya barang datang sebelum stok habis`; selain itu → `Paling lambat ${hari singkat, tanggal, bulan singkat id-ID} · ${n} hari lagi, supaya barang datang sebelum stok habis`, mis. `Paling lambat Rab, 11 Nov · 2 hari lagi, supaya ...`. `n = round((tanggal tenggat - hari ini) / 1 hari)`.
   - Tombol `Siapkan belanja` → Belanja obat.
   - Sumber: kunci `tenggatBelanja` = daftar `{no, judul, tgl}` yang ditulis Belanja untuk berkas bertahap `draf` yang punya tenggat (`belanja.html:333`).
2. **Obat hampir habis** (paling banyak satu tugas; `beranda.html:243-244`):
   - Ikon obat, warna kuning. Muncul bila ada obat hampir habis.
   - Judul: bila lebih dari satu obat → `${n} obat hampir habis`; bila satu → `${nama obat} hampir habis`.
   - Keterangan: `${n>1?'Paling gawat: ':''}${nama obat paling gawat}, sisa ${stok} ${satuan} · ${sisa<1 ? 'habis hari ini' : 'cukup ±'+lantai(sisa)+' hari'}`.
   - Tombol `Tinjau usulan` → Belanja obat.
   - "Paling gawat" = sisa hari paling kecil.
   - **Aturan "hampir habis" di prototipe: sisa hari ≤ 3.** Keputusan pemilik (§9 butir 6): pakai `stok_tersedia ≤ titik_pesan` (ROP). Bangun versi bagian 9, lihat bagian 8.
3. **Pakai dulu** (paling banyak satu tugas; `beranda.html:245-246`):
   - Ikon kalender, warna kuning.
   - Judul: `Pakai dulu ${nama obat}`. Keterangan: `Kedaluwarsa ${hari} hari lagi · ${jumlah batch} ${satuan}`.
   - Tombol `Lihat stok` → Stok.
   - Dipilih: batch dengan jumlah > 0 yang kedaluwarsanya 0 sampai 60 hari lagi, urut hari paling kecil; ambil yang pertama saja.
4. **Antrean** (tidak tampil di varian B, lihat 3.4).

Contoh keluaran data demo (jam demo 9 Nov 2026, dihitung dari `sedia.js`): tidak ada tenggat; `2 obat hampir habis` / `Paling gawat: Setirizin 10 mg, sisa 3 tablet · habis hari ini` / `Tinjau usulan`; `Pakai dulu Vitamin C 50 mg` / `Kedaluwarsa 21 hari lagi · 40 tablet` / `Lihat stok`. Label jumlah: `2`.

**Tugas Keuangan** (teks tetap di prototipe, `beranda.html:155-158`):

| Ikon, warna | Judul | Keterangan | Tombol |
|---|---|---|---|
| cek, biru (menonjol) | `Setujui usulan belanja November` | `Rp 2.470.000 · masih dalam anggaran` | `Buka usulan` |
| uang, kuning | `Ganti talangan Ns. Laila` | `Rp 65.000 · Apotek Al-Falah, 14 Okt` | `Ganti talangan` |
| surat, kuning | `Pertanggungjawaban Oktober` | `9 nota · Rp 1.284.500` | `Susun rekap` |

Ketiganya teks tetap; lihat tabel hitung vs tetap di 3.12 dan bagian 13.

### 3.6 Kartu "Tugas cepat" (kedua peran)

`beranda.html:216`. Kotak sama besar (`repeat(auto-fill,minmax(120px,1fr))`, tinggi ≥ 104px), ikon 44px di atas, label di bawah, urutan tetap.

| Perawat | Ikon | Keuangan | Ikon |
|---|---|---|---|
| `Pindai KTM` | ktm | `Catat nota` | nota |
| `Panggil berikutnya` | panggil | `Anggaran terpakai` | dompet |
| `Kunjungan darurat` | darurat | `Ganti talangan` | tangan |
| `Cek obat & pengganti` | obat | `Buka laporan` | grafik |
| `Susun usulan belanja` | kotak | `Perkiraan anggaran 2027` | kalender |
| `Buka laporan` | grafik | `Ketepatan SEDIA` | cek |

### 3.7 Kartu "Hari ini" (angka) dan grafik per jam

`beranda.html:217-218`. Judul `Hari ini`. Kotak angka: `repeat(auto-fit,minmax(140px,1fr))`; tiap kotak: ikon 16px + label (kecil abu), angka 24px tebal, dan untuk Keuangan batang kemajuan.

**Perawat** (4 kotak):

| Label | Angka | Ikon | Asal |
|---|---|---|---|
| `Menunggu` | jumlah antrean (hidup) | antre | `ANTRE.length`, dari antrean |
| `Selesai` | `29` | cek | teks tetap |
| `Rata-rata periksa` | `6 mnt` | jam | teks tetap |
| `Surat istirahat` | `2` | surat | teks tetap |

**Keuangan** (3 kotak, tanpa grafik jam):

| Label | Angka | Ikon | Persen | Asal |
|---|---|---|---|---|
| `Sisa anggaran Nov` | `Rp 1,25 jt` | uang | 62 | teks tetap |
| `Dana belanja` | `Rp 5,46 jt` | dompet | 36 | teks tetap |
| `Sisa anggaran 2026` | `Rp 5,40 jt` | kalender | 36 | teks tetap |

Batang: tinggi 8px, isi gradasi biru; di bawahnya `${pct}% tersisa`. Batang **kuning** bila `pct < 40` (`BATAS_SISA_RENDAH_PERSEN = 40`, `beranda.html:217`). Jadi di data demo kotak ke-2 dan ke-3 kuning, kotak ke-1 biru.

**Grafik "Kunjungan per jam" (hanya Perawat, di dalam kartu Hari ini; `beranda.html:218`)**:

- Judul kecil tebal `Kunjungan per jam`.
- Satu kolom per jam 07 sampai 15 (9 kolom). Di atas batang: jumlah (kosong bila 0). Di bawah: jam dua digit (`07`).
- Tinggi batang `max(n / maks * 64, 4)` px, maks = nilai terbesar hari ini, lebar maks 28px. Tinggi area 92px.
- Gaya: jam < jam sekarang → **terisi** (gradasi biru); jam = jam sekarang → **berjalan** (putih, garis putus-putus biru 2px); jam sesudahnya → pucat (`#E6F0FF`).
- Aksesibilitas: `role="img"`, `aria-label="Kunjungan per jam: jam 7 3, jam 8 9, jam 9 12, jam 10 5"` (hanya jam yang jumlahnya > 0, jam tanpa nol di depan).
- Data prototipe: `PER_JAM = [[7,3],[8,9],[9,12],[10,5],[11,0],...,[15,0]]`, `JAM_KINI = 10` (`beranda.html:140-141`). Jumlah = 29 = angka `Selesai`.

### 3.8 Kartu "SEDIA ✦" (kedua peran)

`beranda.html:219`. Kotak hijau-teal (gradasi `#D3F0EC` ke `#E2F3F1`, garis `#9ED6CE`, radius 14px). Label `SEDIA ✦` (huruf teal tebal 12px), satu kalimat, tombol kecil bergaris teal `Lihat selengkapnya ›`.

| Peran | Kalimat | Tombol membuka |
|---|---|---|
| Perawat | `Jam 08–10 paling ramai. Batuk pilek naik 30% minggu ini, siapkan Ambroksol.` | Perkiraan (kunci `Perkiraan obat`) |
| Keuangan | `Usulan November naik 18% dari Oktober, sebagian besar karena musim batuk pilek.` | Anggaran & kas (kunci `Perkiraan anggaran`) |

Kedua kalimat teks tetap di prototipe. Bagian 9 menjelaskan versi jadi.

### 3.9 Kartu "Menunggu orang lain"

`beranda.html:220`. Judul `Menunggu orang lain`. Tiap baris: ikon jam hijau 44px, judul tebal, keterangan kecil abu, tombol kecil `Ingatkan`.

| Peran | Judul | Keterangan |
|---|---|---|
| Perawat | `Usulan Oktober sudah dibelanjakan keuangan` | `2 hari lalu` |
| Keuangan | `Belanja Oktober (PBF Kimia Raya) datang sebagian` | `menunggu sisa kiriman` |

Teks tetap di prototipe. Kartu tidak pernah kosong di prototipe; bila tidak ada yang ditunggu, perilakunya tidak ditentukan (bagian 13).

### 3.10 Kartu "Akan datang"

`beranda.html:221`. Judul `Akan datang`. Tiap baris: kotak tanggal 48px (angka tanggal + singkatan bulan), judul tebal, keterangan kecil abu (disembunyikan bila kosong).

| Peran | Tanggal | Judul | Keterangan |
|---|---|---|---|
| Perawat | `7` `Des` | `UAS mulai` | `maag & sakit kepala biasanya naik` |
| Perawat | `8` `Feb` | `±1 Ramadan 1448 H` | `jam buka bergeser` |
| Keuangan | `1` `Des` | `Ajukan anggaran 2027` | `ke bagian keuangan` |
| Keuangan | `31` `Des` | `Tutup buku 2026` | (kosong) |

Teks tetap di prototipe. Konsep §2 menyebut kalender (UAS 7 Des, Ramadan ±8 Feb) dan pengaruhnya, paling bawah dan paling kecil.

### 3.11 Linimasa "Hari ini" (varian C saja, tidak tampil di varian B)

`beranda.html:226`, data `LINIMASA` (`beranda.html:142`). Tidak terlihat di tampilan bawaan. Ditulis di sini supaya lengkap; tidak dibangun kecuali pemilik minta (bagian 13). Baris: jam (13px tebal biru, hanya bagian sebelum `–`), titik pada garis, teks. Status baris: `lewat` (titik biru penuh), `kini` (titik putih cincin biru, jam biru, teks tebal), kosong (masa depan, teks abu).

| Jam | Teks | Status |
|---|---|---|
| `07.00` | `UKK buka` | lewat |
| `07.10–09.55` | `24 mahasiswi diperiksa · 2 surat istirahat` | lewat |
| `09.40` | `Stok Amoksisilin di bawah titik pesan` | lewat |
| `10.05` | `Sekarang · 7 menunggu` | kini |
| `11.30` | `Istirahat (perkiraan, sepi sesudah jam kuliah)` | masa depan |
| `13.00` | `Ajukan usulan belanja November` | masa depan |
| `15.00` | `UKK tutup` | masa depan |

### 3.12 Mana yang dihitung dari data, mana yang teks tetap

| Kartu / bagian | Dihitung dari data | Teks tetap di prototipe |
|---|---|---|
| Hero: nama, peran | — | tetap (`ROLE.sapa/peran`) |
| Hero: `Selamat pagi`, tanggal, tanggal Hijriah | — | tetap |
| Status UKK | state di halaman saja | — |
| Kotak cari, hasil | dari stok dan buku induk | — |
| Antrean (nomor, nama, keperluan, menit, jumlah) | ya, dari antrean | — |
| Tugas stok hampir habis | ya (stok, pemakaian harian) | — |
| Tugas pakai dulu | ya (batch dan ED) | — |
| Tugas tenggat belanja | ya (dari Belanja) | — |
| Tugas Keuangan (3 tugas) | tidak | teks tetap |
| Tugas cepat | — | tetap per peran |
| Hari ini Perawat: `Menunggu` | ya | — |
| Hari ini Perawat: `Selesai 29`, `6 mnt`, `2` | tidak | teks tetap |
| Hari ini Keuangan: 3 angka dan persen | tidak | teks tetap |
| Grafik per jam | tidak | data tetap `PER_JAM` |
| SEDIA ✦ (kedua peran) | tidak | teks tetap |
| Menunggu orang lain | tidak | teks tetap |
| Akan datang | tidak | teks tetap |
| Linimasa | tidak | teks tetap (varian C) |

Yang **harus dihitung asli** di versi jadi ada di bagian 10.

## 4. Tombol dan aksi

"Pindah ke X" = membuka halaman X di kerangka (`SEDIA.ke`); bila berdiri sendiri pindah berkas. Di Next.js: navigasi ke rute `/X` (tombol yang punya perintah meneruskannya sebagai parameter).

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| `UKK ${status} ▾` | Hero kanan atas | Perawat | selalu | Status berputar Buka→Istirahat→Tutup→Buka. Toast `Status UKK: ${status}` (huruf besar awal: `Buka`, `Istirahat`, `Tutup`). Prototipe tidak menyimpan dan tidak mencatat ke Catatan aktivitas (`beranda.html:202`). |
| (kotak cari) `Cari mahasiswi (nama, NIM, kamar) atau obat…` / `Cari nota, obat, atau pemasok…` | Hero | Perawat / Keuangan | selalu | Mengetik memunculkan hasil (3.3). Kata cari dikosongkan saat peran berganti (`beranda.html:254`). |
| Baris hasil mahasiswi (label `Periksa`) | Hasil cari | Perawat | hasil ada | Prototipe: toast `Periksa ${nama}` saja (tombol belum tersambung, `beranda.html:196`). Dibangun: pindah ke Pemeriksaan dengan perintah `{mulai: nim}` (Pemeriksaan sudah menerimanya, `pemeriksaan.html:548`). Lihat bagian 13. |
| Baris hasil obat (label `Obat`) | Hasil cari | keduanya | hasil ada | Prototipe: toast `Stok ${nama obat}` saja. Dibangun: pindah ke Stok (obat tersebut). Lihat bagian 13. |
| `Pindai KTM` | Hero | Perawat | selalu | Pindah ke Pemeriksaan. |
| `Darurat` | Hero | Perawat | selalu | Pindah ke Pemeriksaan (tanpa perintah di prototipe; belum membuka kunjungan darurat). |
| `Catat nota` | Hero | Keuangan | selalu | Pindah ke Belanja obat. |
| `Panggil ${nomor}` (mis. `Panggil A-07`) | Kartu Antrean | Perawat | antrean tidak kosong | Pindah ke Pemeriksaan dengan perintah `{panggil: nomor}` (nomor tanpa kata `Panggil `, pola `[ADW]-\d+`, `beranda.html:196`). Pemeriksaan memanggil nomor itu (`pemeriksaan.html:548`). |
| `Tinjau usulan` | Tugas stok | Perawat | tugas ada | Pindah ke Belanja obat. |
| `Lihat stok` | Tugas pakai dulu | Perawat | tugas ada | Pindah ke Stok. |
| `Siapkan belanja` | Tugas tenggat | Perawat | tugas ada | Pindah ke Belanja obat. |
| `Panggil berikutnya` (juga tombol tugas antrean saat antrean kosong) | Tugas cepat (dan tugas antrean varian A/C) | Perawat | selalu | Pindah ke Pemeriksaan (tanpa perintah). |
| `Kunjungan darurat` | Tugas cepat | Perawat | selalu | Pindah ke Pemeriksaan (tanpa perintah). |
| `Cek obat & pengganti` | Tugas cepat | Perawat | selalu | Pindah ke Katalog, tab Obat (perintah `{tab:'obat'}`). |
| `Susun usulan belanja` | Tugas cepat | Perawat | selalu | Pindah ke Belanja obat. |
| `Buka laporan` | Tugas cepat | keduanya | selalu | Pindah ke Laporan. |
| `Pindai KTM` (kotak) | Tugas cepat | Perawat | selalu | Pindah ke Pemeriksaan. |
| `Buka usulan` | Tugas Keuangan 1 | Keuangan | selalu | Pindah ke Belanja obat (tanpa memilih berkas). |
| `Ganti talangan` (tugas dan kotak cepat) | Tugas Keuangan 2, Tugas cepat | Keuangan | selalu | Pindah ke Belanja obat. |
| `Susun rekap` | Tugas Keuangan 3 | Keuangan | selalu | Pindah ke Anggaran & kas. |
| `Catat nota` (kotak) | Tugas cepat | Keuangan | selalu | Pindah ke Belanja obat. |
| `Anggaran terpakai` | Tugas cepat | Keuangan | selalu | Pindah ke Anggaran & kas. |
| `Perkiraan anggaran 2027` | Tugas cepat | Keuangan | selalu | Pindah ke Anggaran & kas (tanpa tab). |
| `Ketepatan SEDIA` | Tugas cepat | Keuangan | selalu | Pindah ke Perkiraan. |
| `Ingatkan` | Kartu Menunggu orang lain | keduanya | selalu | Prototipe: toast `Pengingat terkirim`; tidak ada data ditulis. Saluran asli belum ditentukan (bagian 13). |
| `Lihat selengkapnya ›` | Kartu SEDIA ✦ | Perawat | selalu | Pindah ke Perkiraan. |
| `Lihat selengkapnya ›` | Kartu SEDIA ✦ | Keuangan | selalu | Pindah ke Anggaran & kas. |

Jumlah baris aksi di tabel: 28 (30 tombol/elemen interaktif bila kotak cari dan baris hasil dihitung terpisah per peran). Pemetaan tujuan lengkap: tabel `TUJUAN` di `beranda.html:193-195`.

Aksi yang tidak ada: Beranda tidak menulis data apa pun (selain status UKK di memori) dan tidak membuat catatan aktivitas. Semua tombol hanya berpindah halaman atau memunculkan toast.

Toast Beranda: pojok bawah tengah, `bottom:20px`, latar `#14233A`, huruf putih, radius 14px, lebar maks `min(560px,92vw)`, hilang setelah 2600 ms (`beranda.html:190`), `role="status"`. Satu toast sekali tampil (yang baru menggantikan).

## 5. Dialog, laci, lembar, modal

Beranda **tidak punya dialog, laci, lembar, atau modal sendiri**. Dua hal terkait di kerangka (bukan halaman ini):

- Nama mahasiswi, obat, pemasok di teks halaman ditandai otomatis bergaris putus-putus dan membuka laci profil (`sedia.js:265-289`). Di Beranda penandaan ini jalan untuk teks biasa (mis. nama obat di keterangan tugas), tetapi **tidak** untuk teks di dalam tombol atau hasil cari (`LEWATI` memuat `button`). Dibangun di PRD Laci/kerangka.
- Notifikasi dan laci akun ada di bilah atas (`index.html:176-190`), bukan di Beranda.

## 6. Keadaan

| Keadaan | Perilaku |
|---|---|
| Kotak cari kosong | Tidak ada dropdown. |
| Cari tanpa hasil | Dropdown hanya berisi kepala `Tidak ada yang cocok`. |
| Antrean kosong | Prototipe **error** (`antreBesar` membaca `ANTRE[0][3]` yang tidak ada, `beranda.html:223`). Perilaku yang dimaksud: lihat bagian 13. Kode sudah menyiapkan nilai `['--','Antrean kosong','',0]`. Tugas antrean (varian A/C): judul `0 mahasiswi menunggu`, keterangan `Antrean kosong`, tombol `Panggil berikutnya`. |
| Tidak ada tugas stok dan tenggat (Perawat varian B) | Kartu Kerjakan sekarang tetap tampil dengan label `0` dan tanpa isi. |
| Keuangan | Tidak melihat: tombol status UKK, `Pindai KTM`, `Darurat`, kartu Antrean, grafik per jam, hasil cari mahasiswi, angka Menunggu/Selesai/Rata-rata/Surat istirahat. Tidak ada data kesehatan di Beranda Keuangan. |
| Perawat | Tidak melihat angka anggaran (kartu Hari ini berisi angka klinis saja). |
| Privasi | Beranda tidak menampilkan diagnosis, keluhan, atau obat per mahasiswi. Antrean menampilkan nama dan keperluan (`Berobat`, `Surat keterangan`, `Kontrol`) hanya kepada Perawat. Layar TV depan hanya nomor (konsep §8, PR-4), bukan halaman ini. |
| Ganti peran | Halaman dirender ulang dengan isi peran baru; kata cari dikosongkan (`beranda.html:254`). Di aplikasi asli, peran = akun yang masuk, tidak ada "Ganti peran". |
| Offline | Beranda tidak menyebut offline. Tanda Online/Offline ada di bilah atas kerangka (`index.html:177`). Kemampuan offline Beranda tidak ditentukan (bagian 13). |
| Muat ulang data | Beranda memuat ulang antrean saat kunci `antrean-demo` berubah, kunci `tenggatBelanja`, dan kunci `stok` (`beranda.html:259-261`). Di aplikasi asli: segarkan saat data berubah di server. |

## 7. Data

Label khusus UKK ("Mahasiswi", "NIM", "asrama", "kamar", "UKK") ditulis apa adanya di dokumen ini. Itu **label per fasilitas** (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9); simpan sebagai pengaturan fasilitas, jangan kunci di kode. Kolom identitas pasien dibuat umum: nomor identitas + jenis. Semua tabel berkunci `klinik_id`.

Entitas yang **dibaca** Beranda (tidak ada yang ditulis kecuali status UKK):

| Entitas | Kolom yang dipakai | Tipe, contoh | Dipakai untuk |
|---|---|---|---|
| Antrean (`antrean.antri`) | nomor | teks, `A-07` (awalan `A` berobat, `D` darurat, `W` diwakilkan) | kartu Antrean, tugas antrean |
| | nim (identitas pasien) | teks, `2022.03.1811` | cari nama di buku induk |
| | keperluan | teks, `Berobat`, `Surat keterangan`, `Kontrol` | keterangan antrean |
| | jam datang | teks `HH.MM`, `08.52` | menit menunggu |
| Mahasiswi/pegawai (`MHS`, `PEGAWAI`) | nim, nama, kamar | teks | cari mahasiswi, nama di antrean |
| Obat (`STOK`) | id, nama, satuan | `pct`, `Parasetamol 500 mg`, `tablet` | cari obat, tugas stok |
| Batch obat (`stok` per id) | no batch, ED `YYYY-MM`, jumlah | `['PCT2508','2026-12',400]` | stok sekarang, tugas pakai dulu |
| Pemakaian harian (`PEMAKAIAN_HARIAN`) | id obat → jumlah per hari | `amx:16`, `ctz:5`, `pct:45` | sisa hari |
| Tenggat belanja (`tenggatBelanja`) | no, judul, tgl `YYYY-MM-DD` | `{no:'PB-2611-02', judul, tgl}` | tugas tenggat |
| Hari ini (`HARI_INI`) | tanggal | 9 Nov 2026 (demo) | hitung hari |

Status dan transisi: hanya status UKK `Buka → Istirahat → Tutup → Buka` (state halaman). Antrean punya status sendiri di PRD Pemeriksaan.

Catatan: ada dua tabel pemakaian harian yang tidak sama di prototipe. `STOK[...][5]` ("pakai/hari", mis. Parasetamol 25) dan `PEMAKAIAN_HARIAN` (Parasetamol 45). Beranda memakai yang kedua. Lihat bagian 13.

## 8. Rumus dan aturan

Konstanta bernama (salin dari `beranda.html:136,141,197,241`):

| Nama (usulan) | Nilai | Satuan | Sumber |
|---|---|---|---|
| `MAKS_HASIL` | 6 | baris hasil cari (mahasiswi + obat) | `beranda.html:197` |
| `MAKS_HASIL_OBAT` | 3 | baris | `beranda.html:207` (`slice(0,3)`) |
| `BATAS_HAMPIR_HABIS_HARI` | 3 | hari (**dibuang**, lihat di bawah) | `beranda.html:241` |
| `BATAS_ED_HARI` | 60 | hari | `beranda.html:241` |
| `BATAS_ANTRE_LAMA_MENIT` | 15 | menit (bulatan kuning bila lebih) | `beranda.html:225` |
| `MENIT_KINI` | 9*60+16 | menit sejak 00.00 (**hanya demo**, jam 09.16) | `beranda.html:136` |
| `JAM_KINI` | 10 | jam (**hanya demo**) | `beranda.html:141` |
| `BATAS_SISA_RENDAH_PERSEN` | 40 | persen (batang anggaran kuning bila di bawah) | `beranda.html:217` |
| `TINGGI_BATANG_MAKS_PX`, `TINGGI_BATANG_MIN_PX` | 64, 4 | px | `beranda.html:218` |
| Jam tampil grafik | 7 sampai 15 | jam buka dan tutup UKK | `beranda.html:140` (jadikan pengaturan fasilitas) |

Rumus:

- **Menit menunggu** = `max(1, MENIT_KINI - (jam*60 + menit datang))`. Versi jadi: `max(1, menit sejak datang sampai sekarang)`.
- **Stok sekarang** = jumlah batch yang ED-nya belum lewat (`edAkhir(ED) >= hari ini`); `edAkhir` = hari terakhir bulan ED (`sedia.js:149,153`).
- **Sisa hari** (prototipe) = `stok sekarang / pemakaian harian`; tanpa data pemakaian = tak hingga (tidak pernah hampir habis). Obat tanpa pemakaian di prototipe: Ozen, Dekstrometorfan, Asam mefenamat.
- **Hampir habis (versi pemilik, §9 butir 6, WAJIB)**: `stok_tersedia ≤ titik_pesan` (ROP), titik pesan dari rantai hitung `analisis-ux.md` "Audit rumus" (kebutuhan per hari × lama kirim + cadangan pengaman dengan σd dan σL, butir 7). Prototipe memakai sisa hari ≤ 3; bangun versi ROP. Urutan "paling gawat" tetap sisa hari terkecil kecuali pemilik menetapkan lain (bagian 13). Teks `habis hari ini` bila sisa hari < 1; selain itu `cukup ±${lantai(sisa hari)} hari`.
- **Pakai dulu** = semua batch jumlah > 0 dengan `hari = round((edAkhir - hari ini)/1 hari)` antara 0 dan `BATAS_ED_HARI`, urut `hari` naik, ambil pertama. Satu tugas saja walau banyak batch.
- **Tenggat**: `n = round((tgl tenggat - hari ini)/1 hari)`; `n ≤ 0` → teks "hari ini".
- **Pencocokan NIM** (`cocokNim`, `sedia.js:80`): normalkan keduanya (huruf kecil, hanya huruf/angka); cocok bila kata cari ≥ 2 karakter dan NIM berawalan kata cari, atau (kata cari ≥ 4 karakter dan NIM memuatnya).
- **Cocok kamar**: sama persis dengan kata cari (huruf kecil), mis. `b-12`.
- **Cocok nama mahasiswi/obat**: nama huruf kecil memuat kata cari huruf kecil.
- **Urutan hasil cari**: mahasiswi (urutan buku induk) lalu obat (urutan `STOK`), terpotong `MAKS_HASIL`.
- **Urutan tugas Perawat**: tenggat (urutan `tenggatBelanja`), hampir habis, pakai dulu. Tugas antrean di depan (tidak tampil di varian B).
- **Warna label jumlah tugas**: biru (`t-biru`). **Ikon tugas**: biru bawaan; `kuning` untuk tugas peringatan (`w`).
- **Bar batang jam**: tinggi = `max(n/maks*64, 4)`; maks dari hari yang sama.
- **Format angka stok**: pemisah ribuan lokal Indonesia (`toLocaleString('id')`).
- **Format rupiah ringkas** di kotak angka Keuangan (terlihat dari nilai tetap): `Rp ${juta, dua desimal, koma} jt`, mis. `Rp 1,25 jt`. Pola ini disimpulkan dari nilai; tidak ada fungsi di kode.

## 9. Teks dan saran SEDIA ✦

Beranda memuat **satu kartu ✦** per peran (`beranda.html:219`). Kalimatnya teks tetap di prototipe. Jenis di versi jadi (keputusan: bukan LLM; `audit-prototipe-vs-kode.md` §10):

| Kartu | Kalimat prototipe | Masukan versi jadi | Jenis |
|---|---|---|---|
| Perawat | `Jam 08–10 paling ramai. Batuk pilek naik 30% minggu ini, siapkan Ambroksol.` | (a) kunjungan per jam beberapa hari terakhir; (b) kunjungan batuk pilek (J06.9) pekan ini vs pekan lalu; (c) paket obat untuk kode itu (`PAKET['J06.9']` = Parasetamol, Ambroksol) | **Aturan atas agregat**: jam puncak = jam terbanyak; naik % = (pekan ini - pekan lalu)/pekan lalu; obat dari paket kode. Bukan model, bukan LLM. Kalimat dari templat. |
| Keuangan | `Usulan November naik 18% dari Oktober, sebagian besar karena musim batuk pilek.` | total usulan November vs Oktober; penyebab terbesar dari perkiraan per kelompok | **Rumus** (selisih persen) + **templat** alasan dari perkiraan. Bukan LLM. |

Tombol `Lihat selengkapnya ›` membawa ke Perkiraan (Perawat) atau Anggaran & kas (Keuangan). Tidak ada kartu ✦ lain; angka di grafik jam dan label "Berikutnya" bukan ✦.

Ambang "naik" (sejak berapa persen kalimat itu muncul), jam puncak (rentang berapa jam), dan apa yang tampil bila tidak ada lonjakan tidak ada di sumber. Lihat bagian 13.

## 10. Hanya demo dan Disimulasikan

**Hanya demo — jangan dibangun**

- Jam dan tanggal tetap: `Senin, 9 November 2026 · 28 Jumadilawal 1448 H`, `MENIT_KINI` 09.16, `JAM_KINI` 10, `HARI_INI` 9 Nov 2026 (`sedia.js:135`).
- Linimasa tetap (`beranda.html:142`) dan varian A dan C (`beranda.html:229-237`), blok `.cmp` (CSS).
- Data contoh: 1.248 mahasiswi buatan, antrean awal `ANTREAN_AWAL`, `PER_JAM`, semua angka teks tetap (3.12).
- "Ganti peran", "Ulang contoh", "Keluar" di laci akun kerangka (`index.html:187-191`); peran mengikuti login di versi jadi.
- Toast `Periksa ${nama}` dan `Stok ${obat}` sebagai pengganti navigasi (tombol belum tersambung).
- `document.write` pemuat `sedia.js?v=...` (komentar `ponytail:` di `beranda.html:129`: server statis tanpa header no-cache). Tidak relevan di Next.js.
- Status UKK hanya di memori halaman.

**Disimulasikan — harus dibangun asli**

| Di prototipe | Versi asli |
|---|---|
| Status UKK berputar di memori (`beranda.html:202`) | Disimpan di server dan dibaca Layar TV dan Kios (konsep §2: saat bukan Buka, layar ambil nomor menampilkan "UKK istirahat sampai ..."). Teks layar itu di PRD Kios. Tulis ke Catatan aktivitas atau tidak: belum ditentukan (bagian 13). |
| Antrean lewat `localStorage` dan event `storage` (`sedia.js:141`; komentar: "tanpa server") | Antrean di basis data server LAN; Beranda segar saat antrean berubah (polling atau SSE). |
| Stok dan batch lewat `localStorage` (`sedia.js:148`) | Dari basis data; stok tidak pernah ditimpa, selalu mutasi tercatat (`sedia.js:154`). |
| `tenggatBelanja` ditulis Belanja ke `localStorage` | Dihitung server dari berkas belanja bertahap draf. |
| Hampir habis: sisa hari ≤ 3 | ROP berbasis data (bagian 8). |
| `Selesai`, `Rata-rata periksa`, `Surat istirahat`, grafik per jam | Dihitung dari kunjungan hari ini: jumlah kunjungan selesai; rata-rata (selesai - mulai) dalam menit; jumlah surat istirahat terbit hari ini; kunjungan per jam mulai. |
| Angka Keuangan (`Rp 1,25 jt`, `Rp 5,46 jt`, `Rp 5,40 jt`, persen) | Dari model uang Anggaran & kas dan Belanja (nota, terpakai). `Sisa anggaran 2026` Rp 5,40 jt = `ANGGARAN_TAHUN - terpakai()` = 15.000.000 - 9.603.900 = 5.396.100 pada data demo, jadi bisa dihitung; kotak lain belum ada rumusnya di Beranda. |
| Tugas Keuangan (3 tugas teks tetap) | Dihitung: usulan menunggu persetujuan (jumlah dan total dari berkas), talangan belum diganti (nilai, tempat, tanggal), pertanggungjawaban bulan lalu (jumlah nota dan total). |
| `Menunggu orang lain`, `Akan datang` teks tetap | `Menunggu`: berkas yang sedang di tangan orang lain. `Akan datang`: kalender akademik dan hari besar (kalender STDI, Ramadan). |
| `Ingatkan` hanya toast | Mengirim pengingat sungguhan (saluran: bagian 13). |
| Tombol `Periksa`/obat di hasil cari tidak berpindah | Membuka Pemeriksaan untuk mahasiswi itu / Stok untuk obat itu. |
| Cari di memori 1.248 baris | Cari di server (nama, NIM, kamar, obat), dibatasi hasilnya, dengan jeda ketik. Kamar dicocokkan sama persis. |
| Tanggal Hijriah tetap | Konversi tanggal nyata. Metode belum ditentukan (bagian 13). |
| Salam `Selamat pagi` tetap | Aturan salam: bagian 13. |

Komentar `ponytail:` di berkas ini: hanya satu (`beranda.html:129`, memuat ulang `sedia.js`), tidak menyebut batas fungsional. Komentar yang menyebut batas dan layak dicatat: "jam demo 09.16, sama dengan pemeriksaan.html" (`beranda.html:136`), "kunjungan per jam hari ini (07–15); jam 10 sedang berjalan" (`beranda.html:139`), "tenggat dari Belanja: pengajuan yang belum diajukan ke keuangan, supaya tidak terlewat" (`beranda.html:240`).

## 11. Kasus tepi yang ditangani

- Antrean berisi nomor dengan NIM tak dikenal: `SEDIA.antrean()` membuang seluruh antrean tersimpan dan memakai antrean awal (`sedia.js:166-167`). Beranda sendiri memakai NIM sebagai nama bila orang tak ditemukan (`beranda.html:137`).
- Menunggu kurang dari 1 menit tetap tampil 1 mnt (`max(1, ...)`).
- Nilai sisa hari `< 1` → `habis hari ini`; selain itu dilantaikan (`cukup ±6 hari` untuk 6,5).
- Obat tanpa data pemakaian tidak pernah dianggap hampir habis (prototipe). Versi ROP perlu menangani obat tanpa pemakaian (bagian 13).
- Batch yang sudah lewat ED tidak masuk stok sekarang dan tidak masuk tugas pakai dulu (hari < 0 dibuang).
- Batch jumlah 0 tidak masuk tugas pakai dulu.
- Tenggat sudah lewat atau hari ini → teks `Batas ajukan hari ini ...` (`n <= 0`).
- Kata cari hanya spasi → dianggap kosong, tidak ada dropdown.
- Nama di hasil cari di-escape HTML (`esc`). Teks dari data (judul berkas) harus di-escape juga saat dirender.
- Jumlah obat hasil cari + mahasiswi tidak melebihi 6 (`MAKS_HASIL`).
- Antrean kosong menyebabkan galat di prototipe (bagian 6 dan 13).
- Kerangka mengalihkan ke Beranda bila peran tidak boleh membuka halaman (`index.html:202`).
- Layar sempit: kartu tugas dibungkus dan tombol selebar kartu; Tugas cepat jadi 3 kolom.

## 12. Kriteria terima

- [ ] Perawat dan Keuangan melihat Beranda dengan hero `Selamat pagi, Ns. Laila` / `Selamat pagi, Pak Wisnu` dan sub tanggal, hari, tanggal Hijriah, nama peran.
- [ ] Hanya Perawat melihat tombol `UKK buka ▾`, `Pindai KTM`, `Darurat`, kartu Antrean, grafik per jam. Keuangan melihat `Catat nota`.
- [ ] Tombol status UKK berputar Buka, Istirahat, Tutup, Buka; titik berwarna hijau, kuning, merah muda; toast `Status UKK: ...`.
- [ ] Mengetik di kotak cari menampilkan hasil teratas (maks 6, obat maks 3); mahasiswi dicari dengan nama, NIM (awalan atau memuat ≥ 4 karakter), kamar persis; Keuangan tidak melihat mahasiswi.
- [ ] Cari tanpa hasil menampilkan `Tidak ada yang cocok`.
- [ ] Kartu Antrean: nomor besar tanpa awalan, nama, keperluan, menit menunggu, `${n} menunggu`, bulatan kuning untuk menunggu > 15 menit, keterangan `Kuning = menunggu lebih dari 15 menit`.
- [ ] `Panggil A-07` membuka Pemeriksaan dengan memanggil nomor itu.
- [ ] Antrean kosong tidak membuat halaman galat dan tombol Panggil tidak aktif (perilaku yang dimaksud, bagian 13).
- [ ] Antrean di Beranda berubah ketika Pemeriksaan memanggil atau Kios menambah nomor, tanpa muat ulang.
- [ ] Tugas `Obat hampir habis` muncul memakai aturan ROP; teks `habis hari ini` atau `cukup ±N hari`.
- [ ] Tugas `Pakai dulu ${obat}` memilih batch ED terdekat 0 sampai 60 hari; teks `Kedaluwarsa N hari lagi · J satuan`.
- [ ] Tugas tenggat `Ajukan “...” ke keuangan` muncul per berkas yang belum diajukan; teks hari ini vs N hari lagi benar.
- [ ] Kartu Kerjakan sekarang Keuangan: tugas pertama menonjol biru; ketiga tugas memiliki tombol yang membuka halaman yang benar.
- [ ] Enam kotak Tugas cepat per peran tampil dengan label dan urutan persis di 3.6 dan membuka halaman yang benar (Cek obat & pengganti membuka Katalog tab Obat).
- [ ] Kartu Hari ini Perawat: empat kotak; Keuangan: tiga kotak dengan batang, `${pct}% tersisa`, kuning bila < 40.
- [ ] Grafik per jam: 9 kolom jam 07 sampai 15; jam lalu penuh, jam berjalan putus-putus, jam depan pucat; `aria-label` memuat jam dengan nilai > 0.
- [ ] Kartu SEDIA ✦: label `SEDIA ✦`, satu kalimat, tombol `Lihat selengkapnya ›` yang membuka Perkiraan (Perawat) atau Anggaran & kas (Keuangan).
- [ ] Kartu `Menunggu orang lain` dengan tombol `Ingatkan` dan toast `Pengingat terkirim` (atau perilaku asli bagian 13).
- [ ] Kartu `Akan datang` menampilkan kotak tanggal dan judul; keterangan disembunyikan bila kosong.
- [ ] Varian B: Perawat kolom kiri 380px (Antrean, SEDIA ✦), kolom kanan (Kerjakan sekarang tanpa tugas antrean, Tugas cepat, Hari ini, Menunggu, Akan datang). Keuangan: kolom kiri 380px (Kerjakan sekarang, Tugas cepat), kanan (Hari ini, SEDIA ✦, Menunggu, Akan datang).
- [ ] ≤ 1100px dua kolom sama lebar; ≤ 760px satu kolom, Tugas cepat 3 kolom, tombol `.btn.sm` 44px.
- [ ] Beranda tidak menampilkan diagnosis atau obat per mahasiswi; Keuangan tidak melihat nama mahasiswi.
- [ ] Peran disimpan sebagai data; kode tidak memuat `if peran === 'laila'`; label "Mahasiswi/NIM/kamar" berasal dari pengaturan fasilitas.

## 13. Belum jelas

1. **Antrean kosong.** Prototipe galat (`beranda.html:223`). Tidak jelas tampilan yang dimaksud: kotak besar `--` dan teks `Antrean kosong`, tombol Panggil nonaktif atau tersembunyi. Usul: tampilkan `Antrean kosong` dan nonaktifkan tombol.
2. **Salam.** Prototipe selalu `Selamat pagi`. Belum ada aturan pagi/siang/sore/malam.
3. **Tanggal Hijriah.** Metode konversi tidak disebut (Kemenag, Umm al-Qura, atau lainnya). Di prototipe `28 Jumadilawal 1448 H` ditulis tangan, dan ejaan "Jumadilawal" belum tentu ejaan resmi.
4. **Batas 3 tugas.** `konsep-solusi.md` §2 membatasi "paling banyak 3 hal, urut menurut kapan harus selesai"; kode tidak membatasi dan urutannya bukan menurut tenggat (tenggat, stok, ED). Tidak jelas mana yang diikuti.
5. **Hampir habis memakai ROP** (keputusan §9 butir 6) tetapi belum jelas: urutan "paling gawat" tetap sisa hari terkecil atau selisih terhadap titik pesan; perilaku obat tanpa pemakaian; apakah sisa hari bersumber `PEMAKAIAN_HARIAN` atau `STOK[5]` (nilai keduanya berbeda: Parasetamol 45 vs 25, Ambroksol 20 vs 8, dan seterusnya).
6. **Tugas Keuangan** (`Setujui usulan...`, `Ganti talangan Ns. Laila`, `Pertanggungjawaban Oktober`) seluruhnya teks tetap. Tidak jelas aturan kapan masing-masing tampil, urutannya, dan apa yang tampil bila tidak ada.
7. **Angka Keuangan** di kotak Hari ini: `Sisa anggaran Nov` 62%, `Dana belanja` 36%, `Sisa anggaran 2026` 36%. Dasar persen tidak disebut (36% dari apa untuk Dana belanja?). `Dana belanja` kemungkinan sama dengan "dana belanja di tangan" (`anggaran.html:166`), tetapi tidak dipastikan.
8. **Kartu ✦**: ambang naik persen, rentang jam ramai, dan perilaku bila tidak ada lonjakan tidak ada di sumber. Kartu Keuangan menyebut sebab "musim batuk pilek"; asal sebab itu (aturan atau perkiraan) tidak dijelaskan.
9. **Menunggu orang lain**: aturan isi kartu (berkas apa saja) tidak ada; tampilan bila kosong tidak ada. Contoh Perawat `Usulan Oktober sudah dibelanjakan keuangan` terbaca sebagai pemberitahuan selesai, bukan menunggu. Saluran `Ingatkan` asli belum ditentukan: `konsep-solusi.md` §1 menyebut "Ingatkan lewat WhatsApp", prototipe hanya toast.
10. **Akan datang**: sumber kalender (UAS, Ramadan, tutup buku, ajukan anggaran) tidak ditentukan; pengaruh ("maag & sakit kepala biasanya naik") tidak jelas apakah dihitung atau tulisan tangan.
11. **Grafik per jam**: jam 07 sampai 15 tetap atau mengikuti jam buka UKK; arti jam berjalan saat UKK tutup.
12. **Status UKK**: apakah tulis ke Catatan aktivitas; apakah memengaruhi Kios dan Layar TV (konsep §2 menyebut, prototipe tidak menyambungkan).
13. **Tombol di hasil cari** (`Periksa`, `Obat`) tidak tersambung di prototipe; tujuan yang dimaksud ditebak dari kolom lain (`pemeriksaan` dengan `{mulai}` dan `stok`). Juga: tombol Tugas/Tugas cepat apakah harus langsung membuka berkas, mahasiswi, atau tab tertentu (prototipe hanya membuka halaman, kecuali Panggil nomor dan Cek obat & pengganti). Placeholder Keuangan menyebut nota dan pemasok tetapi hasil cari tidak memuatnya.
14. **Tombol `Kunjungan darurat`/`Darurat`** hanya membuka Pemeriksaan tanpa perintah; Pemeriksaan di prototipe tidak punya perintah darurat. Tidak jelas apakah harus membuka formulir darurat.
15. **Ketidakcocokan angka demo**: antrean 09.16 vs linimasa `10.05` dan `JAM_KINI=10`; `Selesai 29` (jumlah per jam) vs linimasa `24 mahasiswi diperiksa`. Tidak mempengaruhi build, tetapi seed demo perlu diseragamkan.
16. **Linimasa dan varian A/C**: tidak tampil; tidak jelas apakah pemilik ingin ketiganya atau hanya B. PRD ini mengasumsikan hanya B.
17. **Offline**: apakah Beranda harus tetap tampil (antrean, stok) saat server tidak terjangkau (JTBD P7); prototipe tidak menyebut.
18. **Pelestarian kata cari** saat pindah halaman dan kembali: tidak disebut.
19. **Susunan Keuangan di kolom `380px | 1fr`** mungkin tidak disengaja (markup varian A di kelas `vB`). Ditulis apa adanya karena itulah yang tampil. Konfirmasi ke pemilik.
