# Kerangka aplikasi, perilaku bersama, dan Masuk

- Berkas sumber: `sedia-prototipe/mockup/index.html` (239 baris, kerangka) dan `sedia-prototipe/mockup/aset/sedia.js` (295 baris; blok STATUS BERSAMA `:140-223`, BIAYA PELAYANAN `:184-223`, CATATAN AKTIVITAS `:225-232`, NAVIGASI `:234-244`, LACI PROFIL BERSAMA `:246-252`, penanda nama otomatis `:254-289`). Untuk Masuk: `code/web/src/app/masuk/` dan `code/web/src/server/auth/` (hanya dibaca).
- Peran yang boleh: semua pengguna yang sudah masuk (Perawat, Keuangan). Halaman Masuk terbuka untuk umum.
- Grup menu: bukan halaman; kerangka memuat menu semua halaman (bagian 3.1).
- Rute Next.js usulan: tata letak `(app)/layout` untuk semua halaman; `/masuk` di luar tata letak itu. Prototipe memakai satu halaman `index.html#<id>` dengan satu `iframe` per halaman (`index.html:201-210`); di build tiap halaman jadi rute sendiri.
- Keputusan pemilik 13 Nov (`audit-prototipe-vs-kode.md` bagian 9): login tetap kata sandi + PIN; peran disimpan sebagai data; label UKK jadi label per fasilitas; "Ganti peran (demo)" dan "Ulang contoh" tidak dibangun.

## 1. Tujuan dan JTBD

| Kode | Pekerjaan | Bagian kerangka |
|---|---|---|
| P1, K1 | Mulai dari benda di tangan, bukan dari menu (`konsep-solusi.md` §0 butir 1) | Menu singkat per peran, menu bawah HP 4 + Menu |
| P7 | Saat internet mati tetap bisa bekerja | Tanda Online / "Offline · tersimpan di perangkat" |
| K8 | Menelusuri siapa mengubah apa | Catatan aktivitas (`catatAktivitas`) |
| (§9.1) | Profil obat, penyakit, pemasok, mahasiswi dibuka dari nama mana pun tanpa pindah halaman | Laci profil bersama, penanda nama otomatis |
| (§0 butir 5) | Satu angka, satu sumber, satu nama | Status bersama (stok, antrean, uang, orang, tarif, aktivitas) |
| (§8) | Data kesehatan hanya untuk perawat | Menu per peran, notifikasi per peran |
| (keputusan 3) | Masuk dengan kata sandi + PIN | Bagian Masuk |

## 2. Tata letak — laptop dan HP

Laptop (> 899px) (`index.html:22-26,111-124`): grid dua kolom `var(--nav)` (236px) + sisa; dua baris 56px + sisa. Menu samping meliputi dua baris (kiri penuh). Baris atas = bilah atas. Sisa = isi halaman. Menu samping bisa diciutkan ke 72px (hanya ikon).

HP (≤ 899px) (`index.html:85-98`):
- Satu kolom; tiga baris: 56px (bilah atas), isi, 64px (menu bawah).
- Menu samping disembunyikan; tombol ciutkan (`#tCiut`) disembunyikan.
- Bilah atas: padding 0 8px. Tombol akun hanya avatar (nama dan jabatan disembunyikan, padding 4px). Tanda Online/Offline hanya titik bulat (teks disembunyikan, padding 6px). Tombol "Panduan" hanya ikon.
- Menu bawah: lima kolom sama lebar; empat jalan pintas per peran + tombol "Menu" (bagian 3.2).
- "Menu" membuka lembar penuh layar (`.lembar.buka`, tetap di atas isi): tirai gelap dan daftar menu lengkap sebagai lembar bawah (maks tinggi 85vh, sudut atas 22px, tanpa garis). Mengetuk tirai menutup lembar.
- Laci profil jadi lembar dari bawah: `top:8vh`, lebar penuh, sudut atas 22px.
- Lebar isi halaman tidak dibatasi (`.wrap{max-width:none!important}` di dalam aplikasi, `sedia.js:281`).

Halaman utama dicetak dalam satu bingkai: `html,body{height:100%;overflow:hidden}` (`index.html:20`); tiap halaman menggulir di dalam isinya sendiri.

## 3. Isi per bagian

### 3.1 Menu per peran dan grup (`index.html:135-151`)

Daftar halaman (id, label, peran yang boleh). Label dan urutan persis:

| # | id | Label | Perawat | Keuangan | Rute usulan |
|---|---|---|---|---|---|
| 1 | beranda | Beranda | ya | ya | /beranda |
| 2 | pemeriksaan | Pemeriksaan | ya | tidak | /pemeriksaan |
| 3 | mahasiswi | Mahasiswi | ya | tidak | /mahasiswi |
| 4 | stok | Stok | ya | ya | /stok |
| 5 | belanja | Belanja obat | ya | ya | /belanja |
| 6 | anggaran | Anggaran & kas | tidak | ya | /anggaran |
| 7 | biaya | Biaya pelayanan | ya | ya | /biaya |
| 8 | perkiraan | Perkiraan | ya | ya | /perkiraan |
| 9 | laporan | Laporan | ya | ya | /laporan |
| 10 | katalog | Katalog | ya | ya | /katalog |
| 11 | aktivitas | Catatan aktivitas | ya | ya | /aktivitas |
| 12 | pengaturan | Pengaturan | ya | ya | /pengaturan |
| 13 | antrean-tv | Layar TV antrean | ya | tidak | /antrean-tv |
| 14 | kios | Kios ambil nomor | ya | tidak | /kios |

Judul grup (`GRUP`, `:150`). Judul tampil di atas item yang kuncinya terdaftar, hanya bila item itu terlihat untuk peran itu:

| Di atas item | Teks judul grup |
|---|---|
| beranda | (tidak ada judul) |
| pemeriksaan | Pelayanan |
| belanja | Obat & uang |
| laporan | Data |
| aktivitas | Sistem |
| antrean-tv | Layar depan · buka di tab sendiri juga bisa |

Menu yang tampil, urut:
- Perawat: Beranda · [Pelayanan] Pemeriksaan, Mahasiswi, Stok · [Obat & uang] Belanja obat, Biaya pelayanan, Perkiraan · [Data] Laporan, Katalog · [Sistem] Catatan aktivitas, Pengaturan · [Layar depan · buka di tab sendiri juga bisa] Layar TV antrean, Kios ambil nomor.
- Keuangan: Beranda · Stok (tanpa judul, karena judul "Pelayanan" menempel pada Pemeriksaan yang tidak terlihat) · [Obat & uang] Belanja obat, Anggaran & kas, Biaya pelayanan, Perkiraan · [Data] Laporan, Katalog · [Sistem] Catatan aktivitas, Pengaturan.

Item menu (`:160`): tombol 40px tinggi, ikon 20px (Heroicons outline, goresan 1.8) + label; `title` = label; `aria-current` = halaman aktif; aktif: gradasi biru (`linear-gradient(120deg,#1F6FEB,#2D8CF0)`), teks putih, bayangan `0 4px 12px rgba(31,111,235,.25)`. Item "Layar TV antrean" dan "Kios ambil nomor" punya tanda "↗" di kanan (`role="link"`, `title="Buka di tab baru"`) yang membuka halaman itu di tab baru (`halaman/{id}.html`) tanpa membuka di kerangka. Judul grup: 12px, abu (`--mut`), tebal, padding 12px 10px 4px.

Kepala menu samping (`:162`): logo SEDIA penuh (tinggi 34px, `logo-sedia.svg`) dan di bawahnya teks abu kecil "UKK Asrama Putri STDI". Bila menu diciutkan: tampil logo ikon 36px (`logo-sedia-ikon.svg`), teks, judul grup, dan label item disembunyikan, ikon di tengah.

Ikon (path SVG) tiap menu dicantumkan di `index.html:136-149`; di build pakai ikon Heroicons outline yang sama (nama: home, clipboard-document-list, user-group, archive-box, shopping-cart, banknotes, receipt-percent, arrow-trending-up, chart-bar, book-open, clock, cog-6-tooth, tv, device-phone-mobile, sesuai urutan menu).

### 3.2 Menu bawah HP (`UTAMA_HP`, `:151,170-171`)

| Peran | Empat jalan pintas | Label tampil (kata pertama label) |
|---|---|---|
| Perawat | beranda, pemeriksaan, stok, belanja | Beranda, Pemeriksaan, Stok, Belanja |
| Keuangan | beranda, belanja, anggaran, laporan | Beranda, Belanja, Anggaran, Laporan |

Kelima tombol: ikon + label 11px/14px, tebal; aktif berwarna `--biru-ink`, lain abu. Tombol kelima "Menu" (ikon tiga garis) membuka lembar menu lengkap. Semua tombol ≥ 44px.

### 3.3 Bilah atas (`:28-47,113-117,159-171`)
Dari kiri ke kanan:
1. Tombol ciutkan menu (ikon tiga garis bila menu lebar; ikon panah kanan bila menu ciut; `aria-label="Ciutkan menu"`; hanya laptop).
2. Judul halaman: label menu halaman aktif (16px, 800, satu baris, dipotong "…").
3. Tanda koneksi (bagian 3.4).
4. Tombol "Panduan" (ikon buku + teks "Panduan"; `aria-label="Panduan eksplorasi"`): demo saja (bagian 10).
5. Tombol Notifikasi (ikon lonceng, `aria-label="Notifikasi"`), dengan lencana angka merah (`#B3261E`, putih, 11px/800, min 18px) bila jumlah notifikasi > 0.
6. Tombol akun (`aria-label="Akun"`): avatar bulat 34px (inisial; Perawat "LR", Keuangan "WJ"; latar `--biru-t`, teks `--biru-ink`) + nama singkat tebal ("Ns. Laila" / "Pak Wisnu") + jabatan kecil di bawahnya ("Perawat UKK" / "Keuangan kampus"; 11px, abu).

### 3.4 Tanda koneksi (`sinyal`, `:176-178`)
Pil kecil (12px, tebal, titik bulat 8px + teks). Dua keadaan:
- Online: teks "Online"; hijau (`#1A7239` di atas `#E3F3E8`); `title` "Tersambung ke server UKK".
- Offline: teks "Offline · tersimpan di perangkat"; kuning (`#8A5300` di atas `#FFF2D9`); `title` "Tidak tersambung; data disimpan dulu dan dikirim saat online".
Sumber di prototipe: `navigator.onLine` dan peristiwa `online`/`offline`. Di HP hanya titik tampil; judul tetap lewat `title`.

### 3.5 Notifikasi per peran (`notif`, `:179-183`, `buka`, `:184-187`)
Klik lonceng membuka kartu kecil (`.pop`) di kanan atas (top 52px, kanan 12px, lebar min(340px, 100vw-24px), radius 18px, bayangan, padding 8px). Judul "Notifikasi" (h3). Satu tombol per notifikasi: titik warna + judul + keterangan abu kecil. Mengetuk: kartu ditutup dan pindah ke halaman tujuan. Bila kosong: teks abu "Tidak ada." Titik: merah `#B3261E`, kuning `#C77700`, biru `--biru`.

Perawat, urut (teks persis):

| Warna | Judul | Keterangan | Tujuan | Tampil bila |
|---|---|---|---|---|
| merah | `{a} mahasiswi menunggu` | Antrean hari ini | pemeriksaan | a = jumlah antrean menunggu > 0 |
| kuning | Amoksisilin hampir habis | Cukup ±6 hari · masukkan ke usulan | belanja | selalu |
| kuning | Opname November | Jadwal 30 Nov | stok | selalu |

Keuangan, urut:

| Warna | Judul | Keterangan | Tujuan |
|---|---|---|---|
| merah | Usulan belanja menunggu persetujuan | Diajukan Ns. Laila | belanja |
| kuning | Talangan Ns. Laila belum diganti | Rp 40.500 · Apotek Al-Falah | belanja |
| kuning | LPJ Oktober belum diserahkan | Susun & serahkan | anggaran |
| biru | Perlu dicek ✦ SEDIA | Pola uang & stok yang tidak biasa | aktivitas |

Aturan: hanya tugas peran itu (Perawat tidak melihat uang, Keuangan tidak melihat antrean pasien). Angka lencana = jumlah daftar. Perubahan antrean (kunci `antrean-demo`) membuat menu dan lencana digambar ulang (`:198`).

### 3.6 Kartu akun (`buka('akun')`, `:187-190`)
Klik avatar membuka kartu `.pop`: judul = nama lengkap (Perawat: "Ns. Laila Rahmawati, S.Kep."; Keuangan: "Wisnu Jatmiko, S.E., M.M.") + di bawah jabatan kecil abu. Garis. Judul kecil "Ganti peran (demo)". Satu tombol per peran: titik + nama singkat + jabatan; peran aktif berlatar biru muda. Garis. Tombol "Ulang contoh" dan tombol "Keluar". Klik di luar kartu menutupnya; klik lonceng atau avatar kedua kali menutup.
Build: hanya judul (nama lengkap + jabatan) dan "Keluar"; "Ganti peran (demo)" dan "Ulang contoh" dibuang (bagian 10). Item tambahan akun nyata (Ubah kata sandi, Ubah PIN) dibahas di bagian 13.

### 3.7 Ciutkan menu (`:173-175`)
Tombol di bilah atas membalik keadaan, menyimpan pilihan (kunci `menu-ciut`), memberi kelas `ciut` pada kerangka (`--nav:72px`). Pilihan diingat saat muat ulang.

### 3.8 Laci profil bersama (`:152,201-229`; `sedia.js:246-252`)
Setiap nama obat, penyakit, pemasok, atau mahasiswi/pegawai yang bisa diketuk membuka laci kanan (lebar min(480px, 100%), bayangan, tirai gelap `rgba(20,35,58,.35)`; di HP lembar dari bawah). Halaman di belakang tidak berpindah. Jenis laci dan isi:
- `obat` → halaman Katalog, tab Obat, mode laci.
- `penyakit` → Katalog, tab Penyakit.
- `pemasok` → Katalog, tab Pemasok.
- `orang` → halaman Mahasiswi, profil.
Judul laci (`JUDUL_LACI`): Obat · Penyakit · Pemasok · Profil.
Kepala laci: tombol "‹ Kembali" (muncul hanya bila ada dua tingkat), judul, tombol "Buka di Mahasiswi" (jenis orang) atau "Buka di Katalog" (lainnya), tombol "✕" (`aria-label="Tutup"`).
- "Buka di Katalog": menutup laci dan membuka Katalog pada tab jenis itu dengan item terpilih (perintah `{tab:jenis, pilih:id}`).
- "Buka di Mahasiswi": menutup laci dan membuka Mahasiswi dengan profil itu (perintah `{buka:nim}`). Tombol tersembunyi bila peran tidak boleh membuka Mahasiswi (Keuangan).
Tumpukan satu tingkat (`:211-215`): dari halaman = laci baru (tumpukan berisi satu). Dari dalam laci = tumpuk di atasnya (dua tingkat). Tingkat ketiga menggantikan tingkat kedua. "Kembali" memotong tumpukan ke tingkat pertama; tingkat bawah tetap hidup (tidak dimuat ulang). Tombol Escape menutup semua. Mengetuk tirai menutup semua. Ganti peran menutup laci.
`aria-label` laci: "Profil", `role="dialog"`.
Privasi: laci mahasiswi tetap mengikuti hak peran (Keuangan tidak melihat diagnosis; `konsep-solusi.md` §9.1, §8).

### 3.9 Aturan "nama bisa diketuk" (`tandai`, `sedia.js:254-289`)
- Nama yang dikenal: semua nama obat (nama lengkap); nama pendek obat (tanpa tanda kurung dan angka/dosis, hanya bila tepat satu obat cocok); "Ozen 10 mg (isi sama setirizin)"; kode penyakit ICD-10 dan nama penyakit di UKK (kecuali "Alergi" dan "Belum pasti" yang juga dipakai sebagai label biasa); semua nama pemasok; semua nama mahasiswi dan pegawai. Bila dua entri punya nama sama, yang pertama terdaftar menang.
- Penandaan: teks halaman yang cocok nama (juga di tengah kalimat, batas huruf/angka sebagai pemisah, nama terpanjang menang) dibungkus elemen tertanda. Elemen kecil yang isinya persis satu nama (mis. sel tabel "J06.9") juga ditandai. Kode ICD tidak dicari di tengah kalimat (pola yang diawali satu huruf besar lalu angka dikecualikan dari pencarian teks bebas, `:269`).
- Tidak ditandai: teks di dalam `button, a, label, select, option, textarea, input, svg, script, style, [onclick], [data-profil], [contenteditable]`, kertas cetak (`.kertas, .surat, .a4, .paper, .sheet`), dan `[data-tanpa-profil]`. Nama di dalam tombol tidak ditandai karena tombol punya aksi sendiri (`:266`).
- Nama pada laci yang sama dengan profil yang sedang dibuka tidak ditandai.
- Berlaku hanya di area `#app` dan `#lapis` halaman. Halaman dapat mematikan penandaan dengan `body[data-tautan="mati"]`; dipakai Layar TV antrean dan Kios ambil nomor (layar umum).
- Gaya: garis bawah putus-putus 1px berwarna `rgba(81,97,120,.6)`, jarak 3px; tetikus berubah jadi penunjuk; saat disorot warna garis jadi warna teks. Tidak memakai warna tautan (`konsep-solusi.md` §9.1).
- Klik pada nama tertanda (fase tangkap): mencegah aksi bawaan dan membuka laci (jenis dan id dari penanda).
- Perubahan isi halaman ditandai ulang (tunda 30 ms); isi yang dirender ulang tetap ditandai.
- Tautan antarhalaman `a[href$=".html"]` di dalam aplikasi diubah jadi perpindahan menu (kecuali `target`). Di build pakai `Link` ke rute.
- Di luar aplikasi (halaman berdiri sendiri): nama tertanda membuka tab baru (`mahasiswi?laci=orang:{nim}` atau `katalog?laci={jenis}:{id}`).

### 3.10 Gaya visual (CSS `:root`, `index.html:12-18`; `pengaturan.html:9-15`)
Warna:

| Token | Nilai | Arti |
|---|---|---|
| --bg | #EDF4FF | latar halaman |
| --card | #fff | latar kartu |
| --line | #D6E4F8 | garis halus |
| --line-2 | #BFD3F2 | garis kotak isian dan tombol |
| --ink | #14233A | teks utama |
| --mut | #516178 | teks abu |
| --biru | #1F6FEB | utama; --biru-ink #1553B8 (teks biru), --biru-t #E6F0FF (latar biru muda) |
| --ai / --ai-t / --ai-l | #0E7369 / #E2F3F1 / #9ED6CE | warna SEDIA ✦ (teal) |
| --ok / --ok-t | #1A7239 / #E3F3E8 | hijau (beres) |
| --kuning / --kuning-t | #8A5300 / #FFF2D9 | kuning (perhatikan) |
| --merah / --merah-t | #B3261E / #FCE8E6 | merah (harus ditindak) |
| --sh | `0 1px 2px rgba(20,50,100,.04), 0 4px 16px rgba(20,50,100,.06)` | bayangan kartu |
| --nav | 236px (72px bila ciut) | lebar menu |

Catatan: `konsep-solusi.md` §10 menyebut warna SEDIA = ungu; prototipe memakai teal ✦ (arahan terbaru). Ikuti prototipe (teal).

Huruf: Manrope 400/500/600/700/800 (`index.html:9`); isi `400 14px/22px`; h2 16px/24px/800; h3 14px/22px/800; keterangan `.kecil` 12px/18px; judul kepala halaman 22px/30px/800; sub kepala 13px, opasitas .92. Di build Manrope harus di-host sendiri (aplikasi berjalan di LAN dan CSP `font-src 'self'`, `web/src/proxy.ts`); jangan memuat dari Google Fonts.

Bentuk: radius kartu 22px (`.card`), kotak isian dan tombol 12px (tombol kecil 10px), tombol bulat/tag 999px, kartu kecil 14px; tinggi minimal sentuh 44px (tombol kecil 36px); pilihan menu 40px.

Kartu: `linear-gradient(180deg,#F4F8FF 0,#fff 64px)`, garis `--line`, radius 22px, padding 16px, bayangan `--sh`.

Menu aktif: gradasi biru `linear-gradient(120deg,#1F6FEB,#2D8CF0)`, teks putih. Kepala halaman berwarna (`.hero`): `linear-gradient(120deg,#1F6FEB 0%,#2D8CF0 55%,#2FA8F5 100%)` dengan dua lingkaran putih transparan (`circle 120px` di kanan atas, opasitas .14; `circle 70px` kiri bawah, opasitas .12), radius 22px, padding 20px 24px, teks putih, bayangan `0 8px 24px rgba(31,111,235,.25)`.

Tombol: putih berbingkai `--line-2`, 700, radius 12px; utama `linear-gradient(180deg,#2A7CF5,#1F6FEB)` putih; nonaktif opasitas .45. Tag: pil 12px/700, padding 2px 10px; hijau, kuning, biru, abu (`#ECEFF2`/`#5B6875`), ✦ teal. Kotak SEDIA ✦: `linear-gradient(180deg,#D3F0EC,var(--ai-t) 70px)`, garis `--ai-l`, radius 14px, padding 10px 12px, label ✦ `--ai` tebal 12px.

Arti warna (`konsep-solusi.md` §10): merah = harus ditindak sekarang; kuning = perhatikan; hijau = beres; biru = informasi; teal ✦ = hasil hitungan SEDIA.

### 3.11 Status bersama (`sedia.js:140-223`)
Di prototipe disimpan di `localStorage` (awalan `sedia-`) dan disebar ke iframe dan tab lain lewat peristiwa `storage`. Di build semua jadi data server. Isi dan aturan:

| Kunci / fungsi | Aturan | Pemilik halaman |
|---|---|---|
| `peran` | peran aktif, dibaca saat muat dan didengar perubahannya | kerangka |
| `menu-ciut` | menu samping diciutkan (bool) | kerangka |
| `stok` + `batch(id)` + `stokObat(id)` | stok per batch `[no, ED, jumlah]`; stok tersedia = jumlah batch yang ED akhir bulan ≥ hari ini | Stok |
| `kurangiStok(id, n, ket='Diberikan ke pasien')` | ambil dari batch ED terdekat dulu (urut teks ED naik) di antara batch yang belum lewat ED; catat mutasi sebesar yang benar-benar terambil (negatif) | Pemeriksaan |
| `tambahStok(id, n, ed='2028-06', ket='Diterima dari belanja')` | tambah batch baru bernomor `{3 huruf id huruf besar}2611{huruf A+urutan}`; catat mutasi positif | Belanja |
| `mutasi()` / `catatMutasi` | stok tidak pernah ditimpa; tiap perubahan = mutasi `{tgl, id, jml, ket}` | Stok |
| `antrean()` / `simpanAntrean` | antrean `{antri[[nomor,nim,keperluan,jam]], dipanggil[nomor,nim,keperluan,jam], kaliPanggil, selesai, no{A,D,W}}`; bila antrean tersimpan menyebut NIM tak dikenal, dibuang dan data awal dipakai | Pemeriksaan, Kios, TV |
| `nota()` / `tambahNota` / `terpakai()` | uang terpakai = 9.603.900 (`TERPAKAI_AWAL`) + jumlah nilai semua nota | Belanja, Anggaran, Laporan |
| `simpanOrang` / `terapkanOrang` | perubahan profil dari laci disimpan dan ditimpakan ke buku induk saat dimuat | Mahasiswi |
| `tarif()` / `tarifPada(tgl)` / `simpanTarif` | tarif berversi (lihat `pengaturan.md`) | Pengaturan, Biaya |
| `pelayanan()` / `tambahPelayanan` | satu baris biaya per kunjungan selesai, tanpa diagnosis | Biaya |
| `aktivitas()` / `catatAktivitas` | lihat bagian 3.12 | semua |
| `npwpLembaga` | NPWP lembaga (angka) | Pengaturan, Belanja |
| `ulangContoh()` | hapus semua kunci `sedia-*` kecuali `peran` | demo saja |

Konstanta bersama (`sedia.js:118,135-136`): `HARI_SETUJU_BELANJA=3`, `HARI_KIRIM_APOTEK=2`, `CADANGAN_HARI=3`, `JARAK_BELANJA_HARI=32` (hari kalender, belum menghitung libur); `ANGGARAN_TAHUN=15.000.000`; `TERPAKAI_AWAL=9.603.900`; `HARI_INI` = 9 Nov 2026 (tanggal demo).

### 3.12 Catatan aktivitas (`sedia.js:225-232`)
Satu baris per perubahan, format sama dengan halaman Catatan aktivitas: `[kapan, siapa, jenis, apa, sebelum, sesudah, alasan, isiKlinis]`. `siapa` = peran aktif (di build: pengguna). `isiKlinis=true` → Keuangan hanya melihat bahwa ada perubahan tanpa isi (`konsep-solusi.md` §8). Jenis yang dikenal (`aktivitas.html:120-121`): katalog, mahasiswi, kunjungan, surat, alergi, belanja, talangan, opname, pengaturan, akses ("Masuk & keluar"), cek ("Perlu dicek"). Waktu di prototipe: tanggal tetap 2026-11-09, jam mulai 09.30 dan maju satu menit tiap catatan (`JAM_DEMO_MENIT`); di build waktu server.

### 3.13 Masuk (`/masuk`)
Sumber: `web/src/app/masuk/page.tsx`, `form.tsx`, `server/auth/sesi.ts`, `sandi.ts`, `server/galat.ts`, `server/http.ts`, `proxy.ts`. Prototipe tidak punya layar masuk (hanya "Ganti peran (demo)" dan layar "Anda sudah keluar", `index.html:196-197`). Keputusan pemilik: login = kata sandi + PIN tetap.

Tampilan (kode yang ada): satu kartu di tengah layar (tinggi layar penuh `100dvh`, padding 16px), lebar penuh maks 380px, judul h2 "Masuk ke SEDIA" (judul halaman peramban "Masuk ke SEDIA"), form satu kolom jarak 12px:
- "Nama pengguna": teks, `autocomplete="username"`, `autocapitalize="none"`, tanpa periksa ejaan, wajib, maks 64 karakter.
- "Kata sandi": sandi, `autocomplete="current-password"`, wajib, maks 256 karakter.
- Kotak galat (`role="alert"`) bila gagal.
- Tombol utama "Masuk" (nonaktif selama permintaan berjalan).
Gaya mengikuti bagian 3.10 (kotak "Anda sudah keluar" di prototipe: kartu radius 22px, padding 24px, jarak 10px, teks tengah, tombol tinggi 48px radius 14px).

Perilaku:
1. Kirim `POST /api/v1/auth/masuk` dengan `{username, sandi}`. Berhasil → pindah ke halaman awal (kode sekarang `/stok`, dengan catatan `[ASUMSI] Q31: Hari ini arrives in Rencana 3`; build: `/beranda`).
2. Bila sudah punya sesi aktif, `/masuk` langsung mengalihkan ke halaman awal.
3. Pesan galat tampil dari server. Bila badan galat tak terbaca: "Terjadi masalah di sistem. Coba lagi sebentar lagi." Bila jaringan putus: "Tidak bisa tersambung. Periksa sambungan lalu coba lagi."
4. Semua halaman selain `/masuk` mengalihkan ke `/masuk` bila tidak ada cookie sesi (`proxy.ts`). API yang tidak ada sesi menjawab 401 `BELUM_MASUK`: "Sesi Anda berakhir. Silakan masuk lagi."

Aturan server (`sesi.ts`):

| Aturan | Nilai |
|---|---|
| Nama pengguna | dipangkas, huruf kecil, maks 64 karakter; tak peka huruf besar; cocok dengan tepat satu pengguna aktif |
| Kata sandi | maks 256 karakter; kosong atau terlalu panjang = gagal umum |
| Gagal beruntun per akun | 5 kali → akun terkunci 5 menit (`BATAS_GAGAL_AKUN=5`, `KUNCI_MENIT=5`), penghitung gagal direset, pemilik yang berhak menyetujui pesanan menerima notifikasi `akun_terkunci` "Akun {nama} terkunci 5 menit karena terlalu banyak percobaan masuk." (tautan `/catatan`) |
| Nama tak dikenal | aturan kunci yang sama dihitung dari log percobaan, jadi kunci tidak membocorkan akun mana yang ada |
| Per alamat IP | 20 gagal dalam 15 menit → ditolak (`BATAS_GAGAL_IP=20`, `JENDELA_IP_MENIT=15`); IP tak diketahui memakai batas global 300 gagal / 15 menit (`BATAS_GAGAL_GLOBAL`) |
| Waktu respons | nama tak dikenal tetap menjalankan satu verifikasi argon2 (hash palsu) supaya waktu sama |
| Hash | argon2id, memori 19456, `timeCost` 2, paralel 1; hash dibuat ulang saat masuk bila parameter lama; maks 4 argon2 serentak |
| Kata sandi baru | minimal 10, maksimal 256 karakter, tidak boleh sama dengan nama pengguna (`cekSandi`) |
| Sesi | token acak 256 bit di cookie `httpOnly` (`sedia_sesi`, produksi `__Host-sedia_sesi`), cookie CSRF terpisah (`sedia_csrf`/`__Host-sedia_csrf`) yang dibaca JS; masa maks 12 jam (`MASA_JAM`); tidak aktif 15 menit (`IDLE_MENIT`) → sesi berakhir; "terakhir aktif" diperbarui paling cepat tiap 30 detik; satu sesi aktif per akun (sesi lama dicabut saat masuk) |
| Akun tanpa hak | masuk ditolak (`BELUM_PUNYA_AKSES`) |
| Log percobaan | tabel teknis; baris lebih dari 24 jam dihapus tiap jam |
| Catatan aktivitas | jenis "Masuk/keluar": "Masuk berhasil", "Masuk gagal: nama pengguna atau kata sandi salah", "Akun terkunci 5 menit setelah 5 kali gagal masuk", "Masuk ditolak: akun belum punya hak akses", "Keluar" (dengan IP dan perangkat) |

Pesan galat (`server/galat.ts`):

| Kode | HTTP | Teks |
|---|---|---|
| MASUK_GAGAL | 401 | Nama pengguna atau kata sandi salah. |
| MASUK_TERKUNCI | 423 | Terlalu banyak percobaan. Coba lagi dalam 5 menit. |
| TERLALU_SERING | 429 | Terlalu banyak percobaan dari perangkat ini. Coba lagi sebentar lagi. |
| BELUM_PUNYA_AKSES | 403 | Akun Anda belum punya hak akses. Hubungi admin klinik. |
| PERMINTAAN_DITOLAK | 403 | Permintaan ditolak. Muat ulang halaman lalu coba lagi. |
| GALAT_SERVER | 500 | Terjadi masalah di sistem. Coba lagi sebentar lagi. |
| DATA_TIDAK_SAH | 400 | Data yang dikirim tidak lengkap. |
| BELUM_MASUK | 401 | Sesi Anda berakhir. Silakan masuk lagi. |

Keluar: `POST /api/v1/auth/keluar` mencabut sesi dan menulis catatan "Keluar". Tombol "Keluar" ada di kartu akun (bagian 3.6). Seusai keluar, pindah ke `/masuk`. Prototipe menampilkan layar "Anda sudah keluar" dengan tombol "Masuk lagi sebagai:" per peran (demo saja).

PIN: keputusan pemilik "kata sandi + PIN tetap". Di kode: kolom `pengguna.pin_hash` (boleh kosong) sudah ada; belum ada endpoint, layar, atau pemakaian PIN. Prototipe tidak punya perilaku PIN sama sekali. Kapan PIN diminta, panjangnya, dan cara mengubahnya tidak ditulis di sumber yang boleh dipakai (bagian 13).

## 4. Tombol dan aksi

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| [item menu] | Menu samping, lembar menu | sesuai peran (bagian 3.1) | selalu | Pindah ke halaman itu; judul bilah atas berganti; hash `#id`; item jadi aktif; di HP lembar menu menutup. Halaman yang tak diizinkan peran jatuh ke Beranda (`:202`) |
| ↗ (Buka di tab baru) | Item Layar TV antrean, Kios ambil nomor | Perawat | selalu | Buka halaman itu di tab baru; tidak berpindah di kerangka |
| Ciutkan menu | Bilah atas | semua | laptop | Balik keadaan ciut; simpan `menu-ciut` |
| Panduan | Bilah atas | semua | selalu | Hanya demo: buka dialog "Panduan Eksplorasi" |
| Notifikasi | Bilah atas | semua | selalu | Buka/tutup kartu notifikasi |
| [notifikasi] | Kartu notifikasi | sesuai peran | selalu | Tutup kartu; pindah ke halaman tujuan |
| Akun | Bilah atas | semua | selalu | Buka/tutup kartu akun |
| [peran] (Ganti peran (demo)) | Kartu akun | semua | demo | Hanya demo: simpan peran, tutup laci, buang halaman yang tak diizinkan, buka halaman aktif atau Beranda |
| Ulang contoh | Kartu akun | semua | demo | Hanya demo: konfirmasi "Kembalikan semua data contoh ke awal?" lalu hapus data contoh dan muat ulang |
| Keluar | Kartu akun | semua | selalu | Build: cabut sesi, catat "Keluar", pindah ke `/masuk`. Prototipe: layar "Anda sudah keluar" |
| Menu | Menu bawah HP | semua | HP | Buka lembar menu |
| [jalan pintas] | Menu bawah HP | sesuai peran | HP | Pindah ke halaman itu |
| Tirai (di luar lembar) | Lembar menu | semua | HP | Tutup lembar |
| [nama tertanda] | Isi halaman | semua | nama dikenal | Buka laci profil (bagian 3.8) |
| ‹ Kembali | Kepala laci | semua | dua tingkat | Kembali ke tingkat pertama |
| Buka di Katalog / Buka di Mahasiswi | Kepala laci | semua; Mahasiswi tak tampil untuk Keuangan | laci terbuka | Tutup laci; buka halaman tujuan dengan perintah (3.8) |
| ✕ (Tutup) | Kepala laci | semua | laci terbuka | Tutup semua tingkat |
| Escape | Papan ketik | semua | laci terbuka | Tutup semua tingkat |
| Masuk | Halaman Masuk | umum | isian terisi dan tidak sibuk | Kirim masuk (bagian 3.13) |

Halaman lain memanggil perpindahan dengan perintah (`SEDIA.ke(halaman, perintah)`, `sedia.js:241`): `pengaturan {bagian}`, `katalog {tab, pilih}`, `mahasiswi {buka}`, `pemeriksaan {mulai | panggil}`, `belanja {buka}`, `biaya {tab}`. Perintah ke halaman yang belum terbuka dikirim lewat alamat (`?perintah=`); ke halaman yang sudah terbuka dijalankan langsung (`:206`). Di build: parameter kueri atau rute.
Jumlah aksi terdata: 19 baris (3 hanya demo: Panduan, Ganti peran, Ulang contoh).

## 5. Dialog, laci, lembar, modal

- Kartu notifikasi dan kartu akun: bagian 3.5 dan 3.6 (`role="dialog"`, ditutup bila klik di luar atau klik pemicu sama).
- Lembar menu HP: bagian 2.
- Laci profil: bagian 3.8.
- "Panduan Eksplorasi" (`index.html:125-130`): dialog bawaan peramban, lebar min(400px, 100vw-32px), radius 22px, padding 24px. Isi: judul "Panduan Eksplorasi"; "Ini purwarupa. Semua data adalah data contoh, belum tersambung ke sistem atau data UKK mana pun."; "Mau eksplor fitur lebih banyak? Buka buku panduan eksplorasi ini."; tautan utama "Buka Buku Panduan Eksplorasi" (Google Drive, tab baru); tombol "Tutup". Hanya demo.
- Layar "Anda sudah keluar" (`:196-197`): layar penuh `--bg`, kotak lebar min(380px, 100%): "Anda sudah keluar" (20px, tebal), "Masuk lagi sebagai:", satu tombol per peran bertuliskan nama lengkap (peran aktif berlatar biru). Hanya demo; build memakai halaman Masuk.
- Konfirmasi bawaan peramban "Kembalikan semua data contoh ke awal?" (hanya demo).
- Form Masuk: bagian 3.13. Validasi sisi klien hanya atribut `required` dan panjang maksimum.

## 6. Keadaan

- Notifikasi kosong: "Tidak ada." Lencana hilang bila 0.
- Per peran: menu, menu bawah, notifikasi, laci (tombol "Buka di Mahasiswi" tersembunyi untuk Keuangan), kartu akun berbeda (bagian 3.1-3.6). Keuangan tidak melihat isi kunjungan di laci mahasiswi (`konsep-solusi.md` §8).
- Offline: tanda "Offline · tersimpan di perangkat" menyala; data disimpan di perangkat dan dikirim saat online (teks `title`). Perilaku tiap halaman saat offline ada di PRD masing-masing.
- Halaman yang tidak diizinkan peran: jatuh ke Beranda; ganti peran membuang halaman itu (`:231-233`).
- Layar umum (Layar TV antrean, Kios ambil nomor): tanpa penandaan nama dan tanpa laci.
- Menu diciutkan: ingat per pengguna (prototipe per peramban).

## 7. Data

Label khusus UKK dalam kerangka: "UKK Asrama Putri STDI" (kepala menu), judul dokumen "SEDIA · UKK Asrama Putri STDI Imam Syafi'i", "Mahasiswi" (menu), "Layar TV antrean", "Kios ambil nomor", "Layar depan". Semuanya label per fasilitas (keputusan 13 Nov bagian 9 butir 9): ambil dari pengaturan fasilitas (nama fasilitas, sebutan pasien, nomor identitas), jangan ditulis tetap. Semua tabel berkunci `klinik_id`.

| Entitas | Kolom | Dibaca/ditulis |
|---|---|---|
| Peran (data) | `kunci`, `nama` ("Perawat", "Keuangan"), `nama_singkat` ("Ns. Laila", "Pak Wisnu" adalah nama orang di prototipe), `lengkap`, `jabatan` ("Perawat UKK", "Keuangan kampus"), `inisial`; daftar halaman yang boleh | dibaca kerangka |
| Pengguna | `nama`, `username`, kata sandi (hash), PIN (hash, boleh kosong), `peran`, `aktif`, `gagal_masuk`, `terkunci_sampai` | Masuk, Pengaturan |
| Sesi | `token_hash`, `csrf_hash`, `perangkat`, `ip`, `dibuat`, `terakhir_aktif`, `kedaluwarsa`, `dicabut` | Masuk, kerangka |
| Percobaan masuk | `ip`, `username`, `berhasil`, `waktu` | Masuk (log teknis, dibersihkan 24 jam) |
| Preferensi pengguna | `menu_ciut` (bool) | kerangka |
| Notifikasi | `penerima`, `judul`, `keterangan`, `warna`, `tujuan`, `dibaca` | kerangka; contoh nilai di 3.5 |
| Catatan aktivitas | `waktu`, `pengguna`, `jenis`, `apa`, `sebelum`, `sesudah`, `alasan`, `klinis` | semua halaman menulis |
| Indeks nama | `teks`, `jenis` (obat, penyakit, pemasok, orang), `id` | penanda nama otomatis |

## 8. Rumus dan aturan

| Aturan | Nilai | Sumber |
|---|---|---|
| Titik pindah ke HP | ≤ 899px | `index.html:85` |
| Lebar menu | 236px; ciut 72px | `index.html:17,24` |
| Tinggi bilah atas / menu bawah | 56px / 64px | `index.html:22,86` |
| Lebar laci | min(480px, 100%) | `index.html:75` |
| Tingkat laci | maks 2; yang ketiga menggantikan kedua | `index.html:211-213` |
| Lencana notifikasi | jumlah item daftar peran itu | `index.html:168` |
| Notifikasi antrean | tampil bila jumlah antrean menunggu > 0 | `index.html:182` |
| Penandaan nama | nama terpanjang menang; pemisah huruf/angka; kode ICD hanya bila mengisi satu elemen | `sedia.js:269-273` |
| Stok tersedia | jumlah batch yang `ED akhir bulan ≥ hari ini`; akhir bulan = hari terakhir bulan ED | `sedia.js:149,153` |
| Urutan ambil batch | ED terdekat dulu (urut teks `AAAA-BB`) | `sedia.js:158` |
| Uang terpakai | `9.603.900 + Σ nilai nota` | `sedia.js:173` |
| NPWP | 15 atau 16 angka; format di `pengaturan.md` bagian 8 | `sedia.js:112-116` |
| NIM | format dan kode prodi di `pengaturan.md` bagian 8 | `sedia.js:75-80` |
| HP | hanya angka, awalan 62 jadi 0, maks 13 angka, kelompok 4-4-sisa; sah bila `08` + 8 sampai 11 angka | `sedia.js:110-111` |
| Kunci sandi | 5 gagal → kunci 5 menit; IP 20 gagal / 15 menit; sesi 12 jam, diam 15 menit | `sesi.ts:20-25` |

## 9. Teks dan saran SEDIA ✦

- Notifikasi Keuangan "Perlu dicek ✦ SEDIA" / "Pola uang & stok yang tidak biasa" (`index.html:183`) menunjuk ke Catatan aktivitas. Jenis: aturan atas catatan (ambang 90 hari, kata "bukan tuduhan"; lihat PRD Catatan aktivitas). Titik notifikasi ini biru, bukan teal.
- Warna ✦ teal dipakai di seluruh aplikasi untuk hasil hitungan SEDIA (bagian 3.10); kerangka sendiri tidak membuat saran.

## 10. Hanya demo — jangan dibangun · Disimulasikan — harus dibangun asli

Hanya demo:
- "Ganti peran (demo)" dan daftar peran di kartu akun, fungsi `gantiPeran` (`:187-188,230-233`).
- "Ulang contoh" dan `ulangSemua`/`ulangContoh` (`:189,192-193`, `sedia.js:146`).
- Dialog "Panduan Eksplorasi" dan tombol "Panduan" (`:99-107,115,125-130`).
- Layar "Anda sudah keluar" dengan "Masuk lagi sebagai:" (`:196-197`).
- Tanggal demo tetap `HARI_INI` = 9 Nov 2026 dan jam demo catatan aktivitas (`sedia.js:135,230`).
- Data contoh: semua isi `KODE`, `STOK`, `MHS` (1.248 mahasiswi buatan), `PEGAWAI`, `PEMASOK`, `ANTREAN_AWAL`, `TERPAKAI_AWAL`, `PELAYANAN_CONTOH` (acak tetap), `RUSAK_NOV`, dan notifikasi bernilai tetap (3.5).
- `?v=` pembeda cache dan `document.write` pemuat skrip (`:131,216`).
- Pemuat satu `iframe` per halaman yang dijaga hidup saat pindah menu (`:70-72,203-209`).
- `tur.html` dan `index-lama.html` tidak masuk menu.

Disimulasikan (harus dibangun asli):
- Penyimpanan bersama di `localStorage` (`sedia.js:142-146`) → basis data server; penyebaran lintas tab lewat peristiwa `storage` → pembaruan langsung (mis. SSE) untuk antrean dan notifikasi.
- Komentar `ponytail:` dan batasnya:
  - `index.html:131` dan `pengaturan.html:114`: "selalu ambil sedia.js terbaru (server statis tanpa header no-cache)": artefak prototipe, tidak dibangun.
  - `index.html:176`: "tanda koneksi dari navigator.onLine; aplikasi asli juga perlu cek server & antrean sinkron". Build: tanda Online hanya bila server UKK terjangkau; Offline bila tidak; tampilkan jumlah antrean sinkron menunggu.
  - `sedia.js:186`: "satu harga beli per obat (nota terakhir); versi jadi memakai harga batch FEFO yang diambil". Build: biaya obat per kunjungan memakai harga beli batch yang benar-benar diambil.
  - `sedia.js:265-266`: "penanda otomatis = nama dikenal di teks halaman (juga di tengah kalimat), di luar tombol/tautan/kertas cetak. Nama di dalam tombol … tidak ditandai". Build: pola satu ekspresi reguler untuk ±1.300 nama tidak boleh dipakai; gunakan komponen tautan nama eksplisit di tempat data dirender (jenis dan id dari data), dan perlakuan di tengah kalimat bila ada.
- Notifikasi bernilai tetap (3.5) harus dihitung: antrean menunggu (dari antrean), obat hampir habis dan "Cukup ±N hari" (dari Stok; aturan Hampir habis sesuai keputusan 13 Nov butir 6: stok tersedia ≤ titik pesan), jadwal opname, usulan menunggu persetujuan, talangan belum diganti dan nilainya dan pemasoknya (dari Belanja), LPJ bulan lalu belum diserahkan (dari Anggaran), pola tidak biasa (dari Catatan aktivitas).
- Penandaan nama dan laci memakai satu sumber data untuk obat, penyakit, pemasok, orang.
- `siapa` pada catatan aktivitas diambil dari peran aktif (kunci peran); di build dari pengguna yang masuk.
- Masuk, sesi, PIN: bagian 3.13.

## 11. Kasus tepi yang ditangani

- Peran tidak berhak atas halaman yang diminta (hash atau tautan): jatuh ke Beranda (`:202`).
- Ganti peran: halaman yang tak diizinkan dibuang; halaman aktif tetap bila boleh, kalau tidak Beranda (`:230-233`).
- Judul grup hilang bila item penempelnya tidak terlihat (kasus "Stok" Keuangan, bagian 3.1).
- Laci dari laci: tingkat ketiga menggantikan kedua (`:213`).
- Laci tidak membuka profil yang sedang terbuka lagi (`tandai` melewati nama sendiri, `sedia.js:273,277`).
- Tombol "Buka di Mahasiswi" tersembunyi untuk Keuangan (`:227`).
- Notifikasi antrean disembunyikan bila antrean kosong (`:182`).
- Antrean tersimpan dengan NIM tak dikenal dibuang, bukan membuat halaman kosong (`sedia.js:166-167`).
- Kartu notifikasi/akun tetap terbuka saat menu digambar ulang (`:169`).
- Tombol "Ciutkan menu" tersembunyi di HP; pilihan ciut tidak berlaku di HP.
- Antrean/TV/Kios berjalan di tab sendiri tanpa kerangka dan tanpa laci (`sedia.js:249-250`, `data-tautan="mati"`).
- Perpindahan halaman memaksa halaman menggambar ulang grafik (`resize`, `:208-209`).
- Stok yang diambil melebihi stok tersedia: hanya yang tersedia terambil, mutasi mencatat jumlah nyata (`sedia.js:157-159`).
- Cookie `__Host-` hanya dipakai di produksi HTTPS; lokal memakai nama biasa (`sesi.ts:15-18`).
- Masuk: nama tak dikenal tidak dapat dibedakan dari sandi salah (pesan sama, waktu sama, kunci sama).

## 12. Kriteria terima

- [ ] Menu Perawat berisi 13 item dan Keuangan 10 item dengan label, urutan, dan judul grup persis bagian 3.1; "Stok" Keuangan tanpa judul grup.
- [ ] Di ≤ 899px menu samping hilang; menu bawah 5 tombol per peran persis bagian 3.2; "Menu" membuka lembar daftar lengkap.
- [ ] Menu aktif bergradasi biru; menu samping bisa diciutkan ke 72px dan pilihan diingat.
- [ ] Bilah atas: judul halaman, tanda Online/Offline persis, lonceng dengan lencana, akun (avatar, nama singkat, jabatan).
- [ ] Tanda koneksi berubah ke "Offline · tersimpan di perangkat" saat server tak terjangkau.
- [ ] Notifikasi per peran memakai teks persis bagian 3.5, urutan benar, mengetuk membuka halaman tujuan, "Tidak ada." bila kosong; angka lencana sama dengan jumlah.
- [ ] Kartu akun menampilkan nama lengkap dan jabatan, dan "Keluar" mencabut sesi, mencatat, dan pindah ke `/masuk`.
- [ ] Mengetuk nama obat, penyakit, pemasok, atau mahasiswi membuka laci kanan (lembar bawah di HP); halaman di belakang tidak berpindah.
- [ ] Laci bertumpuk satu tingkat; "‹ Kembali", "Buka di Katalog"/"Buka di Mahasiswi", "✕", Escape bekerja; Keuangan tidak melihat "Buka di Mahasiswi".
- [ ] Nama di dalam tombol, tautan, isian, dan kertas cetak tidak ditandai; Layar TV dan Kios tidak menandai nama.
- [ ] Garis bawah putus-putus tipis, bukan warna tautan.
- [ ] Warna dan huruf sesuai token bagian 3.10; Manrope dimuat dari server sendiri.
- [ ] `/masuk`: judul "Masuk ke SEDIA", dua isian, tombol "Masuk", pesan galat persis; 5 gagal mengunci akun 5 menit; IP 20 gagal / 15 menit ditolak; sesi 12 jam / diam 15 menit; satu sesi per akun.
- [ ] PIN: perilaku sesuai keputusan di bagian 13 setelah dijawab.
- [ ] Setiap perubahan data dari halaman mana pun menulis Catatan aktivitas dengan format delapan kolom; baris klinis hanya terlihat isinya oleh Perawat.
- [ ] "Ganti peran (demo)", "Ulang contoh", "Panduan Eksplorasi", dan layar "Anda sudah keluar" tidak ada di build.

## 13. Belum jelas

1. PIN: kapan diminta (tiap masuk, atau untuk tindakan tertentu), panjang, cara membuat dan mengubah, kunci setelah salah berapa kali. Prototipe tidak punya apa pun tentang PIN; kode hanya punya kolom `pin_hash`. Spek lama v1.2 menyebut PIN 6 angka untuk tindakan sensitif, tetapi spek itu dinyatakan tidak dipakai (keputusan 13 Nov butir 1).
2. Halaman awal setelah masuk: kode sekarang `/stok`; prototipe Beranda adalah halaman pertama (`index.html:235`). Usulan: `/beranda`.
3. Isi kartu akun nyata (Ubah kata sandi, Ubah PIN, Profil saya): prototipe hanya "Ganti peran (demo)", "Ulang contoh", "Keluar". Spek lama menyebut Profil saya, Ubah PIN, Bantuan, Keluar; belum diputuskan.
4. Sumber nilai notifikasi (3.5): angka "±6 hari", "Jadwal 30 Nov", "Rp 40.500 · Apotek Al-Falah", dan aturan kapan tiap notifikasi muncul/hilang tidak ada di prototipe (nilai tetap).
5. Peran Keuangan melihat notifikasi "Perlu dicek ✦ SEDIA" berwarna titik biru; apakah seharusnya teal (warna SEDIA) tidak jelas.
6. Judul grup "Pelayanan" tidak muncul untuk Keuangan (Stok tanpa judul). Tampaknya efek samping data, bukan desain; build menyalin perilaku ini, perlu konfirmasi.
7. Kata "Panduan" dan "Pengaturan > Cadangan > Uji pulihkan" dari analisis-ux tidak ada di prototipe.
8. Pemeliharaan keadaan antarhalaman: prototipe menjaga setiap halaman hidup saat pindah menu (isian tak hilang). Apakah build harus mempertahankan isian setengah jadi saat pindah menu belum diputuskan.
9. Pembaruan lintas pengguna: notifikasi, antrean, Layar TV diperbarui lewat `localStorage` di satu peramban; mekanisme nyata antar perangkat (SSE atau polling) dan latensi tidak ditentukan.
10. Nama singkat dan nama lengkap pengguna tampil di tiga bentuk (Ns. Laila / Ns. Laila Rahmawati / Ns. Laila Rahmawati, S.Kep.). Aturan bentuk mana di mana disalin dari prototipe; belum ada tabel resmi.
11. Cakupan "nama bisa diketuk": halaman yang tidak memakai `#app` atau `#lapis` tidak diperiksa; aturan untuk tabel dengan nama di dalam baris yang dapat diklik (baris antrean, kartu katalog, baris stok) dibiarkan tidak ditandai.
12. Font: prototipe memuat Manrope dari Google Fonts; kode memakai CSP `font-src 'self'`. Build harus meng-host font sendiri; berkas font belum ada di repo.
13. Nama ikon Heroicons per menu pada 3.1 adalah dugaan dari bentuk jalur SVG (`index.html:136-149`); jalur itu sendiri yang pasti.
