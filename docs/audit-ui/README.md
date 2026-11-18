# Audit tampilan: prototipe vs produk

Tanggal: 18 Nov 2026. Hanya membaca dan memotret; kode belum diubah.

**Acuan utama = prototipe** `/home/fariqsutikno/Projects/PLAYIT/sedia-prototipe/mockup/halaman/<halaman>.html` (CSS-nya ada di `<style>` tiap berkas). Produk = `code/web` di branch `halaman-inti`.

Cara audit: `tangkap.cjs` membuka prototipe (lebar isi 1204px, sama dengan isi produk di layar 1440px setelah dikurangi menu 236px) dan produk (1440px), memotret keduanya, lalu mengukur tombol, garis bawah, judul, kartu, input, dan baris yang turun. Hasil di `tangkapan/` (`<halaman>-proto.png` vs `<halaman>-app.png`, versi HP `-hp.png`, angka di `ukur.json`). Tambahan: `lebar-*.png` di layar 1920px.

Batas: data dev (seed ramai) tidak punya antrean hari ini, jadi Pemeriksaan dan TV hanya terlihat keadaan kosong. Perkiraan juga tampil "belum aktif". Tampilan HP sudah dipotret tapi belum dibandingkan rinci (lihat §4).

Daftar tugas yang siap dioper ada di [TUGAS.md](TUGAS.md).

---

## 1. Akar masalah (kenapa tiap halaman "rusak" dengan cara yang mirip)

Produk tidak memakai CSS prototipe. `web/src/styles/sedia.css` adalah CSS mockup lama v15 (2 Nov) ditambah lapisan "Revisi 4" di atasnya. Warna dan token sudah sama, tapi **ukuran komponen, bentuk tombol, tab, chip, tabel, dan tata letak kepala halaman berbeda**. Tiap halaman lalu menambal sendiri di `styles/<halaman>.css`. Hasilnya: perbaikan satu per satu tidak pernah selesai, karena sumbernya dua.

Perbaikan paling hemat: **satu kali porting komponen CSS prototipe ke `sedia.css`** (tugas T0), baru per halaman.

### G1. Ukuran dan bobot huruf: semua sedikit "kebesaran"

| Unsur | Prototipe | Produk sekarang |
|---|---|---|
| Judul kepala halaman (h1) | 22px/30, tebal 800 | 26px/34, tebal 700 |
| Judul kartu (h2) | 16px/24, **800** | 18px/26, 600 (terlihat tipis dan besar) |
| Subjudul (h3) | 14px/22, 800 | 15px/22, 600 |
| Angka ringkasan | 22–24px, 800 | 26px, 600, sebagian huruf mono |
| Padding kartu | 16px | 18px |
| Jarak tepi isi (`main`) | 16px atas, 20px samping | 24px atas, 32px samping |
| Kepala halaman | padding 18px 22px, radius 22 | 20–22px 26px |

### G2. Tombol, input, tab, chip berbeda bentuk

| Komponen | Prototipe | Produk |
|---|---|---|
| `.btn` | tinggi 44, radius 12, tebal 700, padding 0 16 | tinggi 40, tebal 600 |
| `.btn.sm` | tinggi 36, radius 10 | 34 |
| Tombol di kepala (`.hbtn`) | tinggi 48, radius 14, putih **tanpa garis**, bayangan, tebal 800, **pakai ikon** | `.btn` biasa: bergaris, tanpa ikon, tanpa bayangan |
| Kotak cari di kepala (`.cari`) | tinggi 48, radius 14, tanpa garis, bayangan, **ikon kaca pembesar** | bergaris abu tua, tanpa ikon |
| Input/select biasa | tinggi 44, garis `#BFD3F2` | tinggi 38, garis `#8A9AB0` (terlihat lebih gelap/kasar) |
| Tab halaman | `.seg` pil: baki `#E1EBFA`, tombol 40px, aktif putih | `.tabs` garis bawah (Stok, Katalog, Laporan, Biaya, Aktivitas) atau `.seg` lama bergaris kotak (Laporan periode, Biaya cepat, Buku kas) atau `.seg2` 34px |
| Filter status | `.chip` pil 40px + lencana angka | `.fchip` 32px; di Stok malah rusak (lihat Stok) |
| Label status | `.tag` | bernama `.chip` (**bentrok nama**: di prototipe `.chip` = tombol filter) |
| Lencana angka di tab | Manrope | IBM Plex Mono |

Tab yang sekarang `<a>` (biar ada URL) boleh tetap `<a>`, tapi gayanya harus `.seg` prototipe.

### G3. Garis bawah di mana-mana

- `sedia.css:14` `a:hover{text-decoration:underline}` → semua tautan teks bergaris saat disentuh.
- Banyak aksi dibuat tautan teks biru, padahal di prototipe berupa tombol putih (`Tanya laporan` chip, `Lihat bulan sebelumnya`, `KTM tertinggal? Ketik NIM` di Kios bergaris penuh).
- Nama di tabel Pasien diberi garis putus-putus (`.nama-profil`); di prototipe tabel tidak bergaris, **barisnya** yang bisa diketuk.
- Aturan prototipe: **tanpa garis bawah**, kecuali nama obat/penyakit/orang **di dalam kalimat** yang membuka laci profil: garis putus tipis abu (lihat Beranda "Aisyah Rahmawati", Belanja "Amoksisilin").

### G4. Kepala halaman (hero): tombol turun ke bawah

`components/shell/Hero.tsx` menaruh judul dan aksi **berdampingan** (`flex; justify-content:space-between`). Pemeriksaan memasukkan kotak cari + Pindai KTM + Darurat sebagai aksi. Di layar sedang (1440) semuanya turun ke baris kedua; di layar lebar (±1650px, screenshot Anda) kotak cari naik ke samping judul dan **Darurat jatuh ke bawah**. Penyebabnya `.pm-cari{flex:1 1 320px;min-width:240px}` di baris yang sempit.

Prototipe selalu: judul + kalimat, **lalu** `.hero-row` selebar penuh (cari `flex:1 1 360px` + tombol). Tombol halaman kecil (mis. `+ Pengajuan rutin`) ada di kanan atas kepala.

Isi yang di prototipe ada **di dalam** kepala tapi di produk dipindah **ke luar**: kotak cari (Stok, Katalog, Pengaturan), tab (Katalog, Biaya), pilihan periode (Laporan), ringkasan anggaran (Belanja, Anggaran), angka ringkasan (Anggaran).

### G5. Ikon hilang atau salah

- Ikon kaca pembesar di semua kotak cari.
- Tombol kepala: Pindai KTM (ikon kartu/pindai), Darurat (segitiga peringatan/plus, teks dan garis merah), Filter (corong).
- Beranda Tugas cepat: prototipe ikon di **ubin biru muda 40px** (kartu identitas, megafon, peringatan, labu, kotak); produk ikon telanjang dan salah arti (kaca pembesar untuk Pindai KTM, orang untuk Panggil, lonceng untuk Darurat).
- Beranda Kerjakan sekarang: prototipe labu (hampir habis) dan kalender (ED); produk kotak arsip dan jam.

### G6. Grafik jadi raksasa di layar lebar

`components/laporan/Grafik.tsx` (dan grafik lain berbasis `<svg viewBox>` dengan `width:100%`) ikut membesarkan **huruf** saat kartu melebar: label bulan dan "Batuk pilek J06.9" jadi ±24px di 1920px (screenshot Anda). Prototipe: batang HTML/CSS dengan huruf 12–14px tetap. Berlaku juga untuk grafik Anggaran dan Kunjungan per jam di Beranda.

### G7. Huruf mono

Prototipe **tidak memakai huruf mono** sama sekali. Produk memakai IBM Plex Mono (`.num`, `.code`, `.cnt`, `.fchip .n`, `.seg2 .n`, `.stepn`, `.task .n`) untuk NIM, sisa stok, ED, angka ringkasan, lencana tab. Ganti ke Manrope + `font-variant-numeric:tabular-nums`. Kode ICD tetap pil abu (`.tag t-abu`) seperti Katalog prototipe.

### G8. Kotak SEDIA ✦ (AI)

- Label "SEDIA ✦": prototipe hijau `#0E7369`, 800, 12px; produk hitam.
- Produk menempelkan kalimat "Hasil AI SEDIA. Bisa keliru…" ke **setiap** `.ai` lewat `::after`, dan di Laporan jadi dua kali. Prototipe tidak menampilkannya di kotak. Kalimat ini wajib menurut `docs/design-system/komponen.md:27` → **perlu keputusan** (lihat §5).

### G9. Tabel

Produk membungkus hampir semua tabel dengan kotak `.tbl` bergaris + kepala biru muda tebal. Prototipe: tabel polos di dalam kartu, kepala abu 12px tanpa latar, garis tipis antar baris. Gaya `table/th/td` global juga **bocor ke pratinjau cetak** Laporan: tabel di kertas jadi bersudut bulat, berlatar biru, dan huruf pertama terpotong ("'unjungan diwakilkan", "'ode ICD-10").

### G10. Data kosong, galat, dan memuat

- **Tidak ada `error.tsx`, `loading.tsx`, `not-found.tsx` sama sekali** di `src/app`. Galat server = halaman bawaan Next; pindah halaman tanpa tanda memuat.
- Keadaan kosong tidak seragam: kadang kalimat rata kiri polos, kadang kartu kosong melompong (Belanja kolom kanan kosong total), kadang rusak (TV).
- Tombol mati tanpa alasan: "Panggil berikutnya" (Beranda), "Impor data Excel lama" (Perkiraan), "Lapor rusak / ED" (Stok). Prototipe: tombol mati selalu disertai kalimat kenapa, atau tombolnya tidak ditampilkan.
- Pola prototipe untuk kosong: `.kosong{padding:24px;text-align:center;color:var(--mut)}` + satu kalimat (+ satu aksi bila ada), sesuai `pola-layar.md` §"Ilustrasi dan keadaan kosong". Untuk galat belum ada di prototipe → usulan di T0.

---

## 2. Per halaman

Urutan = seberapa jauh dari prototipe (paling parah dulu).

### Stok (`/stok`) — perlu dibangun ulang tampilannya
- Tata letak lama (tabel lebar + "Kartu stok" per baris). Prototipe: dua kolom, kiri daftar obat (`.orow`: nama + golongan·lemari, sisa tebal, tag status + kalimat, panah), kanan panel batch/ED ("Pilih obat untuk melihat batch dan kedaluwarsa"). Kartu stok **dibuang** di prototipe.
- Judul "Stok" → "Stok & opname"; kalimat bawah judul berbeda.
- Kotak cari harus di dalam kepala, dengan ikon; "Lapor rusak / ED" terlihat mati (transparan).
- **Filter rusak**: "Semua Hampir habis Pakai dulu ED ≤ 90 hari" menempel jadi satu pita tanpa jarak (gaya `.seg`/chip bentrok). Prototipe: label "Tampilkan" + pil `Perlu ditindak 7 · Hampir habis 2 · Pakai dulu (ED dekat) 4 · Lewat ED 1 · Semua obat 16`.
- Tab garis bawah → `.seg` pil dengan lencana angka.
- Angka sisa/ED pakai mono; tabel terpotong di bawah (gulir di dalam `.scroll` 520px).

### Antrean TV (`/antrean-tv`) — rusak
- Jam **menimpa** tanggal; angka "0"/"±0" **menimpa** label "masih menunggu"/"menit tunggu" (line-height/posisi salah).
- Kolom kanan tidak selebar layar (sisa ruang kosong di kanan), kartu nomor tidak sejajar dengan kepala.
- Kosong: garis putih panjang sebagai pengganti nomor, "Tidak ada" di pita tipis. Prototipe kosong belum ada → pakai "—" besar dan "Belum ada yang dipanggil", daftar Berikutnya tampil kalimat di tengah.
- Kepala kiri: prototipe dua baris "UKK Asrama Putri" + "STDI Imam Syafi'i Jember".

### Belanja obat (`/belanja`)
- Pita anggaran harus **di dalam** kepala (prototipe), bukan kotak biru terpisah.
- "+ Pengajuan rutin" biru penuh → putih seperti "+ Beli mendesak".
- Urutan kolom kiri: prototipe cari → tab (Berjalan/Giliran saya/Selesai/Semua) → dua select. Produk select dulu. Tab "Semua" terpotong di kanan.
- Kosong: kolom kanan **hilang total** saat tidak ada pengajuan. Harus ada kartu kosong: "Belum ada pengajuan. Mulai dengan + Pengajuan rutin" (+ tombol).
- Tidak sempat dicek isi berkas (data dev tidak punya pengajuan berjalan): stepper 4 langkah, kotak SEDIA kapan memesan, kartu obat "bisa kosong ±4 hari", pilihan tanggal gabungan.

### Anggaran & kas (`/anggaran`, akun keuangan)
- Lima angka ringkasan (Anggaran, Terpakai, Sisa, Belum cair, Sampai Desember) harus di pita kaca **di dalam** kepala; sekarang di luar, polos.
- Tombol "LPJ Okt belum diserahkan ›" prototipe kuning (`#FFE7B8`-an, teks coklat); produk putih.
- Kartu "Biaya pelayanan · Nov" (dengan tombol Rincian) **hilang**.
- Belanja per bulan: sakelar "Per bulan / Per kelompok obat" hilang; "Lihat sebagai tabel" jadi `<details>` hitam (prototipe tautan biru kecil → tombol).
- Buku kas: `.seg` lama bergaris kotak → `.seg` pil; "Tampilkan lebih banyak" hilang.
- Laporan pertanggungjawaban: lencana pindah ke bawah judul (prototipe di kanan judul); bulan yang sudah diserahkan tampil "Lihat" (putih), produk semua "Susun & serahkan" biru (cek datanya juga).
- Anggaran & pencairan: prototipe stepper 3 titik (Ditetapkan → Dibagi per bulan → Cair dari pusat); produk daftar centang teks. "Atur anggaran" dan "+ Catat" harus di kanan judul.
- Batas persetujuan: produk memakai kapsul bergaris aneh "Batas talangan: tidak dibatasi" + baris berkotak. Prototipe: 3 baris kunci–nilai + tombol "Ubah" di kanan judul.

### Biaya pelayanan (`/biaya`)
- Tab (Ringkasan · Cek keuangan ✦ · Per kunjungan · Persediaan & LPJ) harus `.seg` di dalam kepala, bukan garis bawah di luar.
- **Kartu Periode rusak**: dua input tanggal selebar penuh bertumpuk, "–" di baris sendiri, tombol "Terapkan". Prototipe satu baris: "Periode [tgl] – [tgl]" kiri, pil `Hari ini · 7 hari · Bulan ini` kanan, langsung berlaku tanpa tombol.
- Hilang: tombol "Tarif & BHP di Pengaturan ›" di kotak memo, baris "Sisa anggaran 2026" di Perkiraan biaya, tautan "Cara menghitung · per kelompok penyakit".
- Batang biaya per kelompok: prototipe tanpa rel abu, angka abu kecil; produk angka tebal hitam.

### Laporan (`/laporan`)
- Pilihan periode (Bulan/Triwulan/Tahun + bulan + dibanding) harus di dalam kepala, `.seg` pil, langsung berlaku. Produk: kartu putih terpisah, `.seg` lama, tombol "Terapkan".
- Tanya laporan: 4 pertanyaan siap pakai prototipe tombol putih huruf gelap; produk tautan biru bergaris tepi.
- Grafik raksasa di layar lebar (G6).
- Penyakit terbanyak: prototipe "Batuk pilek" + pil kode `J06.9`, angka kanan "67 · 29%"; produk kode menempel di nama, angka di samping batang.
- "Lihat sebagai tabel": prototipe tautan biru tebal; produk `<details>` hitam.
- Pratinjau cetak: tombol "PDF" + "Cetak" (produk satu "Cetak / PDF"); input "Kepada" tampil mentah (tinggi 28, tanpa radius); tabel di kertas rusak (G9); penanda tangan "Keuangan kampus" mestinya nama orangnya.
- Kotak AI dua kali kalimat peringatan (G8).

### Perkiraan (`/perkiraan`)
- Di data dev tampil "Perkiraan SEDIA belum aktif · Klinik Anda baru punya data **0 bulan**", padahal seed ramai punya kunjungan 75 hari → **cek hitungan bulan data** (mungkin bug, bukan tampilan).
- Judul: prototipe "Perkiraan kunjungan & kebutuhan" + kalimat; produk "Perkiraan kebutuhan" tanpa kalimat.
- Tombol "Impor data Excel lama" mati tanpa alasan.
- Halaman penuh (strip Yang diperkirakan/Dihitung/Belajar dari/Ditambah, kartu per penyakit, Artinya untuk UKK, Analisis heatmap, Seberapa tepat, Cara SEDIA menebak) **belum bisa dibandingkan** sampai data aktif.

### Catatan aktivitas (`/aktivitas`)
- **Data mentah bocor ke layar**: user-agent browser utuh ("Mozilla/5.0 (X11; Linux…"), nama kolom (`diterima_sendiri: false`, `status: SIAP_PAKAI → PERLU_DIPAKAI_DULU`), "—" untuk nilai kosong, rupiah tanpa titik ("Rp 15000000"). Prototipe: kalimat manusia ("Ns. Laila masuk dari PC UKK", "Belum diganti → Diganti transfer · Rp 40.500").
- Avatar huruf "L"/"W" → inisial dua huruf "LR"/"WJ", warna beda per orang.
- Tidak ada batas: 72 catatan sekaligus. Prototipe "20 dari 20 catatan" (+ muat lebih).
- "Semua catatan" tab garis bawah → `.seg`; tombol "Cari" tidak ada di prototipe (cari langsung saat mengetik); "Filter" tanpa ikon corong; Linimasa/Tabel `.seg` lama.

### Beranda (`/beranda`)
- Kepala: ikon cari, ikon Pindai KTM & Darurat hilang; gradasi produk lebih gelap di kiri.
- Kerjakan sekarang: tombol aksi biru penuh → prototipe putih kecil (`Tinjau usulan`, `Lihat stok`); ikon salah (G5).
- Tugas cepat: ikon tanpa ubin dan salah (G5).
- Hari ini: prototipe 4 ubin bergaris dengan angka 24px tebal; produk angka telanjang dalam grid.
- Kunjungan per jam kosong: garis putus aneh di jam 08.
- Antrean kosong: tombol mati "Panggil berikutnya" → sembunyikan, cukup kalimat + tombol "Pindai KTM"/"Kunjungan darurat".
- Kotak SEDIA: label hitam, peringatan menempel (G8).

### Pemeriksaan (`/pemeriksaan`)
- Darurat turun ke bawah / kotak cari naik ke samping judul di layar lebar (G4) — **masalah di screenshot Anda**.
- Ikon cari, ikon Pindai KTM, Darurat merah + ikon hilang.
- Tab Menunggu/Selesai/Dilewati: "Dilewati" terpotong dan muncul **batang gulir horizontal** di bawah tab (`.seg2{overflow-x:auto}`); lencana mono. Prototipe muat 3 tab dengan lencana.
- Kartu Antrean: tombol "Panggil A-07" di kanan judul (prototipe) hilang saat ada antrean? **belum dicek** (data dev kosong).
- Kosong kanan: "Antrean kosong" sudah ada, rata kiri; samakan ke `.kosong` tengah + aksi.

### Katalog (`/katalog`)
- Tab Penyakit/Obat/Pemasok + kotak cari harus **di dalam** kepala (prototipe), tab `.seg` putih-di-kaca; produk di luar, garis bawah, cari tanpa ikon, lebar 560.
- Kartu penyakit: lencana "✦ naik 21%" (hijau AI) dan "stabil" hilang; "8 dari 20" di kanan judul hilang.
- "Tampilkan semua (20)" teks biru → tombol putih huruf gelap.

### Pasien (`/mahasiswi`) — paling dekat
- Ikon Pindai KTM hilang; tombol kepala bergaris.
- Tabel: kotak `.tbl` + kepala biru → tabel polos (G9); nama bergaris putus → tanpa garis, baris bisa diketuk; NIM mono → Manrope.
- Angka ringkasan 26px → 22px.
- Judul "Pasien" vs "Mahasiswi": sengaja (commit b78aa01), bukan masalah.

### Pengaturan (`/pengaturan`)
- Kotak cari harus di dalam kepala dengan ikon (produk di luar, 560px).
- Menu kiri harus di dalam kartu putih (produk melayang di latar).
- Pengguna tanpa hak: prototipe tetap menampilkan pilihan (radio mati, pilihan aktif ditandai garis biru) + "Hanya Wisnu Jatmiko, S.E., M.M. yang bisa mengubah bagian ini."; produk hanya satu kalimat dan "Hanya keuangan…".
- "Riwayat versi (1)" hilang; lencana "Diatur keuangan" turun ke tengah, harus sejajar judul.

### Kios (`/kios`)
- "KTM tertinggal? Ketik NIM" bergaris bawah penuh → teks biru tebal tanpa garis.
- "Pindai KTM" biru muda → biru penuh (tombol utama).
- Kartu tidak setinggi layar (prototipe isi berada di tengah kartu penuh); "UKK Asrama Putri STDI" 16px → 22px.

---

## 3. Yang benar dan jangan diubah

Warna dasar, gradasi kepala, bayangan kartu, radius kartu 22, menu samping, bilah atas, kartu ringkasan Pasien, kartu penyakit Katalog, susunan kolom Biaya dan Anggaran secara umum. Label "Pasien" (keputusan terbaru).

## 4. Belum tercakup

- Perbandingan rinci versi HP (potretnya sudah ada: `tangkapan/*-hp.png`). Ukuran otomatis: tidak ada halaman produk yang meluber ke samping di 390px.
- Isi yang butuh data: Pemeriksaan saat ada antrean dan form kunjungan, Belanja dengan pengajuan berjalan, Perkiraan aktif, TV saat memanggil, laci profil, semua dialog.
- `halaman-baru/` di prototipe (pengaturan-akses, templat, penomoran, mahasiswa-tambah, katalog-tindakan, konfirmasi).

## 5. Keputusan (Fariq, 18 Nov 2026)

Aturan umum: **ikuti prototipe dan utamakan UX**, kecuali bentrok dengan kesepakatan backend/ML yang sudah ada (API, skema data, keluaran model). Bila bentrok, pertahankan perilaku backend/ML, ikuti prototipe untuk tampilannya, dan catat di laporan.

1. **Kalimat peringatan AI**: ikut prototipe, label "SEDIA ✦" saja. Bila `docs/06-ai-spec.md` atau `docs/08-acceptance.md` mewajibkan kalimat itu (kesepakatan sisi AI), tampilkan **sekali** sebagai satu baris kecil di kotak, jangan dobel.
2. **Kartu stok**: tombol per baris dibuang (ikut prototipe). API `kartu-stok` tetap ada; riwayat masuk–keluar boleh tampil di panel kanan batch bila prototipe memberi tempat.
3. **Tombol "Terapkan"**: dihapus. Periode langsung berlaku saat diubah (ganti URL).

---

## 6. Hasil perbaikan (T0–T11)

Perbandingan HP (390px) T11: kepala, tab `.seg`, tombol, kartu, dan tabel sudah sejajar prototipe di 14 halaman; tidak ada halaman yang meluber ke samping. Selisih HP yang tersisa: bilah atas produk (judul halaman + titik status + lonceng + avatar) tidak ada di HP prototipe; tabel silang Biaya lebih lebar dari kartu di HP (kolom Total tergulir ke samping, di prototipe membungkus); data dev berbeda dari data contoh prototipe (jumlah dan angka), jadi panjang halaman tidak sama; overlay "N" di potret adalah indikator dev Next, bukan produk. Potret akhir: `tangkapan-sesudah/<halaman>-1440|1920|hp.png`.

Per tugas (selesai / belum bisa, butuh data atau backend / bentrok backend-ML):

- **T0**: komponen prototipe dipindah ke `sedia.css`. T11 menambah: aturan `.hero .seg` kaca satu kali di `sedia.css` (salinan di biaya/katalog/perkiraan dihapus), ikon `trash` di `shell/Ikon.tsx` dipakai Belanja/Draf.
- **T1** (1bfb4e2) Stok. Belum: chip Lewat ED, golongan-lemari, cari no. batch, tombol karantina/koreksi/lapor.
- **T2** (14f504f). Kepala kampus tidak punya kolom data.
- **T3** (570d6e1) Belanja. Pilihan tanggal gabungan: API saran tidak menerima tanggal. Tag "bisa kosong" butuh waktu kirim pemasok. Tanpa WhatsApp dan "Dari mana angka". Draf tidak dikelompokkan.
- **T4** (69fd992) Anggaran/Biaya. Dua baris batas persetujuan "Belum tersedia". Per kelompok obat memakai biaya terpakai. Tanpa Lihat nota.
- **T5** (cff0c70). Tanpa tautan cara menghitung per penyakit.
- **T6** (37be132) Laporan. Penanda tangan keuangan tetap generik.
- **T7** (f471677) Aktivitas. Kalimat tersimpan tidak diubah (append-only).
- **T8** (1516db7) Beranda/Pemeriksaan. Tanpa baris Terakhir di kartu Berikutnya, tanpa Ingatkan; form kunjungan belum dibandingkan visual.
- **T9** (51d1220) Katalog/Pengaturan/Pasien/Kios. Lencana "naik n%" butuh tren per penyakit dari ML. Riwayat versi Batas belum ada. Batas versi aktif masih dialog.
- **T10** (734d325) Perkiraan. Akar "0 bulan": worker belum dijalankan di dev, bukan bug. Selisih lanjutan: strip 4 kotak, kartu per penyakit + sparkline, grafik 640px, heatmap, "Artinya untuk UKK", "Seberapa tepat", "Cara SEDIA menebak", tata letak dua kolom.
- **T11**: rapi duplikasi CSS/ikon, lintasan HP, bagian ini.
