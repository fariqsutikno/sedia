# Laporan

- Berkas sumber: `sedia-prototipe/mockup/halaman/laporan.html` (311 baris; `<title>` "Laporan · SEDIA", `:4`). Memakai `aset/sedia.js`, `aset/kop-stdi.png` (kop surat, `:72`).
- Peran yang boleh: `laila sari` = Perawat dan Keuangan (`index.html:144`).
- Grup menu: **Data** (grup dibuka oleh "Laporan", berisi Laporan dan Katalog; `index.html:150`). Tab bawah HP hanya untuk Keuangan: Beranda, Belanja, Anggaran, **Laporan** (`UTAMA_HP.sari`, `index.html:151`). Perawat membuka lewat menu samping atau aksi cepat Beranda "Buka laporan" (`beranda.html:149, 160, 194`).
- Rute Next.js usulan: `/laporan` (belum ada di kode; Rencana 5).
- Halaman membaca data. Satu-satunya "tulis" adalah mengunduh berkas ke perangkat pengguna. Tidak ada catatan aktivitas dari halaman ini.

Keputusan pemilik (13 Nov, `audit-prototipe-vs-kode.md` bagian 9) yang berlaku:
- Dibangun penuh mengikuti prototipe, dua peran bawaan sebagai data, tanpa `if peran === 'laila'` (butir 1, 9).
- "Hampir habis" memakai ROP (`stok_tersedia ≤ titik_pesan`), bukan 14 hari tetap seperti di prototipe `:220` (butir 6).
- Label "Mahasiswi", "kamar", "asrama" per fasilitas (butir 9). Di halaman ini: "Asrama Putri" di kop surat, "kamar" di catatan privasi.
- Tanya laporan: AI-7, LLM memetakan pertanyaan ke templat; angka dari server (audit bagian 5 dan 10 #13).

## 1. Tujuan dan JTBD

| Kode | JTBD (`analisis-ux.md:78-104`) | Yang melayani di halaman |
|---|---|---|
| K4 | Keuangan: saat yayasan minta laporan, bertanya dengan kalimat biasa dan langsung dapat laporan; laporan keluar ≤ 30 detik | Kotak "✦ Tanya laporan", pratinjau cetak berkop, PDF dan Cetak |
| K2 | Keuangan: tahu sudah terpakai berapa, ke mana, dan berapa terbuang | Tab "Obat & stok": Pemakaian obat, Keadaan stok, Biaya pelayanan |
| K6 | Keuangan: sebaran biaya | Sebagian: biaya per kunjungan rata-rata. Histogram per mahasiswi **tidak ada** di halaman ini |
| D1 | Perawat dan keuangan: data penyakit dan obat bisa keluar sebagai Excel | Unduh tabel (CSV) dan grafik (PNG) hasil Tanya laporan |
| K8/KU-5 | Keuangan: bukti pertanggungjawaban dana per periode | Tab "Pertanggungjawaban" (hanya tautan dan status; LPJ disusun di Anggaran & kas) |
| T1 | Percaya pada angka | Kalimat kesimpulan di tiap kartu, pembanding periode, "Bisa salah; cek angka di tabel." |

Aturan `konsep-solusi.md` §9 "Laporan" (L-1, L-2, L-3): tiap bagian dibuka satu kalimat kesimpulan dan pembanding; grafik bersumbu; Tanya laporan menampilkan contoh pertanyaan dan menolak dengan sopan yang tak bisa dijawab.

## 2. Tata letak

Wadah `.wrap` padding 16px 20px 40px (`:19`). Urutan dari atas:
1. Kepala biru (`.hero`) berisi judul, tombol LPJ (Keuangan), dan baris pemilih periode (`.per`).
2. Kotak ✦ Tanya laporan (hijau muda, satu baris yang membungkus).
3. Hasil Tanya laporan (hanya bila ada pertanyaan), kartu sendiri di atas tab.
4. Bilah tab (garis bawah, tab terpilih bergaris biru 3px).
5. Isi tab.

**Isi tab Kunjungan & penyakit dan Obat & stok** (`.gB`, `:86`): dua kolom `minmax(0,1fr)` dan `minmax(0,500px)`, jarak 16px. Kiri: tumpukan kartu. Kanan: **Pratinjau cetak** menempel (`position:sticky; top:12px`, `:87`).
**Hasil Tanya laporan**: sama, dua kolom: kiri kartu hasil, kanan pratinjau cetak.
**Tab Pertanggungjawaban**: satu kartu penuh, tanpa pratinjau.

| Lebar | Perubahan | Baris |
|---|---|---|
| ≤ 1000px | `.gB` satu kolom; pratinjau tidak menempel dan turun di bawah kartu | `:96` |
| ≤ 760px (HP) | `.wrap` padding 10px 12px 40px; judul hero 20px; tombol LPJ selebar penuh dan di tengah; seg Bulan/Triwulan/Tahun selebar penuh, tombol sama lebar; pilihan periode dan pembanding masing-masing selebar penuh; `.angka` 2 kolom (desktop 4); baris batang mendatar: label dan angka di baris 1, batang di baris 2 selebar penuh; tombol kecil minimal 44px | `:97-103` |
| Bilah tab | bergulir ke samping, bilah gulir disembunyikan | `:90` |

Titik 899px tidak dipakai di halaman ini; hanya 760px dan 1000px.

Kertas pratinjau: rasio 1414:2000 (A4), latar `kop-stdi.png` penuh; ukuran huruf memakai satuan kontainer (`cqw`) sehingga isi mengecil sebanding lebar (`:72`). Font kertas: Open Sans. Font halaman: Manrope.

## 3. Isi per bagian

### 3.1 Kepala (`kepala`, `:190-196`)
- `h1` "Laporan"; sub "Kunjungan, penyakit, dan obat · dari catatan pemeriksaan dan stok".
- Kanan atas, **hanya Keuangan**: tombol kuning `hbtn hkuning` "LPJ ${bulan} belum diserahkan ›" (contoh "LPJ Okt belum diserahkan ›"), menuju Anggaran & kas.
- Bilah periode (`.per`, latar putih transparan):
  1. Kelompok tombol "Bulan", "Triwulan", "Tahun" (`role="group"`, `aria-label="Jenis periode"`). Terpilih: putih, teks biru.
  2. Pilihan periode (`aria-label="Pilih periode"`), isi tergantung jenis:
     - Bulan: "Januari 2026" … "Oktober 2026" (10 butir; Nov berjalan tidak ikut).
     - Triwulan: "Triwulan I (Jan–Mar)", "Triwulan II (Apr–Jun)", "Triwulan III (Jul–Sep)", "Triwulan IV (Okt, berjalan)".
     - Tahun: "2026 (Jan–Okt)".
  3. Teks kecil "dibanding".
  4. Pilihan pembanding (`aria-label="Bandingkan dengan"`): butir pertama "Periode sebelumnya", lalu semua periode jenis itu selain yang sedang dipilih. Untuk Tahun: nonaktif dengan satu butir "Jan–Okt 2025".
- Nilai awal halaman: Bulan, Oktober 2026, pembanding "Periode sebelumnya", tab Kunjungan & penyakit (`awal()`, `:133`).

### 3.2 Kotak "✦ Tanya laporan" (`barTanya`, `:256-258`)
Satu baris `.ai` (hijau muda), selalu tampil di bawah kepala, di atas hasil dan tab:
- Label "✦ Tanya laporan".
- Isian cari (`type=search`, `aria-label="Pertanyaan laporan"`, placeholder "mis. obat paling banyak keluar bulan ini", tinggi 44px, melebar). Enter = kirim.
- Tombol biru "Buat laporan".
- Baris contoh (membungkus ke baris sendiri), 4 tombol kecil persis: "10 besar penyakit", "Obat paling banyak keluar", "Surat istirahat dan rujukan", "Kunjungan per bulan dibanding 2025"; lalu teks kecil abu: "Dihitung di server UKK; data tidak dikirim keluar."

### 3.3 Hasil Tanya laporan (`hasilTanya`, `:259-266`)
Tampil di atas tab bila sudah ada pertanyaan.

**Bila pertanyaan tak bisa dijawab** (satu kartu satu baris, tombol tutup di kanan):
- Menyebut kamar/nama/siapa: tebal "Tidak bisa dijawab." lalu abu "Laporan tidak menyebut nama atau kamar supaya tidak menunjuk orang."
- Tidak cocok templat mana pun: tebal "Belum bisa dijawab." lalu abu "SEDIA baru bisa menjawab soal penyakit, obat keluar, surat & rujukan, dan kunjungan per bulan."
- Tombol "✕ Tutup" (kecil, `aria-label="Tutup hasil"`).

**Bila bisa dijawab** (grid `.gB`):
- Kiri, kartu: `h2` "${judul templat}" diikuti label hijau "✦ SEDIA"; kanan atas "✕ Tutup".
- Kotak `.ai`: kalimat jawaban + " Bisa keliru, keputusan tetap pada Anda." (kecil abu).
- Baris kendali: pilihan "Grafik" / "Tabel" (`aria-label="Tampilkan sebagai"`; awal Grafik), dan di kanan satu tombol kecil: bila Grafik "Unduh grafik (PNG)", bila Tabel "Unduh tabel (Excel/CSV)".
- Isi: grafik SVG, atau tabel `.tbl`.
- Catatan kecil abu: "${periode} · mentahan ${PNG|CSV}; dokumen berkop di samping." (periode = "Jan–Okt 2026" untuk templat tren, selain itu nama periode terpilih).
- Kanan: Pratinjau cetak jenis "tanya".

Empat templat (`TANYA`, `:247-251`), urutan ini:

| Kunci | Judul (`h2` dan tombol contoh) | Kalimat jawaban | Kolom tabel | Grafik |
|---|---|---|---|---|
| `penyakit` | 10 besar penyakit | "${penyakit teratas} paling banyak (${kasus} kasus dari ${kunjungan} kunjungan)." | Kode · Penyakit · Kasus · % | batang mendatar 10 penyakit, label kanan "${kasus} kasus" |
| `obat` | Obat paling banyak keluar | "${obat} paling banyak keluar (${jumlah} ${satuan})." | Obat · Keluar · Satuan · Nilai (Rp) | batang mendatar 8 obat urut jumlah keluar, label "${jumlah} ${satuan}" |
| `surat` | Surat istirahat dan rujukan | "${surat} surat istirahat (${hari} hari) dan ${rujuk} rujukan dari ${kunjungan} kunjungan." | Jenis · ${periode terpilih} · ${nama pembanding}; baris Surat istirahat, Dirujuk, Diwakilkan | kolom berkelompok 3 jenis, dua seri: "Periode ini" dan "Pembanding" |
| `tren` | Kunjungan per bulan dibanding 2025 | "Jan–Okt 2026: ${jumlah 2026} kunjungan, ${naik/turun/sama dengan} 2025." | Bulan · 2026 · 2025 (10 baris Jan–Okt) | kolom berkelompok 10 bulan, seri "2026" dan "2025" |

Contoh dengan data contoh, periode Oktober 2026: penyakit "Batuk pilek paling banyak (67 kasus dari 231 kunjungan)."; obat "Parasetamol 500 mg paling banyak keluar (601 tablet)."; surat "21 surat istirahat (29 hari) dan 4 rujukan dari 231 kunjungan."; tren "Jan–Okt 2026: 1.625 kunjungan, naik 9% dari 2025."

Cara pertanyaan dipetakan (prototipe, `tanya()`, `:252`; teks dibuat huruf kecil):
1. Cocok `kamar|nama|siapa` → tolak ("Tidak bisa dijawab.").
2. Urut: `penyakit|icd|sakit apa|diagnos` → penyakit; `obat|keluar|pakai` → obat; `surat|istirahat|rujuk|wakil` → surat; `kunjung|bulan|tren|banding|tahun lalu` → tren.
3. Tak ada yang cocok → "Belum bisa dijawab."

### 3.4 Bilah tab (`TAB`, `:298`, `:307`)
`role="tablist"`, tombol `role="tab"` dengan `aria-selected`. Tab terpilih awal: "Kunjungan & penyakit".

| Tab | Label persis | Peran |
|---|---|---|
| 1 | Kunjungan & penyakit | Perawat, Keuangan |
| 2 | Obat & stok | Perawat, Keuangan |
| 3 | Pertanggungjawaban | **Hanya Keuangan** (tab disembunyikan untuk Perawat) |

### 3.5 Tab Kunjungan & penyakit (`:301`)
Kiri berurutan: kartu **Kunjungan & penyakit**, kotak **✦ SEDIA**, kartu **Penyakit terbanyak**. Kanan: Pratinjau cetak jenis "kunjungan".

**Kartu "Kunjungan & penyakit"** (`kartuKunjungan`, `:199-204`)
- `h2` "Kunjungan & penyakit"; kanan label biru `t-biru` nama periode.
- Kalimat kesimpulan (15px): "**${jumlah} kunjungan**, ${naik N% dari / turun N% dari / sama dengan} ${nama pembanding} (${jumlah pembanding}). Terbanyak **${penyakit teratas}** (${persen}%)." Contoh Oktober: "231 kunjungan, naik 13% dari September 2026 (205). Terbanyak Batuk pilek (29%)."
- Empat kotak `.angka` (4 kolom, HP 2): "Kunjungan", "Surat istirahat", "Dirujuk", "Diwakilkan". Tiap kotak: label kecil abu, angka besar 22px, di bawahnya selisih dari pembanding: "+N" kuning (`naik`) bila lebih besar, "N" dengan tanda minus hijau (`turun`) bila lebih kecil, "tetap" abu bila sama.
  Contoh Oktober vs September: 231 (+26), 21 (+3), 4 (+1), 28 (+3).
- Kecil abu: "Selisih dibanding ${nama pembanding}. Diwakilkan = obat diambilkan teman."
- Grafik batang kunjungan per bulan (`grafikKunjungan`, `:182-185`): 10 batang Jan–Okt 2026, sumbu bulan di bawah, tanpa sumbu Y. Warna: periode terpilih biru `#1F6FEB`, periode pembanding abu-biru `#8FA3BD`, lainnya biru muda `#A9C8F5`. Angka di atas batang hanya bila periode terpilih ≤ 3 bulan, untuk batang terpilih dan pembanding. Tooltip: "**${Bulan panjang}** · ${n} kunjungan" baris baru "2025: ${n}". `aria-label` "Kunjungan per bulan Jan–Okt 2026". Legenda: kotak biru + nama periode; bila pembanding berada di 2026, kotak abu + nama pembanding; teks kecil "Arahkan ke batang untuk angka 2025."

**Kotak "✦ SEDIA"** (`kartuSedia`, `:243`): label "✦ SEDIA". Isi: "${penyakit teratas} paling banyak; ${wajar di musim hujan. | di luar musim hujan.} Rujukan ${rujuk}, tidak ada lonjakan. Bisa salah; cek angka di tabel." "wajar di musim hujan." bila ada bulan periode dengan indeks musim > 1,05.

**Kartu "Penyakit terbanyak"** (`kartuIcd`, `:206-211`)
- `h2` "Penyakit terbanyak"; kanan kecil abu "kode penyakit utama (ICD-10)".
- Batang mendatar 5 penyakit (10 bila "Lihat 10 besar"): label kiri "${nama} ${kode}" dengan kode berlatar biru muda huruf monospace; batang biru (menjadi biru tua saat disorot); angka kanan "${kasus} · ${persen}%". Panjang batang = kasus / kasus teratas. Tooltip: "${nama} ${kode}: ${kasus} · ${persen}%".
- Tombol kecil: "Lihat 10 besar" ↔ "5 besar saja".
- `<details>` "Lihat sebagai tabel, dengan ${nama pembanding}": kolom Kode · Penyakit · Kasus · ${nama pembanding} · Selisih (10 baris; selisih seperti kotak angka; kasus pembanding 0 bila kode tak ada).
- Kecil abu: "Tanpa nama dan tanpa kamar, supaya tidak menunjuk orang."

### 3.6 Tab Obat & stok (`:301`)
Kiri berurutan: kartu **Pemakaian obat**, **Keadaan stok**, **Biaya pelayanan**. Kanan: Pratinjau cetak jenis "obat".

**Kartu "Pemakaian obat"** (`kartuObat`, `:213-217`)
- `h2` "Pemakaian obat"; kanan label biru nama periode.
- Kalimat: "Obat terpakai senilai **${rupiah}**, ${naik/turun/sama dengan} ${nama pembanding}. Rata-rata **${rupiah} per kunjungan**." Contoh Oktober: "Obat terpakai senilai Rp 349.700, naik 12% dari September 2026. Rata-rata Rp 1.514 per kunjungan."
- Batang mendatar 6 obat teratas menurut nilai; label kanan rupiah. Tooltip: "${obat}: ${rupiah}".
- `<details>` "Lihat sebagai tabel": Obat · Keluar ("${jumlah} ${satuan}") · Nilai · ${nama pembanding} (nilai periode pembanding); semua 8 obat urut nilai.
- Kecil abu: "Nilai = jumlah keluar × harga beli batch. Ini pemakaian, bukan belanja; belanja ada di Anggaran & kas."

**Kartu "Keadaan stok"** (`kartuStok`, `:225-230`; dibaca langsung dari stok hidup, bukan dari periode)
- `h2` "Keadaan stok"; kanan kecil abu "hari ini".
- Tabel 4 baris:
  1. "Nilai stok di lemari" · tebal rupiah (jumlah batch belum lewat ED × harga beli).
  2. "Hampir habis" · label kuning "${n} obat".
  3. "Lewat ED, dikarantina" · "${n} batch · ${rupiah}" (jumlah × harga batch yang sudah lewat ED dan masih ada isinya).
  4. "Opname ${tanggal}" · "${n} selisih · ${rupiah}" (contoh "Opname 31 Okt 2026 · 2 selisih · Rp -6.200").
- Kecil abu: "Hampir habis: ${nama, nama} atau 'tidak ada'. Buka Stok ›" (tautan "Buka Stok ›" ke Stok).

**Kartu "Biaya pelayanan"** (`kartuBiaya`, `:232-236`; bulan berjalan)
- `h2` "Biaya pelayanan"; kanan kecil abu "November berjalan".
- Tabel 5 baris: "Biaya obat" (tebal), "Biaya layanan (bahan habis pakai)", "Obat rusak/kedaluwarsa", "Nilai persediaan akhir", "*Nilai jasa perawat (memo)*" (miring, baris dan angka).
- Kecil abu: "${n} pelayanan gratis. Rincian biaya ›" (tautan ke Biaya pelayanan).

### 3.7 Tab Pertanggungjawaban (`kartuLpj`, `:238-241`; hanya Keuangan)
- `h2` "Pertanggungjawaban dana"; kanan label kuning "${bulan} belum diserahkan" (contoh "Okt belum diserahkan").
- Kecil abu: "LPJ bulanan untuk atasan UKK dan yayasan disusun di Anggaran & kas dari buku kas dan nota, supaya angkanya satu sumber."
- Tabel 3 baris (terbaru dulu): "**Okt 2026**", "**Sep 2026**", "**Agu 2026**"; kanan label: bila bulan itu belum diserahkan "Belum diserahkan" kuning, selain itu "Diserahkan" hijau. Di contoh hanya Okt yang belum.
- Tombol biru "Buka LPJ di Anggaran & kas ›".

### 3.8 Pratinjau cetak (`pratinjau`, `:293-295`)
Kartu kanan, tiap tab/hasil punya jenis dokumen sendiri.
- `h2` "Pratinjau cetak"; kanan dua tombol kecil: "PDF" dan "Cetak" (biru).
- Isian "Kepada" (`label` "Kepada" tebal kecil abu; teks; nilai awal "Atasan UKK dan Yayasan"). Mengetik langsung mengubah nama di kertas dan di isian "Kepada" di tempat lain, tanpa menggambar ulang halaman.
- Kertas (`kertasHtml`, `:277-291`):
  - Kop `kop-stdi.png` penuh.
  - Kanan atas: "UNIT KESEHATAN KAMPUS" (biru tua, tebal) dan di bawahnya "Asrama Putri" (emas). Label per fasilitas.
  - Judul tengah bergaris bawah, di bawahnya "No. LP-UKK/2026/${bulan terakhir periode 2 digit}/${01|02|03} · ${periode}". 01 = kunjungan, 02 = obat, 03 = tanya. Untuk periode Tahun bulan terakhir = 10.
  - "Kepada Yth. ${isian Kepada}".
  - Isi per jenis (di bawah).
  - Tanda tangan dua kolom: kiri "Mengetahui," "Keuangan kampus", ruang kosong, "**Wisnu Jatmiko, S.E., M.M.**" (garis bawah). Kanan "Jember, 9 November 2026" "Perawat UKK," kotak bergaris dengan ikon centang dan teks "Ditandatangani secara elektronik" baris baru "9 November 2026, 10.05 WIB", lalu "**Ns. Laila, S.Kep.**" (garis bawah).

Isi kertas per jenis:

| Jenis | Judul | Isi |
|---|---|---|
| kunjungan (tab Kunjungan & penyakit) | LAPORAN KUNJUNGAN DAN PENYAKIT | Tabel: kepala kosong · ${periode} · ${pembanding}; baris Jumlah kunjungan, Surat keterangan istirahat, Dirujuk, Kunjungan diwakilkan. Lalu tebal "Sepuluh penyakit terbanyak" dan tabel Kode ICD-10 · Penyakit · Kasus · % (10 baris) |
| obat (tab Obat & stok) | LAPORAN PEMAKAIAN OBAT DAN STOK | Kalimat "Obat terpakai ${rupiah} untuk ${kunjungan} kunjungan (${pembanding}: ${rupiah})." Tabel Obat · Keluar · Nilai (8 baris). Tebal "Keadaan stok per 31 Oktober 2026". Tabel: Nilai stok · Hampir habis (daftar nama) · Lewat ED (dikarantina) ("${nama} ${jumlah}" dipisah koma) · Selisih opname ${tanggal} |
| tanya (hasil Tanya laporan) | LAPORAN ${JUDUL TEMPLAT HURUF BESAR} | Kalimat jawaban, lalu grafik atau tabel sesuai pilihan Grafik/Tabel. No. memakai "Jan–Okt 2026" untuk templat tren |

Bagian stok di kertas tetap per 31 Okt 2026 (nilai tetap `STOK`, `:128`), tidak mengikuti stok hidup (`:219`). Lihat bagian 13.

## 4. Tombol dan aksi

Semua peran sama, kecuali kolom Peran.

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| Bulan / Triwulan / Tahun | Kepala, `.per` (`:193`) | Keduanya | Selalu | Ganti jenis periode; pembanding dikosongkan (kembali "Periode sebelumnya"); periode terpilih otomatis: Bulan → Oktober 2026, Triwulan → Triwulan III (Jul–Sep), Tahun → 2026 (Jan–Okt); gambar ulang semua kartu, hasil Tanya, pratinjau |
| (pilihan) Pilih periode | Kepala (`:194`) | Keduanya | Selalu | Ganti periode; bila sama dengan pembanding terpilih, pembanding dikosongkan; gambar ulang |
| (pilihan) Bandingkan dengan | Kepala (`:196`) | Keduanya | Nonaktif untuk Tahun | "Periode sebelumnya" atau periode pilihan; gambar ulang |
| LPJ ${bulan} belum diserahkan › | Kepala kanan (`:192`) | Keuangan | Hanya tampil untuk Keuangan (halaman Anggaran & kas hanya boleh untuk Keuangan, `index.html:140`) | Pindah ke Anggaran & kas |
| Kunjungan & penyakit / Obat & stok / Pertanggungjawaban | Bilah tab (`:307`) | Perawat, Keuangan; "Pertanggungjawaban" hanya Keuangan | Selalu | Ganti tab, gambar ulang. Tab tidak menyimpan scroll |
| (isian) Pertanyaan laporan; Enter | Kotak Tanya (`:257`) | Keduanya | Selalu | Sama dengan "Buat laporan" |
| Buat laporan | Kotak Tanya (`:257`) | Keduanya | Selalu | Bila isian kosong: toast "Tulis pertanyaan dulu." dan berhenti. Selain itu pertanyaan dipetakan ke templat (3.3); hasil tampil di atas tab |
| 10 besar penyakit | Contoh, kotak Tanya (`:258`) | Keduanya | Selalu | Isian terisi "10 besar penyakit", templat penyakit |
| Obat paling banyak keluar | idem | Keduanya | Selalu | Templat obat |
| Surat istirahat dan rujukan | idem | Keduanya | Selalu | Templat surat |
| Kunjungan per bulan dibanding 2025 | idem | Keduanya | Selalu | Templat tren |
| ✕ Tutup | Kartu hasil (`:259`) | Keduanya | Ada hasil | Hasil ditutup, isian dikosongkan |
| Grafik / Tabel | Kartu hasil (`:263`) | Keduanya | Ada hasil | Ganti tampilan hasil dan isi kertas; pilihan tetap sampai halaman dimuat ulang |
| Unduh grafik (PNG) | Kartu hasil, saat Grafik (`:264`) | Keduanya | Tampilan Grafik | Mengunduh `grafik-${kunci}.png`: SVG digambar ke kanvas 2×, latar putih. Toast "Grafik diunduh (PNG)." |
| Unduh tabel (Excel/CSV) | Kartu hasil, saat Tabel (`:264`) | Keduanya | Tampilan Tabel | Mengunduh `laporan-${kunci}.csv` (BOM UTF-8, pemisah titik koma, tiap sel diapit tanda kutip ganda, kutip dalam sel digandakan). Toast "Tabel diunduh (CSV, bisa dibuka di Excel)." |
| PDF | Pratinjau cetak (`:293`) | Keduanya | Selalu | Prototipe: toast "Unduh PDF (contoh, tidak diunduh)". Versi asli: lihat bagian 10 |
| Cetak | Pratinjau cetak (`:293`) | Keduanya | Selalu | Prototipe: toast "Cetak (contoh, tidak dicetak)". Versi asli: lihat bagian 10 |
| (isian) Kepada | Pratinjau (`:294`) | Keduanya | Selalu | Menulis ulang nama penerima di kertas dan semua isian "Kepada"; tidak menggambar ulang halaman; nilai bertahan antar tab selama halaman terbuka |
| Lihat 10 besar / 5 besar saja | Kartu Penyakit terbanyak (`:209`) | Keduanya | Tab Kunjungan | Bergantian 5 dan 10 baris batang |
| Lihat sebagai tabel, dengan ${pembanding} | Penyakit terbanyak (`:210`) | Keduanya | Selalu | Buka/tutup tabel |
| Lihat sebagai tabel | Pemakaian obat (`:216`) | Keduanya | Selalu | Buka/tutup tabel |
| Buka Stok › | Keadaan stok (`:230`) | Keduanya | Selalu | Pindah ke Stok |
| Rincian biaya › | Biaya pelayanan (`:236`) | Keduanya | Selalu | Pindah ke Biaya pelayanan (boleh untuk Perawat dan Keuangan, `index.html:141`) |
| Buka LPJ di Anggaran & kas › | Tab Pertanggungjawaban (`:241`) | Keuangan | Tab terbuka | Pindah ke Anggaran & kas |
| Arahkan ke batang | Grafik dan batang mendatar | Keduanya | Penunjuk (laptop) | Tooltip gelap mengikuti kursor (teks di 3.5–3.6) |

Jumlah aksi terdata: 25 baris kendali (3 jenis periode dihitung 1 baris; 4 contoh dihitung 4 baris).

Setiap aksi pindah halaman di kerangka berpindah menu tanpa memuat ulang; di luar kerangka membuka `${halaman}.html` (`sedia.js:241`).

## 5. Dialog, laci, lembar, modal

Tidak ada dialog atau laci yang dibuka halaman ini. `.modal` ada di CSS (`:93-94`) tetapi tidak dipakai. Satu-satunya lapisan: **toast** (`.toast`, `:95`, `toast()` `:139`):
- Posisi tengah bawah, latar `var(--ink)`, teks putih, lebar maksimal 92vw.
- Satu toast pada satu waktu (toast lama dihapus); hilang sendiri setelah 3.200 ms.
- Teks yang dipakai: "Tulis pertanyaan dulu."; "Tabel diunduh (CSV, bisa dibuka di Excel)."; "Grafik diunduh (PNG)."; "Unduh PDF (contoh, tidak diunduh)"; "Cetak (contoh, tidak dicetak)".

Tooltip batang (`#tip`, `:66`, `:165-166`): kotak gelap tetap di dekat kursor, memuat HTML dari atribut `data-tip`, hilang bila penunjuk tidak di atas elemen bertanda.

Tidak ada isian yang divalidasi selain "Tulis pertanyaan dulu." Pertanyaan dipangkas spasi; panjang tak dibatasi. Isian "Kepada" tidak divalidasi; HTML di dalamnya dinetralkan (`esc`, `:138`).

## 6. Keadaan

| Keadaan | Perilaku | Baris |
|---|---|---|
| Awal | Bulan, Oktober 2026, tab Kunjungan & penyakit, tidak ada hasil Tanya, tampil Grafik, 5 besar penyakit | `:133` |
| Pembanding otomatis | Lihat 8.1 | `:154-159` |
| Tahun | Pembanding terkunci "Jan–Okt 2025"; batang pembanding tidak diwarnai | `:156`, `:196` |
| Pertanyaan ditolak | Kartu satu baris (3.3) | `:260` |
| Stok tanpa obat hampir habis | "Hampir habis: tidak ada." | `:230` |
| Lewat ED kosong | "0 batch · Rp 0" | `:228` |
| Belum ada data / klinik baru / periode tanpa kunjungan | **Tidak ditangani** (pembagian dengan nol pada persen). Lihat bagian 13 | |
| Offline | Tidak disebut di prototipe. Lihat bagian 13 | |

**Per peran:**
- Perawat: tidak ada tombol LPJ di kepala; tab "Pertanggungjawaban" tidak ada. Tab, kartu, Tanya laporan, pratinjau lainnya sama dengan Keuangan.
- Keuangan: semua tampil.
- Peran diubah saat halaman terbuka: halaman digambar ulang (`SEDIA.saatPeran`, `:310`); tab terpilih tidak diubah. Bila Keuangan berada di tab Pertanggungjawaban lalu diganti ke Perawat, kartu LPJ tetap tampil tetapi tidak ada tab yang berwarna aktif (bagian 13).
- Tab Kunjungan: isi kunjungan tidak menampilkan nama atau kamar. Hanya jumlah, kode penyakit, dan persen.
- Keuangan tidak melihat isi kunjungan per mahasiswi; halaman ini memang tidak memilikinya.

**Privasi:** "Tanpa nama dan tanpa kamar, supaya tidak menunjuk orang." (`:211`). Tanya laporan menolak pertanyaan berisi kamar, nama, atau siapa (`:252`, `:260`). Biaya pelayanan tanpa diagnosis (komentar `:231`). Aturan kelompok kecil < 5 orang dari `konsep-solusi.md` §8 tidak ada di prototipe (bagian 13).

Teks "Dihitung di server UKK; data tidak dikirim keluar." tampil di kotak Tanya.

## 7. Data

Label khusus fasilitas UKK (tulis apa adanya; di kode jadi label per fasilitas, keputusan 9 butir 3): "UNIT KESEHATAN KAMPUS" dan "Asrama Putri" (kop), "Diwakilkan = obat diambilkan teman", "kamar" (catatan privasi), "Atasan UKK dan Yayasan" (nilai awal Kepada), "Keuangan kampus", "Perawat UKK", "Wisnu Jatmiko, S.E., M.M.", "Ns. Laila, S.Kep." (penandatangan tetap di kertas), "STDI" (nama berkas kop `kop-stdi.png`).

Yang dibaca (halaman tidak menulis data). Semua tabel berkunci `klinik_id`.

| Entitas | Kolom | Contoh | Catatan |
|---|---|---|---|
| Kunjungan per bulan | bulan, jumlah; tahun lalu sebagai pembanding | 2026: 168, 194, 182, 171, 160, 92, 74, 148, 205, 231; 2025: 150, 171, 170, 158, 149, 88, 70, 139, 186, 210, 214, 190 | `KUNJ`, `KUNJ_2025` (`:117-118`). Okt 231, Sep 205, Agu 148 sama dengan Beranda. Data 2025 mulai Nov 2024 |
| Penyakit utama per kunjungan | kode ICD-10, nama di UKK | J06.9 "Batuk pilek", K30 "Maag", N94.6 "Nyeri haid", R50.9 "Demam", R51 "Sakit kepala", L30.9 "Gatal kulit", A09 "Diare", J02.9 "Radang tenggorokan", B86 "Gudik", T14.1 "Luka terbuka" | Nama dari Katalog/Pemeriksaan (`sedia.js` `KODE`; `:123`) |
| Surat keterangan istirahat | jumlah surat, jumlah hari | 21 surat, 29 hari (Okt) | Prototipe menurunkan dari porsi tetap |
| Rujukan | jumlah; tujuan | 4 (Okt); tujuan "RSD dr. Soebandi", "Puskesmas Sumbersari", "Klinik Pratama Al-Huda" | `TUJUAN_RUJUK` didefinisikan (`:125`) tetapi tidak dipakai di layar |
| Kunjungan diwakilkan | jumlah (obat diambilkan teman) | 28 (Okt) | |
| Pengeluaran obat | obat, jumlah keluar, satuan, harga beli batch | Parasetamol 500 mg · tablet · Rp 200 | `mutasi_stok` × harga `batch` |
| Obat | nama, satuan | Parasetamol 500 mg, Ambroksol 30 mg, Antasida doen, Asam mefenamat 500 mg, Klorfeniramin (CTM) 4 mg, Vitamin C 50 mg, Oralit, Omeprazol 20 mg | |
| Batch | nomor, ED (bulan), jumlah, harga beli | ORA2410 · 2026-10 · 15 · Rp 1.000 | `sedia.js:39-55` |
| Stok opname | tanggal, jumlah selisih, nilai selisih | 31 Okt 2026, 2 selisih, Rp −6.200 | |
| Pelayanan November | no, tanggal, obat, tindakan, kelompok | 125 baris contoh 2–9 Nov (`HARI_CONTOH`, `sedia.js:206`) + baris baru dari Pemeriksaan | Sumber Biaya pelayanan |
| Biaya | biaya obat, biaya layanan (bahan habis pakai), obat rusak/kedaluwarsa, nilai persediaan akhir, nilai jasa perawat (memo) | `ringkasBiaya()` | `sedia.js:220` |
| LPJ | bulan, status Diserahkan/Belum | Agu, Sep Diserahkan; Okt Belum | Dari Anggaran & kas (`LPJ_BELUM`, `:129`) |
| Pembanding bulanan | periode sebelumnya | lihat 8.1 | |

Status dan transisi: tidak ada di halaman ini. Status LPJ diubah di Anggaran & kas.

Pembaruan hidup: halaman menggambar ulang saat data bersama `stok`, `pelayanan`, `tarif-riwayat` berubah (`:309`). Kartu kunjungan, penyakit, dan pemakaian obat prototipe tidak ikut pelayanan baru (dihitung dari data tetap).

Kolom/tabel yang belum ada di skema untuk halaman ini: surat keterangan istirahat (jumlah dan hari), kunjungan diwakilkan, rujukan, LPJ per bulan, tanda tangan elektronik, riwayat unduhan.

## 8. Rumus dan aturan

### 8.1 Periode dan pembanding (`:141-162`)
- `BULAN_SELESAI` = 10 (Jan–Okt sudah tutup buku; Nov berjalan tidak ikut).
- Bulan → `[p]`. Triwulan → bulan `p×3 … p×3+2` yang < 10. Tahun → Jan–Okt.
- Pembanding:
  1. Jenis Bulan/Triwulan dan pembanding dipilih → periode itu.
  2. Jenis Tahun → Jan–Okt 2025 (nama "Jan–Okt 2025").
  3. Otomatis (periode sebelumnya): geser 1 bulan (Bulan) atau 3 bulan (Triwulan). Bila hasil < Januari 2026: pakai data 2025 (bulan + 12); nama "Desember 2025" (1 bulan) atau "Okt–Des 2025" (3 bulan).
  4. Nama pembanding otomatis: Bulan → "${Bulan panjang} 2026"; Triwulan → nama triwulan sebelumnya.
- `beda(a, b)`: `d = round((a/b − 1) × 100)`; 0 → "sama dengan"; > 0 → "naik ${d}% dari"; < 0 → "turun ${−d}% dari".
- `selisih(a, b)`: `d = a − b`; 0 → "tetap" abu; selain itu "${+ bila positif}${d}" (kuning bila positif, hijau bila negatif), format angka Indonesia.

### 8.2 Turunan dari jumlah kunjungan (`rekapK`, `:149-152`)
Prototipe menurunkan semua angka dari jumlah kunjungan `k`. **Hanya demo; versi asli menghitung dari data** (bagian 10). Rumus dan konstanta yang ada:

| Nama | Nilai | Satuan | Arti |
|---|---|---|---|
| `MUSIM` (Jan–Okt) | 1,15; 1,2; 1,1; 1; 0,95; 0,8; 0,8; 0,9; 1,05; 1,2 | pengali | Indeks ISPA musim hujan; bulan di luar tabel 1,15 |
| Porsi ICD J06.9, K30, N94.6, R50.9, R51, L30.9, A09, J02.9, B86, T14.1 | 0,24; 0,16; 0,13; 0,10; 0,08; 0,06; 0,05; 0,04; 0,03; 0,03 | pecahan kunjungan | Pembagian dasar |
| `PORSI_SURAT` | 0,09 | pecahan kunjungan | Surat istirahat |
| Hari per surat | × 1,4 | hari | Hari istirahat |
| `PORSI_RUJUK` | 0,016 (minimal 1) | pecahan | Rujukan |
| `PORSI_WAKIL` | 0,12 | pecahan | Diwakilkan |
| Pakai obat per kunjungan | Parasetamol 2,6; Ambroksol 1,3; Antasida 1,1; Asam mefenamat 0,8; CTM 0,65; Vit C 0,6; Oralit 0,12; Omeprazol 0,1 | satuan | Pemakaian |
| Harga beli | Rp 200; 250; 150; 300; 50; 100; 1.000; 500 | rupiah | Nilai |

Persamaan: `ispa = rata-rata tertimbang MUSIM`; ICD pertama `round(k × porsi × ispa)`; ICD lain `round(k × porsi × (1 − (ispa − 1) × 0,3))`; urut turun menurut kasus. Pemakaian `round(k × per-kunjungan)`; nilai = pemakaian × harga; urut turun menurut nilai.

### 8.3 Rumus yang tetap berlaku di versi asli
- Persen penyakit = `round(kasus / kunjungan × 100)`.
- Rata-rata biaya per kunjungan = nilai obat / kunjungan (`rp` dibulatkan).
- Persen "naik/turun" lihat 8.1.
- Lebar batang mendatar = nilai / nilai baris pertama (baris harus urut turun).
- Lebar batang tinggi kolom: `nilai / maks`. Sumbu Y kolom berkelompok: `maks = ceil(nilai terbesar / 50) × 50`.
- Nilai stok = jumlah batch belum lewat ED × harga beli. Lewat ED = akhir bulan ED < hari ini.
- **Hampir habis:** prototipe `HAMPIR_HABIS_HARI = 14` hari (stok / pakai harian < 14; `:220-223`). **Keputusan 6: ganti dengan ROP** (`stok_tersedia ≤ titik_pesan`).
- Nomor dokumen: `LP-UKK/2026/${bulan terakhir periode, 2 digit}/${01|02|03}`.
- Format rupiah "Rp " + angka dengan titik ribuan; format angka titik ribuan (id-ID).
- Sortir: penyakit turun menurut kasus; obat turun menurut nilai (dan, di templat obat, menurut jumlah keluar).

### 8.4 Pencocokan pertanyaan
Lihat 3.3. Ini aturan prototipe (kata kunci). Di versi asli (AI-7) pemetaan dilakukan LLM ke daftar templat yang sama, dengan kata kunci sebagai cadangan (bagian 9 dan 13).

## 9. Teks dan saran SEDIA ✦

Perbandingan dengan `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md`:

| Kartu/kalimat | Masukan | Jenis | Komponen AI |
|---|---|---|---|
| "✦ Tanya laporan" (isian, "Buat laporan", 4 contoh) | Teks pertanyaan | Prototipe: kata kunci (`:252`). Asli: LLM memetakan pertanyaan ke templat; hanya pertanyaan dan daftar nama templat yang dikirim (desain §8) | **AI-7** (LLM → templat, R5) |
| Kalimat jawaban di kotak `.ai` hasil | Hasil query templat | Templat kalimat dengan angka dari server; LLM tidak menulis angka (K13) | **AI-7** |
| Judul hasil "${templat} ✦ SEDIA" | Templat terpilih | Penanda | **AI-7** |
| Penolakan "Belum bisa dijawab." / "Tidak bisa dijawab." | Pertanyaan | Aturan (privasi kamar/nama) + tak ada templat cocok | **AI-7** (penjaga di server) |
| Kotak "✦ SEDIA" di tab Kunjungan (`kartuSedia`) | Penyakit teratas, indeks musim periode, jumlah rujukan | Aturan templat. "tidak ada lonjakan" tertulis tetap; asli perlu bendera lonjakan | **Belum ada komponen.** Terdekat: bendera outlier AI-1/AI-2 (desain §5.3 butir 6, belum jadi peringatan). Bukan AI-8 (AI-8 milik Usulan belanja) |
| Kartu Keadaan stok: "Hampir habis" | Stok, titik pesan | Rumus | **AI-3** (ROP, keputusan 6) |
| Kartu Keadaan stok: "Lewat ED, dikarantina" | Batch, ED | Aturan | **AI-4** (`batch.status`) |
| Kartu Biaya pelayanan, Pemakaian obat, Penyakit terbanyak, angka kotak | Data pelayanan | Hitungan biasa, bukan AI | — |
| Tab Pertanggungjawaban | Status LPJ | Bukan AI | — |

Frasa kejujuran yang wajib tampil: "Bisa salah; cek angka di tabel." (kotak ✦ SEDIA); "Bisa keliru, keputusan tetap pada Anda." (hasil Tanya).

Aturan privasi di AI-7 (desain §8): yang dikirim keluar hanya pertanyaan dan katalog templat; tidak pernah nama, NIK, atau baris hasil. Keterangan di layar "Dihitung di server UKK; data tidak dikirim keluar." perlu disesuaikan dengan hal ini (bagian 13).

## 10. Hanya demo dan disimulasikan

**Hanya demo, jangan dibangun:**
- Seluruh data contoh `KUNJ`, `KUNJ_2025`, `MUSIM`, `ICD` porsi, `OBAT` (pakai per kunjungan), `PORSI_SURAT`, `PORSI_RUJUK`, `PORSI_WAKIL`, `STOK`, `LPJ_BELUM` (`:112-129`).
- Penurunan angka dari jumlah kunjungan (`rekapK`).
- `TUJUAN_RUJUK` (tidak dipakai).
- Tanggal dan nama tetap di kertas: "Jember, 9 November 2026", "9 November 2026, 10.05 WIB", "per 31 Oktober 2026", "Wisnu Jatmiko, S.E., M.M.", "Ns. Laila, S.Kep." (pada `PERAN` lengkap bernama "Ns. Laila Rahmawati, S.Kep.").
- Toast "Unduh PDF (contoh, tidak diunduh)" dan "Cetak (contoh, tidak dicetak)".
- Pemuat `sedia.js?v=Date.now()` dengan komentar `ponytail:` "selalu ambil sedia.js terbaru (server statis tanpa header no-cache); berkas kecil & lokal" (`:110`).
- Tidak ada "Ganti peran" atau "Ulang contoh" di halaman ini (ada di kerangka).
- Pembaruan lewat `localStorage` event (`:309`).

**Disimulasikan, harus dibangun asli:**

| Di prototipe | Versi asli |
|---|---|
| Kunjungan per bulan, surat, rujukan, diwakilkan, ICD, pemakaian obat diturunkan dari porsi tetap | Dihitung dari data kunjungan, resep, surat, dan rujukan yang nyata per periode; nilai obat = jumlah keluar × harga beli batch |
| Periode hanya Jan–Okt 2026 | Periode dibentuk dari bulan yang sudah tutup buku menurut data; bulan/triwulan/tahun berikutnya muncul otomatis |
| Pembanding otomatis dengan data 2025 contoh | Data tahun sebelumnya yang nyata; bila tidak ada, tampilan tanpa pembanding (bagian 13) |
| "Hampir habis" 14 hari | ROP (keputusan 6) |
| Keadaan stok kertas tetap 31 Okt | Mengikuti tanggal periode atau tanggal cetak (bagian 13) |
| Opname `31 Okt 2026 · 2 selisih · Rp −6.200` | Dari stok opname terakhir yang disetujui |
| LPJ tiga bulan tetap, Okt belum | Status LPJ per bulan dari Anggaran & kas |
| Tanya laporan = kata kunci | AI-7: LLM → templat, jalur penyedia bisa diganti, penjaga server (validasi skema, hak akses, kata terlarang, cadangan templat). Saat offline: menu templat biasa |
| Tombol PDF | Menghasilkan berkas PDF dari kertas (kop, tabel, grafik, tanda tangan) dan mengunduhnya |
| Tombol Cetak | Membuka dialog cetak peramban untuk kertas, ukuran A4, kop terbawa |
| Tanda tangan elektronik (kotak "Ditandatangani secara elektronik") | Mekanisme tanda tangan asli, atau kotak dihapus bila tak ada (bagian 13) |
| Kop `kop-stdi.png` | Kop per fasilitas yang bisa diganti di Pengaturan |
| Nama penandatangan tetap | Dari pengguna Keuangan dan Perawat yang aktif |
| Unduh CSV/PNG | Sama: berkas dibuat di peramban dari hasil server |
| Grafik SVG buatan tangan | Boleh pustaka grafik; hasil harus tetap bisa diunduh PNG dan masuk kertas dengan warna tetap |

Komentar `ponytail:` di halaman ini hanya satu (pemuat skrip, `:110`). Batas lain tidak diberi komentar: lihat 8.2 (porsi tetap), dan "tidak ada lonjakan" tertulis tetap (`:243`).

## 11. Kasus tepi yang ditangani

- Periode Triwulan yang mencakup bulan setelah Oktober: bulan > Oktober dibuang (`:145`). Triwulan IV hanya berisi Oktober.
- Pembanding otomatis ke belakang melewati Januari: memakai data 2025 (`:159`).
- Jenis Tahun: pembanding terkunci dan pilihan lain tidak bisa dipilih (`:196`).
- Memilih periode yang sama dengan pembanding: pembanding dikosongkan (`:194`).
- Penyakit ke-1 dan 5/10 besar: tombol bergantian; tabel selalu memuat 10.
- Penyakit pembanding tidak ada: kasus pembanding 0 (`:206`).
- Selisih 0: "tetap" (bukan "+0"); persen 0: "sama dengan" (`:161-162`).
- Rujukan minimal 1 (`:152`).
- Bulan dengan angka kecil: angka di atas batang hanya untuk periode ≤ 3 bulan (`:184`).
- Obat pembanding tidak ditemukan: baris tabel tetap (diasumsikan selalu ada; `:216`).
- Pertanyaan menyebut kamar/nama/siapa: ditolak sebelum dicocokkan templat (`:252`).
- Pertanyaan kosong: toast, tidak berubah (`:267`).
- Isian "Kepada": HTML dinetralkan; perubahan tampil di semua kertas/isian tanpa menggambar ulang (`:294`).
- Aksesibilitas: grup periode dan tampilan berlabel, tab berperan `tab`, tombol Tutup berlabel, grafik bersumbu `role="img"` dengan `aria-label`.
- Peran Perawat: tab LPJ dan tombol LPJ tidak muncul.
- Grafik kunjungan per bulan memakai lebar relatif (`viewBox`), jadi tidak meluap di HP.
- Data bersama berubah dari tab/jendela lain: halaman digambar ulang (`:309`).

## 12. Kriteria terima

Dengan data contoh (angka asli berbeda):
- [ ] `/laporan` terbuka untuk Perawat dan Keuangan; menu di grup "Data", label "Laporan". Tab bawah HP hanya untuk Keuangan.
- [ ] Kepala: judul "Laporan", sub "Kunjungan, penyakit, dan obat · dari catatan pemeriksaan dan stok". Tombol kuning "LPJ Okt belum diserahkan ›" tampil untuk Keuangan, tidak untuk Perawat, dan membuka Anggaran & kas.
- [ ] Awal: Bulan, "Oktober 2026", "Periode sebelumnya", tab "Kunjungan & penyakit".
- [ ] Kalimat: "231 kunjungan, naik 13% dari September 2026 (205). Terbanyak Batuk pilek (29%)." Empat kotak: 231 (+26), 21 (+3), 4 (+1), 28 (+3); teks "Selisih dibanding September 2026. Diwakilkan = obat diambilkan teman."
- [ ] Grafik 10 batang: Oktober biru, September abu-biru, lainnya biru muda; angka tampil di atas dua batang itu; tooltip "Oktober · 231 kunjungan" dan "2025: 210".
- [ ] Kotak ✦: "Batuk pilek paling banyak; wajar di musim hujan. Rujukan 4, tidak ada lonjakan. Bisa salah; cek angka di tabel."
- [ ] Penyakit terbanyak menampilkan 5 baris (Batuk pilek 67 · 29%, Maag 35 · 15%, Nyeri haid 28 · 12%, Demam 22 · 10%, Sakit kepala 17 · 7%); "Lihat 10 besar" menjadi "5 besar saja"; tabel membuka 10 baris dengan kolom September 2026 dan Selisih; kalimat "Tanpa nama dan tanpa kamar, supaya tidak menunjuk orang."
- [ ] Triwulan memilih "Triwulan III (Jul–Sep)", Tahun memilih "2026 (Jan–Okt)" dengan pembanding "Jan–Okt 2025" nonaktif; Tahun: "1.625 kunjungan, naik 9% dari Jan–Okt 2025 (1.491)."
- [ ] Mengganti pembanding ke "Januari 2026" mewarnai batang Januari abu-biru; mengganti periode ke sama dengan pembanding mengosongkan pembanding.
- [ ] Tab "Obat & stok": "Obat terpakai senilai Rp 349.700, naik 12% dari September 2026. Rata-rata Rp 1.514 per kunjungan."; 6 batang obat; tabel 8 baris.
- [ ] "Keadaan stok" menampilkan 4 baris dan "Buka Stok ›"; "Biaya pelayanan" menampilkan 5 baris (baris memo miring) dan "Rincian biaya ›".
- [ ] Tab "Pertanggungjawaban" hanya untuk Keuangan; menampilkan Okt "Belum diserahkan" (kuning), Sep dan Agu "Diserahkan" (hijau), dan tombol "Buka LPJ di Anggaran & kas ›".
- [ ] Pratinjau cetak: kop, "UNIT KESEHATAN KAMPUS / Asrama Putri", "No. LP-UKK/2026/10/01 · Oktober 2026", "Kepada Yth. Atasan UKK dan Yayasan", dua tanda tangan. Mengetik di "Kepada" langsung mengubah kertas. Tab Obat memakai "…/10/02".
- [ ] Tanya laporan: "Obat paling banyak keluar" → kartu "Obat paling banyak keluar ✦ SEDIA", kalimat "Parasetamol 500 mg paling banyak keluar (601 tablet).", grafik 8 batang, pratinjau "LAPORAN OBAT PALING BANYAK KELUAR" nomor "…/03".
- [ ] Mengetik "kamar B-12" menampilkan "Tidak bisa dijawab. Laporan tidak menyebut nama atau kamar supaya tidak menunjuk orang."; mengetik "cuaca besok" menampilkan "Belum bisa dijawab. SEDIA baru bisa menjawab soal penyakit, obat keluar, surat & rujukan, dan kunjungan per bulan."; isian kosong + "Buat laporan" menampilkan toast "Tulis pertanyaan dulu."
- [ ] "Tabel" mengganti isi dan tombol unduh menjadi "Unduh tabel (Excel/CSV)"; CSV bernama `laporan-obat.csv`, terbuka di Excel dengan huruf benar dan kolom terpisah titik koma; PNG bernama `grafik-obat.png` bila Grafik.
- [ ] "PDF" dan "Cetak" menghasilkan berkas PDF dan dialog cetak sungguhan (bukan toast contoh).
- [ ] HP (≤ 760px): angka 2 kolom, batang mendatar berbaris 2, tab bergulir, pilihan periode selebar penuh, kertas di bawah kartu.
- [ ] Mengubah stok atau pelayanan di jendela lain memperbarui "Keadaan stok" dan "Biaya pelayanan" tanpa memuat ulang.
- [ ] Tidak ada nama atau kamar di halaman mana pun.

## 13. Belum jelas

1. **Tab "Pertanggungjawaban" dan peran.** Tab dan tombol LPJ hanya Keuangan. Perawat tidak melihat status LPJ. Belum jelas apakah itu benar atau hanya sederhana.
2. **Triwulan IV.** Label "Triwulan IV (Okt, berjalan)" padahal Oktober sudah tutup buku (`BULAN_SELESAI = 10`, `:115`). Pembanding otomatisnya membandingkan Oktober saja dengan Juli saja (bulan 6) tetapi menamainya "Triwulan III (Jul–Sep)" (`:157-158`). Perlu aturan untuk triwulan yang belum penuh.
3. **Periode tanpa data / klinik baru.** Persen dan "naik N% dari" membagi dengan jumlah pembanding; tidak ada penanganan nol, tidak ada teks "belum ada data". Nasib pembanding saat belum ada tahun lalu (tidak ada data 2025) tidak ditentukan.
4. **Kartu Keadaan stok dan Biaya pelayanan tidak mengikuti periode.** Keduanya "hari ini" dan "November berjalan". Kertas obat memakai stok tetap 31 Okt. Belum jelas apakah periode lama harus menampilkan stok pada akhir periode itu.
5. **Hitungan stok di kartu vs persediaan.** Kartu menghitung nilai dengan harga dari tabel `BELI` saja (obat tanpa catatan beli bernilai 0; `:222`), sedangkan "Nilai persediaan akhir" di kartu Biaya memakai `nilaiPersediaan()` dengan harga cadangan. Dua angka "nilai stok" yang berbeda.
6. **Penandatangan dan tanda tangan elektronik.** Nama penandatangan dan "Ditandatangani secara elektronik" tertulis tetap; "Ns. Laila, S.Kep." berbeda dengan nama lengkap di `PERAN` ("Ns. Laila Rahmawati, S.Kep."). Belum jelas apakah ada tanda tangan elektronik sungguhan, apakah Keuangan menandatangani laporan kunjungan/penyakit (yang berisi data kesehatan), dan dari mana tanggal tanda tangan.
7. **Kata "Mengetahui, Keuangan kampus" di laporan kunjungan/penyakit.** Laporan berisi jumlah penyakit; belum jelas apakah aturan kelompok kecil `konsep-solusi.md` §8 (< 5 orang tidak ditampilkan ke Keuangan) berlaku di tabel 10 besar penyakit dan templat Tanya laporan.
8. **Tanya laporan.** (a) Teks "Dihitung di server UKK; data tidak dikirim keluar." berbeda dengan teks konsep §8 ("Pertanyaan Anda diterjemahkan menjadi hitungan; datanya dihitung di server UKK dan tidak dikirim keluar") dan dengan fakta AI-7 bahwa teks pertanyaan dikirim ke penyedia LLM. (b) Perilaku tanpa internet ("Sedang tanpa internet, pilih laporan dari daftar", `analisis-ux.md` Jawaban 3) tidak ada di prototipe. (c) Daftar templat: audit bagian 10 #13 meminta daftar templat yang sama dengan isi Laporan baru, termasuk LPJ; prototipe hanya 4 templat dan tidak ada untuk Biaya, Stok, atau LPJ. (d) Pertanyaan yang cocok dengan beberapa templat memakai urutan kata kunci pertama; versi LLM belum ditentukan perilakunya.
9. **"tidak ada lonjakan" di kotak ✦ SEDIA** tertulis tetap. Belum ada komponen yang menghitungnya (lihat bagian 9). Belum jelas aturannya atau apakah kata itu dibuang.
10. **Hampir habis (ROP).** Keputusan 6 mengganti 14 hari dengan ROP, tetapi teks di kartu "Hampir habis" dan label "N obat" tidak berubah. Perlu dikonfirmasi satu sumber dengan Stok dan Belanja.
11. **Kop surat.** `kop-stdi.png` milik STDI. Belum jelas bagaimana kop per fasilitas diunggah dan diganti. Teks "UNIT KESEHATAN KAMPUS / Asrama Putri" tertulis di kode.
12. **Nomor dokumen** "LP-UKK/2026/…": belum jelas apakah nomor urut dokumen disimpan atau dihitung dari periode (prototipe menghitung dari bulan terakhir; dokumen kedua pada bulan yang sama bernomor sama).
13. **Perubahan peran saat tab LPJ terbuka.** Setelah diganti ke Perawat, kartu LPJ tetap tampil tanpa tab aktif (`:300`, `:307`). Perlu dipindah otomatis ke tab pertama. Perilaku itu tidak ditulis di prototipe.
14. **Isian pertanyaan yang belum dikirim hilang** saat periode atau tab diganti, karena seluruh halaman digambar ulang dari state (`:257`, `:305`).
15. **Tooltip batang hanya hover** (`:165`). Tak ada padanan sentuh; angka 2025 per bulan tidak terbaca di HP.
16. **Histogram sebaran biaya per mahasiswi (K6) dan laporan lain di `analisis-ux.md` Alur 8** (Belanja vs anggaran, Biaya per kunjungan, Perputaran stok, Kinerja pemasok, Ketepatan SEDIA, LPLPO, pratinjau SATUSEHAT) tidak ada di prototipe halaman ini. Bagian 9 `konsep-solusi.md` hanya memuat aturan, bukan layar. Tidak dibangun kecuali diputuskan.
17. **Titik pindah 899px** disebut di brief tetapi tidak dipakai di halaman ini; hanya 760px dan 1000px.
18. **Obat per kunjungan.** Kolom "Keluar" memakai satuan masing-masing (tablet, sachet, kapsul); "Vitamin C 50 mg" dan "Asam mefenamat 500 mg" muncul di daftar obat padahal asam mefenamat berstatus obat keras di Stok; belum jelas apakah obat keras ikut laporan pemakaian (prototipe: ya).
