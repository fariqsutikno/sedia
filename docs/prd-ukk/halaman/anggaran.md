# Anggaran & kas

- Berkas sumber: `sedia-prototipe/mockup/halaman/anggaran.html` (325 baris) + `aset/sedia.js` (nota, terpakai, blok BIAYA PELAYANAN). Rujukan di bawah tanpa awalan = `anggaran.html:<baris>`.
- Peran yang boleh: **hanya Keuangan** (`sari`, "Pak Wisnu"). `index.html:141` `HALAMAN` baris `anggaran` bernilai `'sari'`. Perawat tidak punya menu ini; `index.html:156,202` mengalihkan Perawat ke Beranda bila membukanya. Di kode jangan menulis `peran === 'sari'`; pakai izin "lihat Anggaran & kas".
- Grup menu: **Obat & uang** (`index.html:150` `GRUP`: header "Obat & uang" dipasang di item `belanja`; urutan menu Belanja obat · Anggaran & kas · Biaya pelayanan · Perkiraan). Menu bawah HP Keuangan: Beranda · Belanja · **Anggaran** · Laporan (`index.html:151`, label = kata pertama "Anggaran").
- Rute usulan: `/anggaran`.
- Teks tab browser: "Anggaran & kas · SEDIA" (`:4`).

**Keterkaitan dengan Belanja obat (satu model data uang, keputusan pemilik 13 Nov butir 4).** Halaman ini tidak punya data sendiri untuk belanja. Semua angka uang berasal dari model yang sama dengan `belanja.md`:

| Besaran di halaman ini | Sumber bersama | Rujukan |
|---|---|---|
| Terpakai | Σ nilai nota berkas belanja + talangan (dihitung terpakai sejak dibayar perawat) | `:156`, `belanja.html:320` |
| Komitmen | Usulan berstatus Disetujui yang belum dibelanjakan, tidak ditunda. **Halaman ini tidak menampilkannya**, tetapi `sisa` di Belanja obat mengurangkannya (`belanja.html:321-322`) | lihat bagian 13 |
| Talangan perawat | Berkas belanja jenis `talangan` (id `PB-YYMM-NN`) | `:136-139`, `belanja.html:284,515-` |
| Nota baru | `SEDIA.nota()` yang ditulis Belanja obat saat nota dicatat | `:130,156`, `sedia.js:171-173` |
| Batas talangan | Sama dengan "Batas talangan" di Belanja obat dan Pengaturan › Batas persetujuan belanja | `:274-279`, `belanja.html:253` |
| Anggaran setahun | `ANGGARAN_TAHUN` (dibaca juga Belanja obat, Biaya pelayanan, Pengaturan) | `sedia.js:136` |

Di prototipe angka-angka itu disalin di beberapa tempat dan tidak selalu sama (lihat bagian 13). Di aplikasi: **satu sumber**, halaman ini hanya membaca dan menulis dana masuk, revisi anggaran, penggantian talangan, dan LPJ.

## 1. Tujuan dan JTBD

- **K2**: "Kapan saja, saya ingin tahu sudah terpakai berapa dari anggaran obat tahun ini, ke mana, dan berapa yang terbuang."
- **K3**: saat menyusun anggaran, tahu butuh berapa dan alasannya. Di prototipe diwujudkan sebagai kartu ✦ SEDIA "Laju pemakaian" dan opsi "Ikut pola bulan ✦". (Usulan anggaran tahun depan berupa rentang dan ekspor Excel dari `konsep-solusi.md` §6.2 tidak ada di prototipe; lihat bagian 13.)
- **K4**: saat yayasan minta laporan, laporan bulanan sudah tersusun dari buku kas dan nota (kartu LPJ).
- **K1** (sebagian): sisa anggaran dan batas persetujuan yang dipakai Belanja obat.
- Keuangan juga: mencatat dana yang cair dari pusat (KU-4), mengganti uang talangan Ns. Laila (Q11), menandai LPJ diserahkan (Q12), menetapkan batas persetujuan (Q13).

Satu kalimat: "Berapa anggaran tahun ini, sudah terpakai berapa, cukupkah sampai Desember, dan apa yang harus saya tindak (ganti talangan, serahkan LPJ, catat dana cair)."

## 2. Tata letak — laptop dan HP

Urutan dari atas (`:322` `render`): kepala (hero) → dua kolom `gA`.

**Laptop (> 1000px)** — `.gA` dua kolom `minmax(0,1.6fr) minmax(0,1fr)`, jarak 16px, rata atas (`:93`, `:286` `tataLetak`).
- Kolom kiri (susunan vertikal, jarak 12px): kartu **Laju pemakaian** · kartu **Belanja per bulan / per kelompok obat** · kartu **Buku kas**.
- Kolom kanan: **Biaya pelayanan · Nov** · **Talangan perawat** · **Laporan pertanggungjawaban** · **Anggaran & pencairan** · **Batas persetujuan**.
- Hero: judul dan subjudul di kiri, dua tombol putih 48px di kanan (`.sp`, bisa turun baris). Di bawahnya panel kaca berisi 5 angka sejajar (`.ang-leg` 5 kolom sama lebar).

**≤ 1000px** (`:97`): satu kolom. Semua kartu kolom kiri tampil dulu, lalu semua kartu kolom kanan, urutan persis seperti di atas.

**≤ 760px — HP** (`:98-105`):
- Padding halaman 10px/12px; hero 16px; judul 20px.
- Tombol hero (`.hbtn`) memenuhi lebar, satu per baris, teks tidak dipotong (`flex:1 1 100%`).
- 5 angka hero jadi 2 kolom; angka kelima ("Sampai Desember") membentang dua kolom.
- Batang "per kelompok obat" (`.hb`): nama + angka di baris atas, batang di baris bawah penuh lebar.
- Tombol `.btn.sm` dan tombol segmen dinaikkan ke tinggi 44px.
- Kolom **Saldo** di tabel Buku kas disembunyikan (`.hp-x`); tersisa Tanggal · Keterangan · Masuk · Keluar.
- Dialog (`.modal`) di tengah layar, lebar maks 480px (LPJ 760px), tinggi maks 92vh bisa digulir.
- Kerangka (`index.html:85`, ≤ 899px): menu samping diganti bilah bawah; halaman ini terbuka lewat tombol "Anggaran" di bilah bawah.
- Tidak ada gaya khusus sentuh untuk grafik: tooltip grafik hanya muncul saat kursor melayang (`:199-202`, `onmouseenter`); di HP tidak ada pengganti. Lihat bagian 13.

Warna dasar: latar `#EDF4FF`, kartu putih bergradasi, biru `#1F6FEB`, ✦ SEDIA teal `#0E7369` (`--ai`), hijau `--ok #1A7239`, kuning `--kuning #8A5300`. Huruf Manrope; kertas LPJ Open Sans (`:5,70`). Aset: `aset/kop-stdi.png` (kop surat LPJ, `:70`).

## 3. Isi per bagian — urutan persis

Semua rupiah memakai `rp(n)` = `"Rp " + angka bulat dengan titik ribuan` (`:152`, contoh `Rp 612.000`). `rpJt(n)` = `"Rp " + (n/1e6) maks 2 desimal, koma desimal + " jt"` (`:153`, contoh `Rp 5,36 jt`). Angka diberi `tabular-nums`.

### 3.1 Kepala (hero) — `:170-177`

- Judul: **Anggaran & kas**
- Subjudul: "Anggaran obat 2026 (Jan–Des) dari keuangan kampus · dana cair dari pusat". Tahun mengikuti periode anggaran (Pengaturan › Periode anggaran).
- Tombol 1 (putih): **+ Catat pencairan** → dialog Catat pencairan (bagian 5.3).
- Tombol 2: bila ada LPJ belum diserahkan (`lpjBelum()` tidak kosong) → kuning (`hkuning`) berteks `LPJ ${bulan terbaru yang belum} belum diserahkan ›` (contoh "LPJ Okt belum diserahkan ›"); membuka LPJ bulan itu (`S.lpjBuka = indeks bulan terbaru yang belum`). Bila semua sudah → putih tembus (`hghost`) berteks "Laporan pertanggungjawaban ›"; membuka LPJ bulan ke-10 (Okt, `S.lpjBuka=9`).
- Lima angka (label kecil di atas, angka tebal 18px):

| Label | Angka | Rumus |
|---|---|---|
| Anggaran 2026 | `rpJt(anggaran)` | penetapan/revisi terakhir |
| Terpakai Jan–Nov | `rpJt(terpakai)` | bagian 8 R1 |
| Sisa | `rpJt(sisa)` | R2 |
| Belum cair dari pusat | `rpJt(belumCair)` | R3 |
| Sampai Desember | teks **Cukup** atau **Kurang** (tanpa warna, tanpa ikon) | `sisa ≥ butuhSisaTahun` → Cukup |

Label "Jan–Nov": bulan berjalan = November (`BULAN_BERJALAN=10`, indeks 0). Di aplikasi: "Jan–{bulan berjalan}".

Contoh seed 9 Nov: Anggaran Rp 15 jt · Terpakai Rp 9,64 jt · Sisa Rp 5,36 jt · Belum cair Rp 3 jt · Cukup.

### 3.2 Kartu "Laju pemakaian" — `:220-221`, `:183-202`

- Judul **Laju pemakaian**; di kanan tag: bila cukup → hijau `t-ok` "✓ Cukup sampai Desember"; bila tidak → kuning `t-kuning` "! Tidak cukup sampai Desember".
- **Kartu ✦ SEDIA** (kotak teal, label "✦ SEDIA", `:179-180`): `Rata-rata belanja <b>${rp(rata)}/bulan</b>. Nov–Des diperkirakan butuh <b>${rp(butuh)}</b> (musim hujan & UAS). ` lalu
  - bila `akhir ≥ 0`: `Sisa cukup; akhir Desember tersisa ±<b>${rpJt(akhir)}</b>.`
  - bila `akhir < 0`: `Kurang ±<b>${rpJt(-akhir)}</b>; ajukan tambahan.`
  Contoh seed: "Rata-rata belanja Rp 960.390/bulan. Nov–Des diperkirakan butuh Rp 2.216.417 (musim hujan & UAS). Sisa cukup; akhir Desember tersisa ±Rp 3,14 jt."
- **Grafik garis** (SVG 640×220, lebar penuh, `role="img"`, `aria-label="Terpakai kumulatif ${rp(terpakai)} dari ${rp(anggaran)}"`):
  - Sumbu Y: garis bantu dan label "0 jt", "5 jt", "10 jt", "15 jt" (tetap, `:187`); skala = 0 sampai anggaran.
  - Sumbu X: 12 bulan Jan … Des.
  - Garis putus-putus abu `#8FA3BD` (2 4): **Jatah anggaran** kumulatif per bulan (R5).
  - Garis biru penuh: **Terpakai (kumulatif)** Jan sampai Nov. Titik Jan–Okt = kumulatif `BELANJA_BULAN`; titik Nov = `terpakai()` (kumulatif sampai hari ini).
  - Garis biru putus-putus (5 4): **Perkiraan SEDIA** dari titik Nov ke titik Des; titik Des = `nyata[Nov] + max(0, perkiraanNov − talanganNov) + perkiraanDes`.
  - Bulatan biru berbingkai putih di titik Nov, dengan label `rpJt(nyata Nov)` di kirinya.
  - Melayang di atas satu bulan: garis tegak abu muda + tooltip gelap di atas grafik (bagian 3.2.1).
- **Legenda** di bawah grafik: "Terpakai (kumulatif)" · "Perkiraan SEDIA" · `Jatah anggaran (${dibagi rata | ikut pola bulan})`.

#### 3.2.1 Isi tooltip grafik (`:199-201`)
- Jan–Okt: `<b>${Bln}</b> · belanja ${rp(BELANJA_BULAN[i])}` / `Kumulatif ${rp(kum[i])}`.
- Nov: `<b>Nov</b> (berjalan) · ${rp(talanganNov)}` / `Perkiraan bulan ini ${rp(perkiraan Nov)}`.
- Des: `<b>Des</b> · perkiraan ${rp(perkiraan Des)}`.
- Semua: baris tambahan `Jatah anggaran s.d. ${Bln}: ${rp(jatahSampai(i))}`.
Tooltip rata tengah di atas bulan, `top: 30px`, tidak menangkap klik.

### 3.3 Kartu "Belanja per bulan / per kelompok obat" — `:204-218`

- Judul berubah: **Belanja per bulan** atau **Belanja per kelompok obat**. Di kanan, tombol segmen: **Per bulan** · **Per kelompok obat** (bawaan Per bulan; satu aktif berlatar putih, teks biru).
- **Per bulan**: batang tegak Jan–Nov (11 batang, `aria-label="Belanja per bulan Jan–Nov"`). Jan–Okt biru `--biru`; Nov biru muda `--biru-m` (berjalan). Nilai Jan–Okt = `BELANJA_BULAN`; nilai Nov = `talanganNov()` (R6). Batang tertinggi diberi label `rpJt`. Tiap batang punya `<title>` asli: `${Bln}${ (berjalan) untuk Nov}: ${rp(v)}`. Sudut atas membulat 4.
  Keterangan kecil: `Nov masih berjalan (baru talangan ${rp(talanganNov)}). Arahkan ke batang untuk angkanya.`
  Tabel alternatif: baris `${Bln} 2026` | `rp(v)`.
- **Per kelompok obat**: batang mendatar, baris `.hb` = nama · batang (lebar `v / terbesar × 100%`) · `rp(v)`; `title` = `${nama}: ${rp(v)}`. Urutan sesuai daftar (terbesar di atas). Tujuh kelompok (`:134`): Antibiotik · Pereda nyeri & demam · Batuk, pilek & alergi · Saluran cerna · Vitamin · Kulit · Lainnya.
  Keterangan kecil: `Termasuk obat untuk pegawai ${rp(612000)} (berobat gratis, ditanggung kampus).`
  Tabel alternatif: `nama | rp(v) | (v/total*100).toFixed(0)%`.
- Di bawah keduanya: `<details>` "Lihat sebagai tabel" (tertutup bawaan). Tombol ringkasan tinggi 32px, teks biru tebal 12px.

### 3.4 Kartu "Buku kas" — `:239-245`, `:125-132`

- Judul **Buku kas**; segmen **Semua** · **Masuk** · **Keluar** (bawaan Semua; klik mengembalikan tampilan ke 8 baris).
- Keterangan: "Uang masuk dari pusat dan keluar per nota. Terbaru di atas."
- Tabel `kas`: kolom **Tanggal** · **Keterangan** · **Masuk** (hijau `--ok`) · **Keluar** · **Saldo** (disembunyikan di HP). Satu baris per kejadian kas. Sel Keterangan: teks tebal `ket` + baris kecil abu `sub`. Sel nol dikosongkan.
- Jenis baris:
  | Kejadian | Tanggal | Keterangan | Sub | Masuk | Keluar |
  |---|---|---|---|---|---|
  | Pencairan | tanggal pencairan | keterangan yang diisi ("Pencairan pertama", dst.) | "Dari pusat" | jumlah | — |
  | Belanja rutin bulanan | `6 ${Bln} 2026` | `Belanja rutin ${Bln}` | `${tempat beli} · NT-26MM-01` | — | belanja bulan itu − talangan bulan itu |
  | Ganti talangan | `19 ${Bln} 2026` | "Ganti talangan Ns. Laila" | `Apotek Al-Falah · NT-26MM-90` | — | nilai talangan |
  | Ganti talangan Nov (sudah diganti di halaman) | "9 Nov 2026" | "Ganti talangan Ns. Laila" | `${toko} · ${nomor nota}` | — | nilai |
  | Nota baru dari Belanja obat | tanggal nota | `Belanja ${nomor berkas}` | `${toko} · ${nomor nota}` | — | nilai nota |
- Urutan: tanggal naik, dan bila tanggal sama baris **Masuk** dulu; saldo dihitung dalam urutan itu (`saldo = saldo + masuk − keluar`); tampilan dibalik (terbaru di atas) setelah disaring.
- Kaki kartu: kiri tombol **Tampilkan lebih banyak** (tambah 10 baris; hanya bila masih ada sisa), kanan `Saldo sekarang <b>${rp(saldo baris terakhir)}</b>`. Saldo sekarang selalu dari seluruh buku, bukan dari filter.

### 3.5 Kartu "Biaya pelayanan · Nov" — `:282-284`

- Judul **Biaya pelayanan · Nov**; tautan tombol kecil **Rincian ›** ke halaman Biaya pelayanan (`biaya.md`).
- Keterangan: "Gratis bagi mahasiswi & pegawai; biaya ditanggung kampus."
- Tabel 3 baris:
  1. `${n} kunjungan · biaya obat + layanan` | `rp(biaya obat + biaya layanan)` (tebal)
  2. "Rata-rata per kunjungan" | `rp((obat+layanan)/n)`
  3. "Nilai persediaan obat sekarang" | `rp(nilaiPersediaan)`
- Angka dari `SEDIA.ringkasBiaya()` (`sedia.js:220-223`), seluruh bulan berjalan. Sumber sama dengan halaman Biaya pelayanan.

### 3.6 Kartu "Talangan perawat" — `:223-229`

- Judul **Talangan perawat**; tag kanan: kuning `${n} belum diganti · ${rp(total belum diganti)}` atau hijau "Semua sudah diganti".
- Keterangan: "Belanja mendesak dibayar Ns. Laila dulu, barang langsung masuk stok, lalu diganti dari dana belanja."
- Satu kotak (`.tl`) untuk tiap talangan **belum diganti**, urutan seperti data:
  - Baris atas: **`${judul}`** · `${id}` (abu kecil); di bawahnya `${alasan} · ${toko} · nota ${nomor nota}`; di kanan nilai tebal `rp(nilai)`.
  - **Alur 2 langkah** (`.alur`): langkah 1 selesai (biru, ✓) "Dibayar perawat" + tanggal tanpa jam (teks sebelum koma pada `tgl`); langkah 2 "Diganti keuangan" — penanda berangka **2** bercincin biru dan teks "menunggu" bila belum; ✓ biru dan keterangan cara bila sudah.
  - Tombol: **Lihat nota** (kecil) dan **Ganti ${rp(nilai)}** (utama biru).
- Bila ada yang sudah diganti: `<details>` **`Sudah diganti · ${n}`** berisi tabel `<b>${judul}</b>` + `${tgl} · ${cara dan tanggal ganti}` | `rp(nilai)`.
- Data seed (`:136-139`): PB-2611-02 "Oralit & Zinc", alasan "Diare 4 orang di Asrama Saudah, malam", Apotek Al-Falah, NT-2611-01, "3 Nov 2026, 21.40", Rp 40.500, belum diganti. PB-2610-03 "Parasetamol", "Demam 6 orang, stok habis Sabtu", Apotek Al-Falah, NT-2610-903, "18 Okt 2026", Rp 35.000, "Transfer · 19 Okt". PB-2609-02 "Permetrin krim", "Gudik di Asrama Fatimah", Apotek Sejahtera, NT-2609-902, "9 Sep 2026", Rp 54.000, "Tunai · 10 Sep".

### 3.7 Kartu "Laporan pertanggungjawaban" (daftar LPJ) — `:247-251`

- Judul **Laporan pertanggungjawaban**; tag kanan kuning `${n} belum diserahkan` atau hijau "Semua diserahkan".
- Keterangan: "Tiap bulan, kepada atasan UKK dan yayasan. SEDIA menyusun dari buku kas dan nota."
- Tabel: bulan Jan sampai bulan sebelum bulan berjalan (Jan–Okt), terbaru di atas; awalnya **4 baris** (Okt, Sep, Agu, Jul). Tiap baris: **`${Bln} 2026`** (tebal) + baris kecil abu "Diserahkan ${tanggal}" atau "Belum diserahkan"; tombol kanan **Lihat** (bila sudah) atau **Susun & serahkan** (utama, bila belum).
- Tombol **Lihat bulan sebelumnya** (kecil) di bawah tabel: memperlihatkan 10 baris; tombolnya hilang setelah itu.

### 3.8 Kartu "Anggaran & pencairan" — `:231-237`

- Judul **Anggaran & pencairan**; dua tombol kecil: **Atur anggaran** dan **+ Catat**.
- **Alur 3 langkah**:
  1. ✓ **Ditetapkan** — `${rpJt(anggaran)} · ` lalu "5 Jan 2026" (penetapan awal) atau `Revisi ${n} · ${tanggal revisi terakhir}`.
  2. ✓ **Dibagi per bulan** — "rata" atau "ikut pola".
  3. **Cair dari pusat** — `${jumlah pencairan}× · ${rpJt(total cair)}`; penanda "3" (cincin biru) bila masih ada yang belum cair; ✓ (biru penuh) bila lunas.
- Batang kemajuan (`role="img"`, `aria-label="Cair ${pct} dari anggaran"`, pct satu desimal + "%"): lebar `min(cair, anggaran) / anggaran`.
- Baris: `Cair <b>${rp(cair)}</b>` kiri; `Belum cair <b>${rp(belumCair)}</b>` kanan (abu).
- Tabel pencairan sesuai urutan dicatat: tanggal | keterangan | jumlah. Seed: "12 Jan 2026 · Pencairan pertama · Rp 5.000.000", "6 Apr 2026 · Pencairan kedua · Rp 4.000.000", "14 Jul 2026 · Pencairan ketiga · Rp 3.000.000".
- Kaki: `Dana belanja di tangan <b>${rp(danaDiTangan)}</b>` + (bila ada talangan belum diganti) ` · ${rp(total talangan belum diganti)} di antaranya untuk mengganti talangan` + ".".

### 3.9 Kartu "Batas persetujuan" — `:274-279`

- Judul **Batas persetujuan**; tombol kecil **Ubah**.
- Tabel 3 baris (nilai tebal di kanan):
  - "Talangan tanpa persetujuan dulu" → label batas talangan ("Tidak dibatasi" · "Rp 100.000" · "Rp 250.000" · "Rp 500.000")
  - "Belanja perlu persetujuan pimpinan di atas" → label ("Tidak ada" · "Rp 1 jt" · "Rp 2,5 jt" · "Rp 5 jt")
  - "Peringatan bila sisa anggaran di bawah" → `rp(ambang)` (bawaan Rp 1.000.000)
- Keterangan: "Belum ada aturan kampus; bawaan tidak dibatasi. Berlaku juga di Belanja obat."

### 3.10 Lembar LPJ (dialog besar) — lihat bagian 5.5.

## 4. Tombol dan aksi

Semua tombol hanya untuk Keuangan (halaman hanya untuk Keuangan). "Catatan aktivitas" = `SEDIA.catatAktivitas` (`sedia.js:231`).

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| **+ Catat pencairan** | Hero | Keuangan | selalu | Buka dialog 5.3 (`:172`) |
| **LPJ ${Bln} belum diserahkan ›** | Hero (kuning) | Keuangan | ada LPJ belum | Buka lembar LPJ bulan terbaru yang belum diserahkan (`:172`) |
| **Laporan pertanggungjawaban ›** | Hero (tembus) | Keuangan | semua LPJ sudah | Buka lembar LPJ Oktober (indeks 9) |
| **Per bulan** / **Per kelompok obat** | Kartu Belanja | Keuangan | selalu | Ganti tampilan grafik, kartu digambar ulang (`:206`) |
| **Lihat sebagai tabel** | Kartu Belanja | Keuangan | selalu | Buka/tutup tabel (`<details>`) |
| **Semua** / **Masuk** / **Keluar** | Buku kas | Keuangan | selalu | Saring baris; kembali ke 8 baris (`:240`) |
| **Tampilkan lebih banyak** | Buku kas | Keuangan | masih ada baris tersisa | Tambah 10 baris (`:245`) |
| **Rincian ›** | Kartu Biaya pelayanan | Keuangan | selalu | Pindah ke halaman Biaya pelayanan (di kerangka: ganti menu; `index.html` mencegat tautan `.html`) (`:282`) |
| **Lihat nota** | Kotak talangan | Keuangan | talangan belum diganti | Toast `Foto nota ${nomor nota} (contoh)`. Lihat bagian 10 |
| **Ganti ${rp(nilai)}** | Kotak talangan | Keuangan | talangan belum diganti | Buka dialog 5.1 untuk talangan itu (`:228`) |
| **Sudah diganti · ${n}** | Kartu talangan | Keuangan | ada yang sudah | Buka/tutup rincian |
| **Susun & serahkan** | Daftar LPJ (pada bulan belum diserahkan, tombol utama biru) | Keuangan | LPJ bulan itu belum | Buka lembar LPJ bulan itu |
| **Lihat** | Daftar LPJ (pada bulan sudah diserahkan) | Keuangan | LPJ bulan itu sudah | Buka lembar LPJ (hanya baca) |
| **Lihat bulan sebelumnya** | Daftar LPJ | Keuangan | baru 4 baris tampil | Tampilkan 10 bulan |
| **Atur anggaran** | Kartu Anggaran & pencairan | Keuangan | selalu | Buka dialog 5.2 |
| **+ Catat** | Kartu Anggaran & pencairan | Keuangan | selalu | Buka dialog 5.3 |
| **Ubah** | Kartu Batas persetujuan | Keuangan | selalu | Buka dialog 5.4 |
| Dialog 5.1: **Batal**, **Sudah diganti** | Dialog | Keuangan | | lihat 5.1 |
| Dialog 5.2: **Batal**, **Simpan** | Dialog | Keuangan | | lihat 5.2 |
| Dialog 5.3: **Batal**, **Simpan** | Dialog | Keuangan | | lihat 5.3 |
| Dialog 5.4: **Simpan** (tanpa Batal) | Dialog | Keuangan | | lihat 5.4 |
| Lembar LPJ: **Tutup**, **Cetak**, **Tandai sudah diserahkan** | Lembar | Keuangan | Tandai: hanya bila belum diserahkan | lihat 5.5 |
| Arahkan kursor ke bulan di grafik laju | Grafik | Keuangan | pointer yang bisa melayang | Tooltip 3.2.1 |
| Arahkan kursor ke batang | Grafik belanja | Keuangan | | `<title>` asli browser |

Jumlah aksi yang terdata: **20** tombol di halaman (LPJ hero dihitung 2 label) + **10** tombol di dialog dan lembar + **2** aksi melayang (tooltip grafik laju, `<title>` batang) = **32**.

Pintasan antarhalaman yang menuju halaman ini (dari halaman lain; halaman ini tidak punya penerima perintah, `saatPerintah` tidak dipasang): Beranda "Susun rekap", "Anggaran terpakai", "Perkiraan anggaran", "Perkiraan anggaran 2027" (`beranda.html:195`); Laporan "LPJ ${Okt} belum diserahkan ›" dan "Buka LPJ di Anggaran & kas ›" (`laporan.html:192,241`); Biaya pelayanan "Buka Anggaran", "Buka LPJ ${bulan} di Anggaran ›"; notifikasi "LPJ Oktober belum diserahkan · Susun & serahkan" (`index.html:183`). Semuanya hanya membuka halaman (tidak langsung membuka lembar LPJ). Di aplikasi sebaiknya tautan itu membawa bulan LPJ; lihat bagian 13.

## 5. Dialog, laci, lembar, modal

Semua dialog menutup-latar gelap `rgba(20,35,58,.45)`, kartu putih 22px, lebar 480px. Tidak ada tutup lewat klik latar atau Esc di prototipe (hanya tombol). Toast: gelap, di bawah tengah, 3,2 detik, hanya satu toast sekaligus (`:167`).

### 5.1 "Ganti talangan ${rp(nilai)}" — `:289-291`, `:311`
- Judul: `Ganti talangan ${rp(nilai)}`; keterangan kecil: `${judul} · dibayar Ns. Laila ${tgl}` (contoh "Oralit & Zinc · dibayar Ns. Laila 3 Nov 2026, 21.40").
- Isian: **Cara mengganti** (pilihan: Transfer · Tunai; bawaan Transfer).
- Tombol: **Batal** · **Sudah diganti** (utama).
- Hasil: talangan ditandai diganti `${cara} · 9 Nov` (di aplikasi: tanggal hari ini), dialog menutup, toast `Talangan ${rp(nilai)} diganti. Ns. Laila diberi tahu.` Tidak ada validasi (selalu berhasil). Tidak menulis Catatan aktivitas di prototipe (lihat bagian 13).

### 5.2 "Anggaran obat 2026" (Atur anggaran) — `:292-296`, `:313-314`
- Judul "Anggaran obat 2026". Keterangan: "Ditetapkan keuangan kampus di awal tahun. Pencairan dari pusat dicatat terpisah."
- `<details>` **`Riwayat anggaran (${n})`**: terbaru di atas. Tiap entri: `<b>Penetapan awal | Revisi ${n}</b> · ${rp(nilai)} · ${dibagi rata | ikut pola}` + tag hijau **berlaku** pada entri terbaru; baris abu `${tanggal} · ${oleh} · ${alasan}`. Seed: "Penetapan awal · Rp 15.000.000 · ikut pola · 5 Jan 2026 · Pak Wisnu · Penetapan awal".
- Isian:
  1. **Total setahun (Rp)** — angka, `min=1`, nilai bawaan = anggaran berlaku.
  2. **Alasan revisi (wajib; anggaran lama tetap tersimpan)** — teks, placeholder "mis. tambahan dari yayasan untuk musim hujan".
  3. **Dibagi per bulan** — dua kartu pilihan (radio): **Ikut pola bulan ✦** + keterangan "Musim hujan, UAS, Ramadan dapat lebih; libur lebih sedikit"; **Rata tiap bulan**. Bawaan = pilihan berlaku.
- Tombol: **Batal** · **Simpan**.
- Validasi berurutan (toast):
  1. `Math.round(total) > 0` bila tidak: "Isi total lebih dari 0."
  2. Total dan pembagian sama dengan yang berlaku: dialog tutup diam-diam (tanpa toast, tanpa catatan).
  3. Alasan kosong: "Tulis alasan revisi dulu."
- Hasil: Catatan aktivitas (jenis `pengaturan`, apa `Revisi anggaran 2026 (Revisi ${n})`, sebelum `rp(lama)`, sesudah `rp(baru)`, alasan); versi baru ditambah (nilai, pembagian, tanggal, "Pak Wisnu", alasan); versi lama tidak ditimpa; dialog menutup; toast **"Anggaran disimpan."** Mengubah hanya pembagian (nilai sama) juga wajib beralasan dan menjadi revisi.

### 5.3 "Catat pencairan dari pusat" — `:297-301`, `:315-317`
- Judul "Catat pencairan dari pusat".
- Isian: **Tanggal** (tanggal, bawaan hari ini); **Keterangan** (teks, bawaan `Pencairan ${pertama|kedua|ketiga|keempat|kelima|berikutnya}` menurut jumlah pencairan sudah ada, seed → "Pencairan keempat"); **Jumlah (Rp)** (angka, `min=1`, placeholder "contoh 1000000").
- Tombol: **Batal** · **Simpan**.
- Validasi (toast): jumlah bulat ≤ 0: "Isi jumlah lebih dari 0."; keterangan atau tanggal kosong: "Isi tanggal dan keterangan."
- Hasil: baris pencairan ditambah (tanggal diformat `${hari} ${Bln} ${tahun}`), dialog menutup, toast **"Pencairan tercatat."** Tidak ada Catatan aktivitas di prototipe; tidak ada batas atas (total cair boleh melebihi anggaran).

### 5.4 "Batas persetujuan" — `:302-309`
- Judul "Batas persetujuan".
- Tiga kelompok:
  1. **Talangan perawat tanpa persetujuan dulu** (radio): Tidak dibatasi · Rp 100.000 · Rp 250.000 · Rp 500.000; keterangan "Di atas batas, perawat minta persetujuan dulu sebelum membeli."
  2. **Belanja perlu persetujuan pimpinan di atas** (radio): Tidak ada · Rp 1 jt · Rp 2,5 jt · Rp 5 jt; keterangan "Usulan di atas nilai ini menunggu pimpinan setelah keuangan." Di SEDIA, pimpinan adalah pengguna berperan **Pimpinan** yang menyetujui langsung di Belanja (belanja.md 3.6b), bukan nama yang diketik.
  3. **Peringatan bila sisa anggaran di bawah (Rp)** — angka, bawaan 1.000.000; nilai negatif/kosong menjadi 0.
- Pilihan radio berlaku seketika (tampilan digambar ulang). Tombol: **Simpan** saja. Hasil: dialog menutup, toast **"Batas disimpan. Ns. Laila diberi tahu."** Tidak ada Batal (perubahan sudah terjadi) dan tidak ada Catatan aktivitas di prototipe.

### 5.5 Lembar LPJ — `:253-272`
Dialog lebar 760px. Dibuka dari hero atau daftar LPJ.
- Kepala: **`LPJ ${Bln} 2026`**; tag hijau `Diserahkan ${tanggal}` atau kuning "Belum diserahkan".
- Bila belum diserahkan: kotak ✦ (label "✦ SEDIA memeriksa") isi `${n nota} nota, semua berfoto. Saldo buku kas cocok dengan dana di tangan. Tidak ada nota tanpa bukti.`
- **Kertas** (rasio 1414:2000, kop `kop-stdi.png`, Open Sans):
  - Kanan atas: "UNIT KESEHATAN KAMPUS" dan baris emas "Asrama Putri" (label per fasilitas).
  - Judul tengah, bergaris bawah: **LAPORAN PERTANGGUNGJAWABAN BELANJA OBAT**; baris di bawahnya `Bulan ${Bln} 2026`.
  - "Kepada Yth. Atasan UKK dan Yayasan"
  - Tabel ringkas: Saldo awal bulan · Dana masuk dari pusat · `Belanja obat (${n} nota)` · **Saldo akhir bulan**.
  - "**Rincian belanja**": tabel Tanggal · Keterangan · Tempat · nota · Nilai (baris kas yang berstatus keluar bulan itu).
  - Bagian biaya pelayanan: untuk bulan selain November: "**Biaya pelayanan**: mulai dicatat November 2026." Untuk November: judul "**Biaya pelayanan (gratis bagi mahasiswi & pegawai)**", tabel Biaya obat · Biaya layanan (bahan habis pakai) · Obat rusak/kedaluwarsa · Nilai persediaan akhir · *Nilai jasa perawat (memo, bukan beban)*; kalimat "Selama November UKK memberikan ${n} pelayanan gratis senilai ${rp(obat+layanan+jasa)}." (cabang November ada di kode, belum terjangkau di prototipe karena daftar LPJ hanya sampai Okt; lihat bagian 10).
  - Kalimat penutup: `Anggaran 2026 ${rp(anggaran)} · terpakai s.d. ${Bln} ${rp(sd)} · sisa ${rp(anggaran − sd)}. Lampiran: ${n} foto nota.`
  - Tanda tangan dua kolom: "Mengetahui, / Perawat UKK / (ruang) / **Ns. Laila**" dan "Jember, ${tanggal diserahkan | 9 Nov 2026} / Keuangan kampus / (ruang) / **Wisnu Jatmiko, S.E., M.M.**"
- Bila belum diserahkan: baris isian **Diserahkan kepada** (teks, bawaan "Atasan UKK dan yayasan") dan **Tanggal** (tanggal, bawaan hari ini).
- Tombol: **Tutup** · **Cetak** · **Tandai sudah diserahkan** (utama; hanya bila belum).
- **Tutup**: lembar menutup. **Cetak**: toast "Cetak / PDF (contoh)" (di aplikasi: cetak/PDF sungguhan, lihat bagian 10).
- **Tandai sudah diserahkan**: bila tanggal atau penerima kosong → toast "Isi tanggal dan penerima."; selain itu LPJ bulan itu ditandai diserahkan tanggal tadi (format `${hari} ${Bln} ${tahun}`), lembar menutup, toast `LPJ ${Bln} ditandai diserahkan kepada ${penerima}.` Hanya tanggal yang disimpan di prototipe; penerima hanya muncul di toast (lihat bagian 13).

## 6. Keadaan

- **Per peran**: hanya Keuangan. Perawat tidak melihat halaman, dan API-nya menolak Perawat. Perawat tetap menerima efeknya lewat notifikasi ("Ns. Laila diberi tahu") dan lewat status berkas talangan di Belanja obat.
- **Privasi**: halaman hanya memuat uang dan jumlah. Tidak ada nama pasien, diagnosis, atau isi kunjungan (§8). Angka kelompok obat adalah agregat nilai belanja, bukan data kesehatan perorangan. Kartu Biaya pelayanan hanya angka total bulan.
- **Semua LPJ sudah diserahkan**: tag hijau "Semua diserahkan"; tombol hero memakai gaya tembus berteks "Laporan pertanggungjawaban ›".
- **Tidak ada talangan belum diganti**: tag hijau "Semua sudah diganti"; tidak ada kotak talangan; rincian "Sudah diganti · n" tetap ada bila ada riwayat. Baris "di antaranya untuk mengganti talangan" hilang dari kartu pencairan.
- **Belum cair = 0**: langkah ke-3 alur memakai ✓ dan "Belum cair Rp 0".
- **Tidak ada talangan sudah diganti**: bagian "Sudah diganti" tidak dibuat.
- **Buku kas tersaring tanpa baris**: tabel hanya berisi judul kolom (tidak ada teks kosong khusus di prototipe; lihat 13). "Tampilkan lebih banyak" tersembunyi saat semua baris tampil.
- **Belum ada nota November**: kartu tetap menghitung dari angka dasar (belanja bulan lalu + talangan).
- **Belum ada kunjungan November** (n = 0) di kartu Biaya pelayanan: rata-rata membagi nol di prototipe; aplikasi harus menampilkan `Rp 0`. Lihat bagian 13.
- **Offline**: tidak disebut di sumber halaman ini. Halaman membaca dan menulis data LAN; aturan umum PRD (README §4 butir 11) berlaku.
- **Pembaruan hidup**: halaman menggambar ulang bila `nota`, `pelayanan`, `tarif-riwayat`, atau `stok` berubah di tempat lain (`:324`). Aplikasi: perbarui bila data itu berubah (mis. nota baru dari Belanja obat).
- **Penanda profil otomatis** (kerangka, `sedia.js:265-289`): nama pemasok ("Apotek Al-Falah", "Apotek Sejahtera", dst.) di buku kas dan kotak talangan menjadi tautan putus-putus yang membuka laci profil pemasok. Teks di dalam tombol dan di kertas LPJ tidak ditandai.

## 7. Data

Label khusus UKK yang tertulis apa adanya di halaman ini: "UNIT KESEHATAN KAMPUS", "Asrama Putri", "Asrama Saudah", "Asrama Fatimah", "atasan UKK dan yayasan", "Perawat UKK", "Keuangan kampus", nama penanda tangan. **Semuanya label per fasilitas** (diambil dari Pengaturan › Data UKK & kop surat), jangan dikeraskan di kode. Kolom data dibuat umum.

Semua tabel berkunci `klinik_id`. Nama kolom di bawah adalah nama domain usulan; pemetaan ke skema ada di `01-data.md`.

| Entitas | Kolom (tipe, contoh) | Dibaca | Ditulis |
|---|---|---|---|
| **AnggaranVersi** | `tahun` (int, 2026) · `nomor` (int; 0 = penetapan awal, 1.. = revisi) · `nilai` (rupiah bulat, 15000000) · `pembagian` (`pola` \| `rata`) · `tanggal` (date, 2026-01-05) · `oleh` (pengguna) · `alasan` (teks, wajib untuk revisi; "Penetapan awal" untuk nomor 0) | semua kartu, hero, Belanja obat | Dialog Atur anggaran (menambah versi baru; tak ada ubah/hapus) |
| **DanaMasuk** (pencairan dari pusat) | `tanggal` (date) · `keterangan` (teks, "Pencairan pertama") · `jumlah` (rupiah bulat > 0) · `dicatat_oleh` | kartu Anggaran & pencairan, Buku kas, hero | Dialog Catat pencairan |
| **Nota** | `nomor` ("NT-2611-01") · `tempat_beli` · `nilai` · `sumber` (mis. "Talangan Ns. Laila", "Koreksi nota") · `tanggal` · `berkas` (nomor berkas belanja) | Buku kas, LPJ, Terpakai | Belanja obat |
| **BerkasBelanja jenis talangan** | `nomor` ("PB-2611-02") · `judul` · `alasan` · `tempat_beli` · `nomor_nota` · `dibayar_pada` (datetime) · `nilai` · `diganti_cara` (`Transfer` \| `Tunai` \| null) · `diganti_pada` (date \| null) · `diganti_oleh` | kartu Talangan, Dana di tangan, Buku kas | Dialog Ganti talangan (menulis `diganti_*`) |
| **LpjBulanan** | `tahun` · `bulan` (1–12) · `diserahkan_pada` (date \| null; seed Jan–Sep terisi, Okt kosong) · `diserahkan_kepada` (teks; **prototipe tidak menyimpannya**) · `dicatat_oleh` | daftar LPJ, hero, lembar | Tombol Tandai sudah diserahkan |
| **BatasPersetujuan** (pengaturan uang) | `batas_talangan` (rupiah \| null = tidak dibatasi; pilihan 100.000/250.000/500.000) · `batas_pimpinan` (rupiah \| null = tidak ada; pilihan 1 jt/2,5 jt/5 jt) · `ambang_peringatan_sisa` (rupiah ≥ 0, bawaan 1.000.000) | kartu Batas | Dialog Batas persetujuan |
| **BelanjaBulanan** (turunan) | per bulan: total belanja (Σ nota bulan itu) · dipakai grafik dan LPJ; seed Jan–Okt: 650000, 1220000, 1185000, 910000, 940000, 560000, 610000, 1105000, 1303900, 1120000 (`:117`) | grafik, LPJ | tidak ditulis (dihitung dari Nota) |
| **PolaBulan** (bobot) | `BOBOT` Jan .7 · Feb 1.1 · Mar 1.05 · Apr 1 · Mei 1 · Jun .6 · Jul .6 · Agu .9 · Sep 1 · Okt 1 · Nov 1.25 · Des 1.1 (`:122`) dan `BOBOT_BULAN` Nov 1.25, Des 1.1 (`:118`) | jatah bulan, perkiraan | konfigurasi/model; bagian 9 |
| **KelompokObatBelanja** (turunan) | Antibiotik · Pereda nyeri & demam · Batuk, pilek & alergi · Saluran cerna · Vitamin · Kulit · Lainnya (`:134`) → Σ nilai belanja per kelompok obat; plus `obat_pegawai` 612000 (`:135`) | grafik kelompok | tidak ditulis |

**Status dan transisi**
- Talangan: `dibayar` (belum diganti) → `diganti` (cara + tanggal). Satu arah, tak ada pembatalan di prototipe.
- LPJ bulan: `belum diserahkan` → `diserahkan` (tanggal). Satu arah.
- Anggaran: versi baru ditambah; versi lama tetap; yang berlaku = versi terakhir.
- Dana masuk: dicatat; tidak diubah atau dihapus di prototipe (aturan PRD: koreksi, bukan hapus).

## 8. Rumus dan aturan

Satuan rupiah bulat. Bulan berjalan = November (indeks 10); `BULAN_BERJALAN = 10` bulan penuh (Jan–Okt) = bilangan bulan **tertutup** (`:114`).

```text
R1 terpakai       = Σ BELANJA_BULAN (Jan–Okt) + talanganNov + Σ nota baru dari Belanja obat          (:156)
                    talangan dihitung terpakai sejak dibayar perawat (bukan sejak diganti)
   talanganNov    = Σ nilai talangan yang tanggal dibayarnya di November                             (:155)
R2 sisa           = anggaran − terpakai                                                                (:157)
                    (Belanja obat memakai sisa = ANGGARAN − terpakai − komitmen; belanja.html:322)
R3 belumCair      = max(0, anggaran − totalCair)         totalCair = Σ jumlah DanaMasuk                (:158,165)
R4 danaDiTangan   = totalCair − Σ BELANJA_BULAN − Σ talangan Nov yang sudah diganti                    (:166)
                    (talangan belum diganti belum mengurangi kas; ia utang ke perawat)
R5 jatahBulan(i)  = rata : anggaran ÷ 12
                    pola : anggaran × BOBOT[bulan i] ÷ Σ BOBOT (= 11,3)                                (:159)
   jatahSampai(i) = Σ jatahBulan(0..i)                                                                 (:160)
R6 rata           = Σ BELANJA_BULAN ÷ BULAN_BERJALAN     (rata bulan tertutup, = 960.390 pada seed)    (:161)
R7 perkiraan(b)   = round(rata × BOBOT_BULAN[b])         Nov = 1,25 ; Des = 1,1                        (:162)
R8 butuhSisaTahun = max(0, perkiraan(Nov) − talanganNov) + perkiraan(Des)                             (:163)
R9 akhirDesember  = sisa − butuhSisaTahun                cukup bila akhir ≥ 0                          (:179-180,170)
R10 titik ramalan = kumulatif Nov = terpakai; kumulatif Des = terpakai + butuhSisaTahun                (:185)
R11 belumDiganti  = talangan tanpa penggantian; kotak talangan memakai daftar ini                      (:164)
R12 LPJ bulan b   saldo awal = saldo kas baris terakhir sebelum bulan b (0 bila tak ada)
                  masuk = Σ masuk baris bulan b ; keluar = Σ keluar baris bulan b
                  saldo akhir = awal + masuk − keluar
                  terpakai s.d. b = Σ BELANJA_BULAN[Jan..b] ; sisa = anggaran − itu                    (:253-254,267)
R13 buku kas      urut tanggal naik, tanggal sama: masuk dulu; saldo kumulatif                         (:131-132)
R14 persentase cair = nilai/anggaran × 100, satu desimal; batang memakai min(cair, anggaran)          (:231,234)
R15 persen kelompok = (v / total) × 100, bulat (toFixed(0))                                           (:216)
```

Contoh seed (9 Nov): terpakai 9.644.400; sisa 5.355.600; belum cair 3.000.000; dana di tangan 2.396.100; rata 960.390; perkiraan Nov 1.200.488; perkiraan Des 1.056.429; butuh 2.216.417; akhir 3.139.183 → "Cukup", "±Rp 3,14 jt".

Konstanta bernama (pindahkan ke pengaturan atau konstanta modul, jangan angka bebas): `BULAN_BERJALAN` (turunan dari tanggal), `BOBOT` per bulan, `BOBOT_BULAN`, `ANGGARAN_REVISI_MIN = 1`, `JUMLAH_LPJ_AWAL = 4`, `JUMLAH_LPJ_SEMUA = 10`, `KAS_AWAL = 8` baris, `KAS_TAMBAH = 10` baris, `AMBANG_PERINGATAN_BAWAAN = 1_000_000`, opsi `BATAS_TALANGAN` {tak dibatasi, 100.000, 250.000, 500.000}, opsi `BATAS_PIMPINAN` {tak ada, 1 jt, 2,5 jt, 5 jt}, `OBAT_PEGAWAI` (turunan: nilai obat untuk pegawai), batas grid grafik (0, 5, 10, 15 jt; turunan dari anggaran).

**Ambang warna dan status**
- Tag Laju: hijau bila `sisa ≥ butuhSisaTahun`, kuning bila tidak.
- Tag talangan: kuning bila ada yang belum diganti, hijau bila tidak.
- Tag LPJ: kuning bila ada bulan belum diserahkan, hijau bila tidak.
- Tombol hero LPJ: kuning bila ada yang belum, tembus bila tidak.
- Langkah alur: `sudah` = biru penuh ✓; `kini` = bercincin biru dengan angka; lainnya abu.

**Urutan sortir**
- Buku kas: tanggal naik, masuk dulu; tampil terbaru di atas.
- Daftar LPJ: bulan terbaru di atas.
- Talangan belum diganti: urutan data (seed: terbaru dulu).
- Pencairan: urutan dicatat (tidak diurutkan tanggal; lihat 13).
- Kelompok obat: urutan daftar tetap, terbesar di atas.

## 9. Teks dan saran SEDIA ✦

| Teks | Tempat | Masukan | Jenis |
|---|---|---|---|
| "Rata-rata belanja Rp X/bulan. Nov–Des diperkirakan butuh Rp Y (musim hujan & UAS). Sisa cukup; akhir Desember tersisa ±Rp Z jt." / "Kurang ±Rp Z jt; ajukan tambahan." (`:179-180`) | Kartu ✦ SEDIA di Laju pemakaian | R6, R7, R8, R9 | **Rumus + aturan** (rata-rata × bobot bulan; bobot Nov 1,25 dan Des 1,1 ditetapkan manual). Bukan model dan bukan LLM. |
| Garis "Perkiraan SEDIA" dan titik Nov berlabel | Grafik laju | R10 | Rumus |
| "Ikut pola bulan ✦" — "Musim hujan, UAS, Ramadan dapat lebih; libur lebih sedikit" | Dialog Atur anggaran | `BOBOT` per bulan | Aturan (tabel bobot tetap) |
| "Jatah anggaran (ikut pola bulan)" | Legenda grafik | `BOBOT`, anggaran | Rumus |
| "✦ SEDIA memeriksa: n nota, semua berfoto. Saldo buku kas cocok dengan dana di tangan. Tidak ada nota tanpa bukti." (`:257`) | Lembar LPJ (belum diserahkan) | jumlah baris keluar; foto nota; saldo buku kas vs dana di tangan | **Aturan pemeriksaan**. Di prototipe kalimatnya tetap (selalu "semua berfoto" dan "cocok"). Aplikasi harus memeriksa dan menulis hasil sebenarnya; lihat bagian 10 dan 13. |

Keputusan pemilik butir 8: faktor musim hujan **tetap tampil**. Hasil riset (`docs/riset-cuaca-musim.md`, 13 Nov): di data satu klinik cuaca **tidak terbukti** menambah ketepatan, dan pembobot 1,25 dan 1,1 di halaman ini adalah angka tetap tanpa uji. Tulis di antarmuka sebagai faktor yang belum terbukti, atau ambil dari model yang sama dengan Perkiraan (lihat 13). Label "(musim hujan & UAS)" di kartu ✦ mengikuti prototipe.

Tidak ada kartu ✦ lain di halaman ini. "Perkiraan anggaran" di Beranda mengarah ke sini, tetapi isinya hanya kartu Laju pemakaian ini (bagian 13).

## 10. Hanya demo — jangan dibangun

- Seluruh data contoh: `BELANJA_BULAN`, `TALANGAN0`, `DANA_CAIR`, `KATEGORI`, `OBAT_PEGAWAI`, tempat beli di `bukuKas` (`TOKO[i%3]`), talangan bulanan [35000, 48000, 27000, 52000, 31000, 0, 22000, 45000, 54000, 35000] (`:117,122,125-128,134-139`). Boleh dijadikan seed saja.
- Tanggal demo tetap: "9 Nov 2026" di buku kas, revisi, penggantian ("9 Nov"), LPJ; bawaan `2026-11-09` di isian tanggal (`:270,298,314`, `sedia.js:135`). Aplikasi memakai jam server.
- `BULAN_BERJALAN=10` dan label "Jan–Nov", "Nov", "Biaya pelayanan · Nov" yang tertulis tetap (`:114,175,282`). Aplikasi memakai bulan berjalan.
- Pelaku tertulis tetap: "Pak Wisnu" sebagai `oleh`, "Ns. Laila", nama penanda tangan, "Wisnu Jatmiko, S.E., M.M." (`:268,314`). Aplikasi memakai pengguna yang masuk dan data UKK.
- Toast "Foto nota ${no} (contoh)" dan "Cetak / PDF (contoh)" (`:228,271`).
- Status lokal tanpa penyimpanan: `S` di memori (revisi, pencairan, penggantian, LPJ, batas hilang saat muat ulang) — kecuali Catatan aktivitas dan nota yang lewat `localStorage` (`sedia.js:144`). Aplikasi menyimpan di basis data.
- Tidak ada tombol "Ganti peran" atau "Ulang contoh" di halaman ini (dari kerangka; lihat `kerangka.md`).
- Komentar `ponytail:` di halaman: `:110` (memuat `sedia.js` terbaru; hanya prototipe). Tidak ada batas bisnis di berkas ini yang ditandai `ponytail:`.
- Kelas gaya `.cmp` (pembanding varian) dan `cmp=''` di `render` (`:321`): sisa pembanding varian, tidak dipakai.

**Disimulasikan — harus dibangun asli**
- **Foto nota**: "Lihat nota" harus membuka foto nota yang diunggah di Belanja obat (bukan toast).
- **Cetak LPJ**: menghasilkan PDF/cetak dari kertas, dengan kop dan penanda tangan dari data UKK.
- **Pemberitahuan ke Ns. Laila**: toast "Ns. Laila diberi tahu" (setelah ganti talangan, simpan batas) harus benar-benar menulis notifikasi untuk Perawat.
- **Pemeriksaan LPJ ✦**: periksa jumlah nota, foto per nota, dan kecocokan saldo buku kas dengan dana di tangan (R4); tampilkan hasil sebenarnya, termasuk temuan "n nota tanpa foto" atau "saldo selisih Rp X".
- **LPJ November**: cabang "Biaya pelayanan (gratis bagi mahasiswi & pegawai)" ada di kode tetapi belum terjangkau di prototipe. Dibangun asli untuk LPJ bulan berjalan setelah bulan ditutup, dengan sumber yang sama dengan tab Persediaan & LPJ di Biaya pelayanan.
- **Perkiraan SEDIA**: bobot musim `BOBOT_BULAN` diganti dengan keluaran yang sama dengan halaman Perkiraan (keputusan 8; bagian 9).
- **Penerima LPJ**: simpan `diserahkan_kepada` (prototipe hanya menyimpan tanggal).
- **Hak akses**: aplikasi menegakkan di server (hanya izin Keuangan), bukan hanya menyembunyikan menu.

## 11. Kasus tepi yang ditangani

- Total revisi ≤ 0 atau bukan angka: ditolak dengan toast (`:313`). Pembulatan ke rupiah bulat.
- Revisi tanpa perubahan: tutup diam-diam, tidak ada versi baru (`:313`).
- Revisi tanpa alasan: ditolak. Revisi hanya pembagian: tetap wajib alasan.
- Anggaran lama dan penetapan awal tidak ditimpa; riwayat terlihat (`:292,312`).
- Pencairan nol atau negatif ditolak; keterangan atau tanggal kosong ditolak (`:316`).
- Dana cair melebihi anggaran: batang kemajuan dibatasi 100% (`:234`); "Belum cair" tidak negatif (`:158`).
- Perkiraan Nov tidak boleh negatif: `max(0, perkiraan Nov − talangan Nov)` (`:163`).
- Sisa tidak cukup: tag kuning, hero "Kurang", kartu ✦ menyebut kekurangan dan "ajukan tambahan" (`:180`).
- Semua LPJ diserahkan: gaya tombol hero berubah; label tag berubah (`:172,248`).
- LPJ tanpa tanggal atau penerima: toast, tidak disimpan (`:272`).
- LPJ yang sudah diserahkan: tanpa isian, tanpa tombol Tandai; tanggal di tanda tangan memakai tanggal penyerahan (`:268,270,271`).
- Buku kas: tanggal sama diurutkan masuk-dulu; filter Masuk/Keluar menjaga saldo tetap utuh (`:131,239`).
- Daftar LPJ lama disembunyikan sampai diminta (`:250-251`).
- Talangan tanpa riwayat penggantian: bagian "Sudah diganti" tidak dibuat (`:229`).
- Tooltip grafik tidak menutup klik (`pointer-events:none`).
- Pembaruan lintas halaman (nota baru dari Belanja obat) langsung terlihat (`:324`).

## 12. Kriteria terima

- [ ] Halaman `/anggaran` hanya terbuka untuk pengguna dengan izin Keuangan; Perawat mendapat Beranda dan API menolak (403).
- [ ] Hero menampilkan lima angka dengan label persis: Anggaran 2026, Terpakai Jan–Nov, Sisa, Belum cair dari pusat, Sampai Desember (Cukup/Kurang).
- [ ] Terpakai = Σ nota + talangan sejak dibayar; angkanya **sama** dengan yang dihitung Belanja obat untuk bulan dan tahun yang sama (satu fungsi).
- [ ] Kartu ✦ SEDIA menampilkan rata-rata belanja per bulan, kebutuhan Nov–Des, dan sisa akhir Desember sesuai R6–R9 (seed: Rp 960.390/bulan; butuh Rp 2.216.417; ±Rp 3,14 jt).
- [ ] Tag Laju hijau "✓ Cukup sampai Desember" bila sisa ≥ kebutuhan; kuning "! Tidak cukup sampai Desember" bila tidak; hero "Sampai Desember" konsisten dengannya.
- [ ] Grafik laju: tiga garis (terpakai penuh, perkiraan putus-putus, jatah titik-titik), titik Nov berlabel, tooltip per bulan dengan isi persis bagian 3.2.1, dan ringkasan `aria-label`.
- [ ] Skala grafik mengikuti anggaran berlaku (bukan 15 jt tetap).
- [ ] Grafik belanja bisa diganti Per bulan / Per kelompok obat; "Lihat sebagai tabel" menampilkan angka yang sama dengan grafik; keterangan pegawai Rp 612.000 sesuai data.
- [ ] Buku kas: urutan tanggal, masuk dulu pada tanggal sama, saldo kumulatif, filter Semua/Masuk/Keluar, 8 baris awal + "Tampilkan lebih banyak" +10, "Saldo sekarang" tidak terpengaruh filter, kolom Saldo hilang di ≤ 760px.
- [ ] Setiap talangan belum diganti tampil dengan alur 2 langkah; **Ganti Rp X** membuka dialog Cara mengganti (Transfer/Tunai); sesudah **Sudah diganti**: talangan pindah ke "Sudah diganti · n", dana di tangan berkurang, buku kas menambah baris "Ganti talangan Ns. Laila", Ns. Laila mendapat notifikasi, toast persis.
- [ ] Tag talangan: "n belum diganti · Rp X" (kuning) atau "Semua sudah diganti" (hijau).
- [ ] Daftar LPJ: 4 bulan terbaru, "Lihat bulan sebelumnya" membuka 10; tombol "Susun & serahkan" vs "Lihat" sesuai status; tag "n belum diserahkan"/"Semua diserahkan".
- [ ] Lembar LPJ: kertas berkop dengan angka dari buku kas; saldo akhir = saldo awal + masuk − keluar; rincian belanja sama dengan baris keluar bulan itu; kalimat anggaran/sisa s.d. bulan itu benar.
- [ ] Tandai sudah diserahkan menolak tanggal/penerima kosong ("Isi tanggal dan penerima."); bila berhasil menyimpan **tanggal dan penerima**, menutup lembar, toast persis; hero dan tag ikut berubah.
- [ ] Catat pencairan: tolak jumlah ≤ 0 ("Isi jumlah lebih dari 0.") dan isian kosong ("Isi tanggal dan keterangan."); sukses → baris di tabel pencairan, buku kas, "Cair", "Belum cair", batang kemajuan; toast "Pencairan tercatat."
- [ ] Atur anggaran: tolak total ≤ 0 ("Isi total lebih dari 0."), tolak revisi tanpa alasan ("Tulis alasan revisi dulu."), tak ada perubahan → tutup tanpa pesan; sukses → versi baru "Revisi n" di riwayat, versi lama tetap, Catatan aktivitas tertulis (jenis pengaturan, sebelum/sesudah, alasan), toast "Anggaran disimpan.", semua angka (hero, grafik, halaman lain) ikut berubah.
- [ ] Batas persetujuan: pilihan tersimpan dan **berlaku di Belanja obat** (sumber tunggal); toast "Batas disimpan. Ns. Laila diberi tahu."; Ns. Laila benar-benar diberi tahu.
- [ ] Kartu Biaya pelayanan · Nov memakai angka yang sama dengan halaman Biaya pelayanan; "Rincian ›" membukanya.
- [ ] Di HP (≤ 760px): tombol hero penuh lebar, 5 angka dalam 2 kolom (kelima melebar), batang kelompok bertumpuk, semua tombol ≥ 44px, satu kolom ≤ 1000px.
- [ ] Tidak ada nama pasien, diagnosis, atau isi kunjungan di halaman dan di respons API-nya.
- [ ] Tidak ada tombol Hapus untuk dana masuk, revisi, talangan, atau LPJ.

## 13. Belum jelas

1. **Komitmen tidak tampil di halaman ini.** Sisa di Belanja obat = anggaran − terpakai − komitmen; sisa di sini = anggaran − terpakai (`:157` vs `belanja.html:322`). Dua "Sisa" bisa berbeda. Apakah Anggaran & kas juga menampilkan komitmen (mis. "Sisa setelah komitmen")? PRD `02-rumus.md` §4 mengatakan satu rumus (dengan komitmen). Diminta pemilik memutuskan label; sementara ikuti `02-rumus.md`.
2. **Nilai bulan dan tahun yang berbeda di tiga tempat.** `ANGGARAN_TAHUN` tetap 15 jt di `sedia.js` dipakai Belanja obat, Biaya pelayanan, Pengaturan, tetapi revisi anggaran di halaman ini hanya mengubah state lokal (`:148,314`). Aplikasi harus satu sumber; prototipe tidak menunjukkan perilakunya.
3. **Talangan baru dari Belanja obat.** `S.talangan` di sini berdiri sendiri (`:136`); talangan yang dibuat di Belanja obat masuk lewat `SEDIA.nota()` dan tampil di buku kas sebagai "Belanja ${berkas}" keluar pada tanggal nota (`:130`), padahal uang perawat belum keluar dari kas. Tidak ada Kotak talangan untuknya di halaman ini. Aturan yang dimaksud (`02-rumus.md` §4): terpakai sejak dibayar, kas berkurang saat diganti. Belum jelas bagaimana buku kas menampilkan talangan baru (satu baris saat diganti, atau dua).
4. **Dana di tangan vs saldo buku kas.** Dana di tangan (`:166`) tidak mengurangi nota baru; Saldo sekarang buku kas (`:245`) mengurangi. Dengan nota baru keduanya berbeda, padahal kalimat ✦ LPJ berkata "Saldo buku kas cocok dengan dana di tangan". Aplikasi harus satu hitungan.
5. **Kartu ✦ LPJ selalu menulis "semua berfoto" dan "cocok"** (`:257`). Belum ditentukan kalimat bila ada nota tanpa foto, nota "Tanpa nota", atau selisih saldo.
6. **LPJ: penerima dan Catatan aktivitas.** `diserahkan_kepada` hanya muncul di toast (`:272`). Dialog Ganti talangan, Catat pencairan, Batas persetujuan, dan Tandai LPJ tidak menulis Catatan aktivitas di prototipe; hanya revisi anggaran yang menulis (`:314`). Aplikasi menulis semua perubahan ke Catatan aktivitas (aturan PRD "tidak ada Hapus, semua perubahan tercatat"); jenis dan teks catatan belum ditentukan di sumber.
7. **Konsistensi data contoh.** Penggantian PB-2609-02 "Tunai · 10 Sep" di daftar talangan, tetapi buku kas mencatat "19 Sep 2026" (`:128,139`). Buku kas Jan menunjukkan saldo negatif sebelum pencairan pertama (6 Jan keluar sebelum 12 Jan masuk) dan memformat sebagai "Rp -615.000" (`:152`). Bentuk tampil saldo negatif (di halaman Biaya memakai "−Rp") belum dipilih; ikuti `rp()` Biaya ("−Rp 615.000").
8. **Grafik laju: skala dan nilai di luar 0–15 jt.** Garis bantu tetap 0/5/10/15 jt (`:187`); bila anggaran direvisi ke > 15 jt atau terpakai melebihi anggaran, garis bisa keluar bingkai (`overflow:visible`). Aplikasi: skala dinamis; belum dirinci.
9. **Tooltip hanya hover.** Di HP tidak ada cara membaca angka per bulan kecuali tabel "Lihat sebagai tabel" (hanya ada untuk grafik belanja, bukan grafik laju). Belum ada keputusan sentuh.
10. **Kartu "Belanja Nov" tidak memuat nota baru.** Batang Nov dan tooltip Nov memakai `talanganNov()` saja (`:208,200`), sedangkan terpakai memuat nota baru. Juga kebutuhan Nov mengurangi hanya talangan, bukan nota baru (`:163`). Belum jelas apakah nota baru harus mengurangi perkiraan Nov. `02-rumus.md` §4 mengatakan `rata_bulan = terpakai ÷ bulan berjalan` (termasuk bulan berjalan), sedangkan prototipe memakai bulan tertutup (`:161`). Keputusan pemilik diperlukan.
11. **Dua taksonomi kelompok obat.** Grafik di sini: Antibiotik · Pereda nyeri & demam · Batuk, pilek & alergi · Saluran cerna · Vitamin · Kulit · Lainnya (`:134`); halaman Biaya pelayanan: Nyeri & demam · Saluran napas · Alergi & gatal · Lambung · Diare & cairan · Kulit · Vitamin · Antibiotik (`sedia.js:189-190`). Pilihan satu taksonomi belum diputuskan. KATEGORI di sini angka tetap yang jumlahnya = terpakai awal; di aplikasi dihitung dari baris nota.
12. **Batas persetujuan punya tiga salinan di prototipe**: kartu dan dialog di sini (`:274-309`), `belanja.html:253,576` (hanya batas talangan, dengan keterangan berbeda), dan Pengaturan › "Batas persetujuan belanja" (`pengaturan.html:145`, model "Tidak dibatasi / Perlu persetujuan di atas" satu nilai). `batas_pimpinan` dan `ambang_peringatan_sisa` tidak dipakai di mana pun selain tampilan; efeknya (peringatan di Belanja obat saat sisa di bawah ambang; usulan di atas batas pimpinan menunggu pimpinan setelah keuangan) belum ada di prototipe. Perlu keputusan: bangun efeknya atau hanya simpan.
13. **"Ajukan tambahan"** (`:180`) disebut sebagai teks, tanpa tombol. `konsep-solusi.md` §6.2 menyebut "Ajukan tambahan" (angka + alasan), usulan anggaran tahun depan dengan rentang, **Ekspor usulan anggaran (Excel)**, kas kecil, uang muka; semua tidak ada di prototipe. Beranda memuat pintasan "Perkiraan anggaran 2027" ke halaman ini (`beranda.html:160,195`) padahal fiturnya tidak ada. Dibangun atau tidak? Sementara tidak dibangun; pintasannya perlu tujuan yang jelas.
14. **Tautan yang membawa perintah.** Halaman ini tidak punya penerima perintah (`saatPerintah`), jadi "Susun rekap", "Buka LPJ ${bulan} di Anggaran ›", dan notifikasi LPJ hanya membuka halaman, bukan lembar LPJ bulan itu. Usul: bawa `?lpj=<bulan>`; belum diputuskan.
15. **Rumus "pola bulan"** dan `BOBOT_BULAN` bernilai tetap; sumber angka 1,25 dan 1,1 hanya komentar ("musim hujan & UAS naik", `:118,122`), bukan hasil uji (`riset-cuaca-musim.md`). Belum jelas apakah di aplikasi diambil dari model Perkiraan atau tetap konfigurasi.
16. **Siapa yang menandai talangan "dibayar perawat"** (tanggal jam) dan apakah penggantian oleh Keuangan butuh alasan: tidak diatur di sumber.
17. **Label di LPJ non-November**: "Biaya pelayanan: mulai dicatat November 2026." (`:264`) hanya berlaku untuk tahun 2026 ini; kapan teks itu hilang di tahun berikutnya belum dijelaskan.
18. **Kartu Biaya pelayanan · Nov** membagi dengan nol bila belum ada kunjungan (`:284`); tampilan kosong yang dimaksud belum ditulis. Saran: "Rp 0".
19. Perkiraan nilai "Cukup/Kurang" di hero dan tag tidak memberi arti "cukup sampai bulan X" (`02-rumus.md` §5.1) seperti di konsep; di prototipe hanya sampai Desember.
