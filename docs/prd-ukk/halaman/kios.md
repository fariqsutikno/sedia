# Ambil Nomor (Kios ambil nomor)

- Berkas sumber: `mockup/halaman/kios.html` (144 baris), data dan antrean bersama di `mockup/aset/sedia.js`. Judul tab di prototipe: "Ambil Nomor · SEDIA". Label menu: "Kios ambil nomor" (`index.html:149`).
- Peran yang boleh membuka dari menu: `laila` (Perawat) saja (`index.html:149`). Layar ini dipakai mahasiswi di depan UKK, bukan perawat. Lihat bagian 13 untuk akses perangkat kios.
- Grup menu: "Layar depan · buka di tab sendiri juga bisa" (`index.html:150`). Di menu ada ikon "↗" (judul "Buka di tab baru") yang membuka `halaman/kios.html` di tab sendiri (`index.html:160`).
- Rute Next.js usulan: `/kios`. Harus bisa tampil tanpa kerangka (tanpa menu), layar penuh. Dari kerangka tetap bisa dibuka sebagai menu.

## 1. Tujuan dan JTBD

- Mahasiswi (atau pegawai) mengambil nomor antrean sendiri tanpa penjaga meja depan, dengan memindai KTM atau mengetik NIM. Tidak mengetik keluhan (rahasia; hanya "keperluan"). Sumber: `konsep-solusi.md` §3 (Antrean, pilihan "Ambil nomor di depan"), masalah C-1, C-2, C-3, PR-4.
- JTBD: P9 "memanggil mahasiswi sesuai urutan, adil dan tidak berebut" (nomor tidak hilang tanpa alasan) dan P1 (pelayanan cepat lewat pindai KTM). Tidak ada kode JTBD khusus kios di `analisis-ux.md`.
- Tiga pintu masuk di satu layar: pindai KTM, ketik NIM, ambilkan untuk teman.
- Darurat: satu tombol, nomor "D" yang mendahului antrean biasa.

## 2. Tata letak — laptop dan HP

- Kanvas satu kolom, `max-width:1100px`, tengah, padding 20px, jarak 20px (`kios.html:12`). Dua kartu bertumpuk: kepala biru (hero) lalu kartu putih `layar` (radius 28px, padding 32px, isi di tengah, jarak 24px).
- Huruf dasar 18px/26px (`kios.html:10`). Tombol tinggi minimal 64px, tombol "besar" 96px, lebar `min(100%, 520px)` (`kios.html:18-21`). Sasaran sentuh besar karena layar tablet atau kios.
- Kepala biru (`.hero`): kiri nama unit, kanan jam dan jumlah menunggu. Gradien `#1F6FEB → #2D8CF0 → #2FA8F5`.
- Layar `awal`: judul, kotak pindai (putus-putus, rasio 1,6, lebar `min(100%,360px)`), tombol besar, tombol teks, keterangan.
- Layar `cari`: kolom NIM besar (40px, jarak huruf 6px, lebar `min(100%,420px)`, tinggi 80px, hanya-baca), papan angka 3 kolom × 96px, tinggi tombol 80px; tombol "MB · Idad Lughawiy" selebar tiga kolom, tinggi 56px.
- Layar `keperluan`: grid dua kolom lebar `min(100%,760px)`, tombol tinggi minimal 140px, huruf 28px, isi ditumpuk (nama di atas, keterangan kecil di bawah).
- Layar `nomor` dan `darurat`: kartu nomor (`.karcis`) dengan angka 150px/150px biru tua, keterangan dua kolom di bawahnya.
- ≤ 820px (`kios.html:50`): padding kartu 24px 16px, judul 30px/38px, angka nomor 120px/120px. Selain itu tidak ada perubahan: grid keperluan tetap dua kolom (bagian 13 bila perlu satu kolom di HP).
- Varian B (`vB`: tombol keperluan satu kolom memanjang, `kios.html:32`) ada di CSS tetapi `varian()` selalu "A" (baris 78). Jangan dibangun.
- Papan demo kecil di pojok kanan bawah (`.demo`) adalah alat demo; bagian 10.

## 3. Isi per bagian/tab/tahap

Tujuh layar (`L.layar`): `awal` → `pindai` → `cari` → `konfirmasi` → `keperluan` → `nomor` | `darurat`. Kepala biru selalu tampil di semua layar: `<b>UKK Asrama Putri</b>` dan `${jam} · ${n} menunggu` (jam dari `toLocaleTimeString('id-ID', jam 2 angka:menit 2 angka)` dengan ":" diganti "."; contoh "09.14"; `n` = jumlah orang masih mengantre, tidak termasuk yang sedang dipanggil) (`kios.html:129`). Nama unit tetap di prototipe (bagian 10 dan 13).

### 3.1 Layar `awal` (`kios.html:104-107`)

Urutan:
1. Judul "Ambil nomor antrean".
2. Kotak putus-putus berisi teks "Arahkan KTM ke kamera".
3. Tombol besar utama "Pindai KTM".
4. Tombol teks "KTM tertinggal? Ketik NIM".
5. Keterangan abu: `${n} orang menunggu · ±${n × 6} menit`.

### 3.2 Layar `pindai` (`kios.html:108`)

Judul "Memindai…", kotak pindai dengan garis biru menyapu atas ke bawah tiap 1 detik dan tulisan "KTM". Tidak ada tombol. Prototipe: setelah 1,2 detik langsung mencari orang (bagian 10).

### 3.3 Layar `cari` (`kios.html:109-113`)

Urutan:
1. Judul "Ketik NIM", atau "NIM teman" bila mengambilkan untuk teman.
2. Kolom NIM (hanya-baca, placeholder "2023.03.2532", aria-label "NIM"), menampilkan angka yang diketik dalam format `2023.03.2532`.
3. Bila galat: pita merah "NIM tidak ditemukan".
4. Papan: baris 1 "1 2 3", baris 2 "4 5 6", baris 3 "7 8 9", baris 4 "⌫" (aria-label "Hapus"), "0", "OK" (biru). Di bawahnya satu tombol lebar penuh "MB · Idad Lughawiy" (aria-label "Kode prodi MB, Idad Lughawiy").
5. Tombol teks "Batal".

### 3.4 Layar `konfirmasi` (`kios.html:114-115`)

Urutan: teks abu "Benar ini Anda?", nama (44px tebal), teks abu `Kamar ${kamar}`, dua tombol "Bukan saya" dan "Ya, benar" (utama). Untuk pegawai kamar bernilai "—" sehingga tampil "Kamar —" (bagian 13).

### 3.5 Layar `keperluan` (`kios.html:116-117`)

Judul "Keperluan". Empat tombol besar, urutan persis, tiap tombol berisi judul dan keterangan kecil:

| Tombol | Keterangan kecil | Seri nomor | Gaya |
|---|---|---|---|
| Berobat | Sakit, ingin diperiksa | A | biasa |
| Kontrol | Diminta kembali perawat | A | biasa |
| Surat keterangan | Butuh surat dari UKK | A | biasa |
| Darurat | Sesak, pingsan, nyeri hebat | D | merah (`#FCE8E6`, tulisan `#B3261E`) |

Di bawahnya tombol teks "Mengambilkan obat untuk teman".

### 3.6 Layar `nomor` (`kios.html:118-123`)

Urutan:
1. Bila orang itu sudah punya nomor hari ini: pita kuning "Anda sudah punya nomor hari ini". Bila baru: judul "Nomor Anda", atau `Nomor untuk ${nama depan}` bila keperluan = "Diwakilkan" (nama depan = kata pertama nama teman).
2. Kartu nomor besar: `${nomor}` (contoh "A-08").
3. Dua keterangan (28px tebal di atas, kecil di bawah). Bila nomor itu sedang dipanggil: satu blok **"Sedang dipanggil"** dengan teks "silakan masuk". Bila belum: "ke-${u}" dengan "urutan", dan "±${u × 6} mnt" dengan "perkiraan". `u` = urutan nomor di daftar tunggu mulai 1 (nomor yang akan dipanggil berikutnya = ke-1).
4. Teks abu "Lihat layar TV. Nomor dipanggil dengan suara."
5. Tombol "Selesai".
6. Teks kecil "Kembali otomatis dalam ${n} detik" (mulai 10).

### 3.7 Layar `darurat` (`kios.html:124-127`)

Kartu berlatar merah muda. Urutan:
1. Judul merah "Perawat sudah dipanggil".
2. Kartu nomor merah `${nomor}` (contoh "D-02").
3. Teks 22px tebal: "Ketuk pintu Ruang Periksa sekarang." baris baru "Tidak bisa berjalan? Minta teman memanggil."
4. Teks kecil "Kembali otomatis dalam ${n} detik".

Tidak ada tombol di layar ini.

### 3.8 Angka yang tampil dan asalnya

- `n` (menunggu) = panjang daftar `antri` (nomor yang belum dipanggil). Sumber: antrean bersama (bagian 7).
- Perkiraan menit = `n × MENIT_PER_ORANG` (kini 6). Perkiraan pribadi = `u × 6`.
- Jam: jam perangkat.

## 4. Tombol dan aksi

Semua oleh pengguna kios (mahasiswi atau pegawai), bukan peran perawat. Kolom Peran: "Pengguna kios".

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| Pindai KTM | `awal` | Pengguna kios | selalu | Layar `pindai` (1,2 detik), lalu mencari NIM. Prototipe: memilih satu mahasiswi acak yang belum antre. Asli: membaca KTM dengan kamera (bagian 10). |
| KTM tertinggal? Ketik NIM | `awal` | Pengguna kios | selalu | Layar `cari`, NIM kosong, bukan mode teman. |
| 1 … 9, 0 | `cari` | Pengguna kios | selalu | Menambah angka ke NIM, maksimal 10 karakter. Galat hilang. |
| ⌫ | `cari` | Pengguna kios | selalu | Menghapus satu karakter terakhir. |
| MB · Idad Lughawiy | `cari` | Pengguna kios | hanya saat NIM baru 4 karakter (jika tidak, tidak berbuat apa-apa) | Menambah "MB" sebagai kode prodi (karakter ke-5 dan ke-6). |
| OK | `cari` | Pengguna kios | selalu | Mencari orang dengan NIM terformat. Tidak ada pemeriksaan panjang: NIM tak lengkap atau tak dikenal → galat. |
| Batal | `cari` | Pengguna kios | selalu | Kembali ke `awal`. |
| Bukan saya | `konfirmasi` | Pengguna kios | selalu | Kembali ke `awal`. Tidak ada nomor dibuat. |
| Ya, benar | `konfirmasi` | Pengguna kios | selalu | Layar `keperluan`. |
| Berobat | `keperluan` | Pengguna kios | selalu | Membuat nomor seri A, keperluan "Berobat" (3.5). Layar `nomor`. |
| Kontrol | `keperluan` | Pengguna kios | selalu | Seri A, keperluan "Kontrol". Layar `nomor`. |
| Surat keterangan | `keperluan` | Pengguna kios | selalu | Seri A, keperluan "Surat keterangan". Layar `nomor`. |
| Darurat | `keperluan` | Pengguna kios | selalu | Seri D, keperluan "Darurat", disisipkan paling depan (aturan 8.3). Layar `darurat`. |
| Mengambilkan obat untuk teman | `keperluan` | Pengguna kios | selalu | Layar `cari` dalam mode teman (judul "NIM teman"). Orang yang mengambilkan dicatat sebagai `wakilDari` di layar saja. |
| Selesai | `nomor` | Pengguna kios | selalu | Kembali ke `awal`. |
| Angka 0-9 pada papan ketik | `cari` | Pengguna kios | layar `cari` | Sama dengan tombol angka. |
| Backspace pada papan ketik | `cari` | Pengguna kios | layar `cari` | Sama dengan ⌫. |
| Enter pada papan ketik | `cari` | Pengguna kios | layar `cari` | Sama dengan OK. |
| Pemindai USB (angka cepat lalu Enter) | semua layar kecuali `cari` | Pengguna kios | tepat 10 angka, jeda antar-angka ≤ 100 ms, Enter ≤ 100 ms setelah angka terakhir | Mencari orang dengan NIM terformat dari 10 angka, apa pun layar saat itu (kecuali `cari`). Lihat 8.2. |
| (otomatis) Kembali otomatis | `nomor`, `darurat` | sistem | 10 detik | Kembali ke `awal`. |

Catatan aktivitas: kios tidak menulis catatan aktivitas di prototipe. Tidak ada toast di kios. Tidak ada dialog.

Keterangan hasil pencarian (`temukan`, `kios.html:88-93`), dipicu "OK", Enter, atau pindai:
1. NIM tidak ada di data orang (mahasiswi dan pegawai): layar `cari` dengan NIM kosong dan pita "NIM tidak ditemukan". Mode teman tetap.
2. Mode teman (`wakilDari` terisi):
   - Teman sudah punya nomor hari ini (menunggu atau sedang dipanggil): layar `nomor` dengan pita kuning (nomor lama).
   - Belum punya: langsung membuat nomor seri W, keperluan "Diwakilkan", tanpa konfirmasi dan tanpa pilihan keperluan. Layar `nomor`.
3. Bukan mode teman:
   - Sudah punya nomor hari ini: layar `nomor` dengan pita kuning.
   - Belum: layar `konfirmasi`.

## 5. Dialog, laci, lembar, modal

- Tidak ada dialog, laci, atau lembar di kios.
- Satu-satunya `confirm()` ada di tombol demo "Reset" (bagian 10): "Kembalikan antrean contoh?"
- Galat hanya satu: pita merah "NIM tidak ditemukan" di layar `cari`. Muncul setelah pencarian gagal; hilang begitu angka diketik.
- Kolom NIM tidak menerima ketikan langsung (hanya-baca); isinya dikendalikan papan atau papan ketik fisik.

## 6. Keadaan

- Antrean kosong: layar `awal` menampilkan "0 orang menunggu · ±0 menit"; kepala "0 menunggu".
- Orang sudah punya nomor: pita kuning "Anda sudah punya nomor hari ini" (menggantikan judul "Nomor Anda"); nomor lama ditampilkan dan tidak ada nomor baru.
- Nomor sedang dipanggil: keterangan "Sedang dipanggil · silakan masuk".
- Per peran: kios tidak punya perbedaan per peran; tampil sama. Tampilan hanya nomor, nama (di layar konfirmasi) dan nama depan teman (di nomor teman). Tidak ada keluhan, diagnosis, atau alergi.
- Privasi: hanya "keperluan" yang dipilih; keluhan tidak diminta. Nama lengkap muncul di layar `konfirmasi` supaya pemilik bisa membenarkan. Nama depan teman muncul di layar nomor teman.
- Offline: kios tidak punya penanganan offline di prototipe (bagian 13). Sinyal "Online/Offline" ada di kerangka, bukan di kios.
- Penanda otomatis nama (`sedia.js:279`): dimatikan di kios dan TV (`<body data-tautan="mati">`, `kios.html:52`). Nama tidak boleh menjadi tautan profil di layar publik.
- Status orang: prototipe tidak menyaring status. Aturan di `mahasiswi.md` (`AKIBAT`) menyatakan alumni dan nonaktif tidak muncul di kios; lihat bagian 13.

## 7. Data

Label khusus UKK: "KTM", "NIM", "Kamar" dan nama unit "UKK Asrama Putri" adalah label per fasilitas (dasar: keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9). Kolom identitas dibuat umum: nomor identitas + jenis. Nama unit dan judul kios diambil dari pengaturan fasilitas.

Data orang yang dibaca: `nim`, `nama`, `kamar`, `status` (lihat `mahasiswi.md` bagian 7). Dicari dengan kecocokan NIM persis (sesudah diformat).

### Antrean bersama (satu catatan, dipakai kios, layar TV, dan Pemeriksaan)

Nilai awal contoh (`sedia.js:164-165`):

| Kolom | Tipe | Contoh | Arti |
|---|---|---|---|
| `antri` | daftar baris `[nomor, nim, keperluan, jam]` | `['A-07','2022.03.1811','Berobat','08.52']` | menunggu, urutan = urutan dipanggil |
| `dipanggil` | satu baris atau kosong | `['A-06','P-014','Berobat','08.47']` | yang sedang di ruang periksa |
| `kaliPanggil` | angka | 1 | berapa kali nomor `dipanggil` diumumkan |
| `selesai` | angka | 3 | jumlah yang sudah selesai |
| `no` | `{A, D, W}` angka | `{A:14, D:1, W:1}` | nomor berikutnya per seri |

- Nomor = `${seri}-${urut 2 angka}`, contoh `A-08`, `D-01`, `W-01`. Seri: A = biasa, D = darurat, W = diwakilkan. Urut naik per seri, tidak pernah mundur. Berapa angka bila ≥ 100 tidak terlihat (bagian 13).
- `jam` = jam pengambilan, "HH.MM".
- Kunci bersama di prototipe: `localStorage` kunci `sedia-antrean-demo` (konstanta `KUNCI`), ditulis lewat `SEDIA.simpanAntrean`, dibaca lewat `SEDIA.antrean`, disinkronkan lewat event `storage` (`kios.html:141`). Bila antrean tersimpan memuat NIM tak dikenal, seluruhnya dibuang dan diganti contoh awal (`sedia.js:167`).
- Antrean tidak punya tanggal. Asli: antrean per hari (bagian 13).
- Penulis: kios menambah baris (`ambil`). Pemeriksaan "Panggil" memajukan antrean dan "Panggil ulang" menambah `kaliPanggil` (prototipe menirunya di papan demo kios dan TV; bagian 8.4).
- Pembaca: kios (jumlah, urutan, "Sedang dipanggil"), layar TV (semua), Pemeriksaan.

Cara kios dan layar TV berbagi status dengan Pemeriksaan:
- Prototipe: tiga halaman membaca dan menulis satu kunci `localStorage`. Setiap penulisan memicu event `storage` di tab lain, dan halaman menggambar ulang dirinya. Hanya berfungsi di satu peramban dan satu perangkat.
- Versi asli (harus dibangun): server menyimpan antrean per hari. Kios menulis lewat server. Pemeriksaan "Panggil" menulis lewat server. Kios dan TV menerima perubahan secara langsung (realtime: SSE atau WebSocket; bila sambungan putus, kembali menarik berkala dan menampilkan status terakhir). Setiap tindakan ("ambil nomor", "panggil", "panggil ulang", "selesai") harus atomik di server supaya dua kios atau kios dan Pemeriksaan tidak saling menimpa. Prototipe membaca seluruh antrean, mengubah di memori, lalu menulis seluruhnya (`kios.html:95-97`): dua penulis bersamaan bisa saling menghapus.

## 8. Rumus dan aturan

### 8.1 Konstanta (`kios.html:68-74`)

- `MENIT_PER_ORANG = 6` menit per orang, `[ASUMSI]` sama dengan layar TV (komentar baris 72). Layar TV: "nanti dihitung dari waktu periksa nyata" (`antrean-tv.html:68`). Satu sumber konstanta untuk kios dan TV.
- `KEMBALI_DETIK = 10` detik (kembali otomatis).
- `KEPERLUAN` = empat pilihan di 3.5. Urutan dan teks tetap.
- Jeda layar `pindai` = 1.200 ms (prototipe). Ambang pemindai USB: jeda antar-angka ≤ 100 ms; panjang 10 (8.2).

### 8.2 Mencari orang dari NIM

- Diketik: angka maksimal 10 karakter (`.slice(0,10)`), tampil via `formatNim` (empat angka tahun, titik, dua karakter prodi, titik, nomor urut).
- "MB" hanya diterima saat NIM baru 4 karakter (karakter ke-5 dan ke-6) (`kios.html:131`, komentar: "MB hanya sah sebagai kode prodi").
- Pemindai USB: kunci berupa satu angka (`/^\d$/`) dimasukkan ke penyangga bila jeda dari ketikan sebelumnya ≤ 100 ms (jika lebih, penyangga dikosongkan dulu). Pada Enter: bila penyangga tepat 10 angka, Enter datang ≤ 100 ms sesudah angka terakhir, dan layar bukan `cari`, maka dicari `formatNim(penyangga)`. Di layar `cari`, angka dan Enter diperlakukan seperti papan ketik.
- Pencarian memakai NIM persis (`m.nim === nim`) terhadap gabungan mahasiswi dan pegawai. Tidak ada pemeriksaan status.

### 8.3 Membuat nomor (`ambil`, `kios.html:95-97`)

- `nomor = seri + '-' + (no[seri]++ dengan 2 angka berawalan 0)`. Baris `[nomor, nim, keperluan, jam]`.
- Seri A (Berobat, Kontrol, Surat keterangan): ditaruh di akhir daftar.
- Seri W (Diwakilkan): ditaruh di akhir daftar.
- Seri D (Darurat): disisipkan sebelum nomor non-D pertama. Bila semua D atau kosong: di akhir. Jadi urutan D di antara D: yang lebih dulu datang tetap lebih dulu.
- Nomor tidak pernah mundur dan tidak pernah dipakai ulang.
- Keperluan Darurat tidak meminta konfirmasi lagi dan langsung membuat nomor. Layar `darurat` hanya menampilkan nomor dan instruksi; tidak ada pemberitahuan lain di prototipe (bagian 13).

### 8.4 Aturan antrean di halaman lain yang mempengaruhi kios

Dari papan demo `panggilBerikut` dan `panggilUlang` (`kios.html:140`, `antrean-tv.html:109-110`), sama dengan tombol Pemeriksaan:
- Panggil: bila ada `dipanggil`, `selesai` bertambah 1. `dipanggil` = baris pertama `antri` (dikeluarkan dari `antri`) atau kosong bila antrean habis. `kaliPanggil` = 1.
- Panggil ulang: hanya bila ada `dipanggil`; `kaliPanggil` bertambah 1.
- Aturan "dipanggil 2 kali tidak datang → dilewati" hanya tertulis di teks layar TV (`antrean-tv.html:72`). Logika dilewati ada di Pemeriksaan, bukan di dua halaman ini.

### 8.5 Orang yang sudah punya nomor

`nomorAda(antrean, nim)` mencari baris dengan NIM itu di `dipanggil` atau `antri` (`kios.html:81`). Bila ketemu: tidak membuat nomor baru, menampilkan nomor lama dengan pita kuning. Orang yang sudah selesai (sudah keluar dari `dipanggil`) tidak lagi dianggap punya nomor, jadi bisa mengambil nomor baru (bagian 13).

### 8.6 Urutan, perkiraan, ambang

- Urutan (`urutan`): indeks baris di `antri` + 1. Nilai 0 bila tidak ada di daftar tunggu.
- Perkiraan tunggu pribadi: `urutan × 6` menit. Perkiraan total: `n × 6` menit.
- Tidak ada ambang warna selain: nomor D merah, nomor biasa biru tua, pita kuning "sudah punya nomor".

## 9. Teks dan saran SEDIA ✦

- Tidak ada teks atau saran AI di kios. Tidak ada tanda ✦.
- "±N menit" adalah rumus (`n × 6`), bukan model. Dasar `[ASUMSI]` 6 menit per orang; versi asli menghitung dari waktu periksa nyata (`antrean-tv.html:68`). Belum ada model; bagian 13.

## 10. Hanya demo — jangan dibangun

- Papan "Demo:" (`kios.html:54-60`): tombol "KTM baru" (memindai `2025.38.3998`), "KTM sudah antre" (memindai `2022.03.1811`, yang ada di antrean contoh sebagai A-07), "Panggil berikutnya", "Reset" (konfirmasi "Kembalikan antrean contoh?"). Semua demo.
- Antrean contoh (`ANTREAN_AWAL`): tujuh orang menunggu A-07 sampai A-13, A-06 sedang dipanggil, `selesai` 3, penghitung `A:14, D:1, W:1`.
- Pembanding varian (`varian()` selalu "A"; tombol `data-v` tidak ada).
- Pemindaian acak `scanKamera` (`kios.html:100`): memilih mahasiswi dengan indeks `i % 53 === 7` yang belum antre (bila tidak ada, galat kode). Hanya demo.
- Komentar `ponytail:` baris 61: memuat `sedia.js` terbaru lewat `document.write(... Date.now())`. Alat demo, tidak dibangun.
- Jam "HH.MM" yang hanya berubah saat layar digambar ulang: lihat bagian 13.

### Disimulasikan — harus dibangun asli

| Di prototipe | Versi asli |
|---|---|
| "Pindai KTM" memilih orang acak setelah 1,2 detik | Membaca kamera tablet: KTM (barcode NIM) dan QR kartu berobat `SEDIA:${nim}` (`mahasiswi.md` bagian 5.2). Layar `pindai` tampil selama membaca; jika tak terbaca, kembali dengan pesan (teks belum ada; bagian 13). |
| Pemindai USB lewat papan ketik | Sama; harus diuji dengan pemindai nyata. |
| Antrean di `localStorage` dan event `storage` | Server dan realtime (bagian 7). |
| `MENIT_PER_ORANG = 6` tetap | Dihitung dari waktu periksa nyata. |
| Antrean tanpa tanggal, nomor mulai dari contoh | Antrean per hari, nomor mulai dari 01 tiap hari (usulan; bagian 13). |
| "Perawat sudah dipanggil" tanpa pemberitahuan nyata | Pemeriksaan harus menerima sinyal darurat (sumber tidak menyebut bentuknya; bagian 13). |
| Cegah nomor ganda hanya di sisi layar | Server menolak nomor kedua aktif untuk orang yang sama pada hari yang sama, atomik. |

## 11. Kasus tepi yang ditangani

- NIM tidak dikenal: pita "NIM tidak ditemukan", NIM dikosongkan, mode teman tetap.
- Sudah punya nomor (menunggu atau sedang dipanggil): pita kuning, tanpa nomor baru, tanpa konfirmasi.
- Teman sudah punya nomor: pita kuning dengan nomor teman.
- Sedang dipanggil: tampil "Sedang dipanggil · silakan masuk" (bukan urutan).
- Darurat: disisipkan paling depan, setelah D lain yang sudah ada.
- Antrean kosong: angka 0; Darurat disisipkan di akhir (sama dengan paling depan).
- "MB" ditolak bila bukan di posisi karakter ke-5.
- Pemindai USB tidak mengganggu pengetikan NIM di layar `cari`; di layar lain Enter dengan 10 angka cepat langsung mencari.
- Kembali otomatis 10 detik dari layar nomor dan darurat; "Selesai" mempercepat.
- Selama di layar `nomor` atau `darurat`, perubahan antrean dari halaman lain menggambar ulang layar (nomor dipanggil berubah menjadi "Sedang dipanggil"). Teks hitung mundur kembali ke 10 sementara penghitung sebenarnya jalan terus (kekurangan, bagian 13).
- Antrean tersimpan berisi NIM tak dikenal: dibuang (prototipe).

## 12. Kriteria terima

- [ ] Layar `awal` memuat judul, kotak pindai, "Pindai KTM", "KTM tertinggal? Ketik NIM", dan keterangan `n orang menunggu · ±n×6 menit`.
- [ ] Kepala menampilkan "UKK Asrama Putri" dan jam serta jumlah menunggu yang benar.
- [ ] Papan angka mengetik NIM berformat `2023.03.2532`; "MB" hanya bisa di posisi ke-5; "⌫" menghapus; "OK" mencari.
- [ ] NIM tak dikenal memunculkan pita merah "NIM tidak ditemukan" dan mengosongkan isian.
- [ ] Layar konfirmasi menampilkan nama dan kamar; "Bukan saya" kembali ke awal tanpa nomor.
- [ ] Empat keperluan tampil dengan keterangan; Darurat berwarna merah.
- [ ] Berobat, Kontrol, Surat keterangan menghasilkan nomor A berurutan, ditaruh di akhir daftar.
- [ ] Darurat menghasilkan nomor D yang tampil paling depan; layar merah "Perawat sudah dipanggil" memuat instruksi persis.
- [ ] "Mengambilkan obat untuk teman" menghasilkan nomor W atas nama teman; judul "Nomor untuk ${nama depan}".
- [ ] Orang yang sudah punya nomor melihat pita kuning dan nomor lama; tidak ada nomor ganda (diuji dengan dua kios bersamaan).
- [ ] Layar nomor menampilkan "ke-N urutan" dan "±N×6 mnt perkiraan", atau "Sedang dipanggil · silakan masuk".
- [ ] Layar nomor dan darurat kembali ke awal setelah 10 detik atau "Selesai".
- [ ] Pemindai USB (10 angka cepat + Enter) mencari orang di layar mana pun kecuali `cari`.
- [ ] Nomor baru dari kios muncul di layar TV dan Pemeriksaan tanpa muat ulang, dan sebaliknya perubahan "Panggil" tampil di kios.
- [ ] Layar kios tidak pernah menampilkan keluhan; tidak ada tautan profil pada nama.
- [ ] Alumni dan nonaktif ditolak sesuai keputusan di bagian 13 butir 1.

## 13. Belum jelas

1. Kios tidak menyaring status orang (alumni, nonaktif). `mahasiswi.html:436,440` menyatakan alumni dan nonaktif "tidak muncul di Pemeriksaan dan kios". Usulan: tolak dengan galat "NIM tidak ditemukan". Perlu keputusan pemilik.
2. Pegawai: nomor `P-014` tidak bisa diketik (papan hanya angka dan "MB") dan tidak bisa dipindai lewat jalur 10 angka. Konsep §5 menyebut pegawai antre dengan pilihan "Bukan mahasiswi". Bagaimana pegawai mengambil nomor?
3. Pemindai KTM: format kode di KTM tidak terlihat dari sumber (jalur angka 10 karakter, tidak bisa membawa huruf "MB"). Apakah barcode KTM berisi NIM saja? Bagaimana QR kartu berobat (`SEDIA:${nim}`) dibaca di kios?
4. Orang yang sudah selesai hari ini bisa mengambil nomor baru tanpa peringatan. `konsep-solusi.md` §3 menyebut "Sudah berkunjung jam 09.10 (Dispepsia) → Lanjutkan / Kunjungan baru", tidak ada di kios.
5. Mode teman membuang identitas pengambil. Baris antrean hanya `[W-01, nim teman, 'Diwakilkan', jam]`, tanpa NIM yang mengambilkan, padahal riwayat memuat "Diambilkan oleh". Apakah NIM pengambil disimpan?
6. Pemberitahuan darurat: layar bilang "Perawat sudah dipanggil" tetapi sumber tidak menunjukkan bunyi atau peringatan di Pemeriksaan selain nomor D di depan antrean dan tanda "darurat" di TV.
7. Daftar keperluan di konsep §3 ("Berobat · Kontrol · Surat keterangan · Ambil obat lanjutan") berbeda dari prototipe (keempatnya: Berobat, Kontrol, Surat keterangan, Darurat; "Ambil obat lanjutan" tidak ada, "Mengambilkan obat untuk teman" ada sebagai jalur terpisah). Dibangun mengikuti prototipe.
8. Konsep §3 menyebut "di depan Anda 2 orang"; prototipe menampilkan "ke-N urutan". Dibangun mengikuti prototipe.
9. Pengaturan › "Antrean & TV" (`pengaturan.html:154,223-229`: "Cara antre" Langsung masuk atau Ambil nomor di depan, "Judul di TV", "Yang tampil saat dipanggil" Nomor saja atau Nomor + inisial, "Teks berjalan"; keterangan "Berlaku di kios dan layar TV.") tidak dibaca oleh kios dan TV; judul "UKK Asrama Putri" tertulis tetap. Apakah kios hanya aktif bila "Cara antre" = "Ambil nomor di depan", dan apakah judul kepala kios dibaca dari "Judul di TV"?
10. Nomor mulai dari berapa tiap hari dan berapa angka bila ≥ 100 (`padStart(2,'0')` hanya sampai 99). Antrean di prototipe tidak punya tanggal.
11. Jam di kepala kios hanya berubah saat layar digambar ulang (tidak ada penghitung berkala). Apakah harus berjalan tiap menit?
12. Hitung mundur: saat layar digambar ulang oleh perubahan antrean, tulisan kembali ke 10 sementara penghitung terus. Apakah harus diperbaiki?
13. Teks bila pembacaan KTM gagal atau kamera tidak diizinkan tidak ada di sumber.
14. Akses perangkat kios: di prototipe halaman terbuka tanpa masuk. Bagaimana perangkat kios (dan TV) dipercaya tanpa mengorbankan keamanan, mengingat peran yang boleh membuka hanya Perawat di menu? Satu server LAN per lembaga (`audit-prototipe-vs-kode.md` §9 butir 9).
15. Layar HP (≤ 820px): grid keperluan tetap dua kolom; belum jelas apakah kios dipakai di HP.
