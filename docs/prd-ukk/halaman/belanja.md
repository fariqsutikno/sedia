# Belanja obat

- Berkas sumber: `sedia-prototipe/mockup/halaman/belanja.html` (599 baris) · data bersama `sedia-prototipe/mockup/aset/sedia.js` · kerangka `index.html`.
- Peran yang boleh: `laila sari` (Perawat "Ns. Laila" dan Keuangan "Pak Wisnu") (`index.html:140`).
- Grup menu: "Obat & uang" (`index.html:150`). Menu bawah HP: Perawat = Beranda · Pemeriksaan · Stok · Belanja; Keuangan = Beranda · Belanja · Anggaran · Laporan (`index.html:151`).
- Rute Next.js usulan: `/belanja` (daftar + panel berkas), `/belanja/[id]` (satu berkas; halaman sendiri di HP). Perintah dari halaman lain: `/belanja?buka=<id berkas>` (`belanja.html:598`).
- Acuan lain: `konsep-solusi.md` §1, §6, §9, §11, §12; `analisis-ux.md` "Audit rumus"; `audit-prototipe-vs-kode.md` bagian 9.

**Peringatan keputusan pemilik (bagian 9 audit).** Rumus pesan di mockup adalah versi sederhana. Versi lengkap (cadangan pengaman dengan σd dan σL, titik pesan/ROP, isi-sampai-batas, EOQ kelas A, ABC, VEN, urutan tunda saat anggaran kurang) **menggantikannya**. Bagian 8 mencatat rumus mockup dan menandai mana yang diganti. Rumus lengkap ditulis terpisah di `docs/prd-ukk/02-rumus.md`. "Hampir habis" memakai `stok_tersedia ≤ titik_pesan` (keputusan 6).

**Peringatan keputusan pemilik: Anggaran & kas dibangun bersama halaman ini** (keputusan 4). Satu model data uang: nota, talangan, komitmen, terpakai, sisa. Lihat bagian 7.4.

---

## 1. Tujuan dan JTBD

Satu halaman untuk seluruh pekerjaan belanja obat. Satu usulan = satu **berkas** yang berpindah tangan, seperti map fisik (`konsep-solusi.md` §1, pilihan b). Isi dan tombol berubah mengikuti tahap dan peran.

Urutan tahap berkas rutin/mendesak: **Draf → Ajukan → (Menunggu pimpinan, hanya bila nilai di atas batas pimpinan; lihat 3.6b) → Disetujui → Dibelanjakan → Diterima → Selesai**. Berkas talangan: **Dibayar perawat → Diganti keuangan** (`belanja.html:289-293`).

JTBD yang dilayani (`analisis-ux.md` Tahap 2, baris 78-103):
- **P4/P5 (Perawat):** tahu kapan harus mengajukan dan berapa banyak, supaya stok tidak putus. Tahu pilihan bila barang kosong/telat.
- **K1 (Keuangan):** saat usulan diajukan, lihat total, alasan, dan sisa anggaran, lalu setujui yakin (target ≤ 1 menit).
- **K7 (Keuangan):** saat membeli, lihat tempat beli, harga terakhir, dan catat nota di satu tempat.
- **K2 (Keuangan):** tahu sudah terpakai berapa dari anggaran obat tahun ini (kepala halaman).
- **P2 (Perawat):** menerima barang, mencocokkan, mengisi ED, stok bertambah.
- **Belanja mendesak / talangan:** perawat membeli sendiri dulu lalu diganti (`konsep-solusi.md` §6.2: tidak ada kas kecil).

Pengguna melihat tiga hal sekaligus: (1) berkas mana yang menunggu saya, (2) angka anggaran, (3) apa langkah saya berikutnya (`belanja.html:378`).

---

## 2. Tata letak — laptop dan HP

Kepala halaman berwarna biru bergradasi (`.hero`, `belanja.html:27`). Di bawahnya grid dua kolom (`.vA .grid`, `belanja.html:60`).

| Lebar | Tata letak |
|---|---|
| Laptop (> 1100px) | Kolom kiri **340px** = kartu "Pengajuan belanja" (daftar). Kolom kanan = isi berkas terpilih. Berkas `nov` terbuka saat halaman dimuat (`belanja.html:297`). |
| ≤ 1100px | Kolom kiri **300px** (`belanja.html:123`). |
| ≤ 760px (HP) | Satu kolom. Hanya salah satu tampil: daftar (belum ada berkas dibuka) atau isi berkas (`.vA.buka` menyembunyikan daftar, `belanja.html:127`). Tombol **"← Semua pengajuan"** muncul di kepala berkas untuk kembali ke daftar (`belanja.html:128`, `:368`). Padding halaman 10/12px. |

Yang pindah/ditumpuk di HP (`belanja.html:124-135`, `:163`, `:202`):
- Judul h1 20px. Tombol kepala (`.hbtn`) melebar sama rata. Kotak cari penuh satu baris.
- Legenda anggaran (`.ang-leg`) 3 kolom → 1 kolom; tiap baris: label kiri, angka kanan.
- Kartu `Diusulkan / Akan disetujui / Sisa` (`.banding`) 3 kolom → 2 kolom.
- Baris obat (`.obr`): 4 kolom → 2 kolom; angka rupiah turun ke bawah nama, rata kiri. Baris putusan (`.obr.putusan`): tombol Setujui/Kurangi/Tunda turun satu baris penuh. Isian jumlah+alasan (`.putusx`) jadi satu kolom.
- Baris baca (`.baris`): jumlah turun di bawah nama, rata kiri.
- Linimasa riwayat: waktu turun di bawah teks.
- Tombol kecil dan tombol kepala min. tinggi 44px. Tombol di bilah aksi bawah melebar sama rata (`.aksi .btn{flex:1}`).
- Bilah aksi (`.aksi`) **menempel di bawah kartu** (sticky) di semua lebar, berisi total + tombol utama tahap itu (`belanja.html:104`).
- Titik henti 899px dipakai kerangka (menu bawah HP 5 kolom), bukan halaman ini (`index.html:85`).

Warna utama (token `:root`, `belanja.html:9-16`): biru `#1F6FEB` (aksi utama), hijau-toska `#0E7369` (✦ SEDIA), hijau `#1A7239` (ok), kuning `#8A5300` (peringatan), merah `#B3261E` (bahaya). Latar `#EDF4FF`. Font Manrope. Kartu radius 22px.

---

## 3. Isi per bagian/tab/tahap

Seluruh teks di bawah disalin persis. `${…}` = nilai dinamis. "Laila" = peran Perawat; "Wisnu" = peran Keuangan. Dalam build, nama diambil dari data pengguna (lihat bagian 7).

### 3.0 Pola lintas bagian

- **Format rupiah** `rp(n)`: `Rp ` + angka dibulatkan, pemisah titik (`Rp 9.644.400`) (`belanja.html:302`). **Ringkas** `rpJt`: `Rp 0,96 jt` (maks 2 desimal) (`:303`). Angka biasa `fmt`: pemisah titik (`:304`).
- **Tanggal pendek** `tglPendek`: `Sen 9 Nov` = hari 3 huruf (Min Sen Sel Rab Kam Jum Sab) + tanggal + bulan 3 huruf (Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des) (`:241`, `:255`).
- **Toast**: satu saja pada satu waktu (yang lama dihapus), kotak gelap di tengah bawah, hilang setelah **3.200 ms**, lebar maks 560px (`belanja.html:305`, `:120`). Daftar toast lengkap di bagian 4 dan 5.
- **Tanda ✦ hijau** di depan nama obat = obat berasal dari usulan SEDIA (`x.asal==='sedia'`), tooltip "Dari usulan SEDIA" (`:329`).
- **Nama obat dan nama pemasok di teks otomatis jadi tautan** bergaris putus-putus yang membuka **laci profil** (obat atau pemasok) di atas halaman. Berlaku untuk teks di luar tombol/pilihan/isian (`sedia.js:255-288`). Nama di dalam tombol (baris daftar berkas, pilihan hasil cari) tidak ditautkan. Laci profil dibahas di PRD Katalog.
- **Semua langkah berkas masuk Catatan aktivitas** (`catat`, `belanja.html:324`). Lihat bagian 7.5.
- Jendela (modal) hanya ditutup lewat tombolnya; klik latar dan Esc tidak menutup (`belanja.html:115`, tidak ada handler).

### 3.1 Kepala halaman (`kepala()`, `belanja.html:338-343`)

Baris atas:
- Judul: **"Belanja obat"**.
- Subjudul: `${n} pengajuan menunggu Anda` bila n > 0, bila tidak **"Tidak ada yang menunggu Anda"**, lalu ` · perawat mengusulkan → keuangan menyetujui & membeli → perawat menerima`. n = jumlah berkas yang `giliran` = peran aktif (berkas Selesai tidak dihitung).
- Tombol kanan, **Perawat**: **"+ Pengajuan rutin"** dan **"+ Beli mendesak"**.
- Tombol kanan, **Keuangan**: **"Batas talangan: tidak dibatasi"** atau **"Batas talangan: Rp 100.000"** (nilai pilihan terakhir).

Kotak anggaran (`.ang`, di dalam kepala, kedua peran sama):
- Judul tebal: `Anggaran obat 2026 (Jan–Des): ${rp(ANGGARAN_TAHUN)}`. Kanan: `Rata-rata belanja ${rpJt(rata)}/bulan · sisa cukup ±${sisa/rata, 1 desimal} bulan`.
- Batang 12px dua segmen: putih penuh = **terpakai**, putih bergaris miring = **disetujui, belum dibeli** (komitmen). Lebar = nilai ÷ anggaran tahun, 1 desimal persen. `aria-label`: `Terpakai ${pct}, disetujui ${pct}`.
- Tiga angka (`.ang-leg`):

| Label (dengan kotak warna) | Angka | Sumber |
|---|---|---|
| Sudah dibelanjakan | `terpakai()` | `TERPAKAI_AWAL` + jumlah nilai nota bulan berjalan (Nov 2026), termasuk talangan sejak dibayar (`:320`) |
| Disetujui, belum dibeli | `komitmen()` | Berkas tahap Disetujui, baris tidak ditunda dan belum Dibeli/Tidak tersedia × harga terakhir (`:321`) |
| Sisa bisa dipakai | `sisa()` | `ANGGARAN_TAHUN − terpakai − komitmen` (`:322`) |

Nilai awal data contoh: terpakai Rp 9.644.400 (9.603.900 + 40.500), komitmen Rp 0, sisa Rp 5.355.600, rata-rata `Rp 0,96 jt`, sisa cukup ±5,6 bulan.

### 3.2 Kolom kiri: "Pengajuan belanja" (`daftar()`, `belanja.html:354-362`)

Urutan dari atas:
1. Judul h2 **"Pengajuan belanja"**; keterangan **"Usulan belanja dan talangan perawat, dari diajukan sampai barang diterima."**
2. Kotak cari (`type=search`, id `qBerkas`), placeholder **"No. pengajuan, obat, nota, apotek…"**. Mencari di: judul, nomor berkas, nama obat tiap baris, nomor nota, nama tempat beli nota (tanpa huruf besar/kecil). Mengetik mengembalikan ke halaman 1 dan fokus tetap di kotak.
3. Segmen status (4 tombol, satu aktif): **Berjalan** (bawaan) · **Giliran saya** · **Selesai** · **Semua**.
4. Dua pilihan: `Jenis` = **"Semua jenis"**, **Belanja rutin**, **Belanja mendesak**, **Talangan**; `Tahun` = **"Semua tahun"** + tahun-tahun yang ada di data, terbaru dulu.
5. Baris hitung: `${n} pengajuan` (angka pemisah titik) atau **"Tidak ada yang cocok."** Di kanan, hanya **Keuangan** dan hanya saat saringan belum "talangan": chip kuning **"Talangan belum diganti"**.
6. Daftar kartu berkas, **8 per halaman** (`PER_HALAMAN`). Urutan = urutan data: berkas baru di paling atas, lalu terbaru ke terlama. Tiap kartu:
   - Baris 1: judul tebal kiri, nilai berkas tebal kanan.
   - Baris 2 kecil: `${no} · ${tgl} · ${jenis}`.
   - Baris 3: tag tahap + tag pembayaran (bila ada).
   - Kartu terpilih berlatar biru muda bergaris biru.
7. Pager bila halaman > 1: tombol `‹`, nomor halaman (1, sebelum, kini, sesudah, terakhir; celah ditulis `…`), `›`. `aria-label` "Halaman N". `‹` mati di halaman 1, `›` mati di halaman terakhir.

**Aturan saringan** (`tersaring()`, `:346-350`): status `jalan` = tahap bukan selesai; `anda` = giliran = peran aktif; `selesai`; `semua`; `talangan` (hanya lewat chip) = tag pembayaran tepat **"Talangan · belum diganti"**. Jenis cocok persis. Tahun = awalan `ym`. Chip "Talangan belum diganti" menghilang setelah dipilih dan tidak ada segmen yang menyala sampai salah satu segmen ditekan lagi. Setiap mengubah saringan kembali ke halaman 1.

**Nilai berkas** (`nilaiBerkas`, `:318`): bila sudah ada nota → jumlah nota; bila sudah diputus (tahap Disetujui ke atas) → nilai disetujui; selain itu nilai usulan.

**Tag tahap** (`tagTahap`, `:328`): Selesai = hijau **"Selesai"**; giliran peran aktif = biru **"Giliran Anda"**; selain itu abu **"Menunggu ${nama}"**.

**Tag pembayaran** (`bayar`, `:325-327`):

| Keadaan | Teks | Warna |
|---|---|---|
| Belum ada nota dan tahap Draf/Ajukan | (tidak ada tag) | — |
| Belum ada nota, tahap lain | Dana belanja · belum dibeli | abu |
| Ada nota talangan, semua sudah `diganti` | Talangan · sudah diganti | hijau |
| Ada nota talangan, ada yang belum diganti | Talangan · belum diganti | kuning |
| Ada nota, bukan talangan | Dana belanja · lunas | hijau |

### 3.3 Kepala berkas, jejak, strip giliran, riwayat (`isi()`, `belanja.html:367-379`)

Kartu kanan terdiri dari, berurutan:
1. Tombol "← Semua pengajuan" (hanya ≤ 760px).
2. Judul h2 = judul berkas; di bawahnya kecil `${no} · ${jenis} · dibuat ${tgl}` + ` · ${tag pembayaran}` bila ada. Kanan: nilai berkas, tebal 18px.
3. **Jejak tahap** (`jejak()`, `:364`). Rutin dan mendesak, 4 langkah: **Disusun perawat · Disetujui keuangan · Dibelanjakan · Diterima perawat**. Talangan, 2 langkah: **Dibayar perawat · Diganti keuangan**. Bulatan 24px: langkah lewat = biru berisi ✓; langkah sekarang = bergaris biru dengan angka urut, label ditambah teks kecil **"sekarang"**; berikutnya = abu dengan angka. Garis penghubung biru sampai langkah sekarang. Berkas Selesai (rutin/mendesak): keempat langkah ✓. (Lihat 13.14 untuk keganjilan jejak talangan Selesai.)
4. **Strip giliran** (satu dari tiga):
   - Giliran Anda (biru muda): **"Giliran Anda: ${langkah}"**. Langkah per tahap (`langkahAnda`, `:380`):
     - draf, ada baris: "periksa usulan, ubah atau hapus bila perlu, lalu ajukan ke keuangan."
     - draf, kosong: "minta usulan dari SEDIA atau tambah obat sendiri."
     - ajukan: "putuskan tiap obat: setujui, kurangi, atau tunda."
     - setuju: "beli di apotek mana saja, lalu catat notanya."
     - beli: "cocokkan barang dengan nota, lalu terima."
     - talangan: "periksa nota, lalu ganti uang Ns. Laila."
   - Menunggu orang lain (abu), kalimat + titik, dan tombol kecil **"Ingatkan lewat WhatsApp"** (`ALUR`, `:289-291`):
     - draf: "Ns. Laila masih menyusun usulan."
     - ajukan: "Menunggu Pak Wisnu menyetujui."
     - setuju: "Menunggu Pak Wisnu berbelanja dan mencatat nota."
     - beli: "Menunggu Ns. Laila mencocokkan barang."
     - talangan: "Menunggu Pak Wisnu mengganti uang Ns. Laila."
   - Berkas Selesai: tidak ada strip.
5. **Spanduk "Dikembalikan"** (merah) bila berkas Draf punya alasan tolak, untuk kedua peran: **"Dikembalikan Pak Wisnu: “${alasan}”. Perbaiki lalu ajukan lagi."** (`:370`).
6. **Badan** menurut tahap dan peran (3.4 sampai 3.10).
7. **Riwayat pengajuan**: bagian lipat, tertutup kecuali berkas Selesai (terbuka). Judul **"Riwayat pengajuan · ${jumlah catatan}"**. Linimasa: titik, nama pelaku tebal, teks di bawahnya, waktu di kanan (`2 Nov 07.00`). Pelaku berawalan "SEDIA" = titik hijau-toska. Pelaku dan waktu persis seperti yang ditulis `catat`.

### 3.4 Matriks tahap × peran

| Tahap (kode) | Giliran | Peran yang punya giliran melihat (mode kerja) | Peran lain melihat (mode baca) |
|---|---|---|---|
| Draf (`draf`) | Perawat | 3.5 Draf: kartu saran bila kosong, daftar yang bisa diubah bila ada. `isiDraf`/`kartuSaran` | **Keuangan:** daftar baca saja (`daftarKelompok`) atau **"Belum ada obat."** + strip menunggu |
| Ajukan (`ajukan`; label menu "Menunggu persetujuan") | Keuangan | 3.6 Putusan per baris. `isiSetujui` | **Perawat:** daftar baca saja + strip "Menunggu Pak Wisnu menyetujui." |
| Menunggu pimpinan (`menunggu_pimpinan`) | Pimpinan | 3.6b: nilai beku, **Setujui** (PIN) atau **Kembalikan ke keuangan** (alasan wajib) | **Keuangan:** daftar baca + tombol **Tarik kembali dari pimpinan**; **Perawat:** daftar baca + strip "Menunggu Pimpinan menyetujui karena nilainya di atas batas pimpinan." |
| Disetujui (`setuju`) | Keuangan | 3.7 Daftar belanja + Catat nota. `isiBelanja` | **Perawat:** daftar status beli (tanpa tombol) + strip. `statusBelanja(b,false)` |
| Dibelanjakan (`beli`) | Perawat | 3.8 Terima barang. `isiTerima` | **Keuangan:** nota baca (dengan **Koreksi nota**) + hasil keputusan + strip. `notaBaca`+`daftarKeputusan` |
| Diterima/Selesai (`selesai`) | — | — | **Kedua peran:** 3.9 Ringkasan selesai. `isiSelesai`. Tombol **Koreksi nota** hanya Keuangan |
| Talangan (`talangan`) | Keuangan | 3.10 Talangan: tombol **Ganti** | **Perawat:** daftar baca + strip "Menunggu Pak Wisnu mengganti uang Ns. Laila." tanpa tombol |

Catatan: mode baca selalu berisi strip "Menunggu …" dengan tombol **Ingatkan lewat WhatsApp**. Jejak tahap sama di kedua peran.

### 3.5 Tahap Draf, peran Perawat

**(a) Draf kosong, belum ada yang dihapus: Kartu saran** (`kartuSaran()`, `belanja.html:419-432`). Tidak ada baris, ini tampilan awal:

1. Kotak ✦ (hijau toska): label **"✦ SARAN SEDIA · KAPAN MEMESAN"** + kalimat gabungan:
   - bila ada obat mendesak: `**${n} obat mendesak** (${nama pendek, dipisah koma}) stoknya habis sebelum barang sempat datang, jadi diajukan **hari ini**.`
   - bila ada obat rutin: `**${n} obat lainnya** dikumpulkan jadi satu belanja yang diajukan paling lambat **${tglPendek}**, batas paling awal yang masih aman.`
   - bila ada obat ditahan: `${n} obat ditahan karena stoknya masih cukup.`
   - bila ketiganya kosong: "Semua obat sudah ada di pengajuan."
   - "Nama pendek" = kata pertama nama obat.
2. **Blok merah "Ajukan hari ini · ${n} obat"** (hanya bila ada mendesak). Anak judul kanan: "Barang butuh waktu, stok tidak menunggu". Tiap obat satu baris `.baris` (nama tebal; kecil: `stok ${n} ${satuan}, habis hari ini|cukup ${n} hari` + ` · ${ALASAN_SEDIA}` bila ada; lipatan "Kenapa tanggal ini?"; kolom tengah: tag; kolom kanan: **tanggal batas** atau **"Hari ini"** + kecil "batas ajukan"). Tag tengah: merah `bisa kosong ±${n} hari` bila `hariKosong>0`, bila tidak kuning `tanpa penyangga`. Di bawah: kecil abu "Kalau stok kosong sebelum barang datang, beli sendiri dulu (talangan), nanti diganti keuangan." Tombol: **"Buat pengajuan mendesak · ${n} obat"** (utama), **"Beli sendiri dulu (talangan)"**.
3. **Blok "Belanja gabungan · ${n} obat"** (hanya bila ada rutin). Anak judul: "Satu nota, satu persetujuan keuangan".
   - Label kecil "Diajukan ke keuangan tanggal:" lalu tombol-tanggal (`.opsiTgl`): pilihan unik dari {0, t, 7, 14} hari dari hari ini, urut naik; t = batas terawal di antara obat rutin (7 bila tidak ada). Tiap tombol dua baris: tanggal tebal + teks kecil `hari ini` (0) / `saran SEDIA` (= t) / `${n} hari lagi`. Yang terpilih = bawaan t; pilihan dipegang di `S.tg`.
   - Kalimat status: bila ada yang batasnya < tanggal pilihan: tag merah `${n} terlambat` + `${nama} akan habis sebelum barang datang.`; bila tidak: tag hijau **"Semua aman"** + "tidak ada yang habis sebelum barang datang."
   - Satu baris `.baris` per obat. Tag tengah: bila `batasAjukan < T`: merah `kosong ±${hariKosong(o,T)} hari` bila > 0, kalau tidak kuning `penyangga terpakai`; selain itu hijau `aman`. Kanan: tanggal batas ajukan atau "Hari ini" + "batas ajukan".
   - Tombol hijau toska **"✦ Jadwalkan belanja gabungan · ${tglPendek(T)}"**.
4. Bila ada ditahan: kecil abu `Ditahan (${n}): ${nama} cukup ${n} hari · …`.
5. Lipatan **"Dari mana angka-angka ini?"** (3.11).
6. Teks kecil abu **"atau tambah obat sendiri:"** lalu kotak "Tambah obat" (3.5c).

**(b) Draf berisi baris: Daftar usulan** (`isiDraf()`, `:397-406`). Berurutan:
1. Spanduk tenggat (`bannerTenggat`, `:408-410`):
   - Berkas mendesak dengan tenggat: merah **"Ajukan <b>hari ini</b>: stok obat ini habis sebelum barang sempat datang. Makin lama diajukan, makin lama stok kosong. Rinciannya ada di "Kenapa?" tiap obat."**
   - Berkas lain dengan tenggat: **"Ajukan ke keuangan paling lambat <b>${tglPendek}</b> (${hari ini|n hari lagi}). Sesudah itu, obat yang batasnya lebih awal bisa habis sebelum barang datang. Rinciannya ada di "Kenapa?" tiap obat."** Biru bila belum lewat, merah bila `n < 0`.
   - Hanya pada berkas rutin: bila ada obat mendesak yang belum masuk berkas mana pun, strip merah **"${n} obat mendesak belum diajukan: ${nama pendek}."** + tombol **"Buat pengajuan mendesak"**.
2. Kotak ✦ (bila ada baris asal SEDIA): **"✦ USULAN SEDIA"** + `${n baris berjumlah > 0} obat, ${rp(nilaiUsulan)}. Buka "Kenapa?" untuk hitungannya. Perubahan Anda terlihat oleh keuangan.`
3. Legenda (bila ada baris SEDIA): "✦ dari usulan SEDIA" · "tanpa tanda: ditambah perawat" · "Kelompok otomatis dari sisa hari stok".
4. Tiga kelompok (`KELOMPOK`, `:245`; tampil hanya bila ada isinya), judul `${nama} · ${n}`, keterangan:

| Kelompok | Keterangan |
|---|---|
| Mendesak | Stok habis sebelum barang sempat datang; ajukan hari ini |
| Belanja rutin | `Bisa digabung dalam satu belanja; tiap obat punya batas ajukan sendiri (dalam ${JARAK_BELANJA_HARI} hari), atau ditambah perawat` |
| Tahan dulu | Stok masih cukup; jumlah 0, tidak dibeli bulan ini |

5. Tiap baris obat (`.obr`): nama (dengan ✦) tebal; kecil: `${alasan} · ` bila ada + `stok ${n} ${satuan}, habis hari ini|cukup ${n} hari` + (bukan Tahan: ` · paling lambat diajukan ${tglPendek}` atau ` · <b>ajukan hari ini</b>`) + (baris SEDIA yang jumlahnya diubah: ` · <b>diubah dari ${awal}</b>`); lipatan "Kenapa …?" (3.12); **stepper** `−` [angka] `+`; kolom uang (`${rp(qty×harga)}` atau `—`, kecil `${satuan} · ${rp(harga terakhir)}`); tombol ikon tempat sampah (**"Hapus ${nama}"**).
6. Bila ada yang dihapus (asal SEDIA): kecil abu **"Dihapus: ${nama, dipisah koma}"**.
7. Kotak "Tambah obat" (3.5c).
8. **Bilah aksi** menempel: kiri `**${rp(nilaiUsulan)}**` + kecil ` · sisa anggaran ${rp(sisa())}`; kanan: **"↺ Reset ke saran SEDIA"** (hanya bila ada yang diubah/dihapus) dan **"Ajukan ke keuangan"** (utama).

**(c) Kotak "Tambah obat"** (`tambahObatHtml`, `:407`): isian cari placeholder **"Tambah obat: ketik nama…"**. Mulai dari 2 huruf muncul daftar mengambang (maks 6): nama tebal + kecil `stok ${n} ${satuan} · habis hari ini|cukup ${n} hari`, harga terakhir di kanan. Obat yang sudah ada di berkas tidak muncul. Kosong: **"Sudah ada di pengajuan atau tidak ditemukan."** Klik hasil membuka dialog Tambah (5.3).

### 3.6 Tahap Ajukan, peran Keuangan: putusan (`isiSetujui()`, `belanja.html:453-461`)

1. Tiga kartu (`.banding`): **Diusulkan** `rp(u)` · **Akan disetujui** `rp(s)` · **Sisa anggaran sesudahnya** `rp(sisa()−s)` (angka merah bila `s > sisa()`).
2. Tiga tag hitung: `Disetujui ${n}` (hijau), `Dikurangi ${n}` (kuning), `Ditunda ${n}` (abu).
3. Legenda seperti 3.5b.
4. Tiga kelompok seperti 3.5b. Tiap judul kelompok **kecuali "Tahan dulu"** punya tombol kecil **"Setujui semua"** dan **"Tunda semua"**.
5. Tiap baris (`.obr.putusan`): nama (✦) tebal + ` · diusulkan ${n} ${satuan}` (abu); kecil `subObat` + (bila SEDIA diubah perawat) ` · perawat mengubah dari ${awal}`; lipatan "Kenapa …?"; segmen tiga tombol **Setujui · Kurangi · Tunda** (aktif = putusan baris); nilai: `qtyS × harga` (Tunda: `qty × harga` dicoret); bila putusan bukan Setujui: baris isian — untuk **Kurangi** satu kotak angka (`aria-label` "Jumlah disetujui") + isian teks alasan; untuk **Tunda** hanya alasan. Placeholder alasan **"Alasan (opsional)"** dengan saran (daftar `datalist`): Kurangi → "Melebihi sisa anggaran", "Stok masih ada"; Tunda → "Bulan depan saja", "Tunggu pencairan dari pusat" (`ALASAN_CEPAT`, `:249`). Baris Tunda: nama dan nilai dicoret abu.
6. Bilah aksi: kiri **"Kembalikan ke perawat"** (merah garis) + **"Ulang dari awal"** (hanya bila ada putusan selain Setujui); kanan tombol utama **"Setujui · ${rp(s)}"** (semua Setujui) atau **"Setujui sebagian · ${rp(s)}"**.

### 3.6b Tahap Menunggu pimpinan (peran Pimpinan; ditambahkan di SEDIA, tidak ada di prototipe)

Berlaku bila **batas persetujuan pimpinan** (Anggaran › Batas persetujuan) terisi dan **nilai yang disetujui Keuangan lebih besar dari batas** (sama dengan batas = tidak perlu). Batas kosong: tahap ini tidak pernah muncul dan perilaku tidak berubah.

1. **Keuangan menyetujui** (PIN seperti biasa): tombol dan dialog berganti menjadi **"Teruskan ke pimpinan"**. Putusan per baris disimpan, nilai dibekukan (`nilai_menunggu`), berkas pindah ke Menunggu pimpinan. Belum jadi komitmen anggaran, belum bisa dibelanjakan. Kolom teks "Pimpinan yang menyetujui" sudah dihapus: nama pimpinan selalu diambil dari akun yang menyetujui.
2. **Pimpinan** melihat berkas di Beranda (kartu "Kerjakan sekarang": "Menunggu persetujuan Anda") dan di Belanja (segmen "Giliran saya"). Isi: nilai beku, putusan Keuangan per obat (Disetujui/Dikurangi/Ditunda dan alasannya), jejak dan riwayat. Aksi:
   - **Setujui · Rp …**: dialog + PIN → berkas Disetujui; `pimpinan_oleh`/`pimpinan_pada` terisi; jejak menampilkan langkah "Disetujui pimpinan". Sesudahnya Keuangan mencatat nota seperti biasa.
   - **Kembalikan ke keuangan**: alasan wajib → berkas kembali ke Ajukan dengan spanduk "Dikembalikan pimpinan: …"; Keuangan memutuskan ulang, mengurangi, atau mengembalikan ke perawat.
   - Pengguna yang belum punya PIN melihat tombol **"Atur PIN dulu untuk menyetujui"**: PIN 6 angka ditetapkan sendiri dengan kata sandi akun sebagai bukti (`POST /api/v1/me/pin`; hanya bila belum ada PIN; salah 5 kali mengunci 15 menit seperti PIN lain).
3. **Keuangan** boleh **Tarik kembali dari pimpinan** (alasan wajib) bila pimpinan berhalangan atau batas diubah: berkas kembali ke Ajukan. Ini mencegah berkas macet.
4. **Pemisahan tugas** (server, tanpa pengecualian satu pengguna): yang membuat draf, yang mengajukan, atau yang menyetujui di tahap Keuangan tidak boleh memutuskan di tahap pimpinan, walau memegang dua peran (`PEMISAHAN_TUGAS_PIMPINAN`). Bila tidak ada pengguna aktif lain dengan hak pimpinan, Keuangan tidak bisa meneruskan (`TIDAK_ADA_PIMPINAN`) dan berkas tetap Ajukan.
5. Tahap tidak bisa dilompati lewat API: setiap aksi mengunci baris berkas dan memeriksa tahap asal dalam transaksi (`TAHAP_TIDAK_SESUAI`, 409); persetujuan ganda ditolak. Selama menunggu, semua aksi ubah/hapus/ajukan/nota/pesan ditolak karena bukan tahapnya.
6. Jejak: tiap keputusan masuk Catatan aktivitas (jenis Belanja) dan Riwayat pengajuan dengan siapa, kapan, tahap sebelum/sesudah, dan alasan.

### 3.6c Kelebihan nota dan talangan di atas batas pimpinan (SEDIA)

Nota adalah fakta dan tidak pernah diblokir. **Nilai efektif berkas = yang lebih besar antara nilai yang disetujui Keuangan (`nilai_disetujui`) dan total nota** (nota + koreksi; talangan: nota talangannya). Bila nilai efektif **di atas batas pimpinan** dan **di atas nilai yang pernah disetujui pimpinan** (`nilai_pimpinan`, kosong = belum pernah), berkas pindah ke **Menunggu pimpinan** dengan tahap asalnya disimpan (`tahap_sebelum`) dan nilai beku `nilai_menunggu`. Satu gerbang (`teruskanBilaKelebihan`) dipanggil: sesudah **Catat nota**, sesudah **Koreksi nota**, sebelum **Ganti talangan** (uang tidak berpindah), dan sebelum **menutup berkas** saat barang diterima. Tidak ada jalan lain yang mengubah nilai atau menutup berkas.

- Pimpinan **Setujui**: tahap asal dipulihkan, `nilai_pimpinan` = nilai efektif; langkah tertahan berjalan. **Kembalikan** (alasan wajib): tahap asal dipulihkan tetapi kelebihan tetap tertahan; langkah berikutnya (ganti/tutup) mengalihkan lagi. **Tarik kembali tidak berlaku untuk kelebihan** (hanya persetujuan pertama); Keuangan hanya bisa mengoreksi nota yang keliru. Sesudah pimpinan memutuskan dan semua nota sudah diterima, berkas ditutup (Selesai) otomatis. Yang menekan "Ganti" pada talangan tercatat sebagai pemutus tahap Keuangan.
- Pemisahan tugas diperluas: **yang mencatat nota** ikut terlarang memutuskan kelebihannya.
- **Ganti talangan** di atas batas tanpa pemegang hak pimpinan yang bisa memutuskan: ditolak (`TIDAK_ADA_PIMPINAN`), uang tidak berpindah.
- Akibat operasional yang diterima: selama menunggu, penerimaan barang (stok) ikut tertahan karena tahapnya Menunggu pimpinan.
- **Batas pimpinan hanya diubah pimpinan** (`batas_pimpinan`, PIN) selama ada pengguna Pimpinan aktif; Keuangan hanya melihat (`BATAS_PIMPINAN_DIKUNCI`) tetapi tetap mengatur batas talangan dan ambang peringatan. Tanpa pimpinan aktif Keuangan boleh dan kejadiannya masuk Perlu dicek.

### 3.7 Tahap Disetujui, peran Keuangan: belanja (`isiBelanja()`, `:480-482`; `statusBelanja`, `:477-479`)

1. Teks abu kecil: **"Beli di apotek mana saja. Habis di satu apotek? Coba apotek lain, atau pesan supaya didatangkan."**
2. Satu baris per obat yang tidak ditunda: nama (✦); kecil — Dibeli: `${no nota} · ${toko}`; Dipesan: `dipesan di ${toko}`; lainnya: `terakhir dibeli di ${toko terakhir} · ${rp(harga)}/${satuan}`. Bila belum dibeli atau dipesan: tombol kecil **"Pesan / minta didatangkan"** (hanya status Belum dibeli) dan **"Tidak tersedia"**. Kolom tengah: `${qtyS} ${satuan}` (jumlah yang disetujui). Kanan: tag status.
3. Tag status (`STATUS_BELI`, `:475`): **Belum dibeli** (abu) · **Dibeli** (hijau) · **Dipesan, menunggu barang** (kuning) · **Tidak tersedia · ditunda** (merah).
4. Bilah aksi: kiri `${n} obat belum dibeli` atau **"Semua sudah dibeli"**; kanan **"Catat nota"** (utama; mati bila n = 0). n = baris berstatus Belum dibeli atau Dipesan.

Mode baca Perawat: daftar yang sama tanpa tombol "Pesan"/"Tidak tersedia" dan tanpa bilah aksi, diberi strip "Menunggu Pak Wisnu berbelanja dan mencatat nota."

### 3.8 Tahap Dibelanjakan, peran Perawat: terima barang (`isiTerima()`, `belanja.html:504-508`)

1. Dua teks abu kecil: **"Yang membeli tidak menerima sendiri. Cocokkan jumlah, isi tanggal kedaluwarsa (bulan/tahun)."** dan `Pembeli: UKK Asrama Putri STDI · NPWP ${npwp lembaga}` atau `… · NPWP lembaga belum diisi (Pengaturan › Data UKK)` (`pembeliNota`, `:391`).
2. Satu kartu per nota (`.toko`): judul h3 `${toko} · ${no nota}` ; kecil `NPWP ${npwp}` atau **"NPWP pemasok belum diisi (Katalog › Pemasok)"** (`npwpToko`, `:390`). Kanan: tag hijau **"Diterima"** bila sudah, bila belum tombol **"Lihat foto nota"**.
3. Tabel: **Obat · Di nota · Diterima · ED**. Belum diterima: kolom Diterima = isian angka bernilai jumlah di nota (`aria-label` "Diterima ${nama}"); kolom ED = isian teks `bb/tt` (`aria-label` "ED ${nama}", `maxlength` 5, `inputmode` numerik, lebar maks 90px). Sudah diterima: angka biasa dan ED yang tersimpan atau `—`.
4. Tombol kanan bawah kartu (hanya nota belum diterima): **"Terima & masukkan stok"** (utama).

Mode baca Keuangan: `notaBaca` (3.9b) + `daftarKeputusan` (3.9c) + strip "Menunggu Ns. Laila mencocokkan barang."

### 3.9 Tahap Selesai, kedua peran (`isiSelesai()`, `belanja.html:530-532`)

(a) Tiga kartu: **Disetujui** `rp(nilaiSetuju)` · **Total nota** `rp(nilaiNota)` · **Selisih** `rp(disetujui − nota)`.
(b) Judul **"Nota"** lalu `notaBaca` (`:523-525`): teks `Pembeli: …`; per nota satu baris — nama tempat tebal; kecil `${no} · ${sumber} · ${npwp}`; tengah tag **Diterima** (hijau) atau **Belum diterima** (abu); kanan nilai tebal (bila pernah dikoreksi: nilai **pertama** dicoret di bawahnya). Tiap koreksi: kotak kuning **"Dikoreksi ${kapan} oleh ${oleh}: ${rp(dulu)} → ${rp(kini)} · ${alasan}"**. **Keuangan** saja: tombol kecil **"Koreksi nota"** rata kanan.
(c) `daftarKeputusan` (`:471`): tiga kelompok bertanda **Disetujui** (hijau) · **Dikurangi** (kuning) · **Ditunda** (abu; keterangan "ikut pengajuan berikutnya"). Baris: nama (✦); kecil `${kelompok}` + ` · alasan: ${alasan}` + (status kosong) ` · <b>tidak tersedia, ikut pengajuan berikutnya</b>` (merah); kolom jumlah `<s>${diusulkan}</s> → ${disetujui} ${satuan}` (Dikurangi) atau `${n} ${satuan}`; nilai. Baris Ditunda dicoret.
(d) Tombol **"Lihat di laporan pertanggungjawaban"** (membuka 5.10).

Berkas talangan Selesai memakai 3.10, bukan 3.9.

### 3.10 Berkas Talangan (`isiTalangan()`, `belanja.html:516-519`)

- Daftar baris: nama · `${jumlah} ${satuan}` · `rp(jumlah × harga)`.
- Kecil abu: `${alasan item pertama atau "Mendesak"} · nota ${no} · ${toko} · barang sudah masuk stok`.
- **Keuangan, tahap Talangan:** tombol **"Lihat foto nota"**, pilihan cara ganti (**Transfer** / **Tunai**), tombol utama **"Ganti ${rp(nilai nota)}"**.
- Tahap Selesai (semua peran): tag hijau **"Sudah diganti · ${cara}"**.
- **Perawat, tahap Talangan:** tidak ada tombol, hanya strip menunggu.

### 3.11 Lipatan "Dari mana angka-angka ini?" (`penjelasanWaktu()`, `belanja.html:411-418`)

Isi (kecil):
- Kotak rumus: **"Paling lambat diajukan = hari stok habis − waktu tunggu barang − penyangga"**.
- **Hari stok habis**: stok sekarang ÷ pemakaian per hari (dari pemakaian obat 24 bulan terakhir).
- **Waktu tunggu barang** = `${HARI_SETUJU_BELANJA} hari keuangan menyetujui + lama barang sampai dari pemasok. Angka ${HARI_SETUJU_BELANJA} hari itu perkiraan awal; cocokkan dengan tanggal diajukan dan disetujui di Riwayat pengajuan, lalu ubah bila sering lebih lama.`
- Tabel: **Pemasok · Cara dapat barang · Sampai · Total tunggu**; satu baris per pemasok tidak diarsipkan: nama · `kirim` · `±${hariKirim} hari` · **`${3+hariKirim} hari`**.
- Abu: `"Ambil sendiri" dihitung ±${2} hari: Pak Wisnu berbelanja lalu barang dibawa ke UKK. Waktu tiap pemasok diubah di Katalog › Pemasok › Cara beli.`
- **Penyangga ${CADANGAN_HARI} hari**: jaga-jaga kalau pemakaian naik atau kiriman telat.
- **Ditahan**: obat yang batasnya lebih dari ${JARAK_BELANJA_HARI} hari lagi belum perlu dipesan bulan ini.
- Abu: "Dihitung dalam hari kalender. Libur dan hari tutup apotek belum ikut dihitung."

**Seluruh lipatan ini diganti** saat rumus lengkap dibangun (bagian 8.9).

### 3.12 Lipatan "Kenapa …?" per baris (`kenapa()`, `belanja.html:388`; `waktuHtml()`, `:384-387`)

Judul lipatan: **"Kenapa jumlah dan tanggal ini?"** (baris punya rincian dan jumlah awal > 0), **"Kenapa ditahan?"** (rincian ada, jumlah awal 0), **"Kenapa tanggal ini?"** (hanya waktu). Isi kotak hijau muda: `<b>Kapan diajukan:</b> ${waktu}` + baris baru + `<b>Berapa banyak:</b> ${rincian}`.

Pola `waktu` — **batas masih ada** (`batasAjukan > 0`):
> `Stok ${stok} ${satuan} ÷ pemakaian ±${harian}/hari = cukup ${±N hari|kurang dari sehari} (habis ${tglPendek}). Barang baru sampai ${lama} hari sesudah diajukan: ${3} hari menunggu keuangan menyetujui + ${hariKirim} hari dari ${pemasok} (${cara kirim huruf kecil}). Penyangga ${3} hari. Hitungannya ${floor(sisa)} − ${lama} − ${3} = ${b} hari lagi, jadi paling lambat diajukan <b>${tglPendek}</b>.`

Pola — **batas sudah lewat** (`batasAjukan = 0`): kalimat yang sama sampai "Penyangga 3 hari." lalu:
> `Stok habis lebih cepat dari ${lama+3} hari yang dibutuhkan, jadi batasnya sudah lewat. Kalau diajukan hari ini barang sampai ${tglPendek}: ` + (`stok kosong ±${n} hari (tutup dengan beli sendiri dulu).` bila `hariKosong>0`, kalau tidak `stok habis tepat saat barang datang, tanpa penyangga.`)

Pola `rincian` jumlah (`rinciSaran`, `:262`): `Pemakaian ±${harian}/hari × ${hari} hari = ${ceil(harian×hari)}; dikurangi stok ${stok} → ${jumlah} ${satuan}.` Untuk baris yang ditahan: `Stok ${stok} cukup ${n} hari, lebih dari jarak belanja ${32} hari.` Untuk obat tambahan perawat yang stoknya cukup: `SEDIA menyarankan tidak dibeli bulan ini (stok cukup ${n} hari).` (`:264`, `:446`).

### 3.13 Data contoh bawaan saat halaman dimuat (hanya demo, lihat 10)

Berkas `nov` (Draf, kosong, Rutin, `PB-2611-01`, "Belanja rutin November 2026", 2 Nov 2026) dan `t3` (Talangan "Talangan · Oralit & Zinc", `PB-2611-02`, 3 Nov 2026, Rp 40.500, Apotek Al-Falah) serta arsip bulanan mundur dari Okt 2026 (`belanja.html:282-286`). Katalog obat contoh 16 baris (`:223-228`).

---

## 4. Tombol dan aksi

Kolom "Tempat": K = kepala halaman, D = daftar, B = berkas, M = dialog. Perawat = Laila, Keuangan = Wisnu. Setiap langkah berkas ikut menulis satu baris Catatan aktivitas (bagian 7.5); kolom "Yang terjadi" hanya menyebut teks catatan bila ada.

| # | Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|---|
| 1 | + Pengajuan rutin | K | Perawat | selalu | Bila sudah ada berkas Rutin tahap Draf: buka berkas itu + toast **"Masih ada pengajuan rutin yang belum diajukan."** Bila belum: berkas baru di paling atas: jenis Rutin, judul **"Belanja rutin tambahan Nov 2026"**, tahap Draf, kosong, nomor berikutnya (`PB-2611-0${n}`), dibuka. Catatan: "Membuat pengajuan" oleh Ns. Laila (`:449-450`). |
| 2 | + Beli mendesak | K | Perawat | selalu | Membuka dialog Beli mendesak (5.6). |
| 3 | Batas talangan: ${tidak dibatasi \| Rp …} | K | Keuangan | selalu | Membuka dialog Batas talangan (5.5). |
| 4 | Berjalan · Giliran saya · Selesai · Semua | D | semua | selalu | Mengganti saringan status, halaman 1. |
| 5 | Semua jenis / Jenis; Semua tahun / Tahun (pilihan) | D | semua | selalu | Mengganti saringan, halaman 1. |
| 6 | Talangan belum diganti (chip) | D | Keuangan | saringan bukan "talangan" | Saringan = talangan belum diganti. |
| 7 | (kartu berkas) | D | semua | — | Membuka berkas di kolom kanan, gulir ke atas. |
| 8 | ‹ · 1 2 3 … · › | D | semua | > 8 hasil | Pindah halaman daftar. |
| 9 | ← Semua pengajuan | B | semua | hanya ≤ 760px | Menutup berkas, kembali ke daftar. |
| 10 | Ingatkan lewat WhatsApp | B | peran yang menunggu | bukan giliran sendiri dan berkas belum Selesai | Toast **"Pengingat dikirim ke WhatsApp ${nama peran yang ditunggu}."** Tidak menulis data (lihat 10: disimulasikan). |
| 11 | Riwayat pengajuan · ${n} | B | semua | selalu | Buka/tutup lipatan. |
| 12 | Buat pengajuan mendesak (spanduk Draf rutin) | B Draf | Perawat | ada obat mendesak belum masuk berkas | Sama dengan #14. |
| 13 | Tombol tanggal (`Sen 9 Nov` dst.) | B Draf (kartu saran) | Perawat | ada obat rutin | Memilih tanggal belanja gabungan (`S.tg`); menghitung ulang tag "terlambat/aman". |
| 14 | Buat pengajuan mendesak · ${n} obat | B Draf (kartu saran) | Perawat | ada obat mendesak | Bila tidak ada mendesak: toast **"Tidak ada obat mendesak."** Selain itu berkas baru paling atas: jenis Mendesak, judul **"Belanja mendesak · ${n} obat"**, tanggal 9 Nov 2026, tahap Draf, baris = semua obat mendesak (asal SEDIA, jumlah saran), tenggat = hari ini. Catatan "SEDIA ✦": **"Menyusun pengajuan mendesak: stok habis sebelum barang sempat datang"**. Dibuka + toast **"Pengajuan mendesak disusun. Periksa lalu ajukan hari ini."** |
| 15 | Beli sendiri dulu (talangan) | B Draf (kartu saran) | Perawat | ada obat mendesak | Membuka dialog Beli mendesak (5.6). |
| 16 | ✦ Jadwalkan belanja gabungan · ${tgl} | B Draf (kartu saran) | Perawat | ada obat rutin | Menambah ke berkas ini semua obat rutin dan ditahan (asal SEDIA; obat ditahan berjumlah 0) yang belum ada; tenggat = tanggal terpilih. Catatan "SEDIA ✦": **"Menyusun belanja gabungan dari stok, pemakaian, dan waktu tunggu; diajukan paling lambat ${tgl}"**. Toast **"Belanja gabungan dijadwalkan. Ajukan paling lambat ${tgl}."** Pilihan tanggal dihapus. Tidak menambah obat mendesak. |
| 17 | Dari mana angka-angka ini? / Kenapa …? | B Draf | Perawat | selalu | Buka/tutup lipatan. |
| 18 | Tambah obat: ketik nama… (cari) + hasil | B Draf | Perawat | ≥ 2 huruf | Hasil dipilih → dialog Tambah (5.3). |
| 19 | − dan + (stepper) | B Draf | Perawat | tahap Draf | Jumlah ± satu kelipatan kemasan: **10** (kapsul/tablet/sachet) atau **1** (tube); minimum 0. `qtyS` ikut. Tidak menulis catatan. |
| 20 | Jumlah ${nama} (kotak angka) | B Draf | Perawat | tahap Draf | Jumlah = angka bulat ≥ 0 (isian kosong/bukan angka = 0). |
| 21 | Hapus ${nama} (tempat sampah) | B Draf | Perawat | tahap Draf | Baris dibuang; bila asal SEDIA masuk daftar "Dihapus". Toast **"${nama obat} dihapus dari pengajuan."** |
| 22 | ↺ Reset ke saran SEDIA | B Draf | Perawat | ada jumlah SEDIA diubah atau ada yang dihapus | Membuka dialog Reset (5.4). |
| 23 | Ajukan ke keuangan | B Draf | Perawat | tahap Draf | Bila nilai usulan = 0: toast **"Belum ada obat yang diusulkan."** (tidak berpindah). Selain itu: baris berjumlah 0 dibuang; `qtyS` = `qty`; tahap → Ajukan; alasan tolak dan tenggat dihapus. Catatan Ns. Laila: **"Mengajukan ${rp(nilaiUsulan)}"** + (bila ada) ` · ${n} berbeda dari usulan SEDIA` (n = baris SEDIA berubah jumlah + yang dihapus). Toast **"Diajukan. Pak Wisnu diberi tahu lewat WhatsApp."** |
| 24 | Setujui / Kurangi / Tunda (segmen per baris) | B Ajukan | Keuangan | tahap Ajukan | Setujui: `qtyS = qty`, alasan dikosongkan. Kurangi: `qtyS` = **setengah** `qty` dibulatkan ke kelipatan kemasan. Tunda: `qtyS = qty`. Menampilkan isian alasan (dan jumlah untuk Kurangi). |
| 25 | Jumlah disetujui (kotak angka, Kurangi) | B Ajukan | Keuangan | putusan = Kurangi | `qtyS` = angka, dijepit antara 0 dan `qty`. |
| 26 | Alasan (opsional) | B Ajukan | Keuangan | putusan Kurangi/Tunda | Teks bebas (dengan 2 saran) disimpan di baris. |
| 27 | Setujui semua | B Ajukan | Keuangan | kelompok Mendesak atau Belanja rutin | Semua baris kelompok itu: putusan Setujui, `qtyS = qty`, alasan kosong. |
| 28 | Tunda semua | B Ajukan | Keuangan | idem | Semua baris kelompok: putusan Tunda, `qtyS = qty`. |
| 29 | Ulang dari awal | B Ajukan | Keuangan | ada putusan selain Setujui | Semua baris kembali Setujui, alasan kosong. Toast **"Semua keputusan dikembalikan ke awal."** |
| 30 | Kembalikan ke perawat | B Ajukan | Keuangan | tahap Ajukan | Membuka dialog Kembalikan (5.2). |
| 31 | Setujui · ${rp} / Setujui sebagian · ${rp} | B Ajukan | Keuangan | tahap Ajukan | Bila nilai disetujui = 0: toast **"Tidak ada obat yang disetujui. Pakai "Kembalikan ke perawat"."** Selain itu tahap → Disetujui (**tidak diblokir walau melebihi sisa anggaran**; hanya angka sisa merah). Catatan Pak Wisnu: **"Menyetujui ${rp(s)} · ${n} disetujui, ${n} dikurangi, ${n} ditunda"**. Toast **"Disetujui ${rp(s)}. Silakan belanja."** |
| 32 | Pesan / minta didatangkan | B Disetujui | Keuangan | baris berstatus Belum dibeli | Membuka dialog Pesan (5.7). |
| 33 | Tidak tersedia | B Disetujui | Keuangan | baris Belum dibeli atau Dipesan | Status baris → Tidak tersedia · ditunda. Catatan Pak Wisnu: **"${nama} tidak tersedia; ikut pengajuan berikutnya"**. Bila semua baris sudah Dibeli/Tidak tersedia **dan sudah ada nota**: tahap → Dibelanjakan. |
| 34 | Catat nota | B Disetujui | Keuangan | ada baris Belum dibeli atau Dipesan | Membuka dialog Catat nota (5.1), mode "Tempat beli". |
| 35 | Lihat foto nota | B Dibelanjakan (nota belum diterima) · B Talangan | Perawat · Keuangan | selalu | Toast **"Mockup: foto nota dibuka."** (lihat 10). **Dibangun:** membuka foto nota tersimpan (dialog gambar, perbesar, buka tab baru); nota tanpa foto menampilkan "Belum ada foto". |
| 36 | Terima & masukkan stok | B Dibelanjakan, tiap nota | Perawat | nota belum diterima | Memeriksa semua ED nota itu (5.8). Bila ada salah: kotak ED merah, fokus ke yang pertama, toast **"ED wajib (bb/tt) dan harus sesudah November 2026."** Bila sah: ED disimpan di baris; stok **bertambah** per obat sebesar jumlah **di nota** sebagai batch baru berED yang diisi (`SEDIA.tambahStok`; catatan mutasi stok "Diterima dari belanja"); nota → Diterima. Catatan Ns. Laila: **"Menerima barang ${no nota}; stok bertambah"**. Bila semua nota diterima: tahap → Selesai + toast **"Semua barang diterima. Pengajuan selesai."**; bila belum: toast **"Diterima. Stok bertambah."** |
| 37 | Koreksi nota | B Selesai dan B Dibelanjakan (mode baca) | Keuangan | berkas tidak talangan | Membuka dialog Koreksi (5.9). |
| 38 | Ganti ${rp(nilai)} | B Talangan | Keuangan | tahap Talangan | Cara ganti = pilihan Transfer/Tunai. Nota ditandai `diganti = cara`; tahap → Selesai. Catatan Pak Wisnu: **"Mengganti uang Ns. Laila · transfer"** atau **"· tunai"**. Toast **"Talangan diganti. Ns. Laila diberi tahu."** |
| 39 | Lihat di laporan pertanggungjawaban | B Selesai (bukan talangan) | semua | selalu | Membuka dialog LPJ (5.10). |

Dialog (aksi di dalamnya) ada di bagian 5. Jumlah aksi terdata: **39 aksi di tabel ini + 44 kontrol di dialog** (bagian 5: Catat nota 11, Kembalikan 6, Tambah 4, Reset 2, Batas 5, Beli mendesak 8, Pesan 3, Koreksi 4, LPJ 1).

---

## 5. Dialog, laci, lembar, modal

Semua dialog: latar gelap `rgba(20,35,58,.45)`, kotak putih radius 22px, lebar maks 520px (kecuali disebut), tinggi maks 92vh bergulir, judul h2 (`belanja.html:115-116`). Tombol **"Batal"** menutup tanpa perubahan (kecuali disebut).

### 5.1 Catat nota (`belanja.html:556-569`, `:487-498`)

Lebar maks 660px. Judul **"Catat nota"**. Kecil abu "Mulai dari:" + segmen: **Tempat beli** · **Obat** · **✦ Foto nota** (tiga jalan masuk; bawaan Tempat beli). Pindah jalan mengosongkan isian.

Daftar obat di dialog = baris berkas yang tidak ditunda dan belum Dibeli/Tidak tersedia.

Mode **Tempat beli**: `1. Beli di mana?` (pilihan: placeholder **"Pilih tempat beli…"**, empat tempat, **"Tempat lain…"** yang memunculkan isian teks placeholder **"Nama apotek / PBF"**). Setelah tempat dipilih muncul `2. Obat apa saja yang ada di nota ini?` + tabel + pilihan sumber. Obat yang terakhir dibeli di tempat itu diurutkan paling atas dan bertag biru **"biasa dibeli di sini"**.
Mode **Obat**: `1. Obat apa saja yang dibeli?` tabel; `2. Dibeli di mana?`; sumber.
Mode **✦ Foto nota** (awal): kotak putus-putus hijau: tombol **"✦ Foto nota → isi otomatis"** + kecil abu **"SEDIA membaca tempat, obat, jumlah, dan harga dari foto. Anda tinggal memeriksa."** Setelah dibaca: kotak ✦ kecil **"Dibaca dari foto. Kotak hijau = hasil baca; periksa sebelum simpan. Harga Amoksisilin naik 8% dari nota terakhir."**, `Tempat beli` terisi, tabel terisi, sumber.

Tabel: **(kotak centang) · Obat · Jumlah · Harga satuan**. Baris: centang (`aria-label` "Ada di nota ${nama}"), nama + tag kuning **"dipesan di ${toko}"** bila Dipesan, kotak angka Jumlah (bawaan = jumlah disetujui, `aria-label` "Jumlah ${nama}"), kotak angka Harga (bawaan = harga terakhir, `aria-label` "Harga ${nama}"). Kotak angka mati sampai dicentang. Baris terakhir **"Total nota"** = jumlah(jumlah × harga) baris tercentang, ikut berubah saat mengetik. Teks abu di bawah: **"Centang hanya obat yang ada di nota ini. Sisanya tetap di daftar belanja, bisa dibeli di tempat lain."** Isian hasil baca foto berlatar hijau muda (`.ocr`).

Sumber: label **"Dibayar dari"**, pilihan **Dana belanja** (bawaan) / **Talangan Ns. Laila**.

Tombol: **Batal**, **Simpan nota** (utama).

Validasi dan galat (toast): tempat kosong → **"Pilih tempat beli."**; tidak ada baris tercentang berjumlah > 0 → **"Centang obat yang ada di nota."** (urutan cek: tempat dulu, baru baris).

Saat Simpan: nomor nota `NT-2611-${nn}` (dua digit, naik satu); nilai = Σ jumlah × harga; nota disimpan di berkas (sumber, belum diterima, baris `[obat, jumlah, harga]`); dicatat ke buku uang bersama (`SEDIA.tambahNota`: no, toko, nilai, sumber, tanggal, nomor berkas) — dibaca Anggaran & kas dan Biaya pelayanan. Tiap baris tercentang: status Dibeli, nomor nota, toko, jumlah beli; **harga terakhir obat diperbarui ke harga di nota; tempat terakhir dibeli diperbarui bila tempatnya salah satu dari empat**. Catatan Pak Wisnu: **"Mencatat nota ${no} ${toko} · ${rp(nilai)} · ${sumber}"**. Bila semua baris sudah Dibeli/Tidak tersedia: tahap → Dibelanjakan + toast **"Semua sudah dibeli. Ns. Laila diberi tahu untuk menerima barang."**; bila tidak: toast **"Nota ${no} tercatat."**

Aksi **"✦ Foto nota → isi otomatis"**: toast **"✦ Nota dibaca. Periksa angka yang ditandai hijau."** Mode berpindah ke terisi: tempat = tempat terakhir dibeli obat pertama dalam daftar; baris tercentang = semua obat yang tempat terakhirnya sama; harga obat pertama + 8% (dibulatkan). Ini simulasi (bagian 10).

### 5.2 Kembalikan ke perawat (`belanja.html:555`)

Judul **"Kembalikan ke perawat"**. Kecil abu **"Alasan dibaca Ns. Laila dan tercatat di riwayat."** Tiga tombol kecil pengisi cepat: **Melebihi sisa anggaran**, **Tunggu pencairan dari pusat**, **Jumlah terlalu banyak** (mengisi kotak). Isian teks banyak baris (3 baris), placeholder **"Tulis alasan…"**. Tombol: **Batal**, **Kembalikan** (merah). Kosong/spasi saja → toast **"Tulis alasannya dulu."** Sah: tahap → Draf; alasan tolak disimpan; semua putusan direset ke Setujui; catatan Pak Wisnu **"Mengembalikan: ${alasan}"**; dialog tutup; toast **"Dikembalikan ke Ns. Laila dengan alasan."**

### 5.3 Tambah obat (`belanja.html:571-574`, `:443-446`)

Judul `Tambah ${nama obat}`. Kotak ✦ **"✦ SARAN SEDIA"**: bila Tahan: `Stok ${n} ${satuan} masih cukup ${n} hari, lebih lama dari jarak belanja ${32} hari. Disarankan <b>tidak dibeli bulan ini</b>.` Selain itu: `Stok ${n} ${satuan}, ${habis hari ini|cukup ${n} hari}; pemakaian ±${harian}/hari. Disarankan beli <b>${saran} ${satuan}</b>.` Isian angka **"Jumlah (${satuan})"** (bawaan: Tahan → 10 kemasan [100 atau 10 tube]; selain itu = saran jumlah 35 hari). Kotak abu penjelas ikut berubah saat mengetik: `Masuk ke <b>${kelompok}</b> · ${rp(jumlah × harga)}` + (bila Tahan dan jumlah > 0) baris kecil `Stok masih cukup ${n} hari; dicatat "ditambah perawat".`
Tombol: **Batal**; **Masukkan ke Tahan dulu** (hanya bila obat Tahan) = simpan jumlah 0; **Tambahkan** (utama) = simpan jumlah isian. Baris baru asal "perawat" (tanpa ✦), alasan `Stok masih cukup ${n} hari; ditambah perawat` bila Tahan dan jumlah > 0. Toast **"${nama} masuk ${kelompok}."** Tidak menulis catatan.

### 5.4 Reset ke saran SEDIA? (`belanja.html:575`, `:442`)

Judul **"Reset ke saran SEDIA?"** Kecil: `${n} jumlah yang Anda ubah kembali ke angka SEDIA, dan ${n} obat yang Anda hapus muncul lagi. Obat yang Anda tambah sendiri tidak berubah.` Tombol **Batal**, **↺ Reset**. Aksi: semua baris SEDIA kembali ke jumlah awal, yang dihapus kembali; toast **"Direset ke saran SEDIA. Obat tambahan Anda tetap ada."**

### 5.5 Batas talangan tanpa persetujuan (`belanja.html:576-578`)

Judul **"Batas talangan tanpa persetujuan"**. Kecil **"Belanja mendesak di bawah batas boleh dibayar perawat dulu, lalu diganti. Di atasnya, perawat minta persetujuan dulu."** Empat pilihan bulat (`BATAS_PILIHAN`, `:253`): **Tidak dibatasi** (keterangan "Semua talangan boleh; keuangan memeriksa sesudahnya") · **Rp 100.000** · **Rp 250.000** · **Rp 500.000**. Memilih langsung mengubah nilai (sebelum Simpan). Satu tombol **Simpan** (utama) menutup + toast **"Batas disimpan. Ns. Laila diberi tahu."** Tidak ada Batal. Nilai hanya disimpan di memori halaman (lihat 13.9).

### 5.6 Beli mendesak (`belanja.html:579-587`, `:535-547`)

Lebar maks 600px. Judul **"Beli mendesak"**. Kecil `Saran SEDIA ✦ = cukup ${7} hari sampai belanja rutin berikutnya.` Tombol hijau toska **"✦ Tambah semua obat yang hampir habis"** (menambahkan semua obat berkelompok Mendesak yang belum ada). Daftar baris (`.obr`): ✦ + nama; kecil `stok ${n} ${satuan} · saran ${n}`; kotak angka jumlah (bawaan = saran 7 hari; `aria-label` "Jumlah ${nama}"); `rp(jumlah × harga)`; tombol hapus. Isian cari placeholder **"Tambah obat lain…"** (≥ 2 huruf; maks 5 hasil: nama tebal + `stok … · saran ✦ ${n}`). Isian teks **"Kenapa mendesak"** placeholder **"mis. diare 4 orang malam ini"**. Strip total (abu; merah bila melebihi batas): `Total <b>${rp}</b> · batas talangan ${tidak dibatasi|rp}` + (melebihi) `. Melebihi batas: minta persetujuan dulu.` atau `.`
Tombol: **Batal**; **Minta keuangan membeli**; **Saya bayar dulu (talangan)** (utama; **mati** bila total melebihi batas).

Galat (toast): tidak ada baris berjumlah > 0 → **"Tambah minimal satu obat."**; talangan melebihi batas → **"Melebihi batas talangan. Minta persetujuan dulu."**

**Minta keuangan membeli:** berkas baru paling atas, jenis Mendesak, judul `Mendesak · ${nama pendek, koma}`, tahap **Ajukan** (langsung ke Keuangan), baris dengan alasan = isian "Kenapa mendesak" atau "Mendesak"; baris SEDIA diberi rincian saran. Catatan Ns. Laila **"Mengajukan mendesak: ${alasan}"**. Toast **"Diajukan ke Pak Wisnu sebagai mendesak."** Berkas dibuka.
**Saya bayar dulu (talangan):** berkas baru, jenis Talangan, judul `Talangan · ${nama pendek}`, tahap Talangan; satu nota diterima otomatis: tempat = tempat terakhir dibeli obat pertama, nilai = total, sumber **"Talangan Ns. Laila"**, nomor `NT-2611-${nn}`; dicatat ke buku uang bersama; **stok langsung bertambah** per baris (ED bawaan 2028-06, lihat 13.6). Catatan Ns. Laila **"Membeli dengan uang pribadi di ${toko}; barang langsung masuk stok"**. Toast **"Talangan tercatat. Pak Wisnu diminta mengganti."** Berkas dibuka.

### 5.7 Pesan (`belanja.html:570`, `:486`)

Judul `Pesan ${nama obat}`. Kecil **"Obat tidak ada di tempat langsung? Pesan supaya didatangkan."** Pilihan **"Dipesan di"** (empat tempat + "Tempat lain…" dengan isian "Nama apotek / PBF"; bawaan = tempat terakhir dibeli). Tombol **Batal**, **Simpan pesanan**. Kosong → toast **"Pilih tempat pesan."** Sah: status baris → Dipesan, menunggu barang; tempat disimpan; catatan Pak Wisnu **"Memesan ${nama} di ${tempat}; menunggu barang"**.

### 5.8 Terima: validasi ED (`belanja.html:502-503`, `:509-513`)

Isian ED hanya menerima angka, maks 4: 
- digit pertama > 1 disisipi 0 di depan (3 → 03);
- dua digit pertama di luar 01–12 → dipotong ke satu digit;
- `/` otomatis setelah dua digit; tampil `bb/tt`; kelas galat merah dihapus saat mengetik.
Sah bila persis `bb/tt` (bulan 01–12) dan (tt × 12 + bb) **lebih besar** dari (26 × 12 + 11) = **sesudah November 2026** (`ED_MIN = {bln:11, thn:26}`), jadi `12/26` sah, `11/26` tidak. Disimpan sebagai batch `20${tt}-${bb}`. Semua baris satu nota harus sah, baru stok ditambah.

### 5.9 Koreksi nota (`belanja.html:551-554`, `:527-529`)

Judul `Koreksi nota ${no}`. Kecil **"Nilai lama ${rp(nilai)} tidak dihapus; tetap tampil dicoret. Selisih masuk buku kas sebagai baris koreksi."** Isian angka **"Nilai benar menurut nota (Rp)"** (min 0, bawaan nilai sekarang). Isian banyak baris **"Alasan (wajib)"** placeholder **"mis. salah ketik 1 angka"**. Tombol **Batal**, **Simpan koreksi** (mati sampai alasan terisi). Bila nilai baru kosong/negatif atau sama dengan nilai lama: tidak terjadi apa-apa dan tidak ada pesan. Sah: tambah catatan koreksi `{dulu, kini, alasan, oleh: Pak Wisnu, kapan: 9 Nov 2026}`; tambah **baris selisih** ke buku uang bersama (nomor `${no}-K${n}`, nilai = kini − dulu, sumber **"Koreksi nota"**); catatan Pak Wisnu **"Koreksi nota ${no}: ${rp(dulu)} → ${rp(kini)} · ${alasan}"**; nilai nota diganti; toast **"Koreksi tercatat. Nilai lama tetap terlihat."**

### 5.10 Laporan pertanggungjawaban (`belanja.html:588-591`)

Judul **"Laporan pertanggungjawaban"**; kecil **"Kepada: atasan UKK dan yayasan · Oktober–November 2026."** Kertas putih: **"Rekap belanja obat UKK Asrama Putri"**; tabel **Nota · Tempat · Dibayar dari · Nilai** untuk semua nota berkas Selesai bulan ≥ Okt 2026; kecil `Lampiran: foto nota. Sisa anggaran 2026: ${rp(sisa())}.` Satu tombol **Tutup**. Hanya tampilan; tidak ada cetak/unduh di halaman ini.

---

## 6. Keadaan

**Kosong dan belum ada data**
- Daftar tanpa hasil: **"Tidak ada yang cocok."**
- Berkas Draf kosong, Perawat: kartu saran (3.5a). Bila tak ada obat sama sekali untuk disarankan: kalimat **"Semua obat sudah ada di pengajuan."**
- Berkas Draf kosong, Keuangan: **"Belum ada obat."** + strip menunggu.
- Pencarian obat tanpa hasil: **"Sudah ada di pengajuan atau tidak ditemukan."**
- Kelompok tanpa isi tidak digambar. Tag pembayaran tidak ada untuk Draf/Ajukan tanpa nota.
- NPWP belum diisi: tampil pesan penunjuk, bukan nilai kosong (3.8).
- Tidak ada berkas dibuka (hanya ≤ 760px): daftar saja.
- Tidak ada stok kosong ke nol: obat dengan stok 0 tampil "habis hari ini" (pemakaian/hari > 0).

**Per peran**
- Perawat: tombol "+ Pengajuan rutin", "+ Beli mendesak"; mengerjakan Draf dan Terima; tidak melihat "Batas talangan", chip "Talangan belum diganti", "Koreksi nota", tombol putusan, "Catat nota", "Ganti".
- Keuangan: tombol "Batas talangan"; chip "Talangan belum diganti"; mengerjakan Ajukan, Disetujui, Talangan; "Koreksi nota"; tidak bisa menyusun atau mengubah Draf, tidak bisa menerima barang.
- Tombol aksi tidak digambar (bukan dimatikan) bagi peran yang bukan gilirannya.
- Keuangan **tidak melihat** hal-hal klinis di halaman ini selain alasan belanja; **mockup tetap menampilkan** alasan seperti "Kasus gudik di Asrama Fatimah", "3 mahasiswi kontrol rutin" (`:256`) dan "Diare 4 orang di Asrama Saudah, malam" (`:284`) kepada kedua peran. Bertentangan dengan `konsep-solusi.md` §8 (kasus per kamar ✘ Keuangan; < 5 orang disembunyikan). Lihat 13.11.

**Privasi:** halaman tidak memuat nama pasien. Pemakaian obat per hari adalah agregat.

**Offline:** tidak disebut di halaman. Foto nota ✦ butuh internet (`audit-prototipe-vs-kode.md` §10 butir 1); saat offline isi nota manual lewat dua jalan masuk lain. Nota yang dicatat offline wajib bisa disimpan dan disinkronkan (belum ditentukan, lihat 13.17).

---

## 7. Data

### 7.1 Label per fasilitas (keputusan 9)

Tulis apa adanya untuk UKK: "Ns. Laila", "Pak Wisnu", "Perawat UKK", "Keuangan kampus", "UKK Asrama Putri STDI", "Asrama Saudah", "Asrama Fatimah". **Semua itu label/data per fasilitas**, bukan tulisan kode. Peran disimpan sebagai data (dua peran bawaan: Perawat, Keuangan). Jangan menulis `if peran === 'laila'`; kode prototipe memakai kunci `laila` dan `sari` (`sedia.js:137-138`) hanya untuk demo. Semua tabel berkunci `klinik_id`. Kata "Mahasiswi/NIM/asrama/kamar" tidak muncul di halaman ini kecuali dalam alasan contoh.

### 7.2 Entitas yang dibaca/ditulis

**Berkas belanja** (`PengajuanBelanja`), satu per pengajuan:

| Kolom | Tipe | Contoh | Catatan |
|---|---|---|---|
| id | teks/uuid | `nov`, `n3` | |
| no | teks | `PB-2611-01` | awalan PB, `YYMM`, urut dua digit (`:283`, `:437`) |
| jenis | enum | `rutin` · `mendesak` · `talangan` | `JENIS` (`:250`) |
| judul | teks | "Belanja rutin November 2026" | |
| tgl / ym | tanggal | `2 Nov 2026` / `2026-11` | |
| tahap | enum | `draf` · `ajukan` · `setuju` · `beli` · `selesai` (rutin/mendesak); `talangan` · `selesai` | `ALUR` (`:289`) |
| items | daftar | lihat bawah | |
| dihapus | daftar | baris SEDIA yang dihapus perawat | untuk Reset dan hitung "berbeda" |
| nota | daftar | lihat bawah | |
| log | daftar `[waktu, pelaku, teks]` | | linimasa Riwayat |
| tenggat | tanggal ISO, opsional | `2026-11-16` | hanya saat Draf; dibagikan ke Beranda (7.5) |
| alasanTolak | teks, opsional | | hanya saat dikembalikan |

**Baris belanja** (`it()`, `:258`):

| Kolom | Tipe | Arti |
|---|---|---|
| id (obat) | ref obat | |
| qty | bilangan | jumlah diusulkan (perawat) |
| qtyAwal | bilangan | jumlah saran SEDIA awal (pembanding "diubah dari") |
| asal | `sedia` · `perawat` | menentukan ✦ |
| alasan | teks | alasan baris (alasan SEDIA/mendesak/talangan) |
| rinci | teks | kalimat "Berapa banyak" |
| putus | `setuju` · `kurang` · `tunda` | keputusan Keuangan |
| qtyS | bilangan | jumlah disetujui |
| alasanPutus | teks | |
| status | `belum` · `dibeli` · `inden` · `kosong` | `STATUS_BELI` |
| nota, toko, qtyBeli | teks, teks, bilangan | diisi saat nota dicatat/dipesan |
| ed | teks `bb/tt` | diisi saat diterima |

**Nota** (`:494`): `no` (`NT-2611-01`), `toko`, `nilai` (rupiah bulat), `sumber` (`Dana belanja` · `Talangan Ns. Laila` · `Koreksi nota`), `diterima` (bool), `isi` (daftar `[idObat, jumlah, hargaSatuan]`), `diganti` (`Transfer` · `Tunai`, hanya talangan), `koreksi` (daftar `{dulu, kini, alasan, oleh, kapan}`). Foto nota tidak ada di data prototipe (lihat 13.5).

**Baris buku uang bersama** (`SEDIA.tambahNota`, `sedia.js:171-173`): `{no, toko, nilai, sumber, tgl, berkas}`. Koreksi memakai nomor `${no}-K${n}` dan nilai selisih.

**Pemasok/tempat beli** (`PEMASOK`, `sedia.js:66-70`; `TOKO` `:57`): `id`, `nama`, `jenis` (Apotek/PBF), **`npwp`** (angka saja, 15 atau 16 digit; kosong = belum diisi), `kirim` (salah satu kunci `KIRIM_HARI`), `pesan`, `bayar`, `hari`, `buka`, `tutup`, `minimal`, `catatan`, `arsip`. Dibaca halaman ini: `nama`, `npwp`, `kirim`, `arsip`. Empat tempat contoh: Apotek Sejahtera, Apotek Al-Falah, PBF Kimia Raya, Apotek Kimia Farma Jember.

**Obat untuk belanja** (`OBAT`, `:223-228`): `id`, `nama`, `satuan` (kapsul/tablet/tube/sachet), **harga terakhir**, **stok** (jumlah batch belum lewat ED; bila obat belum ada di katalog stok, angka contoh sendiri), **tempat terakhir dibeli** (indeks pemasok), **pemakaian per hari** (`PEMAKAIAN_HARIAN`, `sedia.js:82`: amx 16, ctz 5, gen 0,1, amb 20, ome 10, ora 5, per 0,4, mik 0,6, met 9, vtc 12, lan 1, pct 45, znc 5, ibu 18, ant 15, ctm 7). Dalam build: satu sumber di katalog obat; harga dan tempat terakhir diperbarui dari nota (`:496`). Prototipe menyalin harga ini sendiri, terpisah dari `BELI` (`sedia.js:58`).

**Konstanta/pengaturan**: `HARI_SETUJU_BELANJA` 3, `HARI_KIRIM_APOTEK` 2, `CADANGAN_HARI` 3, `JARAK_BELANJA_HARI` 32, `KIRIM_HARI` (`sedia.js:118-120`); `ANGGARAN_TAHUN` 15.000.000 dan `TERPAKAI_AWAL` 9.603.900 (`:136`); NPWP lembaga (`SEDIA.baca('npwpLembaga')`, diisi di Pengaturan › Data UKK; `pengaturan.html:197`); batas talangan (`BATAS_PILIHAN`).

`RIW_BELANJA` (`sedia.js:71`) **tidak dibaca halaman ini**; ia riwayat belanja per pemasok untuk profil di Katalog. Nomor `BL-…` di sana berbeda dari `PB-`/`NT-` di halaman ini (13.12).

### 7.3 Status dan transisi

Rutin/Mendesak:
```
Draf ──Ajukan──▶ Ajukan ──Setujui/Setujui sebagian──▶ Disetujui ──(semua baris Dibeli/Tidak tersedia, ada nota)──▶ Dibelanjakan ──(semua nota Diterima)──▶ Selesai
  ▲                 │
  └──Kembalikan─────┘ (alasan wajib; putusan direset)
```
Berkas Mendesak lewat "Minta keuangan membeli" **mulai di tahap Ajukan**. Lewat spanduk/kartu saran **mulai di Draf** dengan tenggat hari ini.
Talangan: `Talangan ──Ganti──▶ Selesai`. Dibuat langsung berstatus Talangan (barang sudah masuk stok).
Status baris: `belum → inden → dibeli`; `belum/inden → kosong`. Tidak ada jalan balik.
Perawat boleh **membatalkan** berkas di tahap Draf atau Diajukan (belum diputus keuangan) → tahap **Dibatalkan** (akhir; baris tetap ada, alasan opsional, tercatat di Riwayat dan Catatan aktivitas). Tidak ada hapus (tabel append-only). Tidak ada: membuka kembali Selesai/Dibatalkan, membatalkan berkas yang sudah Disetujui ke atas (13.15).

### 7.4 Keterkaitan dengan halaman Anggaran & kas (dibangun bersama)

Keputusan 4: satu rencana, satu model uang. Aturan:
- **Terpakai** = `TERPAKAI_AWAL` (rekap buku keuangan bulan sebelumnya) + Σ nilai **semua nota** (Dana belanja dan Talangan) bulan berjalan, dihitung **sejak nota dicatat**, bukan sejak barang diterima (`belanja.html:319-320`). Talangan masuk terpakai sejak dibayar perawat.
- **Komitmen** = Σ (jumlah disetujui × harga terakhir) baris pada berkas tahap **Disetujui** yang belum Dibeli dan bukan Tidak tersedia/Ditunda (`:321`). Berkas tahap Ajukan **tidak** dihitung komitmen.
- **Sisa** = anggaran tahun − terpakai − komitmen (`:322`). Satu angka yang sama di kepala halaman, di bilah aksi Draf ("sisa anggaran"), di kartu "Sisa anggaran sesudahnya", dan di LPJ.
- Koreksi nota **tidak mengubah nota lama di buku**; ia menambah baris selisih bersumber "Koreksi nota" (`:528`).
- Keluar: tiap `tambahNota` dibaca `anggaran.html:130,156` (buku kas dan terpakai) dan `biaya.html:143` (belanja bulan ini; talangan dikenali bila `sumber` memuat "talangan", tanpa huruf besar/kecil).
- Masuk: halaman ini **tidak** membaca dana masuk, saldo kas, plafon, atau perkiraan anggaran dari Anggaran & kas; ia hanya memakai `ANGGARAN_TAHUN` dan `TERPAKAI_AWAL`. Di prototipe `anggaran.html` memakai konstanta sendiri ditambah nota dari Belanja, sehingga angka dua halaman sama hanya karena disamakan manual. Build: **satu tabel nota** dan satu fungsi hitung `terpakai/komitmen/sisa` yang dipakai kedua halaman.
- Sisa anggaran per bulan dan "revisi anggaran" ada di Anggaran & kas (`konsep-solusi.md` §6.2) dan **belum** dipakai halaman ini (13.13).

### 7.5 Data yang keluar dari halaman ini ke halaman lain

- **Catatan aktivitas**: tiap `catat` menulis satu baris `[waktu, pelaku, jenis, apa, sebelum, sesudah, alasan, isiKlinis]` dengan `jenis = talangan` bila teks memuat "talangan" atau "ganti" (tanpa huruf besar/kecil), selain itu `belanja`; `apa = "${no berkas} · ${teks}"`; sebelum/sesudah "—"; `isiKlinis = false` (Keuangan melihat isinya) (`belanja.html:324`; `sedia.js:231`).
- **Beranda**: kunci `tenggatBelanja` = daftar `{no, judul, tgl}` berkas Draf yang punya tenggat, ditulis ulang setiap render (`belanja.html:333`; dibaca `beranda.html:249`). Tugas Beranda "Ajukan “${judul}” ke keuangan". Tujuan tombol Beranda ke halaman ini: Tinjau usulan, Susun usulan belanja, Buka usulan, Siapkan belanja, Ganti talangan, Catat nota (`beranda.html:193-195`).
- **Stok**: `SEDIA.tambahStok` menambah batch (nomor batch = 3 huruf kode obat + `2611` + huruf urut) dan mutasi "Diterima dari belanja"; halaman memuat ulang stok saat halaman Stok berubah (`belanja.html:596`).
- **Perkiraan/Beranda** membuka berkas dengan `?buka=`/perintah `{buka: id}` (`:598`).

---

## 8. Rumus dan aturan

**Seluruh bagian 8.1 sampai 8.8 adalah rumus mockup (versi sederhana). Versi lengkap dari keputusan pemilik menggantikannya (8.9).** Satuan: hari kalender, belum menghitung libur (`belanja.html:235`).

### 8.1 Konstanta (nama dari kode)

| Nama | Nilai | Satuan | Sumber |
|---|---|---|---|
| `HARI_SETUJU_BELANJA` | 3 | hari | `sedia.js:118` |
| `HARI_KIRIM_APOTEK` | 2 | hari | `sedia.js:118` |
| `CADANGAN_HARI` (penyangga) | 3 | hari | `sedia.js:118` |
| `JARAK_BELANJA_HARI` | 32 | hari | `sedia.js:118` |
| `KIRIM_HARI` | "Ambil sendiri, hari itu" 2 · "Diantar, hari itu" 2 · "Diantar, 1–3 hari" 3 · "Diantar, ±7 hari" 7 | hari | `sedia.js:119`; yang tidak dikenal = `HARI_KIRIM_APOTEK` (`:120`) |
| `HARI_JEMBATAN_MENDESAK` | 7 | hari | `belanja.html:233` |
| `PER_HALAMAN` | 8 | baris | `:254` |
| `ED_MIN` | bulan 11, tahun 26 | bulan-tahun | `:254` |
| `BULAN_BERJALAN` | 10 | bulan | `:252` (pembagi rata-rata) |
| `ANGGARAN_TAHUN` | 15.000.000 | rupiah | `sedia.js:136` |
| `TERPAKAI_AWAL` | 9.603.900 | rupiah | `sedia.js:136` |
| Kelipatan kemasan `bulat` | 1 untuk tube, 10 lainnya | satuan | `:259` |
| Lama notifikasi toast | 3.200 | ms | `:305` |

### 8.2 Kebutuhan dan waktu tunggu (`belanja.html:234-244`)

- `hariCukup = stok ÷ pemakaian_harian` (tak hingga bila pemakaian 0).
- `lamaTunggu = HARI_SETUJU_BELANJA + hariKirim(pemasok terakhir obat)`.
- `batasAjukan = max(0, floor(hariCukup − lamaTunggu − CADANGAN_HARI))` (hari dari hari ini).
- `hariKosong(tunda) = max(0, round(lamaTunggu − (hariCukup − tunda)))`.
- `hariKe(n)` = hari ini + n hari.

### 8.3 Kelompok

- `grpObat`: `batasAjukan = 0` → **mendesak**; `batasAjukan ≤ JARAK_BELANJA_HARI` → **rutin**; selain itu → **tahan**.
- `grpItem` (kelompok baris): jumlah ≤ 0 → **tahan**; obat tahan tetapi dijumlahkan perawat → **rutin**; selain itu = `grpObat`.
- Urutan kelompok di layar: Mendesak, Belanja rutin, Tahan dulu. Urutan baris dalam kelompok = urutan masuk ke berkas (tidak diurutkan ulang).
- Kandidat usulan: 11 obat — amx, ctz, gen, amb, ome, ora, per, mik, met, vtc, lan (`KANDIDAT`, `:266`) — yang belum ada di berkas non-talangan yang belum Selesai (`sudahAda`).

### 8.4 Jumlah saran (`belanja.html:259-264`)

- `saranQty(o, hari) = max(bulat, ceil((pemakaian × hari − stok) ÷ bulat) × bulat)`.
- Usulan belanja gabungan: `hari = JARAK_BELANJA_HARI + CADANGAN_HARI = 35`; obat Tahan → 0.
- Beli mendesak: `hari = HARI_JEMBATAN_MENDESAK = 7`.
- Dialog Tambah, obat bukan Tahan: saran 35 hari; obat Tahan: bawaan `bulat × 10`.

### 8.5 Tanggal belanja gabungan (`:269`, `:419`)

- `t = min(batasAjukan)` di antara obat rutin, atau 7 bila tidak ada.
- Pilihan tanggal = unik {0, t, 7, 14}, urut naik; bawaan t.
- `telat` = obat rutin dengan `batasAjukan < T`. Tag baris: terlambat → `kosong ±hariKosong(o,T)` (merah, bila > 0) atau `penyangga terpakai` (kuning); lainnya `aman` (hijau).

### 8.6 Uang

- `nilaiUsulan = Σ qty × harga`; `nilaiSetuju = Σ (tunda ? 0 : qtyS) × harga`; `nilaiNota = Σ nota.nilai`.
- `nilaiBerkas` lihat 3.2.
- `terpakai`, `komitmen`, `sisa` lihat 7.4. `rata = terpakai ÷ BULAN_BERJALAN`; "sisa cukup ±" = `sisa ÷ rata`, satu desimal. Lebar batang = nilai ÷ anggaran × 100, satu desimal.
- `lebih` (merah) = `nilaiSetuju > sisa()`; `sisa sesudahnya = sisa() − nilaiSetuju`. Tidak memblokir.
- Selisih berkas Selesai = disetujui − total nota (bisa negatif).
- Nilai talangan di berkas = `Σ jumlah × harga`; batas: dialog mendesak `total > batas` → melebihi.

### 8.7 Keputusan

- Kurangi bawaan: `round(qty ÷ 2 ÷ bulat) × bulat`.
- Jumlah disetujui manual dijepit [0, qty] (tidak harus kelipatan kemasan).
- Tahap Disetujui ke atas: `qtyPakai` = 0 bila Ditunda, `qtyS` selain itu (`:314`).

### 8.8 Urutan sortir dan ambang warna

- Daftar berkas: urutan data (baru dulu, `unshift`), 8 per halaman. Tidak ada sortir pilihan.
- Tabel nota di dialog, mode "Tempat beli": baris yang tempat terakhirnya sama dengan tempat terpilih dulu, sisanya urutan asal (`:557`).
- Pilihan tanggal: naik.
- Warna: tag merah = bisa kosong/terlambat/mendesak; kuning = penyangga terpakai/tanpa penyangga/dikurangi/belum diganti/dipesan; hijau = aman/lunas/diterima/disetujui; abu = ditunda/menunggu/belum.
- Saring "belum diganti" = talangan dengan nota belum bertanda diganti.

### 8.9 Versi lengkap menggantikan mockup (keputusan pemilik 6, 7, 4)

Rumus lengkap ditulis di `docs/prd-ukk/02-rumus.md`. Gambaran di sini hanya penanda ganti:

| Mockup (diganti) | Versi lengkap (`analisis-ux.md` "Audit rumus" dan 6.3) |
|---|---|
| `batasAjukan = hariCukup − lamaTunggu − 3` dan kelompok `mendesak` bila 0 | **Titik pesan (ROP)** `d×L + cadangan_pengaman`; **HARUS** bila `stok_tersedia ≤ titik_pesan`; juga dipakai label "Hampir habis" di Stok |
| Penyangga tetap `CADANGAN_HARI = 3` | `cadangan_pengaman = z × √((L+R)·σd² + d²·σL²)`, R = 1 hari; z dari VEN (V 2,33 · E 2,05 · N 1,65); obat jarang (`d(T+L) < 10`): kuantil Poisson; kelas V: lantai `stok_minimum` |
| `saranQty = pemakaian × 35 − stok` | `isi_sampai = d×(T*+L) + cadangan`; `jumlah = max(0, isi_sampai − stok_tersedia)` → batas ED → kemasan → minimal beli |
| `JARAK_BELANJA_HARI = 32` tetap | `T* = √(2 × B_jalan ÷ (h × V))`, dibatasi 7–60 hari (EOI) |
| `HARI_SETUJU_BELANJA = 3` + `hariKirim` tetap | `L, σL` dari riwayat Ajukan → Diterima (awal 3 hari, σL awal 0,5 × L; dipakai riwayat bila ≥ 5 usulan) |
| `pemakaian` tetap per obat | `d` menurut tahap data (stok minimum / 90 hari / × faktor AI) dan `σd` |
| Setujui tidak memblokir bila melebihi sisa | **Saran tunda** urut N-C → N-B → E-C → … (V tidak pernah); hanya saran, tetap keputusan Keuangan |
| (tidak ada) | **EOQ kelas A** (naikkan jumlah ke EOQ bila 0 < dasar < EOQ); **ABC** otomatis tiap bulan; **VEN** diisi perawat |
| Pesanan mendesak terpisah | Aturan R7: mendesak dibuat ≤ 7 hari sebelum belanja rutin digabung ke usulan rutin, kecuali stok habis sebelum itu |

Teks UI yang **harus ditulis ulang** bersama rumus: lipatan "Dari mana angka-angka ini?" (3.11), semua kalimat "Kenapa …?" (3.12), kalimat batas dan penyangga di kartu saran (3.5a), pola `rincian`, dan keterangan kelompok "Belanja rutin … (dalam 32 hari)" serta "Tahan dulu … tidak dibeli bulan ini". Pemetaan kelompok layar (3 kelompok) ke kelas lengkap (HARUS/SARAN/TAHAN/CUKUP) belum ditetapkan (13.1).

---

## 9. Teks dan saran SEDIA ✦

Semua kalimat ✦ di halaman ini adalah **templat** yang diisi angka; tidak ada LLM kecuali baca foto nota.

| # | Teks/kartu | Tempat | Masukan | Jenis |
|---|---|---|---|---|
| 1 | "✦ SARAN SEDIA · KAPAN MEMESAN" + kalimat 3 bagian | Draf kosong (3.5a) | stok, pemakaian harian, pemasok terakhir tiap obat | **Rumus** (8.2, 8.3, 8.5); diganti rumus lengkap |
| 2 | Blok "Ajukan hari ini", tag `bisa kosong ±N hari`, `tanpa penyangga`, "batas ajukan" | idem | idem | **Rumus** |
| 3 | Blok "Belanja gabungan", saran tanggal, tag aman/terlambat/penyangga terpakai | idem | idem + tanggal pilihan | **Rumus** |
| 4 | "✦ USULAN SEDIA … Buka "Kenapa?" …" | Draf berisi | jumlah baris, nilai usulan | **Templat** |
| 5 | Jumlah usulan per obat | Draf | `saranQty` | **Rumus** (8.4) |
| 6 | "Kenapa jumlah dan tanggal ini?" / "Kenapa ditahan?" / "Kenapa tanggal ini?" | tiap baris | rumus yang sama | **Templat** dari rumus (3.12) |
| 7 | **Alasan SEDIA per obat** (satu kalimat di bawah nama): amx "Batuk pilek naik 25% (musim hujan)", ora "Diare biasanya naik 10% saat hujan", per "Kasus gudik di Asrama Fatimah", met "3 mahasiswi kontrol rutin", vtc "ED 40 hari: habiskan dulu" (`:256`) | baris, kartu saran | **dalam prototipe: teks tetap per obat** | **Disimulasikan.** Versi asli: aturan dari Perkiraan (faktor musim/kalender), data pasien kronis, dan risiko ED per batch. Tiap alasan harus bisa ditelusuri ke angka. Obat tanpa alasan = tanpa kalimat |
| 8 | "✦ SARAN SEDIA" di dialog Tambah (saran beli / saran tidak dibeli) | 5.4 | stok, pemakaian | **Rumus** |
| 9 | Saran 7 hari di Beli mendesak, "✦ Tambah semua obat yang hampir habis" | 5.7 | idem | **Rumus** |
| 10 | "✦ Foto nota → isi otomatis" | 5.1 | foto nota | **Model (visi/OCR) + pencocokan nama obat ke katalog**. Keputusan 2: masuk cakupan. Prototipe hanya mensimulasikan |
| 11 | Pelaku log "SEDIA ✦" | Riwayat | — | tanda sumber catatan |
| 12 | Kata "✦" pada legenda "dari usulan SEDIA" | daftar | `asal` | tanda |

---

## 10. Hanya demo, jangan dibangun · Disimulasikan, harus dibangun asli

### 10.1 Hanya demo — jangan dibangun

- Berkas contoh `nov`, `t3`, arsip bulanan `arsip()` (menghasilkan 36 bulan mundur dari Okt 2026 dengan nota buatan) dan `SKALA` sedikit/ratusan/ribuan (`:271-286`). Data asli datang dari pemakaian nyata.
- Katalog obat contoh di dalam halaman (`OBAT`, `:223-228`) dan `KANDIDAT`; harga/stok/tempat contoh.
- `ANGGARAN_TAHUN = 15.000.000`, `TERPAKAI_AWAL = 9.603.900`, `BULAN_BERJALAN = 10` (anggaran, rekap lalu, bulan berjalan diambil dari data).
- Tanggal demo tetap `9 Nov 2026` (`HARI_INI`, `sedia.js:135`), `'9 Nov '+jam komputer` di log, `8 Nov 2026` di "+ Pengajuan rutin", `ED_MIN` November 2026, periode LPJ "Oktober–November 2026", awalan nomor `2611`. Build memakai tanggal nyata.
- Toast **"Mockup: foto nota dibuka."** (bukan perilaku asli).
- Ganti peran (di kerangka), "Ulang contoh" (`SEDIA.ulangContoh`), penyimpanan `localStorage` dan event `storage` sebagai pengganti server (`sedia.js:140-146`).
- `document.write` pemuat `sedia.js` dengan cap waktu (`belanja.html:217`, komentar `ponytail:`).
- Hasil baca foto palsu: tempat, baris, "naik 8%" tetap (`:489`, `:564`).
- Penanda otomatis nama → tautan profil via pemindai teks (`sedia.js:265-288`, komentar `ponytail:`): di build, pasang tautan langsung di komponen.

### 10.2 Disimulasikan — harus dibangun asli

| Di prototipe | Versi asli |
|---|---|
| Toast "Pengingat dikirim ke WhatsApp …", "Pak Wisnu diberi tahu lewat WhatsApp", "Ns. Laila diberi tahu …" (`:369`, `:448`, `:498`, `:520`, `:578`) | Notifikasi sungguhan ke penerima (saluran belum ditentukan, 13.4). Di build, tiap peristiwa membuat notifikasi dalam aplikasi dan (bila ada) pesan WhatsApp; "Ingatkan" mengirim pengingat nyata dan menahan pengiriman berulang |
| Foto nota: hanya tombol "Lihat foto nota" + toast; tidak ada pengambilan atau unggah | Ambil/unggah foto (kamera HP), simpan sebagai bukti (dipakai LPJ, lampiran), tampilkan di "Lihat foto nota" |
| ✦ Foto nota → isi otomatis | Baca foto: tempat, obat, jumlah, harga. Cocokkan nama obat ke katalog (fuzzy). Isian hasil baca ditandai hijau dan wajib diperiksa manusia. Perlu internet; offline isi manual. Foto tidak boleh memuat data pasien |
| Sisa/terpakai dihitung di browser dari memori halaman | Dihitung di server dari tabel nota (7.4), satu sumber dengan Anggaran & kas |
| `ponytail: satu harga beli per obat (nota terakhir)` (`sedia.js:186`) | Harga terakhir obat dari nota terakhir dipakai di Belanja; untuk biaya obat per kunjungan versi asli memakai harga batch yang diambil (urutan ED terdekat) |
| Waktu kirim per pemasok tetap (`KIRIM_HARI`) dan `HARI_SETUJU_BELANJA = 3` "perkiraan awal" | Dihitung dari riwayat Ajukan → Diterima (8.9); teks lipatan menyebutnya |
| Batas lama: "Libur dan hari tutup apotek belum ikut dihitung" (`:235`, `:418`) | Batas yang diterima untuk versi ini (hari kalender). Memakai hari buka pemasok dan libur = belum dibangun, jangan tampilkan seolah dihitung |
| Satu berkas Draf tambahan saja (`pengajuanBaru` melarang dua Draf rutin) | Aturan dipertahankan |
| `qtyBeli` dan kolom "Diterima" di dialog terima: isian ada, nilainya **tidak dipakai** (`:507`, `:512`) | Jumlah diterima dicatat dan selisih dengan nota ditangani (13.7) |
| Daftar batas talangan hanya di memori | Disimpan sebagai pengaturan (13.9) |
| Penomoran `'PB-2611-0'+n` | Penomoran aman per tahun-bulan, tidak patah di atas 9 (13.12) |
| Log waktu `9 Nov HH.MM` dari jam komputer | Cap waktu server |

---

## 11. Kasus tepi yang ditangani

- Pengajuan rutin kedua saat masih ada Draf rutin: dibuka yang lama + toast (`:449`).
- Draf diajukan dengan nilai 0: ditolak dengan toast; baris berjumlah 0 dibuang saat diajukan (`:447-448`).
- Obat yang sudah ada di berkas non-talangan yang belum Selesai tidak disarankan dua kali (`sudahAda`, `:267`); obat sudah ada di berkas ini tidak muncul di hasil cari (`:407`).
- Obat stok cukup tetapi ditambah perawat: masuk Belanja rutin, dicatat "ditambah perawat" (`:247`, `:445`).
- Jumlah 0 → kelompok Tahan dulu; Keuangan tidak diberi "Setujui semua" pada kelompok itu.
- Perawat mengubah jumlah usulan SEDIA: keduanya terlihat ("diubah dari N", "perawat mengubah dari N"); jumlah perubahan masuk catatan ajukan.
- Reset ke saran SEDIA mengembalikan jumlah dan baris yang dihapus, tidak menyentuh obat tambahan perawat.
- Obat mendesak belum diajukan saat membuka berkas rutin: strip merah dengan tombol pintas (`:410`).
- Keuangan menyetujui melebihi sisa: angka sisa merah, tetap boleh (`:453`, `:466`).
- Keuangan menyetujui semua Ditunda/nol: ditolak toast (`:466`).
- Kembalikan ke perawat butuh alasan; alasan terlihat di spanduk merah (kedua peran) dan di riwayat.
- Habis di satu apotek: Pesan/minta didatangkan atau Tidak tersedia; "Tidak tersedia" membuat baris ikut pengajuan berikutnya (`:481`, `:471`).
- Satu berkas, beberapa nota di beberapa tempat: centang hanya obat di nota itu, sisanya tetap di daftar belanja (`:559`).
- Nota talangan di berkas rutin: ditandai di daftar "Talangan · belum diganti" (`:326`).
- Tempat beli di luar katalog ("Tempat lain…"): nama diketik; tidak masuk katalog pemasok (lihat 13.8).
- NPWP pemasok/lembaga belum diisi: tampil penunjuk ke Katalog atau Pengaturan, bukan kosong (`:390-391`).
- Yang membeli tidak menerima sendiri (kecuali talangan: perawat membeli dan barang langsung masuk stok) (`:505`).
- ED wajib, berformat `bb/tt`, sesudah November 2026; bulan di luar 01–12 ditolak saat mengetik (`:502-510`).
- Terima per nota: berkas Selesai hanya bila semua nota Diterima (`:513`).
- Salah ketik nilai nota: tidak diedit langsung; **Koreksi nota** dengan alasan menyimpan nilai lama tercoret dan selisih di buku (`:526-529`).
- Obat tidak tersedia setelah ada nota lain: tahap maju bila semua baris tuntas dan ada minimal satu nota (`:485`).
- Berkas Selesai punya "Selisih" disetujui − nota.
- Perawat yang bukan gilirannya tetap bisa melihat dan mengingatkan; tombol aksi tidak ada (3.4).
- Daftar ribuan berkas tetap ringan: cari + saring + halaman 8 baris (`:345`).
- Nilai Rp negatif pada Selisih tampil `Rp -N` (format `rp`).

---

## 12. Kriteria terima

Isi daftar ini diuji dengan data contoh yang sama dengan prototipe. Angka tertentu mengikuti rumus mockup (bagian 8); setelah rumus lengkap menggantikannya, uji ulang angka-angka bertanda ★ terhadap `02-rumus.md`.

**Kepala dan daftar**
- [ ] Peran Perawat dan Keuangan sama-sama melihat halaman; peran lain tidak.
- [ ] Judul "Belanja obat"; subjudul menghitung "N pengajuan menunggu Anda" atau "Tidak ada yang menunggu Anda" per peran.
- [ ] Perawat melihat "+ Pengajuan rutin" dan "+ Beli mendesak"; Keuangan melihat "Batas talangan: …". Tidak tertukar.
- [ ] Data awal: terpakai Rp 9.644.400, komitmen Rp 0, sisa Rp 5.355.600, rata-rata "Rp 0,96 jt"/bulan, sisa cukup ±5,6 bulan, batang 64,3% ★.
- [ ] Setelah satu berkas Disetujui, komitmen naik, sisa turun; setelah nota dicatat, terpakai naik dan komitmen turun sebesar baris yang dibeli.
- [ ] Daftar: saringan bawaan "Berjalan"; cari memeriksa judul, nomor, obat, nota, tempat; saringan jenis dan tahun; 8 per halaman; pager dengan `…`.
- [ ] Chip "Talangan belum diganti" hanya untuk Keuangan.
- [ ] Tag "Giliran Anda" / "Menunggu …" / "Selesai" dan tag pembayaran sesuai tabel 3.2.
- [ ] Di HP (≤ 760px) daftar dan berkas bergantian dan "← Semua pengajuan" ada; di laptop dua kolom 340/300px.

**Draf (Perawat)**
- [ ] Draf kosong menampilkan kartu saran dengan blok Mendesak, Belanja gabungan, dan daftar Ditahan; tombol-tanggal memilih tanggal dan tag "terlambat/aman" ikut berubah.
- [ ] Contoh data: Amoksisilin, Setirizin, Gentamisin, Omeprazol, Permetrin masuk Mendesak; Ambroksol, Oralit, Mikonazol, Metformin masuk Belanja rutin; Vitamin C dan Lansoprazol ditahan ★.
- [ ] "Jadwalkan belanja gabungan" menambah baris rutin dan ditahan (jumlah 0 untuk ditahan), menetapkan tenggat, menulis catatan "SEDIA ✦" dan tugas di Beranda.
- [ ] "Buat pengajuan mendesak" membuat berkas Mendesak berisi semua obat mendesak dengan spanduk merah "Ajukan hari ini".
- [ ] Stepper berubah per 10 (atau 1 untuk tube); minimum 0; kolom uang dan total ikut berubah; baris diubah menampilkan "diubah dari N".
- [ ] Hapus baris SEDIA memunculkan "Dihapus: …"; Reset mengembalikan; obat tambahan tidak berubah.
- [ ] "Kenapa …?" menampilkan dua bagian (Kapan diajukan, Berapa banyak) dengan kalimat sesuai 3.12.
- [ ] Tambah obat: cari ≥ 2 huruf, dialog saran, "Masukkan ke Tahan dulu" hanya untuk obat Tahan.
- [ ] "Ajukan ke keuangan" menolak nilai 0; bila sah, tahap Ajukan, riwayat dan Catatan aktivitas bertambah, toast sesuai.

**Persetujuan (Keuangan)**
- [ ] Tiga kartu (Diusulkan/Akan disetujui/Sisa sesudahnya) dan tiga tag hitung selalu cocok dengan putusan baris.
- [ ] Setujui/Kurangi/Tunda mengubah nilai baris; Kurangi bawaan setengah (kelipatan kemasan) dan bisa diubah, tak melebihi usulan.
- [ ] "Setujui semua"/"Tunda semua" per kelompok; tidak ada untuk "Tahan dulu".
- [ ] "Ulang dari awal" hanya tampil bila ada putusan selain Setujui.
- [ ] Tombol utama berubah "Setujui · Rp …" ↔ "Setujui sebagian · Rp …"; nilai 0 ditolak.
- [ ] "Kembalikan ke perawat" wajib alasan; berkas kembali ke Draf dengan spanduk merah, putusan direset.
- [ ] Melebihi sisa anggaran: angka merah, tidak diblokir.

**Belanja (Keuangan) dan nota**
- [ ] Baris menampilkan tempat dan harga terakhir; "Pesan / minta didatangkan" membuka dialog; "Tidak tersedia" mengubah status.
- [ ] "Catat nota" mati bila semua baris sudah Dibeli/Tidak tersedia.
- [ ] Tiga jalan masuk Catat nota bekerja; "Tempat beli" mengurutkan obat yang biasa dibeli di sana dan memberi tag; total nota berubah saat mengetik; baris tidak tercentang tidak ikut.
- [ ] Simpan tanpa tempat → toast "Pilih tempat beli."; tanpa baris → "Centang obat yang ada di nota."
- [ ] Nota tersimpan: nomor `NT-2611-nn`, status baris Dibeli, harga terakhir dan tempat terakhir obat berubah, terpakai naik di kepala dan di Anggaran & kas, dan Catatan aktivitas bertambah.
- [ ] Nota bersumber "Talangan Ns. Laila" ikut terpakai dan ditandai "Talangan · belum diganti".
- [ ] Setelah semua baris tuntas dan ada nota: tahap Dibelanjakan; Perawat menerima giliran.
- [ ] ✦ Foto nota → isi otomatis mengisi tempat, baris tercentang, harga; kotak hijau menandai hasil baca (di build: pembacaan nyata).

**Terima (Perawat)**
- [ ] Setiap nota satu kartu dengan tempat, nomor, NPWP (atau penunjuk "belum diisi"), tabel Obat/Di nota/Diterima/ED.
- [ ] ED hanya angka; "1127" menjadi "11/27"; bulan 13 tidak bisa diketik; "11/26" ditolak; "12/26" diterima; toast galat sesuai teks.
- [ ] "Terima & masukkan stok" menambah batch stok per obat dengan ED yang diisi dan menulis mutasi; stok tampil di halaman Stok.
- [ ] Berkas Selesai hanya setelah semua nota diterima; pesan toast sesuai.
- [ ] Keuangan melihat nota baca + hasil keputusan saat menunggu penerimaan.

**Selesai, koreksi, LPJ**
- [ ] Ringkasan Disetujui/Total nota/Selisih; hasil keputusan dengan Dikurangi `<s>diusulkan</s> → disetujui`.
- [ ] "Koreksi nota" hanya Keuangan; tombol Simpan mati sampai alasan terisi; nilai lama tercoret; baris selisih ("-K1") muncul di buku uang dan memengaruhi terpakai.
- [ ] "Lihat di laporan pertanggungjawaban" menampilkan rekap nota, lampiran foto, dan sisa anggaran.

**Talangan dan mendesak**
- [ ] "Beli mendesak": saran 7 hari, tombol "✦ Tambah semua obat yang hampir habis", total vs batas; "Saya bayar dulu" mati saat melebihi batas.
- [ ] Talangan: berkas Talangan dengan satu nota, stok langsung bertambah, riwayat dan toast sesuai; Keuangan menekan "Ganti Rp …" dengan cara Transfer/Tunai dan berkas Selesai, tag "Sudah diganti · cara".
- [ ] "Minta keuangan membeli" membuat berkas Mendesak langsung di tahap Ajukan.
- [ ] Batas talangan: empat pilihan, berlaku langsung pada dialog Beli mendesak.

**Lintas halaman**
- [ ] Tenggat Draf muncul sebagai tugas di Beranda dan dipanggil dengan `?buka=` dari Beranda/Perkiraan.
- [ ] Setiap langkah berkas muncul di Catatan aktivitas dengan jenis belanja/talangan dan teks `PB-… · …`.
- [ ] Tanpa kode `if peran === 'laila'`; nama peran dari data.
- [ ] Semua teks UI sama persis dengan bagian 3 dan 5 (kecuali yang dinyatakan diganti rumus lengkap).

---

## 13. Belum jelas

Hal yang tidak bisa dipastikan dari sumber. Tidak ditebak; tiap butir menyebut kebiasaan mockup sampai pemilik memutuskan.

1. **Pemetaan kelompok.** Mockup punya 3 kelompok (Mendesak, Belanja rutin, Tahan dulu). Rumus lengkap punya 4 kelas (HARUS, SARAN, TAHAN, CUKUP) dan memakai "Hampir habis = stok ≤ titik_pesan". Belum ditetapkan nama layar tiap kelas dan nasib kelompok "Tahan dulu" (di mockup berarti stok > 32 hari, bukan "nilai berisiko" seperti TAHAN lengkap). Teks lipatan perlu ditulis ulang bersama `02-rumus.md`.
2. **Sumber uang.** Mockup hanya dua pilihan: "Dana belanja" dan "Talangan Ns. Laila". `konsep-solusi.md` §6.2 menyebut Kas UKK (bawaan), Uang muka, Uang pribadi, dan "Tanpa nota" + alasan + foto barang. Kas kecil dihapus lewat jawaban pemilik (§6.2) tetapi pilihan Uang muka dan Tanpa nota tidak ada di mockup. Yang dibangun: dua pilihan mockup. Perlu dikonfirmasi bila dua yang lain diminta.
3. **Talangan pada berkas rutin.** Nota rutin yang dibayar "Talangan Ns. Laila" ditandai "belum diganti", tetapi tombol "Ganti" hanya ada pada berkas jenis Talangan. Tidak ada jalan menandainya diganti; chip "Talangan belum diganti" akan menampilkan berkas itu terus (`:326`, `:519`). Cara penggantian untuk nota talangan di berkas rutin belum ditentukan.
4. **WhatsApp.** Semua "diberi tahu lewat WhatsApp" dan "Ingatkan" hanya toast. Saluran (WhatsApp Business API, tautan `wa.me`, atau notifikasi aplikasi), isi pesan, dan pembatasan kirim ulang belum ditentukan. Nomor WhatsApp pengguna tidak ada di data.
5. **Foto nota (dibangun: satu foto per nota, JPEG/PNG/WebP maksimal 8 MB, diunggah di Catat nota lewat kamera atau berkas, disimpan di `SEDIA_DATA_DIR`; retensi, "Tanpa nota" + alasan, dan foto untuk nota talangan/Beli mendesak belum).** Semula: tidak ada tombol ambil/unggah foto, tidak ada ukuran/format, tidak ada kolom foto di data nota. Hanya "Foto nota → isi otomatis" (simulasi) dan "Lihat foto nota" (toast). Belum jelas: unggah dari kamera atau berkas, jumlah foto per nota, retensi, apakah foto tersimpan bila tidak memakai pembacaan otomatis, dan "Tanpa nota" + alasan (konsep §6.2).
6. **Barang talangan masuk stok.** Mockup memasukkan stok talangan langsung dengan ED bawaan `2028-06` dan tempat = tempat terakhir dibeli obat pertama (tidak ada pilihan tempat, ED, atau foto saat Beli mendesak) (`:544`). Belum jelas apakah ED dan tempat harus diisi saat talangan.
7. **Jumlah "Diterima".** Kolom "Diterima" di dialog terima bisa diedit tetapi diabaikan; stok bertambah sebesar jumlah di nota. Cara menangani selisih (kurang/lebih), retur, atau pengiriman sebagian belum ada.
8. **Tempat beli baru ("Tempat lain…").** Nama diketik tapi tidak masuk katalog pemasok, tidak memperbarui "tempat terakhir" obat, dan NPWP tampil "belum diisi". Pada mode "Tempat beli", memilih "Tempat lain…" tidak memunculkan langkah 2 (tabel obat) di mockup, karena tidak memicu gambar ulang (`:483`, `:562`). Perilaku asli yang diinginkan belum ditulis (usulan: tampil setelah nama diketik).
9. **Batas talangan.** Disimpan hanya di memori halaman. `pengaturan.html:128` punya pengaturan terpisah `batas {mode, nilai}` ("Batas persetujuan" untuk pimpinan, `konsep-solusi.md` §6.2). Apakah keduanya satu pengaturan atau dua, dan apakah "Minta keuangan membeli" juga dibatasi, belum jelas. Mockup hanya membatasi tombol "Saya bayar dulu".
10. **Anggaran melebihi.** Mockup tidak memblokir persetujuan dan tidak menandai "melebihi anggaran". `konsep-solusi.md` §6.2: obat vital tetap boleh dengan tanda "melebihi anggaran" dan kartu "Ajukan tambahan". Rumus lengkap: saran tunda urut N-C → N-B → E-C. Tampilan dan tombolnya belum ada di mockup.
11. **Privasi alasan belanja.** Alasan contoh memuat kasus per asrama dan jumlah mahasiswi kronis dan ditampilkan ke Keuangan, bertentangan dengan `konsep-solusi.md` §8. Belum diputuskan: sembunyikan alasan klinis dari Keuangan (ganti kalimat umum), atau izinkan. Sampai ada keputusan, build mengikuti mockup.
12. **Penomoran.** `PB-2611-0${n}` patah pada n ≥ 10 (`PB-2611-010`); satu penghitung berkas dan nota untuk seluruh sesi. Aturan nomor asli (reset per bulan? per tahun?) belum ditentukan. Katalog Pemasok memakai skema `BL-…` untuk riwayat belanja (`sedia.js:71`) yang berbeda dari `PB-`/`NT-`.
13. **Anggaran bulanan.** Halaman hanya tahunan. Konsep §6.2 dan rumus lengkap memakai "sisa bulan ini" dan "sisa tahun ini". `BULAN_BERJALAN = 10` dipakai sebagai pembagi walau terpakai sudah memuat nota November. Perlu keputusan apakah halaman menampilkan sisa bulan.
14. **Jejak talangan Selesai.** Untuk berkas Talangan Selesai, langkah kedua "Diganti keuangan" masih ditandai "sekarang", bukan ✓ (indeks tahap Selesai sama dengan jumlah langkah) (`:364-365`). Kemungkinan salah di mockup; versi asli: kedua langkah ✓.
15. **Pembatalan terbatas (keputusan Fariq 2026-11-27, di luar mockup).** Perawat bisa membatalkan berkas Draf/Diajukan (tombol "Batalkan pengajuan", status "Dibatalkan", tersaring dari "Berjalan"). Masih tidak ada: membatalkan berkas yang sudah disetujui, mengurungkan "Tidak tersedia", membuka kembali berkas Selesai, atau mengedit/menghapus nota. Berkas rutin yang semua barisnya "Tidak tersedia" dan belum ada nota macet di tahap Disetujui (tombol Catat nota mati).
16. **Terpakai dan nota bulan lampau.** Terpakai bulan berjalan hanya menjumlah nota berkas bulan 2026-11; koreksi pada nota bulan lampau tidak mengubah kepala (`:320`). Definisi "terpakai" mockup (saat nota dicatat) berbeda dari rumus lengkap (`analisis-ux.md` bagian 7: Σ nilai faktur barang **diterima**; komitmen = disetujui/dipesan belum diterima). Mockup dipakai (label "Sudah dibelanjakan"); perlu konfirmasi.
17. **Offline.** Tidak disebut di halaman. Apakah pencatatan nota dan penerimaan berjalan offline dan disinkronkan belum dinyatakan.
18. **Hari buka, minimal beli, tempo, surat pesanan PBF.** Data pemasok memuat jam/hari buka, "Minimal Rp 500.000", "Tempo 30 hari, ditagih ke keuangan", "Perlu SIPA perawat dan surat pesanan" (`sedia.js:69`), tetapi halaman ini tidak memakainya: nota langsung "lunas", tidak ada surat pesanan, minimal beli tidak diperiksa, hari tutup tidak dihitung.
19. **Kelipatan kemasan.** `bulat` = 10/1 tetap, bukan ukuran kemasan per obat dari Katalog; aturan "kelipatan kemasan, minimal order pemasok" rumus lengkap membutuhkan data kemasan yang belum ada.
20. **Jenis catatan aktivitas.** `talangan` bila teks memuat "talangan" atau "ganti": "Membeli dengan uang pribadi …" **tidak** memuatnya sehingga tercatat `belanja`, padahal membuat talangan. Belum jelas bila disengaja.
21. **Beranda.** Beranda contoh menampilkan "Sisa anggaran 2026 Rp 5,40 jt" dan "Dana belanja Rp 5,46 jt" (`beranda.html:161`), berbeda dari Rp 5.355.600 di sini. Dianggap angka demo; satu sumber di build (7.4).
22. **Toast vs kartu hasil.** `konsep-solusi.md` §1 meminta aksi penting (Ajukan, Setujui, Simpan nota, Terima) menampilkan **kartu hasil** di halaman; mockup memakai toast. Dibangun sesuai mockup (toast); kartu hasil belum diputuskan.
23. **Obat tanpa pemakaian/harga.** Obat baru yang belum punya pemakaian harian: `hariCukup` tak hingga, tanpa kalimat waktu; perilaku di data nyata (obat baru, belum ada riwayat) mengikuti "tahap data" rumus lengkap, belum ditulis untuk layar ini.
24. **Siapa penerima dan penyetuju bila perannya satu orang.** Aturan "yang membeli tidak menerima sendiri" dan pengaju ≠ penyetuju belum dinyatakan untuk fasilitas dengan satu pengguna (konsekuensi keputusan 9, peran sebagai data).
