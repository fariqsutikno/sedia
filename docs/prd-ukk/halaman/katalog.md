# Katalog

- Berkas sumber: `mockup/halaman/katalog.html` (judul tab peramban "Katalog · SEDIA"; `<h1>` "Katalog"). Data bersama: `mockup/aset/sedia.js`. Laci bersama dipasang di `mockup/index.html:122-123,184-234`.
- Peran yang boleh: `laila` (Perawat) dan `sari` (Keuangan) (`index.html:145`). Perawat mengubah; Keuangan membaca saja (`katalog.html:349-351`).
- Grup menu: "Data" (judul dicetak di Laporan, `index.html:150`; Katalog berada tepat di bawah Laporan dan di atas "Catatan aktivitas" yang berjudul "Sistem"). Label menu: "Katalog".
- Rute Next.js usulan: `/katalog?tab=penyakit|obat|pemasok`. Mode laci: `/katalog?laci=<jenis>:<id>` dengan jenis `penyakit` (id = kode ICD), `obat` (id obat), `pemasok` (id angka). Mode laci hanya menggambar isi profil (tanpa kepala dan daftar).
- Keputusan pemilik yang berlaku (`audit-prototipe-vs-kode.md` bagian 9): butir 1 (ikuti prototipe), butir 8 (faktor musim tetap tampil), butir 9 (label per fasilitas; tidak mengunci pada satu UKK).

## 1. Tujuan dan JTBD

Katalog adalah buku induk tiga hal: penyakit, obat, dan tempat beli. Satu tempat untuk mengubahnya; halaman lain membacanya.

| JTBD | Isi | Di halaman ini |
|---|---|---|
| P3 | Saat obat kosong, tahu penggantinya yang boleh | Bagian "Isi sama & pengganti" di profil obat |
| P8 | Mengetik keluhan sehari-hari, langsung disarankan kode ICD-10 | "Kata keluhan pemicu" per penyakit (dipakai Pemeriksaan) |
| P4 | Tahu obat apa, berapa | "Paket saran obat" per penyakit; "Aturan pakai default" per obat |
| K7 | Data tempat beli, harga terakhir, jumlah biasa, kontak di satu tempat, supaya belanja cepat dan bisa membandingkan harga | Tab Pemasok; "Harga per tempat beli"; "Harga per obat" |
| K8 | Telusur siapa mengubah apa | "Riwayat perubahan" per item dan Catatan aktivitas |
| D1 | Impor data lama (obat, pemasok) | Impor Excel ada di Pengaturan, bukan di sini (`pengaturan.html:159`) |

Laci profil bersama (`konsep-solusi.md` §9.1, permintaan pemilik 9 Nov): nama obat, penyakit, dan pemasok yang tampil di halaman mana pun bisa diketuk untuk membuka profilnya di laci kanan. Halaman asal tidak berpindah. Satu komponen laci dan satu sumber data.

## 2. Tata letak — laptop dan HP

**Halaman Katalog (`katalog.html:195-204`)**
- Satu kolom `.wrap` (padding 16px 20px 40px; di kerangka lebar penuh, `sedia.js:281`).
- Atas: kepala biru (hero) berisi judul, satu kalimat, bilah tab putih-transparan (lebar menyesuaikan isi, maks 100%), dan kotak cari lebar penuh 48px.
- Bawah: satu kartu `#daftar` berisi judul daftar, tombol tambah, dan kisi kartu: kolom otomatis `repeat(auto-fill, minmax(260px,1fr))`, jarak 12px. Laptop memuat tiga atau lebih kolom sesuai lebar; HP satu kolom.
- Laci: di kerangka, laci dibuka dari kerangka (`index.html`), bukan di dalam halaman. Lihat di bawah.

**Laci bersama (kerangka, `index.html:122-123,218-229`)**
- Laptop: panel kanan, lebar `min(480px,100%)`, tinggi penuh, bayangan kiri; tirai gelap di belakang (klik menutup).
- HP (≤ 899px, `index.html:85-97`): panel jadi lembar dari bawah: mulai `top: 8vh`, lebar 100%, sudut atas membulat 22px.
- Kepala laci (satu baris, garis bawah): [tombol "‹ Kembali" bila ada dua tingkat] [judul jenis] [tombol "Buka di Katalog"] [tombol ✕ (aria "Tutup")]. Judul jenis: "Obat", "Penyakit", "Pemasok" (`JUDUL_LACI`, `index.html:152`; "Profil" untuk orang, milik halaman Mahasiswi).
- Isi laci = satu iframe per tingkat memuat `katalog.html?laci=jenis:id`. Laci boleh bertumpuk satu tingkat (obat → pemasok); tingkat ke-3 menggantikan tingkat ke-2. Tingkat bawah tetap hidup sehingga "Kembali" tidak memuat ulang. Esc menutup semua.
- Di dalam isi laci (mode `?laci=`): daftar dan kepala halaman tidak digambar; baris kepala bawaan isi (jenis + "Tutup") disembunyikan karena kerangka sudah punya; isi memenuhi iframe (`.laci-penuh`, `katalog.html:91-93,197`).

**HP di halaman Katalog (≤ 760px, `katalog.html:85-90`)**: padding 10px 12px; hero 14px 16px; tab melebar penuh, tiap tab sama lebar; kolom tabel `hp-sembunyi` disembunyikan; daftar definisi (`dl`) memakai kolom label 96px (laptop 120px).

## 3. Isi per bagian

### 3.1 Kepala (`katalog.html:198-200`)
- Judul "Katalog".
- Kalimat: "Penyakit, obat, dan tempat beli. Ubah lewat ikon pensil; setiap perubahan tercatat."
- Tab (peran `tablist`, `aria-selected`): "Penyakit", "Obat", "Pemasok"; di tiap tab angka kecil = jumlah item yang tidak diarsipkan. Awal: tab Penyakit. Berganti tab mengosongkan teks cari, menutup pilihan, dan keluar dari tampilan arsip.
- Kotak cari (aria "Cari"), placeholder per tab:
  - Penyakit: "Cari nama, kode ICD-10, atau keluhan…"
  - Obat: "Cari nama obat atau isi zat…"
  - Pemasok: "Cari apotek, PBF, atau obat…"
  Menyaring langsung saat mengetik.

### 3.2 Kartu daftar (`katalog.html:216-230`)
1. Baris kepala: judul kiri; kanan angka "`${tampil} dari ${semua}`" (hanya saat tanpa cari dan ada yang disembunyikan) dan tombol kecil utama "+ Tambah penyakit" / "+ Tambah obat" / "+ Tambah tempat beli".
   - Judul tanpa cari: Penyakit "Paling sering di UKK"; Obat "Obat di lemari"; Pemasok "Tempat beli".
   - Judul dengan cari: `${n} hasil untuk “${q}”`.
2. Bila tampilan arsip: kotak abu di atas judul: "Diarsipkan: tidak muncul di Pemeriksaan, Stok, dan Belanja. Bisa dipulihkan."
3. Isi: kisi kartu. Kosong: kotak abu "Tidak ada. Cek ejaan atau nama dagang."
4. Tombol kecil di bawah: "Tampilkan semua (${n})" atau "Tampilkan yang sering saja". Tampil bila tanpa cari dan jumlah > 8.
5. Tombol kecil di bawah itu: "Lihat ${n} yang diarsipkan" atau "← Kembali ke yang aktif". Tampil bila ada item terarsip di tab itu.

Tanpa teks cari dan tanpa "Tampilkan semua", hanya 8 kartu pertama (`PER_TAMPIL = 8`). Dengan teks cari, semua hasil. Pilihan "Tampilkan semua" tidak ikut direset saat berganti tab.

**Kartu Penyakit** (`:228`): baris 1: nama tebal; kanan tag abu kode ICD. Baris 2 abu kecil: `${nama_medis} · ±${n}/bulan`. Baris 3: tag tren SEDIA ✦ (bila ada) lalu tag biru per obat di paket: `${nama_obat_tanpa_kekuatan} ${jumlah}`; "tanpa kekuatan" = nama dipotong dari angka pertama (mis. "Parasetamol 10").
**Kartu Obat** (`:229`): baris 1: nama tebal; kanan tag golongan (ikon gembok untuk Obat keras). Baris 2 abu kecil: isi zat. Baris 3: kiri `Stok **${n}** ${satuan}` (stok batch belum lewat ED); kanan harga terakhir "Rp N" atau "—".
**Kartu Pemasok** (`:230`): baris 1: nama tebal; kanan tag jenis ("PBF" kuning; lainnya biru). Baris 2 abu kecil: alamat. Baris 3: `${lama kirim} · ${n} obat langganan` (n = obat yang tempat beli terakhirnya pemasok ini).

**Urutan**: Penyakit menurun menurut kunjungan per bulan; Obat menurut urutan data stok; Pemasok menurut id. Kartu terpilih berbingkai biru.

**Tag tren** (`trenTeks`, `:224`): hanya untuk penyakit yang punya data tren. Bandingkan jumlah kunjungan 4 pekan terakhir nyata dengan jumlah tebakan 4 pekan ke depan. `p = round((depan − nyata) ÷ nyata × 100)`. `p ≥ 5` → "✦ naik ${p}%" (`t-ai`); `p ≤ −5` → "✦ turun ${−p}%" (`t-ai`); selain itu "stabil" (`t-abu`). Penyakit tanpa data tren: tidak ada tag.

### 3.3 Profil Penyakit (laci) (`katalog.html:250-267`)
1. Judul 18px: nama (atau "Penyakit baru" bila kosong); di bawahnya abu kecil `${kode} · ${nama_medis}`.
2. **Nama & kode** (pensil). Tampilan: ICD-10 (tebal), Nama di UKK, Nama medis. Mode ubah: lihat §5.
3. **✦ SEDIA Kata keluhan pemicu** (pensil; "✦ SEDIA" tag `t-ai`). Penjelasan abu: "Kalau keluhan memuat kata ini, penyakit ini disarankan paling depan di Pemeriksaan." Tampilan: satu tag abu per kata; kosong "Belum ada."
4. **Paket saran obat** (pensil). Penjelasan: "Muncul sebagai saran SEDIA ✦ di Pemeriksaan. Diatur di sini saja." Tampilan: baris per obat berisi nama tebal dan `${jumlah} ${satuan}`; obat keras diberi tag merah dengan gembok "tidak disarankan". Kosong: kotak abu "Belum ada paket. Perawat memilih obat sendiri." Bila ada obat keras di paket: kotak abu "Obat keras di paket tidak ikut disarankan karena belum ada pelimpahan dokter."
5. **Kunjungan & musim** (tanpa pensil): tag biru `±${n} kunjungan/bulan` + tag tren; bila ada data tren: grafik garis (12 pekan nyata biru solid, 4 pekan tebakan hijau SEDIA putus-putus, label "12 pekan lalu", "kini", "✦ 4 pekan", aria "Kunjungan 12 pekan dan tebakan 4 pekan"), kalimat musim (abu kecil), tautan "Lihat Perkiraan →" ke halaman Perkiraan. Tanpa data tren: kotak abu "Kasus terlalu sedikit untuk ditebak per pekan."
6. **Riwayat perubahan** (§3.6).
7. **Arsip** (§3.7).

### 3.4 Profil Obat (laci) (`katalog.html:269-286`)
1. Judul 18px nama (atau "Obat baru"); baris: tag golongan + tag abu isi zat.
2. Bila Obat keras: kotak abu dengan ikon gembok: "Terkunci: belum ada pelimpahan dokter, jadi tidak bisa diberikan di Pemeriksaan dan tidak masuk saran."
3. **Data obat** (pensil). Tampilan: Isi zat, Satuan, Golongan, Lemari ("Lemari A · tablet" atau "Lemari B · sirup & krim").
4. **Penyakit terkait** (pensil). Penjelasan: "Penyakit yang paket sarannya memuat obat ini. Sama dengan isian Paket saran obat di tab Penyakit." Tampilan: tag biru `${nama} · ${kode}` yang bisa diketuk (membuka profil penyakit). Kosong: "Belum masuk paket penyakit mana pun."
5. **Aturan pakai default** (pensil). Tampilan: teks aturan. Abu kecil: "Terisi otomatis di kartu obat Pemeriksaan; perawat tetap bisa ganti."
6. **Isi sama & pengganti** (pensil). Tombol lebar: obat berisi zat sama (tag hijau "isi sama") dan obat pengganti (tag biru "pengganti"); mengetuk membuka profil obat itu (bertumpuk). Kosong (di luar mode ubah): "Belum ada."
7. **Stok & harga** (tanpa pensil): "Stok sekarang" `**${n}** ${satuan}` ditambah ` · cukup ±${hari} hari` bila ada pakai harian; "Batch": satu baris per batch `${no} · ED ${bb}/${tt} · ${jumlah}` (bb = bulan 2 digit, tt = tahun 2 digit; mis. "PCT2508 · ED 12/26 · 400") atau "Belum ada" (abu); tombol kecil "Buka di Stok →"; abu kecil "Stok berubah lewat Belanja (barang diterima) dan Opname, bukan di sini."
8. **Harga per tempat beli** (pensil). Teks: bila belum pernah dibeli "Belum pernah dibeli. Isi harga dari nota atau tanya apotek."; selain itu `Terakhir ${Rp} / ${satuan} di ${nama_pemasok}. ≈ = taksiran, belum ada nota.` Tabel: satu baris per pemasok aktif; kiri nama (+ tag biru "terakhir" untuk tempat beli terakhir); kanan harga. Baris termurah berlatar hijau muda (hanya di tampilan, bukan saat ubah).
9. **Riwayat golongan** (hanya bila golongan pernah diubah): rincian terbuka; baris terbalik (terbaru dulu): nama golongan + tag hijau "berlaku" di baris pertama; kanan abu `sebelumnya` atau `mulai ${tanggal}` + ` · ${oleh}`. Abu kecil: "Kunjungan sebelum tanggal berlaku tetap dinilai dengan golongan lama."
10. **Riwayat harga** (rincian tertutup; hanya bila ada riwayat): per pemasok yang punya riwayat: nama tebal; baris: `${Rp}` + tag hijau "berlaku" untuk terbaru, kanan `sejak ${mulai} · ${oleh}`. Isi awal: mulai "nota terakhir", oleh "Belanja".
11. **Riwayat perubahan** dan **Arsip**.

### 3.5 Profil Pemasok (laci) (`katalog.html:295-311`)
1. Judul 18px nama (atau "Tempat beli baru"); baris: tag jenis (PBF kuning, lainnya biru) + tag abu lama kirim.
2. **Kontak & alamat** (pensil). Tampilan: bila HP kosong abu kecil "No. HP belum diisi."; bila ada: dua tombol, telepon `tel:` dengan nomor terformat (4-4-sisa) dan "WhatsApp" (tautan `https://wa.me/62…` tanpa nol depan, tab baru); alamat; NPWP: `NPWP **${terformat}**` atau tag kuning "NPWP belum diisi" + abu "Minta ke pemasok saat belanja berikutnya."
3. **Cara beli** (pensil). Tampilan, tiap baris hanya bila terisi: Cara pesan, Pembayaran, Minimal belanja, Lama kirim, "Barang sampai di UKK" → `±${n} hari sesudah keuangan menyetujui belanja (dipakai SEDIA menghitung kapan harus memesan)`, Jam buka, Catatan. Bila semuanya kosong: "Belum diisi." (tidak tercapai karena baris "Barang sampai di UKK" selalu ada).
4. **Harga per obat** (pensil). Teks: "Hijau = termurah. ≈ = taksiran, belum ada nota. Harga juga terisi otomatis dari nota di Belanja." Tabel kolom "Obat", "Di sini", "Termurah". Baris: obat aktif yang sudah punya harga (di mode ubah: semua obat aktif). Kolom 1: nama (+ tag biru "langganan" bila tempat beli terakhir). Kolom 2: harga di pemasok ini. Kolom 3: "—" bila belum ada harga; **"ini"** bila pemasok ini termurah; selain itu `${Rp termurah}` dan di bawahnya abu nama pemasok termurah tanpa kata "Apotek ". Baris hijau muda bila pemasok ini termurah.
5. **Riwayat belanja** (tanpa pensil): satu tautan per berkas belanja: tanggal tebal, nomor berkas kecil abu (mis. "BL-2610-02"), total "Rp N"; tautan ke halaman Belanja. Kosong: "Belum pernah belanja di sini." Tautan "Semua di Belanja →".
6. **Riwayat perubahan** dan **Arsip**.

### 3.6 Riwayat perubahan (`katalog.html:235-236`)
Judul "Riwayat perubahan". Garis kiri tipis; tiap entri: tebal `${jam} · ${oleh}` lalu ` — ${apa}`; baris abu `${dulu} → ${kini}`. Entri terbaru di atas. Hanya entri item itu. Kosong: "Belum ada perubahan sejak dibuat."

### 3.7 Arsip (`katalog.html:237`)
Garis pemisah, tombol kecil "Arsipkan" (atau "Pulihkan dari arsip" bila sudah diarsip), abu kecil "Tidak dihapus supaya riwayat kunjungan & belanja lama tetap terbaca."

## 4. Tombol dan aksi

"Peran" Keuangan: baca saja. Prototipe menyembunyikan semua ikon pensil dan tombol "Arsipkan" dari Keuangan (`katalog.html:94,350-351`), tetapi tidak menyembunyikan "+ Tambah …" (§6, §13).

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| Penyakit / Obat / Pemasok | Tab hero | Semua | selalu | Ganti tab; kosongkan cari; tutup pilihan; keluar dari tampilan arsip |
| (kotak cari) | Hero | Semua | selalu | Menyaring daftar tab aktif (huruf besar/kecil diabaikan, cocok bila memuat teks) |
| + Tambah penyakit | Kartu daftar | Perawat | tab Penyakit | Menambah baris kosong (kode "", nama "", nama medis "", kata "", 0 kunjungan), membuka laci in-page pada "Nama & kode" dalam mode ubah, tanda "baru" |
| + Tambah obat | Kartu daftar | Perawat | tab Obat | Menambah obat id `o${waktu}`: satuan tablet, golongan Obat bebas, lemari A, pakai harian 0, aturan "3×1 sesudah makan", tanpa harga; laci in-page pada "Data obat" mode ubah, "baru" |
| + Tambah tempat beli | Kartu daftar | Perawat | tab Pemasok | Menambah pemasok: jenis Apotek, kirim "Ambil sendiri, hari itu", pesan "Datang langsung", bayar "Tunai (talangan perawat)", hari "Setiap hari", buka 08:00, tutup 21:00, minimal "Tidak ada", NPWP kosong; laci in-page pada "Kontak & alamat" mode ubah, "baru" |
| Tampilkan semua (N) / Tampilkan yang sering saja | Bawah daftar | Semua | tanpa cari, > 8 item | Alihkan 8 kartu ⇄ semua |
| Lihat N yang diarsipkan / ← Kembali ke yang aktif | Bawah daftar | Semua | ada item terarsip | Alihkan daftar aktif ⇄ daftar arsip |
| (kartu penyakit/obat/pemasok) | Daftar | Semua | selalu | Buka profil di laci bersama kerangka (jenis dan id). Bila Katalog berdiri sendiri, buka laci di dalam halaman |
| Tutup | Laci in-page | Semua | laci in-page terbuka | Tutup laci. Bila item "baru" belum disimpan: item dibuang (batal), dan untuk pemasok baris tempat beli ikut dibuang. Klik tirai sama |
| ‹ Kembali | Kepala laci kerangka | Semua | ada dua tingkat | Kembali ke tingkat pertama |
| Buka di Katalog | Kepala laci kerangka | Semua | laci terbuka | Tutup laci; buka halaman Katalog pada tab jenis itu dengan profil itu terbuka di laci |
| ✕ (aria "Tutup") / klik tirai / Esc | Laci kerangka | Semua | laci terbuka | Menutup semua tingkat |
| (ikon pensil; aria "Ubah") | Judul tiap bagian | Perawat | bagian punya pensil | Masuk mode ubah bagian itu. Mode ubah bagian lain yang sedang terbuka ditinggalkan tanpa simpan |
| Simpan (ikon centang; aria "Simpan") | Judul bagian yang sedang diubah | Perawat | mode ubah | Validasi lalu simpan, lihat §5; toast "Tersimpan & dicatat." |
| Arsipkan | Bawah laci | Perawat | item aktif | Tandai arsip; catatan aktivitas; toast "Tersimpan & dicatat."; laci menutup |
| Pulihkan dari arsip | Bawah laci | Perawat | item terarsip | Kembalikan ke aktif; catatan; toast; laci menutup |
| (butir saran ICD) | Di bawah kolom kode, mode ubah | Perawat | saran muncul | Mengisi kode ICD-10, nama medis, nama di UKK (bila kosong), dan mengingat kata saran |
| Salin prompt | Rincian "Cara mengisi kode ICD-10" | Perawat | mode ubah | Menyalin teks prompt; toast "Prompt tersalin." atau "Gagal menyalin; blok teksnya lalu salin manual." |
| ICD-10 WHO (tautan) | Rincian panduan | Perawat | mode ubah | Buka `https://icd.who.int/browse10/2019/en` di tab baru |
| + kata (tag saran hijau) | Kata keluhan, mode ubah | Perawat | ada saran | Menambah kata ke kotak; tag hilang |
| (angka jumlah) | Paket saran, mode ubah | Perawat | mode ubah | Jumlah baris itu = maks(1, angka atau 1). Langsung berlaku |
| Hapus (aria "Hapus") | Paket saran, mode ubah | Perawat | mode ubah | Menghapus baris obat dari paket, langsung |
| + Tambah obat… (pilihan) | Paket saran, mode ubah | Perawat | mode ubah | Menambah obat ke paket dengan jumlah 1 (tube) atau 6 (lainnya). Obat keras tidak bisa dipilih: "`${nama} (terkunci, obat keras)`" |
| (kotak centang penyakit) | "Penyakit terkait", mode ubah | Perawat | obat bukan keras | Mencentang menambah obat ke paket penyakit itu (jumlah 1 tube / 6 lain); melepas menghapusnya. Dicatat saat Simpan |
| (tag penyakit terkait) | "Penyakit terkait" tampilan | Semua | selalu | Buka profil penyakit itu (bertumpuk) |
| (butir isi sama / pengganti) | "Isi sama & pengganti" tampilan | Semua | selalu | Buka profil obat itu (bertumpuk) |
| (kotak centang obat pengganti) | "Isi sama & pengganti", mode ubah | Perawat | mode ubah | Memilih daftar pengganti (semua obat berisi zat berbeda) |
| Buka di Stok → | "Stok & harga" | Semua | selalu | Pindah ke halaman Stok |
| (telepon) `tel:` | "Kontak & alamat" | Semua | HP terisi | Membuka aplikasi telepon |
| WhatsApp | "Kontak & alamat" | Semua | HP terisi | Buka `https://wa.me/62…` di tab baru |
| (baris riwayat belanja) | Profil pemasok | Semua | selalu | Pindah ke halaman Belanja |
| Semua di Belanja → | Profil pemasok | Semua | selalu | Pindah ke halaman Belanja |
| Lihat Perkiraan → | Profil penyakit | Semua | ada data tren | Pindah ke halaman Perkiraan |
| (nama bergaris putus) | Seluruh aplikasi | Semua | selalu | Buka laci profil (§5 "Penanda nama otomatis") |

## 5. Dialog, laci, lembar, modal

Katalog tidak punya modal. Semua pengubahan terjadi di laci, per bagian, lewat pensil → Simpan. Tidak ada dialog konfirmasi (termasuk untuk Arsipkan).

### 5.1 Mode ubah per bagian — isian dan validasi

Semua kolom teks memakai kelas `.in` (tinggi 40px, sudut 10px). Label kecil tebal; bantuan di bawah label (abu kecil, tipis).

**Penyakit › Nama & kode** (`:252-259`)
| Isian | Tipe | Placeholder / bantuan | Aturan |
|---|---|---|---|
| Kode ICD-10 | teks, `autocomplete=off`, mencari saat mengetik | placeholder "Ketik keluhan, nama, atau kode"; bantuan `Ketik "gatal", "cacar", atau "J06" lalu pilih. Nama medis ikut terisi.` | Diubah ke huruf besar. Harus cocok `^[A-Z]\d{2}(\.\d{1,2})?$`. Galat: toast "Kode ICD-10 contohnya J06.9." Kode yang sudah dipakai item lain: toast `Kode ${kode} sudah ada.` |
| Nama di UKK | teks | placeholder "mis. Batuk pilek"; bantuan "Nama yang diucapkan mahasiswi dan dicari perawat. Pendek, tanpa istilah medis." | Wajib bila item baru: toast "Nama wajib diisi." Kosong pada item lama = tidak mengubah |
| Nama medis | teks | placeholder "mis. ISPA"; bantuan "Nama resmi untuk laporan & surat rujukan. Biasanya terisi dari kode." | Kosong = tidak mengubah |
| Rincian "Cara mengisi kode ICD-10" | lipat | Daftar 3 langkah: "Ketik keluhan atau nama penyakit di kolom kode, pilih dari saran." / "Tidak ada di saran: cari di ICD-10 WHO, ambil kode 3–4 karakter (mis. B01.9)." / "Ragu? Pakai **R69 Belum pasti** dulu, perbaiki setelah diagnosis jelas." Lalu abu kecil "Mau menyusun banyak sekaligus? Tanyakan ke asisten AI dengan prompt ini, lalu cek ulang kodenya:" + kotak prompt + tombol "Salin prompt" | Teks prompt di §9 |

Saran ICD (kotak di bawah kolom kode): maksimal 6 hasil dari daftar bantu, cocok bila teks (kode, nama medis, nama sehari-hari, kata keluhan digabung) memuat kata yang diketik. Tiap butir: kode tebal (lebar min 52px), nama sehari-hari, di bawahnya nama medis abu kecil; tag abu "sudah ada" bila kode itu sudah ada di Katalog (selain item yang sedang dibuka). Tanpa hasil: "Tidak ada di daftar bantu. Cek di buku/situs ICD-10, lalu ketik kodenya." Memilih saran mengisi kode, nama medis, dan nama di UKK (bila kosong), dan menyimpan kata saran. Bila item baru tersimpan tanpa kata keluhan, kata saran dipakai sebagai kata keluhan awal.

Bila kode berubah: paket saran dan riwayat ikut pindah ke kode baru.

**Penyakit › Kata keluhan pemicu**: satu kotak teks (aria "Kata keluhan", placeholder "mis. batuk pilek meler"; bantuan `Kata yang biasa diucapkan mahasiswi, dipisah spasi. Hindari kata umum seperti "sakit".`). Baris "Saran:" berisi tag hijau "`+ ${kata}`" dari daftar bantu untuk kode itu (kata yang belum ada). Simpan: huruf kecil, spasi ganda jadi satu. Kosong = tidak mengubah (tidak bisa menghapus semua kata; §13).

**Penyakit › Paket saran obat**: lihat tombol di §4. Simpan: bila teks paket berubah, catat "paket saran obat" dengan sebelum/sesudah `${nama} ${jumlah}, …` (atau "kosong").

**Obat › Data obat** (`:272-277`)
| Isian | Tipe | Placeholder / bantuan | Aturan |
|---|---|---|---|
| Nama | teks | "mis. Parasetamol 500 mg"; "Tulis seperti di kemasan, dengan kekuatan. Nama dagang boleh, mis. Ozen 10 mg." | Wajib untuk item baru ("Nama wajib diisi."). Kosong = tidak mengubah |
| Isi zat | teks dengan daftar usulan (`datalist`: isi zat yang sudah ada) | "mis. Setirizin 10 mg"; `Zat aktif di kemasan (tulisan kecil "tiap tablet mengandung"). Isi sama = obat bisa saling ganti.` | — |
| Satuan | pilihan: tablet, kapsul, sachet, tube, botol, strip, "Lainnya…" (membuka kotak "Tulis sendiri") | "Satuan terkecil yang diberikan ke mahasiswi." | — |
| Golongan | pilihan: Obat bebas, Bebas terbatas, Obat keras | `Lihat lingkaran di kemasan: hijau = bebas, biru = bebas terbatas, merah huruf K = keras.` | Mengubah golongan menambah satu versi di "Riwayat golongan" (mulai tanggal hari itu, oleh pengguna) |

Lemari dan pakai harian tidak bisa diubah di sini (§13).

**Obat › Aturan pakai default**: satu pilihan dari lima: "3×1 sesudah makan", "2×1 sesudah makan", "1×1 malam", "bila perlu, maks 3×1", "oles 2×sehari".

**Obat › Harga per tempat beli** dan **Pemasok › Harga per obat**: kolom angka (`min 0`, `step 10`, rata kanan; placeholder = harga taksiran atau "Rp"; aria "Harga di ${pemasok}" / "Harga ${obat}"). Hanya harga terisi dan > 0 dan berbeda dari harga nota yang tersimpan; kosong = tidak berubah. Simpan: tiap perubahan dicatat `harga ${obat} di ${pemasok}` dengan sebelum `Rp N` atau "belum ada" dan sesudah `Rp N`; menambah versi di "Riwayat harga" (mulai tanggal hari itu, oleh pengguna); menjadikan harga itu "harga terakhir" dan pemasok itu "tempat beli terakhir" obat.

**Pemasok › Kontak & alamat** (`:297-303`)
| Isian | Tipe | Placeholder / bantuan | Aturan |
|---|---|---|---|
| Nama | teks | "mis. Apotek Sejahtera"; "Seperti di papan nama / nota." | Wajib untuk baru |
| Jenis | pilihan: Apotek, PBF, Toko obat berizin, "Lainnya…" (teks "Tulis sendiri") | "PBF = pedagang besar farmasi; biasanya perlu surat pesanan." | — |
| No. HP / WhatsApp | teks `inputmode=tel`; format langsung saat mengetik | "0812-3456-7890" | Hanya angka; awalan 62 diganti 0; maks 13 angka; dikelompokkan 4-4-sisa. Tersimpan sebagai angka saja. Sah bila `^08\d{8,11}$`. Galat: toast "No. HP harus diawali 08, 10–13 angka." Boleh kosong |
| Alamat | teks | "Jalan, nomor, kecamatan" | — |
| NPWP | teks `inputmode=numeric`; format langsung | "15 atau 16 angka"; "Seperti di nota atau faktur pemasok. Bukti beli dari pemasok ber-NPWP lebih mudah dipertanggungjawabkan. Boleh dikosongkan dulu." | Sah bila 15 atau 16 angka (setelah membuang non-angka). Galat: toast "NPWP harus 15 atau 16 angka." Boleh kosong. Format 15 angka: `XX.XXX.XXX.X-XXX.XXX`. Format 16 angka: `XXXX XXXX XXXX XXXX`. Tersimpan sebagai angka saja |

**Pemasok › Cara beli** (`:304-307`): pilihan (masing-masing dengan "Lainnya…" untuk teks sendiri, label kecil tebal):
- Cara pesan: Datang langsung · WA dulu, lalu ambil · WA ke sales, diantar · Telepon
- Pembayaran: Tunai (talangan perawat) · Transfer · QRIS / kartu · Tempo 30 hari, ditagih ke keuangan
- Minimal belanja: Tidak ada · Rp 100.000 · Rp 250.000 · Rp 500.000 · Rp 1.000.000
- Lama kirim: Ambil sendiri, hari itu · Diantar, hari itu · Diantar, 1–3 hari · Diantar, ±7 hari
- Hari buka: Setiap hari · Senin–Sabtu · Senin–Jumat · 24 jam
- Buka, Tutup: `<input type=time>`, dua kolom sejajar
- Catatan: teks, placeholder "mis. sering kosong krim kulit"
Simpan: tiap kolom yang berubah dicatat (nama kolom di §7 tabel LABEL) dengan sebelum (atau "—") dan sesudah (atau "—"); jam buka dicatat sebagai "jam buka". Teks jam: "24 jam" bila Hari buka "24 jam"; bila ada hari: `${hari}, ${buka dengan titik}–${tutup dengan titik}` (mis. "Setiap hari, 07.00–21.00"); bila kosong: tidak tampil.

**Penyakit terkait (obat) › mode ubah**: kotak centang bertag abu untuk setiap penyakit aktif; obat keras: kotak abu "Obat keras tidak bisa masuk paket saran."

**Isi sama & pengganti › mode ubah**: kotak centang bertag abu untuk semua obat yang isi zatnya berbeda; nama ditulis tanpa kekuatan.

### 5.2 Penanda nama otomatis (laci profil dari mana saja) (`sedia.js:254-289`)
Berlaku untuk seluruh halaman, termasuk Katalog sendiri.
- Daftar nama yang dikenal: nama lengkap obat; nama pendek obat (nama dipotong dari kurung dan dari angka pertama, mis. "Parasetamol", "Mikonazol krim") hanya bila hanya satu obat berawalan itu; "Ozen 10 mg (isi sama setirizin)" → Ozen; kode ICD dan nama penyakit (kecuali "Alergi" dan "Belum pasti"); nama pemasok; nama mahasiswi dan pegawai (laci Mahasiswi, bukan bagian ini).
- Pencocokan: nama harus berdiri sendiri (tidak menempel huruf atau angka). Nama terpanjang menang. Kode ICD dalam kalimat panjang tidak ditandai; kode ditandai bila mengisi penuh satu elemen (mis. sel tabel).
- Tidak ditandai di dalam: tombol, tautan, label, pilihan, kolom isian, ikon, elemen yang sudah punya aksi (`[onclick]`), kertas cetak/surat, dan elemen bertanda `data-tanpa-profil`. Di dalam laci, nama item itu sendiri tidak ditandai.
- Gaya: garis bawah putus-putus 1px abu (`rgba(81,97,120,.6)`), jarak garis 3px, kursor tangan; hover menebalkan garis. Tidak berwarna tautan.
- Klik: membuka laci jenis dan id (laci bersama bila di kerangka; tab baru `katalog.html?laci=jenis:id` bila berdiri sendiri). Klik tidak meneruskan aksi lain.
- Halaman diamati terus; teks baru yang muncul ditandai dalam ±30 ms.

### 5.3 Perilaku laci
- Pembuka dari halaman: laci baru. Pembuka dari dalam laci: bertumpuk satu tingkat.
- Aturan privasi per peran (konsep §9.1) tetap berlaku; laci Katalog tidak memuat data pasien.
- Perubahan di laci tercatat di Catatan aktivitas (§7).

## 6. Keadaan

- **Daftar kosong**: kotak abu "Tidak ada. Cek ejaan atau nama dagang."
- **Profil tidak ditemukan** (mode laci, id tidak ada): paragraf abu "Tidak ditemukan."
- **Belum ada data per bagian**: Kata keluhan "Belum ada."; Paket "Belum ada paket. Perawat memilih obat sendiri."; Kunjungan tanpa tren "Kasus terlalu sedikit untuk ditebak per pekan."; Penyakit terkait "Belum masuk paket penyakit mana pun."; Isi sama & pengganti "Belum ada."; Batch "Belum ada"; Harga "Belum pernah dibeli. Isi harga dari nota atau tanya apotek."; HP "No. HP belum diisi."; NPWP "NPWP belum diisi"; Riwayat belanja "Belum pernah belanja di sini."; Riwayat perubahan "Belum ada perubahan sejak dibuat."
- **Item baru belum disimpan**: ditutup = dibatalkan dan dibuang.
- **Arsip**: item terarsip hilang dari daftar, hitungan tab, pilihan paket, pilihan penyakit terkait, tabel harga, dan (menurut teks) dari Pemeriksaan, Stok, dan Belanja. Dapat dilihat lewat "Lihat N yang diarsipkan" dan dipulihkan.
- **Per peran**
  - Perawat: semua pensil, Simpan, Arsipkan, tambah.
  - Keuangan: pensil dan "Arsipkan"/"Pulihkan dari arsip" disembunyikan (kelas `baca-saja` pada body, diganti saat peran berganti). Tombol "+ Tambah …" tidak disembunyikan di prototipe; versi bangun menyembunyikannya karena niat di `katalog.html:349` adalah baca saja. Keuangan tetap membuka profil, menelpon/WhatsApp, melihat NPWP dan riwayat.
  - Tidak ada data klinis perorangan di halaman ini; tidak ada pembatasan privasi lain.
- **Offline**: tidak disebut.
- **Label per fasilitas** (keputusan pemilik butir 9): "Mahasiswi" dan "UKK" muncul di teks bantuan ("Nama yang diucapkan mahasiswi…", "Satuan terkecil yang diberikan ke mahasiswi.", judul daftar "Paling sering di UKK", "Barang sampai di UKK", prompt ICD "UKK asrama putri kampus"), serta "Lemari A/B" dan "Perawat". Tulis apa adanya, tetapi sebagai teks per fasilitas.

## 7. Data

**Penyakit** (`KODE`, `sedia.js:7-27`)

| Kolom | Tipe | Contoh |
|---|---|---|
| kode | ICD-10, kunci, unik | J06.9 |
| nama (di UKK) | teks | Batuk pilek |
| nama_medis | teks | ISPA |
| kata_keluhan | kata huruf kecil dipisah spasi | "batuk pilek flu hidung meler tenggorokan demam" |
| kunjungan_per_bulan | angka (turunan dari data kunjungan; contoh 41) | 41 |
| arsip | ya/tidak | tidak |

20 penyakit awal (kode · nama · nama medis · kunjungan/bulan): J06.9 Batuk pilek ISPA 41; K30 Maag Dispepsia 27; N94.6 Nyeri haid Dismenore 22; R51 Sakit kepala Sefalgia 19; R50.9 Demam 17; A09 Diare Gastroenteritis 11; L30.9 Gatal kulit Dermatitis 10; B86 Gudik Skabies 8; J02.9 Radang tenggorokan Faringitis 8; T14.1 Luka terbuka 7; H10.9 Mata merah Konjungtivitis 5; K29.7 Radang lambung Gastritis 5; M79.1 Pegal otot Mialgia 4; R11 Mual muntah 4; J45.9 Asma 3; T78.4 Alergi Reaksi alergi 3; S93.4 Keseleo Terkilir pergelangan kaki 3; K59.0 Sembelit Konstipasi 2; G47.0 Susah tidur Insomnia 2; R69 Belum pasti Belum diketahui 1. Kata keluhan lengkap di `sedia.js:8-27`. Ini data contoh; di produk asli daftar datang dari kamus ICD dan data kunjungan.

**Paket saran obat** (`PAKET`, `sedia.js:28`): (kode, obat, jumlah): J06.9 → Parasetamol 10, Ambroksol 10; K30 → Antasida 10; N94.6 → Ibuprofen 6; R51 → Parasetamol 6; R50.9 → Parasetamol 10; A09 → Oralit 6, Zinc 10; L30.9 → Setirizin 5, Mikonazol 1; T78.4 → Setirizin 5; J02.9 → Parasetamol 10; H10.9 → kosong; B86 → Permetrin 1 (obat keras: tampil "tidak disarankan"). Kolom: kode_penyakit, obat_id, jumlah ≥ 1 (satuan = satuan obat).

**Obat** (`STOK` + `ISI` + `ATURAN_OBAT` + `PENGGANTI` + `BELI`, `sedia.js:39-62`)

| Kolom | Tipe | Contoh |
|---|---|---|
| id | teks kunci | pct |
| nama | teks | Parasetamol 500 mg |
| isi_zat | teks | Parasetamol 500 mg |
| satuan | tablet / kapsul / sachet / tube / botol / strip / bebas | tablet |
| golongan | bebas / terbatas / keras | bebas |
| lemari | A / B | A |
| pakai_harian | desimal | 25 |
| aturan_pakai_default | satu dari 5 aturan | "bila perlu, maks 3×1" |
| pengganti | daftar obat_id | ibu |
| harga_terakhir, tempat_beli_terakhir | rupiah, pemasok | 150, Apotek Al-Falah |
| arsip | ya/tidak | tidak |
| riwayat_golongan | daftar {golongan, mulai, oleh}; awal "sebelumnya / Data awal" | — |

Obat awal (id · nama · isi zat · satuan · golongan · lemari): pct Parasetamol 500 mg · bebas · A; amb Ambroksol 30 mg · terbatas · A; ctz Setirizin 10 mg · terbatas · A; ctzm Ozen 10 mg (Setirizin 10 mg) · terbatas · A; ant Antasida doen (Al(OH)₃ + Mg(OH)₂) · bebas · A; ibu Ibuprofen 400 mg · terbatas · A; ora Oralit (Garam rehidrasi) sachet · bebas · B; znc Zinc 20 mg · bebas · A; dmp Dekstrometorfan 15 mg · terbatas · A; ctm Klorfeniramin (CTM) 4 mg · terbatas · A; mik Mikonazol krim 2% tube · terbatas · B; vtc Vitamin C 50 mg (Asam askorbat 50 mg) · bebas · A; mef Asam mefenamat 500 mg · keras · A; amx Amoksisilin 500 mg kapsul · keras · A; ome Omeprazol 20 mg kapsul · keras · A; per Permetrin krim 5% tube · keras · B. Aturan pakai awal: indeks aturan `ATURAN_OBAT` (pct 3, ctz 2, ctzm 2, ora 3, znc 2, mik 4, vtc 2, ome 2, per 4; sisanya 0). Pengganti awal: ctz→ctm; ctzm→ctm; ctm→ctz; ibu→pct; pct→ibu; amb→dmp; dmp→amb; ome→ant; mef→ibu; per, amx kosong.

Batch dan stok dibaca dari Stok (lihat `stok.md` §7); Katalog tidak menulisnya.

**Harga per obat per pemasok** (`NOTA`, `RIWAYAT_HARGA`, `BELI`, `sedia.js:58`): kolom obat_id, pemasok_id, harga (rupiah), mulai, oleh. Riwayat berversi: mengisi harga baru menambah versi; yang lama tidak dihapus. Harga awal (obat · harga · tempat terakhir): amx 650 Apotek Sejahtera; ctz 300 Apotek Al-Falah; amb 250 Apotek Sejahtera; ome 600 PBF Kimia Raya; ora 900 Apotek Sejahtera; per 18.000 PBF Kimia Raya; mik 8.500 PBF Kimia Raya; vtc 100 Apotek Sejahtera; pct 150 Apotek Al-Falah; znc 450 Apotek Sejahtera; ibu 280 Apotek Al-Falah; ant 120 Apotek Al-Falah; ctm 60 Apotek Al-Falah. Obat lain belum pernah dibeli ("—").

**Pemasok** (`PEMASOK`, `sedia.js:66-70`)

| Kolom | Tipe | Contoh |
|---|---|---|
| id | angka | 2 |
| nama | teks | PBF Kimia Raya |
| jenis | Apotek / PBF / Toko obat berizin / teks bebas | PBF |
| npwp | 15 atau 16 angka, tersimpan angka saja, boleh kosong | 0246813579012000 |
| hp | angka saja, mulai 08, 10–13 angka, boleh kosong | 081234560530 |
| alamat | teks | Jl. Gajah Mada No. 140, Kaliwates, Jember |
| kirim (lama kirim) | satu dari 4 pilihan atau teks bebas | Diantar, ±7 hari |
| pesan (cara pesan) | pilihan atau teks | WA ke sales, diantar |
| bayar | pilihan atau teks | Tempo 30 hari, ditagih ke keuangan |
| hari, buka, tutup | pilihan; jam `HH:mm` | Senin–Sabtu, 08:00, 16:00 |
| minimal | pilihan atau teks | Rp 500.000 |
| catatan | teks | Perlu SIPA perawat dan surat pesanan |
| arsip | ya/tidak | tidak |

Empat pemasok awal: 0 Apotek Sejahtera (Apotek, NPWP 013579246801000, 081234560210, Jl. Kalimantan No. 21, Sumbersari, Jember, Ambil sendiri hari itu, WA dulu lalu ambil, Tunai (talangan perawat), Setiap hari 07:00–21:00, minimal Tidak ada); 1 Apotek Al-Falah (Apotek, tanpa NPWP, 081234564412, Jl. Mastrip No. 8, Sumbersari, Jember, Ambil sendiri hari itu, Datang langsung, Transfer, Setiap hari 08:00–21:00, catatan "Sering kosong untuk krim kulit"); 2 PBF Kimia Raya (PBF, NPWP 0246813579012000, 081234560530, Jl. Gajah Mada No. 140, Kaliwates, Jember, Diantar ±7 hari, WA ke sales diantar, Tempo 30 hari, Senin–Sabtu 08:00–16:00, minimal Rp 500.000, catatan "Perlu SIPA perawat dan surat pesanan"); 3 Apotek Kimia Farma Jember (Apotek, tanpa NPWP, 081234567722, Jl. Trunojoyo No. 5, Kepatihan, Jember, Ambil sendiri hari itu, Datang langsung, QRIS / kartu, 24 jam, catatan "Cadangan kalau dua apotek lain kosong").

**Riwayat belanja per pemasok** (`RIW_BELANJA`, `sedia.js:71`): dibaca dari berkas Belanja (nomor, tanggal, total). Kolom: pemasok_id, nomor_berkas ("BL-2610-02"), tanggal, total (rupiah).

**Tren penyakit** (`TREN`, `sedia.js:32-37`): dibaca dari Perkiraan: kunjungan nyata 12 pekan, tebakan 4 pekan, kalimat musim. Hanya lima penyakit awal (J06.9, R50.9, K30, A09, L30.9). Tag tren contoh: J06.9 "✦ naik 21%"; R50.9 "✦ naik 14%"; K30 "stabil" (3%); A09 "✦ naik 17%"; L30.9 "✦ naik 38%".

**Daftar bantu ICD** (`ICD_BANTU`, `katalog.html:139-153`): 44 baris contoh [kode, nama medis, nama sehari-hari, kata keluhan], dipakai untuk saran kode dan saran kata. Versi bangun: kamus ICD-10 lengkap (±14.000 kode) dari Kemenkes/WHO (komentar `ponytail`, `katalog.html:138`).

**Catatan aktivitas** (`catat`, `katalog.html:183`): satu baris per perubahan: jenis `katalog`; apa `${Penyakit|Obat|Pemasok} ${nama atau kode} · ${nama kolom}`; sebelum; sesudah; siapa = peran aktif; isi_klinis = tidak. Nama kolom (LABEL, `:182`): nama → "nama", medis → "nama medis", kata → "kata keluhan", isi → "isi zat", sat → "satuan", gol → "golongan", aturan → "aturan pakai", jenis → "jenis", hp → "No. HP", npwp → "NPWP", alamat → "alamat", kirim → "lama kirim", pesan → "cara pesan", bayar → "pembayaran", jam → "jam buka", minimal → "minimal belanja", catatan → "catatan". Nama lain dipakai apa adanya: "diarsipkan", "dipulihkan", "dibuat", "paket saran obat", "penyakit terkait", "pengganti", `harga ${obat} di ${pemasok}`.

**Status**: item aktif ⇄ arsip. Tidak ada hapus (agar riwayat kunjungan dan belanja lama tetap terbaca). Satu nama baru (belum tersimpan) hanya ada selama laci terbuka.

**Label per fasilitas**: "Mahasiswi", "UKK", "Lemari A/B", "Perawat", "Keuangan" adalah label per fasilitas, bukan istilah baku (keputusan pemilik butir 9).

## 8. Rumus dan aturan

Konstanta:

| Nama | Nilai | Satuan | Sumber |
|---|---|---|---|
| `PER_TAMPIL` | 8 | kartu per daftar | `katalog.html:135` |
| Maks saran ICD | 6 | butir | `:159` |
| Ambang tag tren naik/turun | 5 | persen | `:225` |
| `HARI_KIRIM_APOTEK` | 2 | hari | `sedia.js:118` |
| Lama kirim (peta) | "Ambil sendiri, hari itu" 2 · "Diantar, hari itu" 2 · "Diantar, 1–3 hari" 3 · "Diantar, ±7 hari" 7 | hari | `sedia.js:119` |
| Panjang HP | 10–13 angka, mulai 08 | angka | `sedia.js:111`, `katalog.html:340` |
| Panjang NPWP | 15 atau 16 | angka | `sedia.js:116` |
| Jumlah paket baru | 1 (tube) / 6 (lain) | satuan obat | `katalog.html:263,336` |
| Durasi toast | 2800 | ms | `katalog.html:184` |
| Jeda penanda nama | 30 | ms | `sedia.js:284` |

- **Barang sampai di UKK** = `hariKirim(pemasok) = peta[lama kirim] ?? HARI_KIRIM_APOTEK`. Teks bebas di luar peta dihitung 2 hari. Dipakai Belanja dan Perkiraan.
- **Stok sekarang** = Σ jumlah batch yang belum lewat ED (sampai hari terakhir bulan ED). Kartu Obat, profil Obat. Tidak mengecualikan karantina di prototipe (lihat §13).
- **Cukup ±N hari** = `floor(stok ÷ pakai_harian)`, hanya bila pakai harian > 0. (Berbeda dari status "Hampir habis" di Stok; Katalog tidak menampilkan status.)
- **Tag tren**: lihat §3.2.
- **Grafik tren** (`spark`): lebar 400, tinggi 60; nilai tertinggi × 1,1 sebagai batas atas; garis nyata dari titik 0 sampai 11 (biru `#1F6FEB`, tebal 2,5); garis tebakan dari titik 11 melalui 12–15 (hijau `#0E7369`, putus-putus 5/4).
- **Harga taksiran** (`hargaDi`, `:112-118`): bila ada harga nota di pemasok itu, pakai; bila obat belum pernah dibeli, kosong; selain itu `round(harga_terakhir ÷ faktor(tempat_terakhir) × faktor(tempat_ini) ÷ 10) × 10`, dengan `faktor = SELISIH_TOKO[tempat][kode_huruf_pertama_obat mod 3]` (tabel tetap). Tampil dengan "≈ Rp N" abu, `title` "Taksiran, belum ada nota". Ini simulasi (§10).
- **Termurah** (`:292,309`): untuk satu obat, bandingkan harga (nota atau taksiran) di semua pemasok aktif; yang terkecil termurah; seri dimenangkan pemasok berurutan id terkecil. Bila tak satu pun punya harga: "—".
- **Cocok pencarian** (`:134,211-214`): huruf besar/kecil diabaikan. Penyakit: kode, nama, nama medis, kata keluhan. Obat: nama, isi zat. Pemasok: nama, jenis, alamat, nama obat langganan.
- **Urutan**: Penyakit menurut kunjungan/bulan menurun; Obat menurut urutan data; Pemasok menurut id.
- **Golongan Obat keras = terkunci** (`:128`): tidak bisa diberikan di Pemeriksaan tanpa pelimpahan dokter, tidak masuk saran, tidak bisa dipilih ke paket (`UU 38/2014` di komentar).
- **Riwayat berversi**: harga dan golongan tidak ditimpa; mengubah menambah versi "berlaku mulai". Kunjungan lama tetap dinilai dengan golongan lama.
- **Arsip, bukan hapus.**

## 9. Teks dan saran SEDIA ✦

| Teks | Tempat | Masukan | Jenis |
|---|---|---|---|
| "✦ SEDIA Kata keluhan pemicu" (+ penjelasan) | Profil Penyakit | kata keluhan per penyakit; dicocokkan di Pemeriksaan dengan teks keluhan | Aturan pencocokan kata; daftar kata diisi manusia (kamus AI-0 dapat mengusulkan, `audit-prototipe-vs-kode.md` §10 butir 2) |
| "Muncul sebagai saran SEDIA ✦ di Pemeriksaan" (Paket saran obat) | Profil Penyakit | paket per kode | Aturan tetap, diatur perawat; obat keras tidak pernah disarankan. Usulan paket dari data impor (§10 butir 3 audit) belum ada |
| Tag "✦ naik N%" / "✦ turun N%" / "stabil" | Kartu dan profil Penyakit | tebakan 4 pekan vs 4 pekan terakhir nyata | Hitungan atas keluaran model Perkiraan (bukan model sendiri di halaman) |
| Grafik "✦ 4 pekan" | Profil Penyakit | kunjungan 12 pekan + tebakan 4 pekan | Model (Perkiraan; Holt-Winters/pola musim dari worker) |
| Kalimat musim, mis. "Naik saat musim hujan (Nov–Feb) dan menjelang UAS." | Profil Penyakit | teks per penyakit dari Perkiraan | Teks tetap di prototipe; di produk dari worker (faktor musim tetap tampil, keputusan pemilik butir 8; bila belum terbukti ditandai demikian) |
| "Saran:" tag "+ kata" | Kata keluhan, mode ubah | kata dari daftar bantu untuk kode itu | Aturan (pencarian di kamus) |
| Saran ICD (maks 6) | Nama & kode, mode ubah | teks yang diketik | Aturan (pencocokan teks di daftar bantu); versi asli: kamus ICD-10 lengkap |
| "Barang sampai di UKK ±N hari … (dipakai SEDIA menghitung kapan harus memesan)" | Profil Pemasok | lama kirim pemasok | Aturan (peta lama kirim) |
| "≈ Rp N" taksiran harga | Tabel harga | harga terakhir × faktor tempat | Demo (§10) |
| Prompt ICD (disalin ke asisten AI luar) | Panduan kode ICD | — | Teks tetap untuk LLM luar; hasilnya wajib dicek manual |

Prompt ICD persis (`katalog.html:154-157`):
```
Saya perawat di UKK asrama putri kampus (±1.200 mahasiswi, tanpa dokter jaga).
Tolong susun daftar penyakit yang sering ditangani UKK seperti ini, dalam tabel:
kode ICD-10 | nama sehari-hari (yang diucapkan mahasiswi) | nama medis | 5 kata keluhan yang biasa diucapkan.
Pakai kode ICD-10 versi WHO 2019 / yang dipakai Kemenkes. Tandai kalau kodenya perlu dicek ulang.
```
(Kata "±1.200 mahasiswi" dan "asrama putri kampus" adalah label per fasilitas.)

## 10. Hanya demo — jangan dibangun

- Data contoh: 20 penyakit, paket, 16 obat, 4 pemasok, harga awal, riwayat belanja, tren (`sedia.js`).
- Penyimpanan di memori halaman: perubahan Katalog di prototipe tidak keluar dari iframe-nya (tiap iframe punya salinan sendiri); hanya catatan aktivitas yang tersimpan di `localStorage`. Jangan ditiru; semua pengubahan ditulis ke server.
- `S.log` ("Riwayat perubahan") dengan pelaku tetap "Ns. Laila" dan jam setempat (`katalog.html:183`). Versi asli: dari Catatan aktivitas dengan pengguna sebenarnya.
- Tanggal tetap "9 Nov 2026" pada versi harga dan golongan (`:121,319`).
- Taksiran harga (`SELISIH_TOKO`, §8) dan tanda "≈".
- Tren dan kalimat musim bawaan (`TREN`).
- Bilah pembanding `.cmp`, `.kartu` vs `.tbl` varian (gaya CSS varian A tabel tak terpakai).
- Pemilih peran ("Ganti peran", "Ulang contoh") di kerangka.
- Komentar `ponytail:` di halaman ini dan batasnya, semuanya **disimulasikan, harus dibangun asli**:
  - `katalog.html:111` taksiran harga dari harga terakhir × selisih tetap: ganti dengan harga nota asli. Versi asli: harga per pemasok hanya dari nota Belanja atau isian; tempat tanpa data tampil "—" (belum jelas apakah taksiran tetap diperlukan, §13).
  - `katalog.html:138` daftar ICD pendek: ganti kamus ICD-10 lengkap (±14.000 kode) dari Kemenkes/WHO dengan pencarian cepat.
  - `sedia.js:265-266` penanda nama otomatis memindai teks halaman: versi asli memakai komponen tautan eksplisit untuk setiap nama (tidak memindai DOM), dengan daftar nama dari database; batas di prototipe: nama di dalam tombol tidak ditandai.
  - `sedia.js:186` satu harga beli per obat: versi jadi memakai harga batch yang diambil (berpengaruh ke harga di profil Obat).
  - `katalog.html:99` dan `sedia.js` pemuatan berkas statis tanpa cache: tidak relevan.
- Disimulasikan: Salin prompt memakai papan klip peramban; tombol WhatsApp memakai `wa.me` (asli, tetap).

## 11. Kasus tepi yang ditangani

| Kasus | Perilaku di prototipe |
|---|---|
| Nama kosong pada item baru | Toast "Nama wajib diisi."; tidak menyimpan |
| Tutup laci saat item baru | Item dibuang; pemasok baru juga dibuang dari tabel nama/harga |
| Kode ICD tidak berformat | Toast "Kode ICD-10 contohnya J06.9." |
| Kode ICD ganda | Toast "Kode J06.9 sudah ada." (mengacu kode yang diketik) |
| Kode ICD diganti | Paket saran dan entri riwayat ikut pindah |
| HP tidak sah | Toast "No. HP harus diawali 08, 10–13 angka."; HP kosong boleh |
| NPWP tidak sah | Toast "NPWP harus 15 atau 16 angka."; NPWP kosong boleh |
| HP awalan 62 | Diganti 0 saat mengetik |
| NPWP 16 angka | Format spasi 4-4-4-4; 15 angka format titik-strip |
| Obat keras | Gembok; tidak masuk paket; "tidak disarankan" bila sudah ada di paket; tidak bisa dicentang di "Penyakit terkait"; tidak bisa dipilih di tambah paket |
| Ubah golongan | Tambah versi "Riwayat golongan" |
| Isian kosong pada item lama | Tidak menimpa nilai lama |
| Harga 0, kosong, atau tidak berubah | Diabaikan |
| Pemasok tanpa NPWP | Tag kuning "NPWP belum diisi" |
| Pemasok 24 jam | Teks jam "24 jam" |
| Obat belum pernah dibeli | Harga "—"; teks "Belum pernah dibeli. …" |
| Obat tanpa pakai harian | Baris "cukup ±N hari" tidak ditampilkan |
| Obat tanpa batch | Batch "Belum ada" |
| Penyakit tanpa tren | Kotak "Kasus terlalu sedikit untuk ditebak per pekan." |
| Penyakit tanpa paket | "Belum ada paket. Perawat memilih obat sendiri." |
| Hasil cari kosong | "Tidak ada. Cek ejaan atau nama dagang." |
| Perubahan peran | Pensil dan Arsipkan disembunyikan/ditampilkan tanpa muat ulang |
| Stok berubah dari halaman lain | Batch dimuat ulang dan halaman digambar ulang (`:354`) |
| Perintah dari halaman lain (`{tab, pilih}`) | Membuka tab dan profil itu (`:353`); id pemasok diubah ke angka |
| Buka lewat `?laci=jenis:id` | Hanya laci; id pemasok diubah ke angka |
| Posisi gulir laci | Dipertahankan saat digambar ulang |
| Tag HTML pada nama | Di-escape pada isian; nama dalam kartu tidak di-escape di prototipe (versi bangun wajib meng-escape semua teks) |

## 12. Kriteria terima

- [ ] Hero menampilkan "Katalog" dan kalimat persis; tiga tab dengan hitungan item aktif.
- [ ] Placeholder cari berbeda per tab dan persis seperti §3.1; pencarian menyaring langsung.
- [ ] Daftar menampilkan 8 kartu; "Tampilkan semua (N)" dan "Tampilkan yang sering saja" bekerja; cari menampilkan semua hasil dengan judul `N hasil untuk “…”`.
- [ ] Penyakit diurut kunjungan/bulan menurun; kartu memuat kode, nama medis, ±N/bulan, tag tren (✦ naik/turun/stabil) dan tag paket.
- [ ] Mengetuk kartu membuka laci kanan (bawah di HP) dengan judul "Penyakit"/"Obat"/"Pemasok", tanpa meninggalkan halaman.
- [ ] Laci bisa bertumpuk satu tingkat dengan "‹ Kembali"; "Buka di Katalog" membuka halaman Katalog dengan profil terbuka; ✕ dan Esc menutup.
- [ ] `/katalog?laci=obat:pct`, `penyakit:J06.9`, `pemasok:2` membuka profil yang sesuai; id tidak ada → "Tidak ditemukan."
- [ ] Setiap bagian punya pensil; pensil berubah jadi "Simpan"; Simpan menulis ke server dan catatan aktivitas, toast "Tersimpan & dicatat."
- [ ] Kode ICD divalidasi dengan pola dan keunikan; pesan galat persis.
- [ ] Saran ICD maksimal 6, tag "sudah ada" benar; memilih saran mengisi kode, nama medis, nama UKK (bila kosong).
- [ ] Kata keluhan disimpan huruf kecil dan spasi tunggal; saran "+ kata" bekerja.
- [ ] Paket saran: ubah jumlah, hapus, tambah (obat keras tidak bisa dipilih); simpan mencatat sebelum/sesudah.
- [ ] Obat: data, penyakit terkait, aturan pakai default, isi sama & pengganti, stok & batch (ED "bb/tt"), harga per tempat beli (termurah hijau).
- [ ] Mengubah golongan menambah "Riwayat golongan"; mengisi harga menambah "Riwayat harga"; versi lama tidak hilang.
- [ ] Pemasok: HP dan NPWP terformat saat mengetik, divalidasi dengan pesan persis; tombol telepon dan WhatsApp; tag "NPWP belum diisi" bila kosong.
- [ ] "Cara beli" memuat semua pilihan di §5.1 dan baris "Barang sampai di UKK ±N hari …".
- [ ] "Harga per obat" memuat kolom Obat / Di sini / Termurah dan penanda "ini".
- [ ] Riwayat belanja menautkan ke Belanja.
- [ ] Arsipkan dan Pulihkan bekerja; item terarsip hilang dari daftar, hitungan, pilihan paket, dan halaman lain.
- [ ] Item baru yang ditutup tanpa simpan dibuang.
- [ ] Keuangan tidak melihat pensil, Simpan, Arsipkan, maupun "+ Tambah …".
- [ ] Nama obat, penyakit, dan pemasok di halaman lain memakai garis bawah putus-putus dan membuka laci yang sama.
- [ ] Tidak ada kata "Mahasiswi", "UKK", "Lemari", "Perawat" yang tertulis mati di kode.

## 13. Belum jelas

1. **"+ Tambah …" untuk Keuangan**: prototipe tidak menyembunyikannya (celah). Ditulis disembunyikan mengikuti niat di `katalog.html:349`; mohon konfirmasi.
2. **Siapa mengisi NPWP pemasok**: Belanja memberi tahu Keuangan "NPWP pemasok belum diisi (Katalog › Pemasok)" (`belanja.html:390`), tetapi Keuangan hanya membaca di Katalog.
3. **Mengosongkan isian**: isian kosong tidak menimpa nilai lama, sehingga NPWP, HP, nama medis, atau semua kata keluhan tidak bisa dikosongkan sesudah terisi. Disengaja atau celah?
4. **Mengubah kode ICD tidak dicatat** di riwayat (hanya nama dan nama medis). Seharusnya dicatat; ditulis sebagai wajib tercatat.
5. **Pemulihan dari arsip** mencatat sebelum "aktif" dan sesudah "aktif" (seharusnya sebelum "arsip") (`katalog.html:239`). Ditulis sebagai "arsip → aktif".
6. **Lemari, pakai harian, dan stok awal obat baru** tidak bisa diisi di Katalog (lemari bawaan A, pakai harian 0). Di mana diisi?
7. **Dampak arsip pada halaman lain** hanya dinyatakan lewat teks; prototipe tidak menerapkannya di Pemeriksaan, Stok, Belanja. Bagaimana arsip obat yang masih punya stok atau batch?
8. **Taksiran harga "≈"**: apakah tetap ada di produk (taksiran dari harga terakhir) atau diganti "—" bila belum ada nota?
9. **"Penyakit terkait" membuka profil penyakit** dengan mengubah tab di dalam laci (`katalog.html:291`); itu membuat laci pertama menampilkan "Tidak ditemukan." saat digambar ulang. Perilaku salah, tidak ditiru; yang diinginkan: membuka tingkat laci baru.
10. **Mode ubah ditinggalkan tanpa simpan**: pensil bagian lain atau penutupan laci membuang isian; paket (jumlah, hapus, tambah) langsung berlaku sebelum "Simpan". Perlu aturan simpan yang konsisten.
11. **Simpan di item baru dari bagian selain bagian awal**: memanggil pemeriksaan nama yang bisa gagal karena kolom nama tidak ada (`katalog.html:325`). Perilaku asli yang diinginkan belum ditulis.
12. **Hak mengubah per bagian**: apakah perubahan harga/pemasok oleh Perawat perlu persetujuan Keuangan? Prototipe: tidak.
13. **Kunjungan per bulan di kartu Penyakit** adalah angka contoh; rentang (30 hari? rata-rata bulan?) belum didefinisikan.
14. **Tren hanya untuk lima penyakit**; ambang "kasus terlalu sedikit" (berapa kunjungan) belum disebut.
15. **Penanda nama untuk nama mahasiswi** ada di aturan yang sama; privasi bagi Keuangan (laci Mahasiswi tanpa diagnosis) tidak diuji di sini.
16. **Pemasok: label "Barang sampai di UKK"** memakai kata "keuangan menyetujui belanja"; pemicu "mulai hitung" (disetujui, dipesan, diajukan) belum konsisten dengan Belanja.
17. **Kolom PBF di spek lama** (izin, apoteker penanggung jawab, termin, diskon) tidak ada di prototipe dan tidak dibangun (`audit-prototipe-vs-kode.md` §4.2).
18. **Konflik tempat tinggal data stok**: kartu Obat menghitung stok dari semua batch belum lewat ED, termasuk karantina; Stok mengecualikan karantina.
