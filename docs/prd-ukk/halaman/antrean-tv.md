# Layar Antrean (Layar TV antrean)

- Berkas sumber: `mockup/halaman/antrean-tv.html` (117 baris), data antrean bersama di `mockup/aset/sedia.js`. Judul tab di prototipe: "Layar Antrean · SEDIA". Label menu: "Layar TV antrean" (`index.html:148`).
- Peran yang boleh membuka dari menu: `laila` (Perawat) saja (`index.html:148`). Layar ini dipasang di TV ruang tunggu dan hanya dilihat, tidak dioperasikan. Lihat bagian 13 untuk akses perangkat TV.
- Grup menu: "Layar depan · buka di tab sendiri juga bisa" (`index.html:150`), dengan ikon "↗" "Buka di tab baru" (`index.html:160`).
- Rute Next.js usulan: `/antrean-tv`. Harus bisa tampil layar penuh tanpa kerangka dan tanpa menu.

## 1. Tujuan dan JTBD

- Menampilkan nomor yang dipanggil, lima nomor berikutnya, jumlah dan perkiraan tunggu, serta informasi bergilir, di TV ruang tunggu. Hanya nomor yang tampil, tidak ada nama dan keluhan (`antrean-tv.html:83` "Layar ini hanya menampilkan nomor"; `konsep-solusi.md` §8: "Layar depan hanya menampilkan nomor (PR-4)").
- JTBD: P9 "memanggil mahasiswi sesuai urutan, supaya adil dan tidak berebut" (`analisis-ux.md`). Tidak ada kode JTBD khusus layar TV. Catatan: `analisis-ux.md` A1/A2 awalnya membuang layar TV untuk skala UKK, lalu prototipe menghidupkannya lagi (`audit-prototipe-vs-kode.md` bagian 2).
- Pasangan kios (`kios.md`): kios membuat nomor, Pemeriksaan memanggil, layar TV menampilkan dan mengumumkan.

## 2. Tata letak — laptop dan HP

- Kanvas tetap 1920 × 1080 px (`antrean-tv.html:12`), diskalakan ke seluruh layar: `skala = min(lebar jendela / 1920, tinggi jendela / 1080)` (`antrean-tv.html:112`), titik asal pojok kiri atas. Isi menempel di kiri atas. Sisa ruang berwarna biru gelap `#0B1F3F` (latar `body`, `overflow:hidden`, tinggi 100%). Diskalakan ulang saat jendela diubah ukurannya.
- Tidak ada tata letak HP. Halaman dirancang untuk TV 16:9. Layar lain (laptop, HP) hanya mengecilkan kanvas yang sama.
- Isi kanvas (padding 40px 48px, tiga baris: atas, isi, bawah; jarak 32px):
  1. Baris atas: nama unit di kiri, jam di kanan.
  2. Isi: dua kolom `1.35fr 1fr`. Kiri: panel besar nomor dipanggil. Kanan: dua kartu bertumpuk ("Berikutnya" dan angka tunggu).
  3. Baris bawah: bilah informasi bergilir selebar penuh.
- Varian B (`vB`: panel nomor di atas, lima nomor berikutnya mendatar, bilah bawah dengan angka di sisi kanan, `antrean-tv.html:18,26,31,33,35,40`, dan `tampil` baris 87) ada di sumber tetapi `varian()` selalu "A" (baris 75). Jangan dibangun.
- Papan "Demo:" kecil di pojok kanan bawah bukan bagian layar TV (bagian 10).

## 3. Isi per bagian/tab/tahap

Warna dasar: latar kanvas `#EDF4FF`, teks `#14233A`, abu `#516178`, biru `#1F6FEB` dan `#1553B8`, merah `#B3261E`. Huruf Manrope 400, 600, 700, 800.

### 3.1 Baris atas (`antrean-tv.html:85`)

- Kiri: "UKK Asrama Putri" (34px tebal) dan di bawahnya "STDI Imam Syafi'i Jember" (22px, abu). Teks tetap di prototipe (bagian 13).
- Kanan, rata kanan, tiga baris:
  1. Jam `HH.MM` (64px tebal, angka sama lebar). Format `toLocaleTimeString('id-ID', jam 2 angka, menit 2 angka)` dengan ":" diganti ".", contoh "09.14".
  2. Tanggal (24px abu): `toLocaleDateString('id-ID', hari panjang, tanggal, bulan panjang, tahun)`, contoh "Senin, 9 November 2026".
  3. Tanggal Hijriah: `toLocaleDateString('id-ID-u-ca-islamic-umalqura', tanggal, bulan panjang, tahun)`, akhiran " H" dari peramban dibuang lalu ditambah " H" (`antrean-tv.html:95`).
- Jam, tanggal, dan Hijriah diperbarui tiap 10 detik (`setInterval(detik,10000)`) dan saat layar digambar ulang (bagian 13).

### 3.2 Panel nomor dipanggil (`.kini`, `antrean-tv.html:80`)

Panel gradien biru (`#1F6FEB → #2D8CF0 → #2FA8F5`), sudut 36px, isi di tengah. Dua kemungkinan:
- Ada nomor dipanggil: label "Nomor dipanggil" (40px), nomor (300px, tebal, mis. "A-08"), dan kapsul transparan "silakan ke Ruang Periksa" (52px).
- Tidak ada: label "Belum ada panggilan", nomor "—", tanpa kapsul.
- Bila nomor dipanggil berseri D (darurat): panel merah (`#B3261E → #D9443A`) tetap dengan teks sama.
- Saat nomor baru dipanggil atau dipanggil ulang (dan bukan penggambaran awal): panel berkedip (`kedip`: terang 125% dan membesar 1,5% di tengah animasi) 1 detik, 3 kali.

### 3.3 Kartu "Berikutnya" (kolom kanan atas, `antrean-tv.html:81,86`)

- Judul "Berikutnya" (30px abu).
- Maksimal lima nomor pertama daftar tunggu, satu per baris, urut. Tiap baris: nomor (52px tebal, kapsul biru muda `#E6F0FF`, teks `#1553B8`) dan di kanan keterangan kecil "darurat" bila seri D (baris merah muda `#FCE8E6`, teks merah).
- Baris pertama berlatar gradien biru dan teks putih (`#2FA8F5 → #1F6FEB`), kecuali D yang tetap merah.
- Daftar kosong: satu baris "Tidak ada" (36px).

### 3.4 Kartu angka (kolom kanan bawah, `antrean-tv.html:82`)

Dua angka berdampingan (72px tebal) dengan keterangan 26px abu:
1. `${n}` — "masih menunggu" (`n` = jumlah daftar tunggu, tidak termasuk yang sedang dipanggil).
2. `±${n × 6}` — "menit tunggu".

### 3.5 Bilah informasi (`antrean-tv.html:83`)

Satu baris putih (sudut 28px, tinggi minimal 96px, huruf 34px tebal): kapsul biru muda tag (22px) + teks informasi, dan di ujung kanan teks abu 20px "Layar ini hanya menampilkan nomor". Teks bergilir tiap 8 detik dengan memudar (0,4 detik hilang, ganti, tampil lagi). Urutan enam informasi (`INFO`, baris 72), berputar tanpa henti:

| # | Tag | Teks |
|---|---|---|
| 1 | Jam buka | Senin–Kamis 07.30–15.00 · Jumat 07.30–11.00 |
| 2 | Darurat | Di luar jam buka: hubungi musyrifah asrama |
| 3 | Kesehatan | Minum air putih minimal 8 gelas sehari |
| 4 | Kesehatan | Demam lebih dari 3 hari? Segera periksa |
| 5 | Antrean | Dipanggil 2 kali tidak datang → dilewati |
| 6 | Surat | Surat keterangan sakit bisa dicek keasliannya lewat QR |

Teks tetap di prototipe. Jam buka dan aturan "dilewati" harus sama dengan sumber aslinya (bagian 13).

### 3.6 Angka dan sumbernya

Semua angka dari antrean bersama (lihat `kios.md` bagian 7): `dipanggil`, `antri`, `kaliPanggil`. Jam dari jam perangkat TV.

## 4. Tombol dan aksi

Layar TV tidak punya tombol untuk penonton. Semua perubahan datang dari halaman lain (kios, Pemeriksaan).

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| (tidak ada tombol) | Layar TV | — | — | Layar hanya membaca antrean dan menggambar ulang saat antrean berubah. |
| (otomatis) Gambar ulang saat antrean berubah | Seluruh layar | sistem | event perubahan antrean | Menggambar ulang isi; panel berkedip dan nomor diumumkan bila ada nomor baru atau panggilan ulang (aturan 8.2). |
| (otomatis) Informasi bergilir | Bilah bawah | sistem | tiap 8 detik | Informasi berikutnya memudar masuk. |
| (otomatis) Jam | Baris atas | sistem | tiap 10 detik | Jam, tanggal, tanggal Hijriah diperbarui. |
| (otomatis) Skala | Kanvas | sistem | saat ukuran jendela berubah | Menghitung ulang skala (2). |

Aksi di papan demo (bukan layar TV; bagian 10): "Panggil berikutnya", "Panggil ulang", "Suara: mati/nyala", "Reset".

Catatan aktivitas: tidak ada. Toast: tidak ada. Dialog: tidak ada (kecuali `confirm()` demo "Kembalikan antrean contoh?").

## 5. Dialog, laci, lembar, modal

Tidak ada. Satu-satunya `confirm()` ("Kembalikan antrean contoh?") ada di tombol demo "Reset".

## 6. Keadaan

- Tidak ada nomor dipanggil: "Belum ada panggilan" dan "—" (3.2).
- Daftar tunggu kosong: "Tidak ada" di kartu Berikutnya; angka "0" dan "±0" (3.3, 3.4).
- Darurat: panel dan baris berlatar merah; keterangan "darurat" di kartu Berikutnya.
- Per peran: tidak ada perbedaan. Layar publik, tampil sama untuk siapa pun.
- Privasi: hanya nomor, jam, tanggal, dan teks umum. Tidak ada nama, NIM, kamar, keperluan, atau keluhan. Teks pengingat di bilah: "Layar ini hanya menampilkan nomor". Pengaturan menyebut "Nama lengkap dan keluhan tidak pernah tampil di TV." (`pengaturan.html:229`), dan pilihan "Yang tampil saat dipanggil" (Nomor saja / Nomor + inisial) belum dihubungkan (bagian 13).
- Penanda otomatis nama dimatikan (`<body data-tautan="mati">`, `antrean-tv.html:51`).
- Offline: tidak ada penanganan di prototipe. Bila sambungan putus, layar tetap menampilkan keadaan terakhir (bagian 13 untuk tanda sambungan).
- Suara: bawaan mati (`suaraAktif = false`). Nyala lewat tombol demo "Suara: mati".

## 7. Data

Label khusus UKK: "UKK Asrama Putri", "STDI Imam Syafi'i Jember", "Ruang Periksa" adalah label per fasilitas (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9): nama unit, nama lembaga, dan nama ruang harus berasal dari pengaturan fasilitas, bukan kode.

Data dibaca saja dari antrean bersama (tidak ada yang ditulis oleh layar TV selain di papan demo):

| Kolom | Tipe | Contoh | Dipakai untuk |
|---|---|---|---|
| `dipanggil` | `[nomor, nim, keperluan, jam]` atau kosong | `['A-06','P-014','Berobat','08.47']` | panel nomor dipanggil (hanya nomor dipakai) |
| `kaliPanggil` | angka | 1 | membedakan "panggil baru" dan "panggil ulang" |
| `antri` | daftar `[nomor, nim, keperluan, jam]` | 7 baris contoh A-07 … A-13 | kartu Berikutnya (5 teratas, hanya nomor), angka tunggu |
| `selesai` | angka | 3 | tidak tampil di layar TV |
| `no` | `{A, D, W}` | `{A:14, D:1, W:1}` | tidak tampil |

- Kunci bersama prototipe: `localStorage` `sedia-antrean-demo` (`antrean-tv.html:63`), dibaca lewat `SEDIA.antrean`, event `storage` (baris 114) memicu penggambaran ulang. Sama dengan kios dan Pemeriksaan.
- Definisi lengkap antrean dan cara berbagi status (prototipe dan versi asli) ada di `kios.md` bagian 7; ringkas di sini:
  - Prototipe: satu kunci `localStorage`, satu peramban.
  - Asli: server menyimpan antrean per hari; layar TV menerima perubahan langsung (SSE atau WebSocket), tarik berkala bila putus, dan menampilkan keadaan terakhir; "Panggil" dan "Panggil ulang" di Pemeriksaan menulis lewat server.
- Kolom yang dibutuhkan layar TV dari server: nomor yang dipanggil, jumlah panggilan, daftar nomor tunggu (nomor dan seri saja, tanpa NIM), pengaturan tampilan (nama unit, nama ruang, informasi bergilir).

## 8. Rumus dan aturan

### 8.1 Konstanta (`antrean-tv.html:63-73`)

- `MENIT_PER_ORANG = 6` menit per orang. `[ASUMSI]` "rata-rata 6 menit per orang; nanti dihitung dari waktu periksa nyata" (komentar baris 68). Sama dengan kios; satu sumber.
- `RUANG = 'Ruang Periksa'`.
- Lebar dan tinggi kanvas: 1920 dan 1080 px.
- Interval informasi bergilir: 8.000 ms; pemudaran 400 ms. Interval jam: 10.000 ms.
- Jumlah nomor "Berikutnya": 5.

### 8.2 Kapan berkedip dan mengumumkan (`antrean-tv.html:77-90`)

- Tiap penggambaran dihitung `baru = ada dipanggil dan (nomor + "|" + kaliPanggil) berbeda dari yang terakhir ditampilkan`.
- Bila `baru` dan penggambaran bukan "diam": panel berkedip dan `umumkan(nomor)` dipanggil.
- Penggambaran "diam": muat awal halaman dan tombol Reset demo. Tidak berkedip dan tidak mengumumkan.
- Panggil ulang menaikkan `kaliPanggil`, sehingga kunci berubah dan layar berkedip dan mengumumkan lagi. Nomor yang sama dengan `kaliPanggil` sama tidak berkedip lagi.
- Setelah menggambar, "yang terakhir ditampilkan" diperbarui (kosong bila tak ada yang dipanggil).

### 8.3 Pengumuman suara (`antrean-tv.html:100-106`)

Hanya bila `suaraAktif` dan peramban punya `speechSynthesis`:
1. Dentang dua nada: 660 Hz mulai 0 detik, 880 Hz mulai 0,3 detik; tiap nada 0,6 detik, volume mulai 0,2 turun eksponensial ke 0,001.
2. Hentikan ucapan yang sedang jalan.
3. 700 ms kemudian ucapkan: `Nomor antrean ${huruf seri}, ${angka tanpa nol di depan}. Silakan ke ${RUANG huruf kecil}.` Contoh "A-08" dibaca "Nomor antrean A, 8. Silakan ke ruang periksa." Bukan "A min nol delapan" (komentar baris 100).
4. Bahasa `id-ID`, laju 0,9, suara pertama dengan bahasa berawalan "id" bila ada.
- Kegagalan membuat konteks audio ditelan diam-diam (`try/catch`).
- Pengumuman darurat memakai teks yang sama (tidak ada teks khusus).

### 8.4 Urutan dan angka

- Daftar Berikutnya: urutan `antri` apa adanya (urutan kedatangan; kios menyisipkan D di depan). Layar TV tidak mengurutkan.
- `n` = panjang `antri`. Menit = `n × 6`.
- Warna: seri D merah, selain itu biru. Baris pertama di Berikutnya digaris biru gradien.

### 8.5 Jam

`detik()` mengisi jam, tanggal, Hijriah dari jam perangkat TV (`antrean-tv.html:92-95`). Bahasa `id-ID`; kalender Hijriah `islamic-umalqura`.

## 9. Teks dan saran SEDIA ✦

- Tidak ada teks AI dan tidak ada tanda ✦ di layar TV.
- "±N menit tunggu" adalah rumus `n × 6` (bukan model). Dasar `[ASUMSI]` 6 menit; versi asli dari waktu periksa nyata. Belum ada model; bagian 13.
- Informasi bergilir adalah teks tetap (bukan AI).

## 10. Hanya demo — jangan dibangun

- Papan "Demo:" (`antrean-tv.html:53-59`): "Panggil berikutnya", "Panggil ulang", "Suara: mati" (berganti "Suara: nyala"), "Reset" (konfirmasi "Kembalikan antrean contoh?"). Dibangun hanya sebagai pengaturan nyata di bagian "Disimulasikan" (suara), bukan tombol di layar.
- Antrean contoh (`ANTREAN_AWAL`): A-06 dipanggil, A-07 sampai A-13 menunggu, selesai 3.
- Varian B (`vB`).
- Komentar `ponytail:` baris 60: memuat `sedia.js` terbaru lewat `document.write(... Date.now())`. Alat demo.

### Disimulasikan — harus dibangun asli

| Di prototipe | Versi asli |
|---|---|
| Antrean di `localStorage` dan event `storage` | Server dan realtime; layar TV tetap berfungsi bila satu peramban terpisah dari Pemeriksaan (bagian 7). |
| "Panggil" dan "Panggil ulang" disimulasikan di papan demo | Tombol "Panggil" dan "Panggil ulang" di Pemeriksaan menulis ke server (aturan `kios.md` 8.4). |
| `MENIT_PER_ORANG = 6` tetap | Dihitung dari waktu periksa nyata (komentar baris 68). |
| Suara dinyalakan lewat tombol demo | Pengaturan nyata untuk menyalakan suara; peramban memerlukan satu sentuhan pengguna sebelum audio boleh diputar (bagian 13). |
| Judul, nama lembaga, `RUANG`, dan informasi bergilir tetap | Dibaca dari pengaturan fasilitas (bagian 13). |
| Jam dari perangkat TV | Jam perangkat (boleh sama). |

## 11. Kasus tepi yang ditangani

- Tidak ada yang dipanggil: "Belum ada panggilan", "—", tanpa kapsul.
- Daftar tunggu kosong: "Tidak ada", angka 0.
- Nomor D: panel dan baris merah, keterangan "darurat".
- Panggil ulang: berkedip dan diumumkan lagi.
- Penggambaran awal dan Reset: diam (tanpa kedip dan tanpa suara).
- Peramban tanpa `speechSynthesis` atau tanpa audio: pengumuman dilewati tanpa galat.
- Ukuran jendela berubah: kanvas diskalakan ulang. Rasio bukan 16:9: sisa ruang tetap biru gelap, isi menempel di kiri atas.
- Hijriah: akhiran "H" bawaan peramban dibuang dan diganti " H".
- Suara id-ID dipilih bila tersedia; jika tidak, suara bawaan.
- Penggambaran ulang total tiap perubahan antrean; informasi bergilir mempertahankan urutannya.

## 12. Kriteria terima

- [ ] Layar tampil 1920 × 1080 terskala ke ukuran layar apa pun, tata letak sama.
- [ ] Baris atas menampilkan "UKK Asrama Putri", "STDI Imam Syafi'i Jember", jam `HH.MM`, tanggal Indonesia, tanggal Hijriah dengan " H".
- [ ] Panel menampilkan "Nomor dipanggil", nomor, dan "silakan ke Ruang Periksa"; tanpa panggilan: "Belum ada panggilan" dan "—".
- [ ] Nomor D menampilkan panel merah.
- [ ] "Berikutnya" menampilkan paling banyak 5 nomor; D berlabel "darurat"; kosong tampil "Tidak ada".
- [ ] "masih menunggu" dan "menit tunggu" (`±n × 6`) benar.
- [ ] Bilah informasi berputar enam teks tiap 8 detik dengan memudar.
- [ ] Panel berkedip 3 kali saat nomor baru dipanggil dan saat panggil ulang; tidak berkedip pada muat awal.
- [ ] Dengan suara menyala: dentang dua nada lalu "Nomor antrean A, 8. Silakan ke ruang periksa."; "A-08" tidak dibaca "min nol delapan".
- [ ] Nomor baru dari kios dan perubahan "Panggil" di Pemeriksaan muncul di layar TV tanpa muat ulang halaman.
- [ ] Layar tidak pernah menampilkan nama, NIM, kamar, keperluan, atau keluhan.
- [ ] Menutup dan membuka sambungan jaringan tidak merusak tampilan; keadaan terakhir tetap tampil.

## 13. Belum jelas

1. Pengaturan › "Antrean & TV" (`pengaturan.html:154,223-229`) punya "Judul di TV", "Yang tampil saat dipanggil" (Nomor saja / Nomor + inisial), "Teks berjalan", dan "Cara antre". Keterangan: "Berlaku di kios dan layar TV." Layar TV tidak membacanya: judul "UKK Asrama Putri" tetap, tampilan selalu "nomor saja", tidak ada teks berjalan (yang ada: enam informasi bergilir yang tetap). Apakah judul TV, nomor + inisial, dan "Teks berjalan" harus dihubungkan? Dan apakah enam informasi bergilir sama dengan "Teks berjalan"?
2. Informasi bergilir: "Jam buka Senin–Kamis 07.30–15.00 · Jumat 07.30–11.00" dan "dilewati setelah dipanggil 2 kali" tertulis tetap. Dari mana jam buka diambil (Pengaturan › Kalender tidak terlihat memuatnya; tidak ditemukan "jam buka" di `pengaturan.html`)?
3. Suara: peramban menolak audio sebelum ada sentuhan pengguna. Prototipe memakai tombol demo. Di TV nyata perlu cara menyalakan suara satu kali (tombol atau pengaturan); bentuknya belum ada di sumber.
4. Sinyal sambungan di layar TV (online, offline, data terakhir diperbarui jam berapa) tidak ada di prototipe. Perlukah?
5. Akses perangkat TV: prototipe terbuka tanpa masuk. Bagaimana TV dipercaya (token perangkat, jaringan lokal)? Satu server LAN per lembaga (`audit-prototipe-vs-kode.md` §9 butir 9).
6. Jam, tanggal, dan Hijriah baru diperbarui tiap 10 detik; jam bisa terlambat sampai 10 detik. Apakah harus per detik atau per menit?
7. Skala menempelkan kanvas di kiri atas, bukan di tengah. Pada layar bukan 16:9 sisa ruang tidak seimbang. Apakah harus dipusatkan?
8. Pengumuman darurat memakai teks sama dengan nomor biasa. Apakah perlu kalimat khusus?
9. "Dipanggil 2 kali tidak datang → dilewati" hanya teks; logika dilewati ada di Pemeriksaan dan tidak terlihat di tiga halaman ini. Bagaimana status nomor yang dilewati tampil di layar TV (hilang dari daftar, atau tetap)?
10. Nomor seri W ("Diwakilkan") tampil di TV seperti A tanpa tanda khusus. Apakah benar demikian?
11. Konsep awal memuat "nama dibacakan suara peramban" (`analisis-ux.md:286`). Prototipe dan keputusan privasi: hanya nomor. Dibangun hanya nomor.
