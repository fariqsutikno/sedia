# Stok & opname

- Berkas sumber: `mockup/halaman/stok.html` (judul tab peramban "Stok & opname · SEDIA"; `<h1>` "Stok & opname"). Data dan rumus bersama: `mockup/aset/sedia.js`. Kerangka: `mockup/index.html`.
- Peran yang boleh: `laila` (Perawat, Ns. Laila) dan `sari` (Keuangan, Pak Wisnu) (`index.html:139`). Keuangan tidak punya tab Opname (`stok.html:234`).
- Grup menu: tidak punya grup sendiri. Di menu samping Perawat, Stok jatuh di bawah judul grup "Pelayanan" (judul dicetak di Pemeriksaan, `index.html:150`). Di menu Keuangan tidak ada judul grup di atasnya. Label menu: "Stok". Judul bilah atas: "Stok".
- Rute Next.js usulan: `/stok` dengan `?tab=stok|opname|riwayat` (bawaan `stok`).
- Keputusan pemilik yang berlaku (`audit-prototipe-vs-kode.md` bagian 9): butir 6 (rumus "Hampir habis"), butir 1 (tanpa Kartu stok), butir 9 (label per fasilitas, tanpa `if peran === 'laila'`).

## 1. Tujuan dan JTBD

Halaman menjawab "obat mana yang perlu ditindak, batch mana diambil dulu, dan apakah isi lemari sama dengan catatan".

| JTBD | Isi | Di halaman ini |
|---|---|---|
| P2 (Perawat) | Saat mengambil obat dari lemari, langsung tahu batch mana dipakai dulu, supaya tidak ada obat kedaluwarsa | Daftar batch urut ED, tag "Ambil dulu", status "Pakai dulu", "Pindah ke karantina" |
| P4 (Perawat) | Tahu obat apa perlu dibeli, dengan alasan | Status "Hampir habis", kartu SEDIA ✦ "Masuk usulan belanja berikutnya" |
| K2 (Keuangan) | Tahu berapa nilai yang terbuang dan terpakai | Nilai selisih opname dalam rupiah di Riwayat opname |
| K8 (Keuangan) | Telusur siapa mengubah apa dan kapan | Setiap ajukan, setujui, dan koreksi masuk Catatan aktivitas (jenis `opname`) |
| Opname bulanan (Alur 5 langkah 4, `analisis-ux.md:355`) | Hitung stok per lemari, selisih dijelaskan, disetujui Keuangan | Tab Opname dan Riwayat opname |

Prinsip yang berlaku (`konsep-solusi.md` §9 baris "Stok"): urut menurut "perlu ditindak"; tiap baris punya satu status dalam kata dan satu kalimat; tidak ada istilah "berputar/tahun" (diganti "Cukup ±N hari", `konsep-solusi.md` §11).

## 2. Tata letak — laptop dan HP

Halaman ada di dalam satu kolom `.wrap` (padding 16px 20px 40px), berlatar `#EDF4FF`. Font Manrope 14/22. Urutan atas ke bawah: kepala biru (hero), bilah tab (segmen), isi tab (`stok.html:230-236`).

**Laptop (> 760px)**
- Hero: judul, satu baris keterangan, lalu satu baris berisi kotak cari (lebar fleksibel, min 360px) dan dua tombol putih: "Mulai opname", "Lapor rusak / ED" (`stok.html:231-233`).
- Bilah tab: segmen lebar maksimal 560px, tiga tombol.
- Tab Stok dan Riwayat opname: dua kolom `minmax(0,1fr) | 420px`, jarak 16px (`.vA .grid.dua`, `stok.html:35`). Kiri daftar dalam kartu. Kanan kartu detail yang menempel (`sticky`, top 12px). Detail kosong: kartu berisi "Pilih obat untuk melihat batch dan kedaluwarsa." (tab Stok). Di Riwayat opname detail selalu terisi (bawaan catatan pertama).
- Tab Opname: satu kartu penuh. Di dalamnya dua kolom: daftar batch 300px di kiri, lembar hitung di kanan (`.satuGrid`, `stok.html:106`). Bilah aksi (`.aksi`) menempel di dasar kartu (`position: sticky; bottom: 0`).

**HP (≤ 760px, `stok.html:125-137`)**
- `.wrap` padding 10px 12px 150px (ruang untuk bilah bawah).
- Kolom kanan (detail) disembunyikan. Detail muncul sebagai laci: tirai gelap penuh layar (klik menutup) dan panel di kanan selebar `min(480px,100%)` (di HP penuh), tinggi layar, boleh digulir, padding 18px, z-index 50. Panel punya tombol "Tutup" di kepala. Laci dipakai untuk detail obat (tab Stok) dan detail opname (tab Riwayat opname) (`stok.html:221,240`).
- Kotak cari mengisi satu baris penuh; dua tombol hero berbagi lebar sama (`.hbtn{flex:1}`).
- Chip filter tinggi minimal 44px. Tombol kecil (`.btn.sm`, alasan, segmen) minimal 44px.
- Baris obat: dua kolom (nama | angka stok); status dan kalimat pindah ke baris sendiri selebar penuh; panah "›" disembunyikan.
- Tab Opname: daftar batch di atas lembar hitung (satu kolom), tinggi daftar maksimal 240px (laptop 520px). Bilah aksi menjadi `position: fixed` di dasar layar, tombol utama melebar.
- Kotak tiga angka di detail: angka 16px (laptop 18px).
- Laci dipilih oleh lebar jendela (`matchMedia(max-width:760px)`). Bila lebar melintasi 760px, isi digambar ulang (`stok.html:368`).

**Kerangka di HP (≤ 899px, `index.html:85`)**: menu samping hilang, ada navigasi bawah 5 tombol. Perawat: Beranda, Pemeriksaan, Stok, Belanja + Menu (`UTAMA_HP`, `index.html:151`). Keuangan: Beranda, Belanja, Anggaran, Laporan + Menu; Stok dicapai dari lembar Menu.

## 3. Isi per bagian

### 3.1 Kepala (hero) — selalu tampil di semua tab (`stok.html:231-233`)
1. Judul: "Stok & opname".
2. Keterangan: `${jumlah_obat} obat · ${jumlah_batch} batch · opname terakhir ${tgl_opname_terbaru}`. Contoh awal: "16 obat · 20 batch · opname terakhir 31 Okt 2026". `jumlah_batch` = semua batch bukan karantina (termasuk yang sudah lewat ED, karena masih di lemari). `tgl_opname_terbaru` = tanggal catatan riwayat teratas.
3. Kotak cari: placeholder "Cari obat atau no. batch…  ( / )" (dua spasi sebelum tanda kurung). Cocok bila nama obat memuat teks (tanpa huruf besar/kecil) atau no. batch salah satu batch memuat teks (`stok.html:224`). Ikon kaca pembesar di kiri. Mengetik langsung menyaring daftar (tanpa tombol).
4. Tombol "Mulai opname" dan "Lapor rusak / ED".

### 3.2 Bilah tab (`stok.html:234`)
Tab (urutan tetap): `Stok` dengan lencana jumlah obat "perlu ditindak"; `Opname November` (berubah jadi `Opname ✓` setelah opname bulan ini diajukan) tanpa lencana; `Riwayat opname` dengan lencana jumlah catatan "Menunggu persetujuan". Lencana tidak tampil bila 0. Tab Opname hanya untuk Perawat. Berganti tab menutup laci.

### 3.3 Tab Stok (`stok.html:243-256`)
Kartu daftar:
1. Baris chip: label "Tampilkan" lalu lima chip bulat, tiap chip berisi teks dan angka dalam bulatan kecil. Chip aktif berlatar biru, teks putih, `aria-pressed`.
   - "Perlu ditindak" (angka: obat berstatus bukan Cukup). Bawaan aktif.
   - "Hampir habis"
   - "Pakai dulu (ED dekat)"
   - "Lewat ED"
   - "Semua obat" (angka: seluruh obat)
   Bila kotak cari terisi, tidak ada chip aktif dan daftar menampilkan semua hasil cari tanpa melihat chip. Menekan chip mengosongkan kotak cari.
2. Bila ada teks cari: baris kecil `${n} hasil untuk “${q}”`.
3. Baris obat (satu tombol per obat, urut lihat §8). Tiga bagian:
   - Kiri: nama obat tebal; di bawahnya abu kecil `${nama_golongan} · Lemari ${A|B}`. Golongan: "Obat bebas", "Bebas terbatas", "Obat keras".
   - Tengah: angka stok tebal 15px (format Indonesia, titik ribuan) + satuan abu kecil. Stok = jumlah batch aktif saja.
   - Kanan: tag status + kalimat kecil (lihat tabel). Panah "›" di ujung (laptop).
   Baris terpilih berlatar biru muda.
4. Kosong: "Tidak ada obat yang cocok." (juga untuk chip yang daftarnya 0).

Status dan kalimat (`stok.html:185-196`):

| Kunci | Tag | Warna tag | Kalimat |
|---|---|---|---|
| `habis` | Hampir habis | `t-merah` | `Habis ±${hari_cukup} hari lagi` |
| `ed` | Pakai dulu | `t-kuning` | `${jumlah} ${satuan} kedaluwarsa ${Mmm yyyy}` (batch aktif ED terdekat yang ED ≤ 90 hari) |
| `lewat` | Lewat ED | `t-merah` | `${jumlah} ${satuan} masih di lemari` (batch lewat ED pertama yang belum karantina) |
| `cukup` | Cukup | `t-ok` | `Cukup ±${hari_cukup} hari` |

Chip "Pakai dulu (ED dekat)" memakai kata "Pakai dulu"; tag di baris memakai "Pakai dulu".

Contoh hasil awal (HARI_INI 9 Nov 2026, dihitung dari data `STOK`): Hampir habis = Setirizin (3 tab), Amoksisilin (10 kapsul); Pakai dulu = Parasetamol, Antasida doen, Vitamin C, Asam mefenamat; Lewat ED = Oralit (15 sachet batch ORA2410); Cukup = 9 lainnya. Lencana tab Stok = 7. (Pada rumus 14 hari. Rumus berlaku memberi hasil yang bisa beda, lihat §8.)

Kolom kanan (laptop) atau laci (HP): detail obat (§3.4).

### 3.4 Detail obat (`stok.html:258-270`)
Dari atas:
1. Kepala: nama obat (`h2`), di bawahnya tag golongan + abu kecil "Lemari A · tablet" atau "Lemari B · sirup & krim". Di laci: tombol "Tutup" di kanan.
2. Tiga kotak angka: "Sisa" `${stok}` `${satuan}`; "Cukup" `±${hari_cukup}` "hari"; "Terpakai" `${pakai_harian}` `${satuan}/hari`.
3. Hanya bila status = `habis`: kartu hijau SEDIA: label "SEDIA ✦", isi "Masuk usulan belanja berikutnya. Jangan tunggu belanja rutin."
4. Judul "Batch" + abu kecil "· yang kedaluwarsa duluan diambil dulu".
5. Daftar kartu batch, urut ED naik (termasuk yang lewat dan karantina). Tiap kartu:
   - Baris 1: nomor batch tebal; kanan salah satu tag: "Karantina" (`t-abu`) bila karantina; "Lewat ED" (`t-merah`) bila ED lewat; "Ambil dulu" (`t-biru`) untuk batch aktif pertama (ED terdekat); selain itu kosong.
   - Baris 2: `${jumlah} ${satuan}` kiri; kanan `ED ${Mmm yyyy} · ${sisa_waktu}`. Warna: merah tebal bila lewat; kuning (`--kuning`) bila ED ≤ 90 hari dan belum lewat; abu bila lain. Teks `sisa_waktu` lihat §8.
   - Baris 3: batang tipis lebar `jumlah ÷ jumlah_terbesar_batch_obat_itu × 100%`; merah bila lewat ED.
   - Kartu berbingkai biru tebal 2px bila "Ambil dulu". Berlatar merah muda, bingkai merah muda bila lewat ED dan belum karantina.
   - Bila lewat ED dan belum karantina: tombol "Pindah ke karantina" + abu kecil "tidak boleh diberikan".
6. Dua tombol: "Koreksi jumlah", "Lapor rusak / ED".
7. Judul "Keluar-masuk 7 hari" lalu baris mini: tanggal (abu, lebar 44px), keterangan, jumlah berwarna (hijau `+N satuan` bila masuk; merah `−N satuan` bila keluar), `sisa N` abu rata kanan (lebar 84px). Terbaru di atas. Sumber lihat §7 (mutasi). Tidak ada keadaan kosong tertulis.

### 3.5 Tab Opname (`stok.html:279-325`), hanya Perawat
**Keadaan A: opname sudah diajukan bulan ini dan bukan opname tambahan** (kartu lebar maks 640px):
- Tag hijau "Selesai" + judul "Opname November sudah dikerjakan".
- `Dihitung ${tgl} ${jam} · ${ringkasan}.` Ringkasan: "semua cocok" bila 0 selisih; selain itu `${n} selisih menunggu persetujuan Pak Wisnu` atau `${n} selisih sudah disetujui`.
- Kotak biru muda: tebal "Opname berikutnya: Kamis, 31 Des 2026" + kecil abu "SEDIA mengingatkan 3 hari sebelumnya di Beranda."
- Tombol "Lihat hasil" (utama), "Opname tambahan".
- Kecil abu: "Opname tambahan dipakai kalau curiga ada selisih sebelum jadwal, misalnya setelah lemari bocor."

**Keadaan B: formulir hitung** (satu kartu):
1. Kepala: judul "Opname November"; di bawahnya abu kecil `Jadwal Senin, 30 Nov 2026 · boleh dikerjakan lebih awal. Selisih disetujui Pak Wisnu.` Untuk opname tambahan: `Opname tambahan · di luar jadwal. Selisih disetujui Pak Wisnu.`
2. Segmen lingkup (min lebar 300px): "Semua", "Lemari A", "Lemari B". Mengganti lingkup mengembalikan penunjuk ke batch pertama; hasil hitung yang sudah ada tetap.
3. Kemajuan: kiri `**${n}** dari ${total} batch dihitung`; kanan `**${k} selisih**` (kuning tebal) atau "belum ada selisih"; di bawahnya batang kemajuan biru gradasi `n ÷ total`.
4. Daftar batch (kolom kiri, 300px): kotak cari "Cari obat atau batch…" (aria "Cari batch") + daftar tombol. Tiap tombol: nama obat tebal 13px, di bawahnya `${no_batch}` dan bila sudah dihitung ` · ${jumlah_dihitung}`; titik 10px di kanan: kuning bila beda, hijau bila sudah dihitung cocok, abu biru bila belum. Tombol aktif berbingkai biru. Kosong: "Tidak ada." Daftar urut lemari lalu nama obat (lihat §8). Mencari memperbarui daftar tanpa menggambar ulang lembar.
5. Lembar hitung (kolom kanan, rata tengah):
   - Abu kecil `Batch ${i} dari ${total} · Lemari ${A|B}`.
   - Nama obat 20px; di bawahnya abu `${no} · ED ${Mmm yyyy}`.
   - Abu "Menurut catatan"; angka besar 40px `${jumlah_catatan} ${satuan}`.
   - Abu kecil "Yang ada di lemari"; pencacah: tombol "−" (aria "Kurangi"), kolom angka (aria "Jumlah di lemari", bawaan = jumlah catatan sebelum dihitung), tombol "+" (aria "Tambah").
   - Bila sudah dihitung: tag selisih: "Cocok" (`t-ok`), `Kurang ${n}` (`t-merah`), `Lebih ${n}` (`t-biru`).
   - Bila beda: blok rata kiri: tebal "Kenapa beda?" + lima tombol alasan + kotak teks "Catatan singkat (boleh kosong)".
   - Tombol: "‹ Sebelumnya" (nonaktif di batch pertama); "✓ Cocok, lanjut" (hanya tampil bila batch belum dihitung); "Berikutnya ›" (nonaktif di batch terakhir; jadi tombol utama biru bila sudah dihitung).
   - Baris titik 8px, satu per batch: hitam = sedang dibuka, kuning = beda, hijau = sudah dihitung, abu biru = belum.
6. Bilah aksi (dasar kartu): kiri abu kecil, salah satu dari: `${m} batch belum dihitung` (bila ada yang belum), `${k} selisih belum ada alasan` (bila semua sudah dihitung tetapi ada selisih tanpa alasan), "Siap diajukan". Kanan: tombol kecil "Alat uji: sisanya cocok" (demo, §10) dan tombol utama: `Ajukan ${k} selisih ke keuangan` bila ada selisih; "Simpan hasil opname" bila tidak. Tombol utama nonaktif selama masih ada batch belum dihitung atau selisih tanpa alasan.

Hasil hitung disimpan per nomor batch selama formulir terbuka. Tidak ada simpan draf otomatis di prototipe (lihat §13).

### 3.6 Tab Riwayat opname (`stok.html:333-339`)
Kartu daftar berjudul "Riwayat opname". Tiap catatan satu kartu-tombol:
- Baris 1: judul tebal (mis. "Opname Oktober"); kanan tag "Menunggu persetujuan" (`t-kuning`) atau "Disetujui" (`t-ok`).
- Baris 2 abu kecil: `${tgl} · ${lingkup} · ${jumlah_batch} batch`.
- Baris 3 kecil: `${n} selisih · ${nilai}` atau "Semua cocok". `nilai` = selisih bersih bertanda (lihat §8), mis. "−Rp 200" (minus Unicode "−").
Kartu terpilih berbingkai biru. Catatan baru ada di paling atas.

### 3.7 Detail opname (`stok.html:341-351`)
1. Kepala: judul; abu kecil `${tgl} · ${jam} · ${lingkup}`. Di laci: "Tutup".
2. Ringkasan 15px: bila ada selisih: `Dari ${batch} batch, **${cocok} cocok** dan **${n} beda**. ` lalu `Nilai obat berkurang ${Rp}.` (bila nilai bersih < 0) atau `Nilai obat bertambah ${Rp}.` (bila > 0) atau tidak ada kalimat (bila 0). Bila tanpa selisih: `Semua ${batch} batch cocok dengan catatan.`
3. Alur tiga langkah (garis dengan lingkaran 30px):
   - ① hijau ✓ "Dihitung", di bawah `${dua_kata_pertama_nama_pengaju}` (mis. "Ns. Laila") dan `${tgl_tanpa_tahun} ${jam}` (mis. "31 Okt 15.05").
   - ② bila menunggu: lingkaran kuning "2", "Menunggu", "Pak Wisnu". Bila disetujui: hijau ✓, "Disetujui", lalu nama dan waktu persetujuan di dua baris (mis. "Pak Wisnu" / "1 Nov 09.10"; untuk tanpa selisih: "Tanpa selisih").
   - ③ bila menunggu: abu "3", "Stok diperbarui", "setelah disetujui". Bila disetujui: hijau ✓, "Stok diperbarui", "selesai".
4. Bila ada selisih: judul "Yang beda"; satu kartu per selisih. Kartu merah muda bila kurang, biru muda bila lebih:
   - Baris 1: nama obat tebal; kanan `Kurang ${n} ${satuan}` (merah tebal) atau `Lebih ${n} ${satuan}` (biru tua tebal).
   - Baris 2 kecil: `Catatan ${c} · di lemari ${f} · batch ${no} · ${Rp(|f−c| × harga)}`.
   - Baris 3: tag abu alasan + bila ada catatan teks kecil `“${catatan}”`.
5. Bila `cocok > 0`: rincian lipat "Lihat ${cocok} batch yang cocok" berisi baris `${nama obat} ${no_batch}` + tag hijau "Cocok".
6. Bila menunggu: Keuangan melihat tombol "Setujui selisih"; Perawat melihat teks kecil abu "Menunggu Pak Wisnu menyetujui. Perawat tidak bisa menyetujui hitungannya sendiri."

### 3.8 Modal "Lapor rusak / ED" dan "Koreksi jumlah"
Lihat §5.

## 4. Tombol dan aksi

Semua teks persis. "Peran" mengikuti hak di `pengaturan.html:121`: menghitung stok dan opname = Perawat; menyetujui selisih = Keuangan. Prototipe sendiri tidak menyembunyikan tombol dari Keuangan kecuali tab Opname dan tombol Setujui (lihat §6 dan §13).

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| (kotak cari) "Cari obat atau no. batch…  ( / )" | Hero | Semua | selalu | Menyaring daftar Stok saat mengetik. Tombol `/` memberi fokus ke kotak (tidak saat fokus di input/textarea/select). Di tab Opname hanya berlaku bila daftar batch bentuk baris (tidak dipakai; lihat §10) |
| Mulai opname | Hero | Perawat | selalu | Pindah ke tab Opname. Tidak menulis data |
| Lapor rusak / ED | Hero | Perawat | selalu | Buka modal "Lapor rusak / ED" dengan obat = obat yang sedang dipilih (bawaan Parasetamol bila belum ada) dan alasan "Rusak / basah" terpilih |
| Stok | Tab | Semua | selalu | Tab Stok, tutup laci |
| Opname November / Opname ✓ | Tab | Perawat | selalu | Tab Opname, tutup laci |
| Riwayat opname | Tab | Semua | selalu | Tab Riwayat opname, tutup laci |
| Perlu ditindak / Hampir habis / Pakai dulu (ED dekat) / Lewat ED / Semua obat | Chip, tab Stok | Semua | selalu | Mengganti filter, mengosongkan kotak cari |
| (baris obat) | Tab Stok | Semua | selalu | Memilih obat; buka detail di kolom kanan (laptop) atau laci (HP) |
| Tutup | Laci (HP) | Semua | laci terbuka | Menutup laci. `Esc` dan klik tirai sama |
| Pindah ke karantina | Detail obat, kartu batch | Perawat | batch lewat ED dan belum karantina | Batch diberi tanda karantina. Keluar dari stok, daftar opname, dan pilihan batch di modal. Toast: `${no} dipindah ke karantina. Pemusnahan dicatat dengan berita acara.` Prototipe tidak menulis catatan aktivitas atau mutasi (lihat §10) |
| Koreksi jumlah | Detail obat | Perawat | selalu | Buka modal "Koreksi jumlah" untuk obat itu, tanpa alasan terpilih |
| Lapor rusak / ED | Detail obat | Perawat | selalu | Buka modal "Lapor rusak / ED" untuk obat itu, alasan "Rusak / basah" terpilih |
| Semua / Lemari A / Lemari B | Segmen, tab Opname | Perawat | selalu | Mengganti lingkup; penunjuk kembali ke batch pertama |
| Cari obat atau batch… | Daftar batch, tab Opname | Perawat | selalu | Menyaring daftar batch di kiri (nama obat atau no. batch memuat teks) |
| (butir daftar batch) | Tab Opname | Perawat | selalu | Membuka batch itu di lembar hitung |
| − (Kurangi) | Lembar hitung | Perawat | selalu | Jumlah di lemari = maks(0, nilai − 1), batch ditandai sudah dihitung |
| + (Tambah) | Lembar hitung | Perawat | selalu | Jumlah di lemari = nilai + 1, batch ditandai sudah dihitung |
| (kolom angka "Jumlah di lemari") | Lembar hitung | Perawat | selalu | Saat berubah: kosong atau bukan angka → hasil hitung batch dihapus (kembali belum dihitung). Selain itu = maks(0, bilangan bulat). Pecahan dibuang (`parseInt`) |
| Kurang/Lebih → tombol alasan: Rusak / basah · Kedaluwarsa · Keluar belum dicatat · Salah hitung lalu · Lainnya | Lembar hitung, saat beda | Perawat | batch beda | Memilih alasan (satu). Tombol terpilih biru |
| Catatan singkat (boleh kosong) | Lembar hitung, saat beda | Perawat | batch beda | Teks bebas, disimpan saat berpindah fokus |
| ‹ Sebelumnya | Lembar hitung | Perawat | bukan batch pertama | Batch sebelumnya |
| ✓ Cocok, lanjut | Lembar hitung | Perawat | batch belum dihitung | Jumlah di lemari = jumlah catatan; pindah ke batch berikutnya (tetap di batch terakhir bila sudah di ujung) |
| Berikutnya › | Lembar hitung | Perawat | bukan batch terakhir | Batch berikutnya (tidak menandai dihitung) |
| Alat uji: sisanya cocok | Bilah aksi | Perawat | selalu | Hanya demo, lihat §10 |
| Ajukan ${k} selisih ke keuangan | Bilah aksi | Perawat | semua batch lingkup sudah dihitung dan setiap selisih punya alasan; ada ≥ 1 selisih | Lihat "Alur ajukan" di bawah tabel |
| Simpan hasil opname | Bilah aksi | Perawat | semua batch sudah dihitung; tidak ada selisih | Lihat "Alur ajukan" |
| Lihat hasil | Keadaan A, tab Opname | Perawat | selalu | Ke tab Riwayat opname, memilih catatan opname itu dan membuka laci (HP) |
| Opname tambahan | Keadaan A | Perawat | selalu | Menampilkan formulir hitung bertanda "Opname tambahan · di luar jadwal" |
| (kartu riwayat) | Tab Riwayat opname | Semua | selalu | Memilih catatan; buka detail (kolom kanan atau laci) |
| Setujui selisih | Detail opname | Keuangan | status Menunggu persetujuan | Lihat "Alur setujui" |
| Lihat ${n} batch yang cocok | Detail opname | Semua | ada batch cocok | Membuka/menutup rincian lipat |
| Batal | Modal | Perawat | modal terbuka | Menutup modal tanpa menulis |
| Ajukan | Modal | Perawat | modal terbuka | Lihat §5 |
| `/` (papan ketik) | Halaman | Semua | fokus bukan di input | Fokus ke kotak cari hero |
| `Esc` | Halaman | Semua | selalu | Menutup laci dan modal |

**Alur ajukan (opname)** (`stok.html:326-329`):
- Catatan aktivitas: jenis `opname`; apa `Ajukan ${judul}` (judul "Opname November" atau "Opname tambahan November"); sebelum "—"; sesudah `${k} selisih`; alasan kosong; bukan isi klinis.
- Membuat catatan Riwayat opname: id, judul, tanggal dan jam, lingkup ("Semua lemari" / "Lemari A" / "Lemari B"), jumlah batch yang dihitung, pengaju, status `menunggu` bila ada selisih, atau `disetujui` dengan keterangan "Tanpa selisih" bila tidak ada. Daftar selisih: [obat, no. batch, menurut catatan, di lemari, alasan, catatan ("" bila kosong)] hanya untuk batch yang beda.
- Mengosongkan hasil hitung, alasan, dan catatan formulir. Opname dianggap selesai (tab menjadi "Opname ✓"). Opname tambahan dimatikan.
- Pindah ke tab Riwayat opname, memilih catatan baru, membuka laci (HP).
- Toast bila ada selisih: `${k} selisih diajukan ke Pak Wisnu. Stok berubah setelah disetujui.`; bila tidak: `Hasil opname disimpan. Semua cocok.`
- Stok TIDAK berubah pada tahap ini.

**Alur setujui** (`stok.html:352-353`):
- Status catatan → `disetujui`; keterangan persetujuan = nama Keuangan + tanggal + jam (format `Pak Wisnu · 8 Nov 10.20`).
- Catatan aktivitas: jenis `opname`; apa `Setujui ${judul}`; sebelum `${n} selisih menunggu`; sesudah "Disetujui · stok diperbarui".
- Untuk setiap selisih: cari batch menurut no.; bila ada, tulis mutasi `jml = di_lemari − jumlah_batch_sekarang`, keterangan `Opname disetujui (${no})`, lalu jumlah batch = `di_lemari`.
- Simpan batch; gambar ulang; toast "Selisih disetujui. Stok sudah diperbarui."

## 5. Dialog, laci, lembar, modal

**Laci detail (HP)**: lihat §2 dan §3.4/3.7. Tidak ada judul terpisah; judul adalah nama obat atau judul opname. Tombol "Tutup" di kepala. Klik tirai atau `Esc` menutup.

**Modal "Lapor rusak / ED" / "Koreksi jumlah"** (`stok.html:356-365`). Overlay gelap (z 60), kotak putih lebar maks 460px di tengah, padding 20px. Tidak menutup bila klik di luar kotak. `Esc` menutup.

| Bagian | Isi |
|---|---|
| Judul | "Lapor rusak / ED" atau "Koreksi jumlah" |
| Keterangan abu kecil | Lapor: "Obat keluar dari stok setelah disetujui orang kedua." Koreksi: "Selisih diajukan ke keuangan. Obat tetap boleh diberikan." |
| Obat | `<select>`, label "Obat", semua obat (nama). Bawaan: obat terpilih (atau Parasetamol). Mengganti obat menggambar ulang modal (daftar batch ikut berganti) |
| Batch | `<select>`, label "Batch", hanya batch bukan karantina. Teks pilihan: `${no} · ED ${Mmm yyyy} · catatan ${jumlah}` |
| Jumlah | `<input type=number min=0 inputmode=numeric>`, label "Jumlah rusak (${satuan})" untuk lapor atau "Jumlah di lemari (${satuan})" untuk koreksi. Tanpa nilai bawaan |
| Alasan | lima tombol bulat: Rusak / basah · Kedaluwarsa · Keluar belum dicatat · Salah hitung lalu · Lainnya. Terpilih berlatar biru. Lapor: "Rusak / basah" terpilih awal. Koreksi: tidak ada terpilih |
| Tombol | "Batal", "Ajukan" (utama) |

Validasi, urutan:
1. Jumlah kosong → toast "Isi jumlahnya dulu." (angka 0 dianggap terisi.)
2. Alasan belum dipilih → toast "Pilih alasan dulu."

Saat "Ajukan" lolos (`stok.html:364-365`): catatan aktivitas jenis `opname`; apa `Ajukan koreksi jumlah ${nama obat}`; sebelum "—"; sesudah `${jumlah} ${satuan}`; alasan = alasan terpilih. Modal tertutup. Toast `${nama obat}: diajukan ke Pak Wisnu.` Prototipe berhenti di sini (tidak ada catatan yang bisa disetujui; lihat §10 dan §13).

Catatan perilaku prototipe yang tidak boleh ditiru: memilih alasan atau mengganti obat menggambar ulang modal sehingga angka jumlah yang sudah diketik hilang. Nomor batch yang dipilih tidak ikut dicatat.

**Konfirmasi**: tidak ada dialog konfirmasi di halaman ini.

## 6. Keadaan

- **Kosong**: daftar Stok kosong "Tidak ada obat yang cocok."; detail belum dipilih "Pilih obat untuk melihat batch dan kedaluwarsa."; daftar batch opname kosong "Tidak ada."; kotak pencarian tanpa hasil memakai teks "Tidak ada obat yang cocok." dengan baris `0 hasil untuk “…”`.
- **Belum ada data**: tidak ada keadaan khusus tertulis (lihat §13: obat tanpa batch, obat tanpa pemakaian harian).
- **Opname sudah dikerjakan**: Keadaan A (§3.5). Opname tidak boleh diulang kecuali "Opname tambahan".
- **Menunggu persetujuan**: stok tidak berubah; lencana kuning di tab Riwayat opname; alur ② kuning.
- **Per peran**
  - Perawat: semua tab, semua tombol. Tidak bisa menyetujui selisih sendiri.
  - Keuangan: tab Stok dan Riwayat opname saja; melihat nilai rupiah selisih; tombol "Setujui selisih". Prototipe tidak menyembunyikan "Mulai opname", "Lapor rusak / ED", "Koreksi jumlah", dan "Pindah ke karantina" dari Keuangan, dan menekan "Mulai opname" tetap membuka formulir. Menurut `pengaturan.html:121` hanya Perawat yang menghitung. Versi bangun: sembunyikan keempat tombol itu dari Keuangan (diputuskan sebagai pengikut hak di `HAK`; ditandai di §13).
  - Bila peran diganti saat tab Opname terbuka, isi Opname tetap tergambar di prototipe. Versi bangun: otomatis pindah ke tab Stok.
- **Privasi**: halaman tidak memuat nama mahasiswi atau isi kunjungan. Keuangan melihat semuanya di halaman ini.
- **Offline**: tidak disebut di halaman. Kerangka menampilkan pita "Offline · tersimpan di perangkat" (`index.html:177`); perilaku offline Stok belum didefinisikan (§13).
- **Penanda nama otomatis**: nama obat yang tampil sebagai teks biasa (bukan di dalam tombol), misalnya judul detail obat, nama di kartu "Yang beda", dan baris "Lihat batch yang cocok", digarisbawahi putus-putus tipis; mengetuknya membuka laci profil Obat di Katalog (`sedia.js:254-286`; aturan lengkap di `katalog.md` §5). Baris obat di daftar tidak ditandai karena sudah berupa tombol.

## 7. Data

Label per fasilitas (keputusan pemilik butir 9): kata "Lemari A/B" dan teks "Lemari A · tablet", "Lemari B · sirup & krim" (`stok.html:172`), nama peran "Perawat/Keuangan", dan nama orang ("Ns. Laila", "Pak Wisnu") adalah isian per fasilitas, bukan kata baku. Teks UKK ("Mahasiswi", "NIM", "asrama", "kamar") tidak muncul di halaman ini.

**Obat** (dibaca; dikelola di Katalog)

| Kolom | Tipe | Contoh |
|---|---|---|
| id | teks | `pct` |
| nama | teks | Parasetamol 500 mg |
| satuan | teks | tablet, kapsul, sachet, tube |
| golongan | bebas / terbatas / keras | bebas |
| lemari | A / B | A |
| pakai_harian | desimal (satuan per hari) | 25; 0,3; 1,5 |
| harga_beli_satuan | rupiah | 200 (hanya dipakai untuk nilai selisih, §8) |

**Batch** (dibaca dan ditulis)

| Kolom | Tipe | Contoh |
|---|---|---|
| no | teks unik | PCT2508 |
| obat_id | acuan | pct |
| ed | `YYYY-MM`, berlaku sampai hari terakhir bulan itu | 2026-12 |
| jumlah | bilangan bulat ≥ 0 | 400 |
| karantina | ya/tidak | tidak |

Status batch yang tampil: Ambil dulu, Lewat ED, Karantina (turunan dari ED dan karantina; bukan kolom). Bila batch dipindah ke karantina, kolom `karantina` = ya dan jumlah tetap ada.

**Mutasi stok** (dibaca di "Keluar-masuk 7 hari", ditulis oleh Pemeriksaan, Belanja, dan persetujuan opname)

| Kolom | Contoh |
|---|---|
| tanggal | "9 Nov" |
| obat_id | pct |
| jml (bertanda) | −12; +100 |
| keterangan | "Diberikan ke pasien"; "Diterima dari belanja"; "Opname disetujui (PCT2508)" |

Stok tidak pernah ditimpa; setiap perubahan = satu mutasi (`sedia.js:154`).

**Opname** (dibaca dan ditulis)

| Kolom | Contoh |
|---|---|
| id | OP-2610 (id catatan baru di prototipe: `OP-2611-3`; pola belum jelas, §13) |
| judul | Opname Oktober; Opname November; Opname tambahan November |
| tanggal, jam | 31 Okt 2026, 15.05 |
| lingkup | Semua lemari / Lemari A / Lemari B |
| jumlah_batch | 22 |
| diajukan_oleh | Ns. Laila Rahmawati |
| status | `menunggu` → `disetujui` |
| disetujui_oleh_dan_waktu | "Pak Wisnu · 1 Nov 09.10"; atau "Tanpa selisih" |

**Selisih opname** (satu catatan per batch yang beda): obat_id, no_batch, menurut_catatan (c), di_lemari (f), alasan (satu dari lima), catatan (teks, boleh kosong).

Alasan tetap (`stok.html:173`): "Rusak / basah", "Kedaluwarsa", "Keluar belum dicatat", "Salah hitung lalu", "Lainnya".

**Transisi status opname**: (formulir hitung, belum disimpan) → `menunggu` (bila ≥ 1 selisih) lalu `disetujui` (oleh Keuangan; stok berubah). Tanpa selisih → langsung `disetujui`. Tidak ada status ditolak/dikembalikan (§13).

**Catatan aktivitas**: tiga jenis tulis dari halaman ini (semuanya `jenis = opname`): "Ajukan ${judul}", "Setujui ${judul}", "Ajukan koreksi jumlah ${nama obat}". Format kolom: [kapan, siapa (peran aktif), jenis, apa, sebelum, sesudah, alasan, isi_klinis=false] (`sedia.js:231`).

**Konstanta tanggal contoh di halaman** (`stok.html:212`): jadwal opname "Senin, 30 Nov 2026"; opname berikutnya "Kamis, 31 Des 2026". Aturan jadwal belum jelas (§13).

**Data contoh bawaan (demo, lihat §10)**: 16 obat (`stok.html:149-166`, `sedia.js:39-55`), 20 batch, tiga catatan riwayat OP-2610, OP-2609, OP-2608.

## 8. Rumus dan aturan

Konstanta (`stok.html:145-147`):

| Nama | Nilai | Satuan | Berlaku? |
|---|---|---|---|
| `ED_DEKAT_HARI` | 90 | hari | Berlaku. Batch aktif dengan sisa ≤ 90 hari memberi status "Pakai dulu" |
| `HAMPIR_HABIS_HARI` | 14 | hari | **Tidak berlaku.** Hanya di prototipe. Digantikan keputusan pemilik di bawah |

**Hari ke ED** (`stok.html:177-178`): `hari_ke_ED = round((hari_terakhir_bulan_ED − hari_ini) ÷ 86.400.000 ms)`. Lewat ED bila `hari_ke_ED < 0`. Batch ED "2026-11" masih aktif sampai 30 Nov 2026.

**Teks sisa waktu ED** (`stok.html:180`): `< 0` → "sudah lewat"; `≤ 31` → "bulan ini"; `< 365` → `${round(hari ÷ 30)} bulan lagi`; selain itu `${hari ÷ 365 dengan 1 desimal, koma} tahun lagi`. Teks tanggal: `${Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des} ${tahun}`.

**Stok dan cukup hari** (`stok.html:182-184`)
- Batch aktif = bukan karantina dan belum lewat ED. Diurut ED naik; yang pertama = "Ambil dulu" (FEFO, `konsep-solusi.md` §11 menyebut FEFO hanya di "Cara SEDIA menghitung").
- `stok = Σ jumlah batch aktif`.
- `hari_cukup = floor(stok ÷ pakai_harian)`.

**Status "Hampir habis" — dua versi**

| Versi | Rumus | Status |
|---|---|---|
| Mockup (`stok.html:188`) | `hari_cukup < HAMPIR_HABIS_HARI` (14 hari tetap) | **Tidak berlaku** |
| Keputusan pemilik 13 Nov 2026 (`audit-prototipe-vs-kode.md` bagian 9 butir 6) | `stok_tersedia ≤ titik_pesan` (ROP) | **Berlaku** |

Rumus berlaku (dari `analisis-ux.md` "Audit rumus" bagian 1–5, butir 7 keputusan pemilik; satu sumber dengan Belanja dan Perkiraan):
- `stok_tersedia` = `stok` di atas (batch aktif).
- `titik_pesan = d × L + cadangan_pengaman`; `cadangan_pengaman = z × √(L × σd² + d² × σL²)`.
- `d` = kebutuhan harian (tahap data: < 3 bulan → stok minimum dari Pengaturan obat; 3–12 bulan → maks(rata-rata 90 dan 28 hari); ≥ 12 bulan → × faktor kelompok perkiraan). `σd` simpangan baku kebutuhan harian (maks 90 dan 28 hari). `L` lama kirim pemasok utama (hari), ditambah 1 hari jeda cek stok (L + R). `σL` = 0,3 × L bila belum ada riwayat. `z` dari kelas VEN: V 2,33; E 2,05; N 1,65.
- Obat jarang (`d × (T + L) < 10`): `titik_pesan = kuantil Poisson(d × L, tingkat layanan)`. Kelas V: `titik_pesan = maks(rumus, stok_minimum)`.
- Nilai-nilai ini dihitung oleh worker/server, bukan di halaman. Halaman hanya menerima `titik_pesan` per obat. Rinciannya milik PRD Belanja obat dan Perkiraan.

Kalimat baris `habis` tetap `Habis ±${hari_cukup} hari lagi` dengan `hari_cukup = floor(stok ÷ d)`. Bila `d = 0` atau tidak ada data pakai: lihat §13.

**Urutan status** (`stok.html:186-191`), dievaluasi dari atas, yang pertama cocok menang:
1. `habis` (versi berlaku: `stok ≤ titik_pesan`).
2. `ed`: ada batch aktif dengan `hari_ke_ED ≤ ED_DEKAT_HARI`.
3. `lewat`: ada batch (bukan karantina) dengan `hari_ke_ED < 0`.
4. `cukup`.
Obat yang "Hampir habis" tetapi juga punya batch ED dekat tampil sebagai Hampir habis saja.

**Urutan sortir daftar Stok** (`stok.html:246`): urutan status `habis`, `ed`, `lewat`, `cukup`; di dalam status urut nama menurut `localeCompare` (urutan abjad bahasa Indonesia/peramban). Lencana "Perlu ditindak" = jumlah obat berstatus bukan `cukup`.

**Filter**: `tindak` = status bukan `cukup`; `habis`/`ed`/`lewat` = status itu; `semua` = semua. Teks cari mengabaikan filter.

**Kartu SEDIA ✦ di detail**: tampil hanya bila status = `habis`.

**Batang batch**: lebar % = `jumlah ÷ jumlah_terbesar_di_obat_itu × 100`.

**Daftar opname** (`stok.html:280`): batch bukan karantina (termasuk yang sudah lewat ED), disaring lingkup (Semua / lemari), urut `lemari` lalu nama obat (`localeCompare`). Urutan no. batch dalam satu obat mengikuti urutan data.

**Opname**
- `sudah_dihitung(no)` = ada hasil hitung untuk no. itu.
- `beda` = sudah dihitung dan hasil ≠ jumlah catatan.
- `selisih = di_lemari − catatan`. Negatif = "Kurang" (merah), positif = "Lebih" (biru).
- `kurangAlasan` = jumlah batch beda yang belum punya alasan.
- Tombol utama aktif bila `n = total` dan `kurangAlasan = 0`.
- Kemajuan % = `n ÷ total × 100`.
- Penunjuk batch dijepit ke `[0, total − 1]`.

**Nilai selisih** (`stok.html:332`): `nilai = Σ (di_lemari − catatan) × harga_beli_satuan`, bertanda. Tampil dengan `rp()`: minus ditulis "−" (U+2212), awalan "Rp ", ribuan titik, dibulatkan. Per kartu "Yang beda": `Rp ${|selisih| × harga}` tanpa tanda. Contoh dari data awal: OP-2610 = (290−300)×200 + (60−58)×900 = −2.000 + 1.800 = "−Rp 200"; OP-2609 = "−Rp 2.000"; OP-2608 = tanpa selisih → "Semua cocok". Harga mana yang dipakai: lihat §13.

**Ringkasan detail opname**: `cocok = jumlah_batch − jumlah_selisih`. Kalimat nilai: lihat §3.7.

**Keluar-masuk 7 hari** (`stok.html:273-276`): mutasi hari ini dari Pemeriksaan/Belanja/opname untuk obat itu (yang jml ≠ 0), terbaru di atas; `sisa` baris pertama = stok sekarang; baris berikutnya `sisa_sebelumnya − jml_baris_sebelumnya`. Baris dengan jml 0 dibuang.

**Laci vs kolom**: laci dipakai bila lebar ≤ 760px.

## 9. Teks dan saran SEDIA ✦

| Teks | Tempat | Masukan | Jenis |
|---|---|---|---|
| "SEDIA ✦ — Masuk usulan belanja berikutnya. Jangan tunggu belanja rutin." | Detail obat berstatus Hampir habis (`stok.html:262`) | status `habis` (`stok ≤ titik_pesan` versi berlaku) | Aturan |
| Kalimat baris: "Habis ±N hari lagi", "N satuan kedaluwarsa Mmm yyyy", "N satuan masih di lemari", "Cukup ±N hari" | Daftar Stok | stok, pakai harian, ED batch | Rumus |
| Tag "Ambil dulu", status "Pakai dulu" | Detail dan daftar | ED terdekat (FEFO), ≤ 90 hari | Aturan |
| "SEDIA mengingatkan 3 hari sebelumnya di Beranda." | Keadaan A opname | jadwal opname | Aturan (pengingat; di prototipe hanya teks, notifikasi Beranda statis, §13) |
| "Ringkasan detail opname" (kalimat "Dari N batch, X cocok dan Y beda. Nilai obat …") | Detail opname | daftar selisih × harga | Rumus |

Tidak ada teks LLM atau model di halaman ini. Titik pesan memakai rumus statistik (bukan model belajar), diisi oleh worker.

## 10. Hanya demo — jangan dibangun

- Data contoh: daftar 16 obat dan 20 batch (`stok.html:149-166`, `sedia.js:39-55`), `RIWAYAT` tiga catatan (`stok.html:204-209`), seluruh nama petugas dan angka di dalamnya.
- Hasil hitung awal `PCT2508 = 390` dengan alasan "Rusak / basah" dan catatan "1 strip basah" (`stok.html:214`). Formulir asli mulai kosong.
- Tombol "Alat uji: sisanya cocok" (judul "Alat uji mockup"): mengisi semua batch belum dihitung dengan angka catatan, lalu memaksa `OZN2601 = 62` dengan alasan "Salah hitung lalu" (`stok.html:325`). Jangan dibangun.
- Tanggal dan jam tetap: catatan baru diberi "8 Nov 2026" dan "10.15"; persetujuan "Pak Wisnu · 8 Nov 10.20" (`stok.html:327,352`). Hari ini demo = 9 Nov 2026 (`sedia.js:135`). Versi asli memakai waktu server.
- `JADWAL_OPNAME` dan `OPNAME_BERIKUTNYA` tertulis tetap (`stok.html:212`).
- "Keluar-masuk 7 hari": baris di luar hari ini adalah contoh tetap (`8 Nov` "Diberikan ke pasien" ≈ 1,1 × pakai harian; `7 Nov` ≈ 0,9×; `5 Nov` "Dibeli · Apotek Kimia Farma" = 10 × pakai harian, tidak ada untuk obat keras; `4 Nov` ≈ 0,8×; dibulatkan, minimal 1 untuk keluar) (`stok.html:275`). Versi asli: baca tabel mutasi 7 hari terakhir.
- Rincian "Lihat N batch yang cocok" memilih batch sembarang dari stok sekarang (`stok.html:350`). Versi asli: batch yang benar-benar dihitung dalam opname itu.
- Penyimpanan `localStorage` dan sinkron antar-iframe (`SEDIA.dengar('stok')`, `muatBatch`). Versi asli: server.
- Kode tak terjangkau di prototipe (jangan dibangun): bentuk daftar opname baris (`opBaris`, `stok.html:299-305`; `S.cara` selalu `'satu'`), varian B (`S.varian`, laci selalu), bilah pembanding `.cmp`.
- Pemilih peran ("Ganti peran", "Ulang contoh") ada di kerangka, bukan di halaman ini.
- Komentar `ponytail:` di halaman ini hanya soal pemuatan berkas statis (`stok.html:142`); tidak dibangun.

**Disimulasikan — harus dibangun asli**
1. **Karantina**: prototipe hanya menyimpan tanda di memori, hilang saat dimuat ulang, tanpa catatan aktivitas, tanpa mutasi, tanpa berita acara. Asli: kolom `karantina` tersimpan di batch; tulis catatan aktivitas dan alasan; keluar dari stok tersedia; langkah "Musnahkan" dengan berita acara disetujui Keuangan (`analisis-ux.md` Alur 5 langkah 3, B8) belum ada layarnya di prototipe (§13).
2. **Lapor rusak / ED dan Koreksi jumlah**: prototipe hanya menulis catatan aktivitas dan toast. Asli: simpan pengajuan (obat, batch, jumlah, alasan, pengaju, waktu, status menunggu); Keuangan menyetujui; saat disetujui tulis mutasi dan kurangi/ubah batch; hitung "nilai terbuang". Teks modal sendiri menyatakan "keluar dari stok setelah disetujui orang kedua". Tempat Keuangan menyetujuinya belum ada di prototipe (§13).
3. **Persetujuan opname**: prototipe menyetel jumlah batch ke angka hitungan (`b.jml = f`). Asli: lakukan dalam satu transaksi dengan mutasi bertanda, dan tangani stok yang sudah berubah sejak dihitung (§11).
4. **Pengingat opname 3 hari sebelumnya**: asli membuat tugas di Beranda berdasarkan jadwal.
5. **Pembagian peran**: prototipe memakai kunci `laila`/`sari` dan nama tetap. Asli: peran tersimpan sebagai data, nama petugas diambil dari pengguna yang masuk.
6. **Harga**: prototipe memakai daftar harga sendiri di halaman (`stok.html:149-166`, mis. Parasetamol 200) yang berbeda dari harga beli terakhir di `sedia.js` `BELI` (mis. 150). Asli: satu sumber harga (`sedia.js:186` komentar `ponytail`: satu harga beli per obat; versi jadi memakai harga batch yang diambil).

## 11. Kasus tepi yang ditangani

| Kasus | Perilaku di prototipe (`stok.html`) |
|---|---|
| Obat berstatus Hampir habis sekaligus punya ED dekat | Tampil Hampir habis saja (`:187-191`) |
| Batch lewat ED sudah karantina | Tidak dihitung "Lewat ED"; tidak masuk stok, opname, atau modal (`:181,200,360`) |
| Batch lewat ED belum karantina | Tidak masuk stok tersedia; tetap masuk daftar opname dan pilihan batch modal (masih fisik di lemari) |
| Batch ED bulan ini | Tetap aktif sampai hari terakhir bulan; teks "bulan ini" |
| Hasil cari tanpa hasil | "Tidak ada obat yang cocok." |
| Cari mengabaikan filter chip; chip dimatikan | `:245,247` |
| Kolom angka opname dikosongkan atau diisi huruf | Hasil batch dihapus (`:324`) |
| Angka negatif | Dijepit ke 0 (`:324`) |
| Pecahan | Dibuang (`parseInt`) |
| Batch beda tanpa alasan | Tombol ajukan nonaktif; teks "`${k} selisih belum ada alasan`" |
| Ada batch belum dihitung | Tombol ajukan nonaktif; teks "`${m} batch belum dihitung`" |
| Ganti lingkup di tengah hitung | Hasil hitung tetap; penunjuk ke batch pertama |
| Penunjuk batch di luar rentang setelah lingkup berubah | Dijepit (`:307`) |
| Opname tanpa selisih | Status langsung Disetujui "Tanpa selisih"; tidak ada persetujuan; toast "Hasil opname disimpan. Semua cocok." |
| Opname bulan ini sudah ada | Keadaan A; "Opname tambahan" untuk mengulang |
| Perawat melihat catatan menunggu | Teks "Perawat tidak bisa menyetujui hitungannya sendiri." |
| Stok berubah dari halaman lain saat halaman terbuka | Batch dimuat ulang, tanda karantina dipertahankan, halaman digambar ulang (`:370`) |
| Lebar jendela melintasi 760px | Isi digambar ulang, laci ⇄ kolom (`:368`) |
| `Esc` | Menutup laci dan modal |
| Teks cari memuat tanda `& < > " '` | Di-escape (`esc`) |
| Obat tanpa batch di modal | Pilihan batch kosong (belum ada penanganan, §13) |

## 12. Kriteria terima

- [ ] Kepala menampilkan "Stok & opname" dan keterangan `N obat · N batch · opname terakhir <tgl>` dari data.
- [ ] Perawat melihat tiga tab; Keuangan melihat Stok dan Riwayat opname saja.
- [ ] Lencana tab Stok = jumlah obat berstatus bukan Cukup; lencana Riwayat = jumlah catatan menunggu; tidak tampil bila 0.
- [ ] Chip: Perlu ditindak (bawaan), Hampir habis, Pakai dulu (ED dekat), Lewat ED, Semua obat; angka di tiap chip benar; mengetik di kotak cari mematikan chip dan menampilkan semua hasil.
- [ ] Daftar urut Hampir habis → Pakai dulu → Lewat ED → Cukup, lalu nama.
- [ ] "Hampir habis" memakai `stok_tersedia ≤ titik_pesan`; angka 14 hari tidak dipakai di mana pun.
- [ ] Batch dengan ED ≤ 90 hari dan belum lewat memberi "Pakai dulu"; batch aktif ED terdekat bertanda "Ambil dulu".
- [ ] Batch lewat ED tidak dihitung dalam stok; tampil merah dengan "Pindah ke karantina".
- [ ] "Pindah ke karantina" menyimpan tanda, mengeluarkan batch dari stok dan opname, memunculkan toast persis, menulis catatan aktivitas dan bertahan setelah muat ulang.
- [ ] Detail obat: tiga kotak (Sisa, Cukup ±N hari, Terpakai), kartu SEDIA ✦ hanya bila Hampir habis, daftar batch urut ED, riwayat keluar-masuk 7 hari dari mutasi nyata.
- [ ] Di ≤ 760px detail tampil sebagai laci dengan "Tutup"; di laptop sebagai kolom kanan menempel.
- [ ] Opname: tiga lingkup, daftar batch kiri, lembar hitung kanan, pencacah − / +, "✓ Cocok, lanjut", titik warna, kemajuan.
- [ ] Tombol ajukan nonaktif sampai semua batch lingkup dihitung dan semua selisih beralasan; label berubah menjadi "Simpan hasil opname" saat tanpa selisih.
- [ ] Mengajukan membuat catatan Riwayat berstatus Menunggu persetujuan, menulis catatan aktivitas "Ajukan …", dan stok tidak berubah.
- [ ] Hanya Keuangan melihat "Setujui selisih"; menyetujui memperbarui stok per batch lewat mutasi bertanda dan menulis catatan "Setujui …".
- [ ] Toast persis seperti §4 dan §5.
- [ ] Modal: validasi "Isi jumlahnya dulu." lalu "Pilih alasan dulu."; angka yang diketik tidak hilang saat memilih alasan.
- [ ] Nilai selisih tampil dengan tanda minus "−" dan format "Rp 1.234".
- [ ] `/` memfokuskan kotak cari; `Esc` menutup laci dan modal.
- [ ] Nama obat sebagai teks biasa membuka laci profil Obat.
- [ ] Tidak ada teks "Mahasiswi", nama peran, atau nama petugas yang ditulis mati di kode; semuanya data per fasilitas.

## 13. Belum jelas

1. **Hak Keuangan atas tombol tulis**: prototipe tidak menyembunyikan "Mulai opname", "Lapor rusak / ED", "Koreksi jumlah", "Pindah ke karantina" dari Keuangan, padahal `HAK` (`pengaturan.html:121`) memberi hitung stok hanya ke Perawat. Ditulis sebagai disembunyikan; mohon konfirmasi.
2. **Tempat persetujuan koreksi dan lapor rusak/ED**: modal berkata "setelah disetujui orang kedua", tetapi tidak ada layar persetujuan, status, atau efek ke stok di prototipe. Perlu keputusan: masuk Riwayat opname, Belanja, atau Catatan aktivitas?
3. **Pemusnahan dan berita acara** (`analisis-ux.md` B8: tab Karantina › Musnahkan) tidak ada layarnya. Toast menyebut "Pemusnahan dicatat dengan berita acara".
4. **Penolakan opname**: tidak ada tombol tolak atau kembalikan dari Keuangan. Bila selisih tidak masuk akal, apa yang terjadi?
5. **Persetujuan dengan stok yang sudah berubah**: prototipe menimpa jumlah batch dengan angka hitungan (`f`) walau stok bergerak sejak dihitung. Apakah selisih dihitung ulang dari `c`, atau dari stok saat ini?
6. **Pemakaian harian**: halaman memakai pakai-per-hari milik `STOK` (Parasetamol 25), sedangkan Belanja dan Beranda memakai `PEMAKAIAN_HARIAN` (Parasetamol 45) (`sedia.js:82`). Satu angka `d` mana? Versi berlaku butuh `d` dari data nyata (kebutuhan nyata harian).
7. **Obat tanpa pakai harian atau stok minimum** (`d = 0`): prototipe menghasilkan Infinity/NaN ("Cukup ±NaN hari"). Perlu tampilan untuk obat baru atau jarang dipakai.
8. **Cara kedaluwarsa dan karantina otomatis**: `aktivitas.html:139` memuat contoh "Karantina (otomatis)" oleh sistem. Apakah batch lewat ED otomatis ke karantina? Di halaman ini harus dipindah manual.
9. **Harga untuk nilai selisih**: harga di halaman (`stok.html:149-166`) berbeda dari `BELI` di `sedia.js` (mis. Parasetamol 200 vs 150). Harga mana: terakhir, rata-rata, atau harga batch?
10. **Jadwal opname**: "Senin, 30 Nov 2026" dan "Kamis, 31 Des 2026" tertulis; catatan lama 31 Okt (Sabtu), 30 Sep, 30 Agu (Minggu). Aturan jadwal (akhir bulan? hari kerja?) dan di mana diatur belum tertulis. Pengingat 3 hari belum ada di Beranda (notifikasi statis "Jadwal 30 Nov", `index.html:182`).
11. **Pola id opname** (`OP-2610` untuk Okt; `OP-2611-3` untuk catatan baru) dan nama bulan di label tab/judul ("Opname November") tertulis mati; versi asli perlu mengikuti bulan jadwal.
12. **Draf opname**: apakah hasil hitung yang belum diajukan tersimpan bila halaman ditutup? Prototipe tidak menyimpan.
13. **Hitung buta**: prototipe memperlihatkan "Menurut catatan" saat menghitung dan mengisi bawaan pencacah dengan angka catatan. `rencana-kerja.md` dan audit menyebut "tanpa hitung buta"; diikuti sesuai prototipe.
14. **Offline**: perilaku halaman saat offline (menghitung opname tanpa internet, JTBD P7) belum didefinisikan.
15. **Daftar riwayat**: tidak ada penyaringan, pencarian, atau halaman berikutnya; berapa banyak catatan yang ditampilkan belum disebut.
16. **Obat tanpa batch** di modal dan detail: prototipe tidak punya teks kosong.
17. **Asal batch (pemasok)**: `konsep-solusi.md` §9.1 menyebut laci Pemasok dibuka dari "Stok (asal batch)", tetapi batch di prototipe tidak punya kolom pemasok.
18. **Label "7 hari"** pada riwayat gerak memuat tanggal sampai 4 Nov (5 hari); rentang tepatnya belum jelas.
