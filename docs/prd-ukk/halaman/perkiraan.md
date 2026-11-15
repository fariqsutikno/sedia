# Perkiraan kunjungan & kebutuhan

- Berkas sumber: `sedia-prototipe/mockup/halaman/perkiraan.html` (459 baris; `<title>` "Perkiraan obat · SEDIA", `perkiraan.html:4`). Judul di kepala halaman: "Perkiraan kunjungan & kebutuhan" (`:305`). Label menu: "Perkiraan" (`index.html:143`).
- Peran yang boleh: `laila sari` = Perawat dan Keuangan (`index.html:143`).
- Grup menu: **Obat & uang**. Grup ini dibuka oleh "Belanja obat" (`index.html:150`) dan berisi Belanja obat, Anggaran & kas, Biaya pelayanan, Perkiraan. Tidak ada di tab bawah HP (`UTAMA_HP`, `index.html:151`).
- Rute Next.js usulan: `/perkiraan` (sudah ada `web/src/app/(app)/perkiraan/page.tsx`).
- Pintu masuk lain: aksi cepat Beranda "Perkiraan obat" dan "Ketepatan SEDIA" membuka halaman ini tanpa anchor (`beranda.html:194`).
- Halaman ini hanya membaca. Tidak ada tombol yang menulis data, tidak ada dialog, tidak ada toast.

Keputusan pemilik (13 Nov, `audit-prototipe-vs-kode.md` bagian 9) yang berlaku di halaman ini:
- Faktor "Musim hujan" tetap tampil (butir 8).
- Perkiraan boleh menampilkan jumlah obat dan rupiah (kalimat penutup bagian 9). Bertentangan dengan `06-ai-spec.md` §6.2. Versi prototipe yang dibangun.
- Rumus pesan memakai versi lengkap (butir 7). Prototipe memakai versi sederhana (`:272`). Lihat bagian 8 dan 10.
- "Hampir habis" memakai ROP, bukan 14 hari (butir 6). Tidak dipakai di halaman ini.

## 1. Tujuan dan JTBD

Tujuan: menunjukkan berapa pasien datang 4 pekan ke depan per penyakit, apa artinya untuk obat dan antrean, dan seberapa bisa dipercaya angkanya.

| Kode | JTBD (`analisis-ux.md:78-104`) | Bagian halaman yang melayani |
|---|---|---|
| P4 | Perawat: tahu obat apa, kapan, berapa, dengan alasan yang bisa dijelaskan ke keuangan | Kartu "Artinya untuk UKK", "Kenapa naik?", "Contoh hitungan" |
| K3 | Keuangan: tahu butuh berapa, dengan rentang wajar dan alasan | Pita hijau "Rentang biasa", kotak "Pekan depan", "Perkiraan belanja Rp …" |
| T1 | Keuangan, juri, mitra: tahu seberapa tepat SEDIA dibanding cara lama, data apa, cara hitungnya | "Seberapa tepat SEDIA", "Cara SEDIA menebak", pita periode |

Alasan faktor (kalender, musim) mengikuti `analisis-ux.md` Jawaban 1: kalender adalah masukan pasti, bukan tebakan. Musim dipakai untuk jangka panjang.

## 2. Tata letak

Wadah `.wrap`: padding 16px 20px 40px (`:20`). Di dalam kerangka lebar penuh (`sedia.js:281`).

**Laptop (> 760px), dari atas ke bawah:**
1. Kepala biru bergradasi (`.hero`): judul dan satu baris keterangan. Tanpa tombol.
2. Pita periode (`.periode`, `:176`): 4 sel sebaris. Kartu putih bergaris, sudut 18px.
3. Satu baris catatan kecil "✦ SEDIA menghitung semua ini …".
4. Grid dua kolom `minmax(0,1.7fr) minmax(0,1fr)` (`.grid.utama`, `:139`), jarak 16px:
   - Kiri: kartu **Prediksi**, kartu **Analisis**.
   - Kanan: kartu **Artinya untuk UKK**, menempel (`.sticky`, `top:12px`, `:43`).
5. Grid dua kolom `minmax(0,1.2fr) minmax(0,1fr)` (`.grid.bawah`, `:141`), jarak atas 16px: kiri **Seberapa tepat SEDIA**, kanan **Cara SEDIA menebak**.

Deretan kartu penyakit (`.pk`): 5 kolom sama lebar (`:143`).

**Titik pindah:**

| Lebar | Perubahan | Baris |
|---|---|---|
| ≤ 1100px | `.pk` jadi 3 kolom | `:188` |
| ≤ 760px (HP) | `.wrap` padding 10px 12px 150px; kolom `utama`, `bawah`, `rin` jadi 1 kolom (urutan: Prediksi, Analisis, Artinya untuk UKK, Seberapa tepat, Cara SEDIA menebak); `.sticky` tidak menempel; `.pk` 2 kolom; baris faktor kolom tengah 80px dan kolom kanan 40px; baris Oktober jadi 2 kolom, batang ganda turun ke baris sendiri paling bawah; pita periode 2×2 (garis kiri sel ke-3 hilang, garis atas sel 3 dan 4 muncul); `.cara`, `.k2`, `.mini3` 1 kolom; judul hero 20px; tombol kecil minimal tinggi 44px | `:125-137`, `:189-197` |
| Grafik di HP | tinggi 190px (laptop 230px); label pekan di sumbu X hanya yang indeks genap | `:352`, `:366`, `:376` |

Prototipe hanya memakai titik 760px, 1000px (Laporan), dan 1100px. Titik 899px tidak dipakai di halaman ini.

Peta panas (tabel nilai tiap cara, dan Analisis "semua penyakit") dibungkus `.scroll` dengan lebar minimum 440px. Di HP bergulir ke samping (`:383`, `:424`).

## 3. Isi per bagian

### 3.1 Kepala (`:305`)
- Judul: "Perkiraan kunjungan & kebutuhan"
- Sub: "Berapa pasien yang akan datang 4 pekan ke depan, dan apa artinya untuk obat dan antrean"

### 3.2 Pita periode (`:306-310`)
Empat sel. Tiap sel: label huruf kapital kecil (`.k`), nilai tebal, keterangan kecil abu.

| Sel | Label | Nilai | Keterangan |
|---|---|---|---|
| 1 | "Yang diperkirakan" | "Pekan ${noPekan(pekan ke-12)}–${noPekan(pekan ke-15)}" (contoh: "Pekan 46–49") | "${tanggal Senin pekan ke-12} Nov – 6 Des 2026 · 4 pekan" (contoh: "9 Nov – 6 Des 2026 · 4 pekan"). Teks "– 6 Des 2026" tertulis tetap di kode |
| 2 | "Dihitung" | `DIBUAT` = "Senin, 9 Nov 2026 · 06.00" | "diperbarui otomatis tiap Senin" |
| 3 | "Belajar dari" | dua bagian pertama `SUMBER[0][1]` = "Nov 2024 – 8 Nov 2026 · 24 bulan" | bagian ketiga = "5.812 kunjungan" |
| 4 | "Ditambah" | "Kalender & musim" | `<details>` "Rincian sumber", isinya 4 baris (`.mini`, kiri nama, kanan keterangan rata kanan abu): |

Isi "Rincian sumber" (`:259-261`), persis:

| Sumber | Keterangan |
|---|---|
| Kunjungan UKK | Nov 2024 – 8 Nov 2026 · 24 bulan · 5.812 kunjungan |
| Pemakaian obat | resep keluar 24 bulan + stok hari ini dari halaman Stok |
| Kalender | akademik 2026/27 (UAS 7 Des), libur, Hijriah |
| Musim | musim hujan mulai Nov (BMKG Jember) |

### 3.3 Catatan di bawah pita (`:311`)
Satu kalimat kecil abu: "✦ SEDIA" (hijau tebal, `var(--ai)`) lalu " menghitung semua ini dari data lama, jadi **bisa meleset** (selama ini rata-rata ${meleset}%, lihat “Seberapa tepat SEDIA” di bawah). Keputusan beli dan tindakan tetap di perawat dan keuangan."
`${meleset}` mengikuti penyakit yang dipilih (lihat 8.2).

### 3.4 Kartu Prediksi (`kartuPrediksi`, `:319-333`)
Urutan di dalam kartu:

**a. Kotak ✦ (`.ai`).** Label "SEDIA ✦ · PERKIRAAN". Isi `.ring` (16px):
- Bila "Semua penyakit": "Pekan depan diperkirakan **±${depan[0]} kunjungan**, ${pct(kenaikan)} dari biasanya. Kenaikan terbesar: **${nama penyakit ${pct}}** karena ${faktor pertama penyakit itu huruf kecil}." (contoh: "Pekan depan diperkirakan ±153 kunjungan, +16% dari biasanya. Kenaikan terbesar: Batuk pilek +27% karena musim hujan.")
- Bila satu penyakit: "${nama}: pekan depan **±${depan[0]} kunjungan**, ${pct} dari biasanya${bila ada faktor: ', terutama karena ' + faktor pertama huruf kecil}." (contoh: "Batuk pilek: pekan depan ±66 kunjungan, +27% dari biasanya, terutama karena musim hujan.")
- "Kenaikan terbesar" = penyakit dengan `kenaikan` tertinggi (`:319`).

**b. Baris pilih penyakit (`.sp`).** Kiri: "Pilih penyakit · angka = perkiraan pekan depan" (kecil abu). Kanan, hanya bila satu penyakit dipilih: tombol kecil "‹ Semua penyakit".

**c. Lima kartu penyakit (`.pk`).** Urutan tetap: Batuk pilek, Demam & nyeri, Maag, Diare, Gatal kulit. Tiap kartu berupa tombol (`aria-pressed`): nama (satu baris, dipotong …), angka `depan[0]` besar 20px + persentase kecil, lalu garis mini (sparkline). Persentase = `pct(kenaikan)`; merah tebal (`.naik`) bila kenaikan > 5%, selain itu abu. Kartu terpilih: bingkai biru 2px, latar `#F4F8FF`. Tidak ada kartu "Semua"; untuk kembali ke semua pakai "‹ Semua penyakit". Garis mini (120×28, tanpa sumbu): biru penuh = 12 pekan nyata, hijau-teal putus-putus = 4 pekan perkiraan, disambung dari titik nyata terakhir; skala min–maks gabungan nyata + perkiraan.

**d. Grafik per pekan.**
- Judul `h2`: "${nama} per pekan" ("Semua penyakit per pekan" saat semua).
- Legenda: garis biru penuh "Nyata"; garis teal putus-putus "Tebakan SEDIA"; kotak hijau muda "Rentang biasa".
- Grafik SVG (`grafik()`, `:351-375`): lihat rincian di bawah.
- `<details>` "Lihat sebagai tabel": 12 baris `.mini`: kiri `labelPekan(i)` = "Pekan ${no} (${rentang})", kanan "tebakan ${tebak} · nyata **${nyata}**"; lalu 4 baris: kiri label pekan, kanan "perkiraan **${depan}**".

Rincian grafik:
- Sumbu X: 16 pekan (indeks 0–15). 12 pertama nyata, 4 terakhir perkiraan. Label = nomor pekan ISO. Keterangan kanan bawah: "pekan ke- (tahun 2026)". Pekan pertama di data contoh = Senin 17 Agu 2026 (pekan 34). Pekan 1–12 = pekan 34–45, perkiraan = pekan 46–49.
- Sumbu Y: 3 garis kisi pada 0, setengah, penuh. Maks = pembulatan ke atas kelipatan 10 dari `max(nyata, depan) × (1+meleset/100) × 1,05`.
- Garis "Hari ini": putus-putus abu-biru di antara pekan ke-12 dan ke-13, dengan tulisan "Hari ini" (`:361`).
- Pita hijau muda `#D3F0EC` ("Rentang biasa"): mulai dari titik nyata terakhir (lebar nol), melebar ke `depan × (1 ± meleset/100)` di 4 pekan perkiraan.
- Garis tebakan SEDIA: teal `#0F9486`, putus-putus 5/4, untuk 12 pekan nyata (`tebak`), dan satu garis lagi untuk perkiraan (dari titik nyata terakhir lewat 4 nilai `depan`).
- Garis nyata: biru `#1F6FEB`, penuh, titik bulat radius 4 berbingkai putih.
- Tooltip (laptop, `mousemove` pada area grafik): garis tegak abu mengikuti pekan terdekat. Pekan lalu: "**Pekan N (rentang)**" baris baru "Nyata ${v} · tebakan ${t}". Pekan depan: "**Pekan N (rentang)**" baris baru "Perkiraan ${v} (biasanya ${lo}–${hi})". Hilang saat kursor keluar. Tidak ada tooltip di HP.
- Dibuat ulang saat jendela diubah ukurannya (`:455`).
- Teks aksesibilitas (`aria-label`): "Kunjungan ${nama} per pekan: nyata, tebakan SEDIA, dan perkiraan 4 pekan ke depan".
- Format rentang pekan: "${tgl awal}${bila bulan beda: ' ' + bulan awal}–${tgl akhir} ${bulan akhir}" (contoh: "9–15 Nov", "30 Nov–6 Des"). Singkatan bulan: Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des.

**e. Tiga kotak angka (`.kotak3`, `:332`).**

| Kotak | Label | Angka besar | Keterangan |
|---|---|---|---|
| 1 | "Pekan depan" | "${lo}–${hi}" | "kunjungan" |
| 2 | "Puncak" | "Pekan ${no pekan puncak}" | "${rentang} · ±${depan[puncak]}" |
| 3 | "Tebakan selama ini" | "meleset ${meleset}%" | "cara lama ${lama}%" |

`lo = round(depan[0] × (1 − meleset/100))`, `hi = round(depan[0] × (1 + meleset/100))`. Puncak = indeks nilai terbesar di `depan` (yang pertama bila sama).

**f. Rincian "Kenapa …?"**
- Bila "Semua penyakit" (`rincianSemua`, `:342-344`): `h3` "Tambahan kunjungan per pekan, menurut penyakit"; keterangan kecil "Dibanding biasanya · klik penyakit di atas untuk rincian". Satu baris per penyakit, urut dari tambahan terbesar ke terkecil (tambahan = rata-rata 4 pekan perkiraan − dasar; sama besar = urutan tetap Batuk pilek, Demam & nyeri, Maag, Diare, Gatal kulit). Kolom: kiri "**${nama}** · ${faktor huruf kecil dipisah ', '}" (atau "tidak ada faktor khusus"); tengah batang merah `var(--merah)`, panjang = tambahan / tambahan terbesar; kanan "+${tambahan}" merah tebal (dibulatkan).
- Bila satu penyakit (`rincian`, `:335-340`): `h3` "Kenapa naik?" bila rata-rata perkiraan (dibulatkan) > dasar, selain itu "Kenapa segini?". Keterangan kecil "Rata-rata per pekan, 4 pekan ke depan". Baris-baris (`.fak`, kolom: nama · batang · angka):
  1. "Tanpa faktor khusus" · batang abu-biru `#BFD3F2` · angka `dasar`.
  2. Satu baris per faktor: nama faktor · batang merah · "+${nilai}" merah tebal.
  3. Baris total tebal bergaris atas tebal: "Perkiraan" · kosong · angka = rata-rata `depan` dibulatkan.
  Panjang batang = nilai / terbesar di antara `dasar` dan semua faktor.
  Di bawahnya: "Ditebak dengan cara **${nama cara huruf kecil}**, yang paling jarang meleset untuk penyakit ini."

### 3.5 Kartu Analisis (`kartuAnalisis`, `:380-393`)

**Bila "Semua penyakit" (peta panas):**
- `h2` "Analisis"; keterangan "Kunjungan 8 pekan terakhir · tiap baris dibandingkan dengan dirinya sendiri, makin gelap makin ramai".
- Tabel panas: kolom pertama nama penyakit (110px), 8 kolom pekan (judul = nomor pekan, pekan 38–45). Tiap sel = jumlah kunjungan pekan itu, warna dari skala per baris: `t = (n − min baris) / (maks baris − min baris, atau 1) × 0,99`. Teks putih pada dua warna tergelap. Tooltip bawaan `title`: "${penyakit}, ${labelPekan}: ${n} kunjungan".
- Skala warna 5 tingkat, terang ke gelap: `#E6F0FF`, `#B5CEF8`, `#6FA3F5`, `#1F6FEB`, `#1553B8` (`RAMP`, `:293`). Legenda: "sepi" · 5 kotak · "ramai".
- Kalimat: "Yang menonjol: **batuk pilek** terus naik sejak pekan 38; **maag** memuncak pekan 42 (UTS) dan diperkirakan naik lagi menjelang UAS." Tertulis tetap di kode, bukan hitungan.

**Bila satu penyakit:**
- `h2` "Analisis ${nama huruf kecil}"; keterangan "8 pekan terakhir · untuk membaca siapa dan kapan".
- Tiga kolom (`.mini3`):
  1. `h3` "Angkatan", "% kunjungan": 4 batang berlabel "2026", "2025", "2024", "2023" dengan nilai "${n}%". Batang terpanjang biru, lainnya `#BFD3F2`. Panjang = nilai / terbesar.
  2. `h3` "Hari datang", "% kunjungan": 7 batang "Sen Sel Rab Kam Jum Sab Ahd". Data penyakit bila ada (hanya Batuk pilek: 24, 20, 14, 12, 11, 9, 10), selain itu `HARI_BIASA` = 18, 16, 14, 14, 13, 12, 13.
  3. `h3` "Datang berulang", "≥2× dalam 30 hari": angka besar 28px, di bawahnya "mahasiswi".
- Kotak ✦ "SEDIA ✦ · BACAAN" berisi `catatan` penyakit (teks tetap per penyakit, lihat 9).

### 3.6 Kartu Artinya untuk UKK (`kartuImplikasi`, `:396-408`)
Kolom kanan, menempel di laptop.

**Kepala.** `h2` "Artinya untuk UKK" + label hijau "✦ SEDIA" (`t-ai`). Keterangan: "${'Semua penyakit' atau nama} · sampai belanja berikutnya (±${JARAK_BELANJA_HARI} hari)" (contoh: "… (±32 hari)").

**Bagian "Obat" (`h3`).** Obat yang dihitung = obat milik penyakit terpilih (semua obat bila "Semua penyakit"), tanpa obat golongan `keras`.
- Bila ada obat kurang: satu baris per obat (`.orow2`), urut dari "cukup untuk" paling sedikit hari ke terbanyak. Kiri: nama tebal, baris baru kecil abu "Butuh ±${butuh} · sisa ${stok} ${satuan} (cukup ${cukup} hari)". Kanan: label `Kurang ${jumlah}`, merah (`t-merah`) bila cukup < 14 hari, kuning (`t-kuning`) bila ≥ 14.
- Bila tidak ada yang kurang: teks kecil abu "Semua obat cukup."
- Bila ada obat cukup: `<details>` "${n} obat cukup", isi baris `.mini`: "${nama}" · "cukup ${hari} hari" abu.
- Bila ada obat keras di kelompok itu: teks kecil abu "${nama, nama} tidak dihitung: obat keras, belum ada pelimpahan dokter."
- Bila ada obat kurang: kotak ✦ (label "SEDIA ✦"): "Perkiraan belanja **${rupiah}** untuk ${n} obat. Jumlahnya sudah siap di Belanja lewat **Isi cepat SEDIA**." Lalu tombol biru "Buka Belanja ›" (tautan `belanja.html`). Rupiah = jumlah (kurang × harga satuan) obat yang kurang.

Contoh "Semua penyakit" dengan data contoh: 6 obat kurang, urut: Setirizin 10 mg (cukup 2 hari, Kurang 50, merah), Zinc 20 mg (17 hari, Kurang 60), Mikonazol krim 2% (29, Kurang 7), Ambroksol 30 mg (31, Kurang 70), Dekstrometorfan 15 mg (33, Kurang 30), Oralit (34, Kurang 13). Perkiraan belanja Rp 176.000. "4 obat cukup" (Parasetamol, Ibuprofen, CTM, Antasida). "Amoksisilin 500 mg, Omeprazol 20 mg tidak dihitung: obat keras, belum ada pelimpahan dokter."

**Bagian "Antrean" (`h3`, hanya Perawat).** "Senin pagi diperkirakan **±${round(depan[0] × BAGIAN_SENIN)} pasien**. ${kalimat}". Kalimat: bila `depan[0] > dasar × 1,15` → "Pertimbangkan buka UKK 30 menit lebih awal." selain itu "Masih wajar."

**Bagian "Tindakan perawat" (`h3`, hanya Perawat).** `h3` "Tindakan perawat" + " · saran dari pola kunjungan" (kecil abu, tidak tebal). Kartu `.tind` bingkai tipis:
- Judul tebal: bila satu penyakit "${judul}"; bila semua "${nama penyakit} · ${judul}".
- Isi kecil di bawahnya.
- Semua penyakit: satu kartu per penyakit, memakai tindakan pertama penyakit itu. Satu penyakit: semua tindakannya.

Isi tindakan tetap per penyakit ada di bagian 9.

### 3.7 Kartu Seberapa tepat SEDIA (`kartuTepat`, `:411-433`)
`h2` "Seberapa tepat SEDIA" + label "✦ SEDIA". Isi berurutan:

**a. Kotak ✦ "SEDIA ✦ · BULAN LALU"** (huruf 15px): "Oktober, tebakan pemakaian obat rata-rata **meleset ${rataOkt}%**. Kalau SEDIA bilang 100 tablet, yang terpakai biasanya ${100−rataOkt}–${100+rataOkt}." (contoh: meleset 10%, "90–110").

**b. "Perkiraan vs terpakai, Oktober" (`h3`).** Legenda: garis teal putus-putus "Perkiraan", garis biru "Terpakai". Enam baris (`.cmpbar`, 3 kolom), urutan tetap: Parasetamol, Ambroksol, Antasida doen, Ibuprofen, Oralit, Dekstrometorfan.
- Kolom 1: nama tanpa kekuatan (potong dari angka pertama; "Antasida doen" tetap), baris kecil "${perkiraan} → ${terpakai} ${satuan}".
- Kolom 2: dua batang: perkiraan (garis teal putus-putus) dan terpakai (biru). Panjang = nilai / nilai terbesar di enam baris (846). `title`: "Perkiraan ${a}, terpakai ${b}".
- Kolom 3: label menurut selisih `m = |terpakai − perkiraan| / terpakai`: `m ≤ 10%` "Tepat" hijau; `m ≤ 25%` "Sedikit meleset" kuning; selain itu "Meleset" merah.

**c. `h3` "Nilai tiap cara menebak".** Keterangan: "Rata-rata meleset (%) saat diuji pada data lama · angka kecil = lebih tepat · bingkai = yang dipakai". Peta panas: baris = 5 penyakit, kolom = 5 cara (judul kolom = nama awam cara). Sel = "${w}%" dan " ✓" pada cara yang dipakai (bingkai hitam 2px). Warna: `t = 1 − (w − WAPE_TERBAIK) / (WAPE_TERBURUK − WAPE_TERBAIK)`, makin tepat makin gelap. Sel kosong (data kurang): abu `#F2F4F7`, teks "—", `title` "Data belum cukup". `title` sel: "${penyakit}, ${cara}: meleset ${w}%". Legenda "sering meleset" · 5 kotak · "lebih tepat".
Kalimat di bawah: "SEDIA lebih tepat dari cara lama di ${n} dari ${total} penyakit. Gatal kulit tetap memakai cara lama karena datanya sedikit." (n = jumlah penyakit dengan meleset terpilih < meleset cara lama; contoh: 4 dari 5). Kalimat kedua tertulis tetap.

**d. "Uji coba belanja pada data lama" (`h3`).** Keterangan: "${pekan} pekan terakhir dijalankan ulang dua kali: belanja cara lama (beli sebanyak pemakaian sebulan) dan belanja ikut saran SEDIA, untuk ${obat} obat." Tabel 3 kolom (`.banding`), kepala kosong · "Cara lama" · "Saran SEDIA":

| Baris | Cara lama | Saran SEDIA |
|---|---|---|
| Rata-rata nilai obat di lemari | "Rp 5,76 jt" | "**Rp 3,25 jt**" |
| Obat sempat habis | "tidak pernah" | "**13× sehari**" |

Format juta: "Rp " + (nilai/1.000.000 dengan 2 desimal, koma desimal) + " jt".
Kalimat: "Artinya: dengan saran SEDIA, uang yang “diam” di lemari turun ${round((1 − stok SEDIA / stok lama) × 100)}%. Gantinya, ${kosong} kali dalam ${pekan} pekan ada satu obat habis sehari sebelum belanja datang. Cadangan obat yang sering dipakai sedang dinaikkan supaya ini tidak terjadi." (contoh: turun 44%, 13 kali dalam 26 pekan). Tanda kutip lengkung “ ”.

### 3.8 Kartu Cara SEDIA menebak (`kartuCara`, `:435-453`)
`h2` "Cara SEDIA menebak" + label "✦ SEDIA". Isi berurutan:
1. Kecil: "Tiap penyakit dicoba dengan 5 cara pada data lama. Yang paling jarang meleset dipakai."
2. Lima baris `.cara` (kolom kiri 150px nama tebal, kanan penjelasan), persis:

| Cara | Penjelasan |
|---|---|
| Cara lama | Sama dengan pekan yang sama tahun lalu. Jadi pembanding. |
| Rata-rata | Rata-rata beberapa pekan terakhir. |
| Pola musiman | Melihat naik-turun yang berulang tiap tahun, misalnya musim hujan. |
| Ikut kalender | Memperhitungkan ujian, libur, Ramadan, dan musim hujan. |
| Belajar banyak faktor | Belajar dari banyak tanda sekaligus. Butuh data banyak. |

3. Kotak `.contoh` "Arti “meleset ${meleset}%”" (tebal, tanda kutip lengkung; meleset = Batuk pilek, 33): "Kalau SEDIA menebak 100 pasien batuk pilek, kenyataannya biasanya antara ${100−meleset} dan ${100+meleset}. Pita hijau di grafik menunjukkan rentang ini."
4. Kotak `.contoh` "Contoh hitungan: Ambroksol 30 mg" (obat tetap `amb`), empat langkah (huruf kecil):
   1. "Pemakaian bulan depan diperkirakan **${h dibulatkan 1 desimal} tablet/hari** (ikut naiknya batuk pilek)."
   2. "Harus cukup sampai belanja berikutnya (${JARAK_BELANJA_HARI} hari) + menunggu barang datang (${LAMA_TUNGGU} hari) = ${JARAK+LAMA} hari → **${pakai} tablet**."
   3. "Ditambah **cadangan ${cadangan} tablet**, jaga-jaga kalau pasien lebih banyak dari tebakan. Cukup untuk ${PELUANG_CUKUP} dari 100 kemungkinan."
   4. "Total ${butuh} − sisa di lemari ${stok} = **kurang ${kurang}** (dibulatkan per 10)."
   Contoh nilai: 9,6 tablet/hari; 32 + 5 = 37 hari → 357 tablet; cadangan 13 tablet; total 370 − 300 = kurang 70.
   Batang bertumpuk 14px: biru `#1F6FEB` = pemakaian, biru muda `#6FA3F5` = cadangan; lebar = nilai / max(total, stok). Legenda: "Pemakaian ${37} hari" dan "Cadangan".
5. `<details>` "Detail teknis" (kecil): 4 baris nama awam · nama teknis (abu, rata kanan) untuk lima cara: Cara lama · Seasonal naive; Rata-rata · Moving average; Pola musiman · Holt-Winters; Ikut kalender · Regresi Poisson + kalender; Belajar banyak faktor · LightGBM. (Lima baris, satu per cara.) Lalu empat baris:
   - "Meleset" · "WAPE, tebakan 1–4 pekan"
   - "Cadangan" · "Safety stock, Z = 1,65 (layanan 95%)"
   - "Batas pesan" · "ROP = pemakaian × 5 hari + cadangan"
   - "Jarak belanja 32 hari" · "EOQ untuk banyak obat sekaligus"
   (angka 1,65 / 95 / 5 / 32 dari konstanta; koma desimal pada Z.)

## 4. Tombol dan aksi

Seluruh aksi tidak menulis data dan tidak membuat catatan aktivitas. Perawat dan Keuangan sama, kecuali ditulis lain.

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| Kartu penyakit: "Batuk pilek", "Demam & nyeri", "Maag", "Diare", "Gatal kulit" (nama + angka + persen + garis mini) | Kartu Prediksi, deretan `.pk` (`:323-328`) | Perawat, Keuangan | Selalu | Menyimpan pilihan di state halaman dan menggambar ulang seluruh isi: kotak ✦, grafik, kotak angka, rincian, Analisis, Artinya untuk UKK. Semua `<details>` tertutup lagi. Kartu itu bertanda terpilih (`aria-pressed="true"`). Pilihan tidak disimpan di URL atau penyimpanan lokal |
| ‹ Semua penyakit | Kartu Prediksi, kanan baris "Pilih penyakit" (`:327`) | Perawat, Keuangan | Hanya tampil bila satu penyakit terpilih | Kembali ke "Semua penyakit", gambar ulang |
| Lihat sebagai tabel | Kartu Prediksi, bawah grafik (`:331`) | Keduanya | Selalu | Membuka/menutup daftar 16 pekan |
| Rincian sumber | Pita periode sel 4 (`:310`) | Keduanya | Selalu | Membuka/menutup 4 baris sumber |
| ${n} obat cukup | Artinya untuk UKK (`:404`) | Keduanya | Hanya tampil bila ada obat cukup | Membuka/menutup daftar |
| Buka Belanja › | Artinya untuk UKK, di kotak ✦ (`:406`) | Keduanya | Hanya tampil bila ≥1 obat kurang | Pindah ke halaman "Belanja obat" (di kerangka: pindah menu, `sedia.js:287`; tanpa perintah, tanpa membawa angka) |
| Detail teknis | Kartu Cara SEDIA menebak (`:448`) | Keduanya | Selalu | Membuka/menutup |
| Arahkan kursor ke grafik | Grafik per pekan (`:370-375`) | Keduanya | Hanya perangkat dengan penunjuk (laptop) | Garis tegak dan tooltip (teks di 3.4d) |
| Arahkan kursor ke sel peta panas / batang Oktober | Analisis, Seberapa tepat | Keduanya | Penunjuk | Tooltip bawaan peramban dari `title` |

Jumlah aksi terdata: 8 kendali yang bisa ditekan atau diarahkan (kartu penyakit dihitung satu kendali berisi 5 kartu) + 2 tooltip bawaan. Tidak ada tombol Ekspor, Unduh, atau Cetak di halaman ini.

Perilaku per peran: lihat bagian 6.

## 5. Dialog, laci, lembar, modal

Tidak ada dialog, laci, lembar, atau modal. `.laci`, `.modal`, `.toast`, `.tirai` hanya ada di CSS (`:119-124`), tidak dipakai. Satu-satunya "lembar" adalah tooltip grafik (`.tip`, `:165`), tidak bisa diklik.

## 6. Keadaan

| Keadaan | Perilaku | Baris |
|---|---|---|
| Awal | "Semua penyakit" terpilih | `:285` |
| Obat semua cukup | "Semua obat cukup."; kotak ✦ belanja dan tombol "Buka Belanja ›" tidak tampil | `:403`, `:406` |
| Tidak ada obat cukup | Rincian "N obat cukup" tidak tampil | `:404` |
| Tidak ada obat keras | Baris "… tidak dihitung" tidak tampil | `:405` |
| Penyakit tanpa faktor khusus | Kotak ✦ tanpa ", terutama karena …"; baris Semua penyakit menulis "tidak ada faktor khusus" | `:322`, `:344` |
| Cara belum bisa dinilai (data kurang) | Sel peta panas "—", tidak ikut dipilih | `:236`, `:240`, `:426` |
| Belum ada data / kosong | **Tidak ditangani** di prototipe. Lihat bagian 13 | |
| Offline | Tidak disebut. Halaman membaca data yang sudah dihitung | |

**Per peran** (`body.keuangan .hanya-perawat{display:none}`, `:198`, `:458`):
- Keuangan: bagian "Antrean" dan "Tindakan perawat" disembunyikan. Obat, rupiah, tombol "Buka Belanja ›", Analisis, Seberapa tepat, Cara SEDIA menebak tetap tampil.
- Peran diubah saat halaman terbuka: kelas dipasang ulang tanpa menggambar ulang (`SEDIA.saatPeran`, `:458`).
- Perawat: semua tampil.
- Yang **tidak** disembunyikan dari Keuangan di prototipe, padahal `konsep-solusi.md` §8 melarang: kasus per kamar dan kelompok kecil. Teks `catatan` Gatal kulit menyebut "3 kamar", dan "Datang berulang" tampil dengan angka 1 (Diare). Lihat bagian 13.

**Privasi:** halaman hanya menampilkan jumlah. Tidak ada nama atau kamar per orang. Kalimat `catatan` dan `tindakan` menyebut kamar sebagai pola, bukan identitas.

## 7. Data

Label khusus fasilitas UKK (tulis apa adanya; di kode harus lewat label per fasilitas, keputusan 9 butir 3): "mahasiswi" (Datang berulang, "2 mahasiswi", "9 mahasiswi"), "Angkatan" (2026, 2025, 2024, 2023), "kamar" dan "antarkamar" (faktor, tindakan), "musyrifah" (Ambang waspada), "UKK" ("Artinya untuk UKK", "buka UKK 30 menit lebih awal"), "UAS" dan "UTS" (kalender akademik), "BMKG Jember" (sumber musim).

Semua tabel berkunci `klinik_id`. Yang dibaca (tidak ada yang ditulis oleh halaman):

| Entitas | Kolom yang dipakai | Contoh | Dari mana di bangun asli |
|---|---|---|---|
| Kelompok penyakit | kode, nama | `ispa` "Batuk pilek", `demam` "Demam & nyeri", `lambung` "Maag", `diare` "Diare", `kulit` "Gatal kulit" | `kelompok_penyakit`. Desain 12 Nov §6.3 punya 11 kelompok; layar prototipe 5. Lihat bagian 13 |
| Kunjungan mingguan | minggu (Senin), jumlah | nyata 12 pekan: Batuk pilek 38, 41, 36, 44, 47, 52, 49, 55, 58, 61, 57, 63 | `agg_kunjungan_mingguan` |
| Perkiraan | minggu, h (1–4), nilai, bawah, atas, `model_versi` | Batuk pilek `depan` 66, 70, 74, 78 | `perkiraan` |
| Tebakan lampau | nilai perkiraan h=1 yang dibuat pekan sebelumnya, untuk tiap pekan nyata | Batuk pilek `tebak` 40, 39, 40, … 60 | Perlu riwayat perkiraan tersimpan (tabel `perkiraan` + `backtest`) |
| Dasar | perkiraan tanpa faktor khusus | Batuk pilek 52 | Keluaran model tanpa faktor kalender/musim |
| Faktor | nama, tambahan kunjungan per pekan | Musim hujan +12, Menular antarkamar +5, UAS 7 Des: kurang tidur +3 | `faktor_kelompok` |
| Meleset per cara | WAPE % per kelompok per cara (urutan: Cara lama, Rata-rata, Pola musiman, Ikut kalender, Belajar banyak faktor; `null` = data kurang) | Batuk pilek 43, 45, 37, 33, 41 | `backtest` |
| Cara terpilih | indeks cara dengan WAPE terkecil | Batuk pilek = Ikut kalender | `model_registry` |
| Sebaran | angkatan (%), hari dalam pekan (%), kasus berulang 30 hari | Batuk pilek angkatan 41, 26, 19, 14; hari 24, 20, 14, 12, 11, 9, 10; berulang 6 | Tabel agregat baru (audit bagian 10, #10) |
| Obat | id, nama, satuan, golongan (`bebas`, `terbatas`, `keras`), pakai/hari, harga beli, stok, kelompok penyakit | Ambroksol 30 mg, tablet, terbatas, 8/hari, Rp 250, stok 300, `ispa` | `obat`, `batch`, `mutasi_stok` |
| Perkiraan vs terpakai bulan lalu | id obat, perkiraan, terpakai | Parasetamol 800 → 846 | Belum ada tabel. Perlu menyimpan perkiraan pemakaian per obat per bulan |
| Simulasi belanja | pekan, jumlah obat, hari kosong dan stok rata-rata (SEDIA dan cara lama) | 26 pekan, 16 obat, 13 vs 0, Rp 3.251.025 vs Rp 5.763.194 | `worker/sedia_worker/simulasi.py` |
| Sumber data | label dan keterangan | lihat 3.2 | Dihitung dari data nyata |
| Parameter belanja | `HARI_SETUJU_BELANJA`, `HARI_KIRIM_APOTEK`, `JARAK_BELANJA_HARI` | 3, 2, 32 | `sedia.js:118`; milik Belanja, dibaca di sini |

Status dan transisi: tidak ada. Halaman tanpa status.

## 8. Rumus dan aturan

### 8.1 Konstanta (`perkiraan.html:205-265`)

| Nama | Nilai | Satuan | Dipakai untuk |
|---|---|---|---|
| `N_LALU` | 12 | pekan | Pekan nyata di grafik |
| `N_DEPAN` | 4 | pekan | Pekan perkiraan |
| `PEKAN_AWAL` | Senin 17 Agu 2026 | tanggal | Tanggal pekan ke-1 (hanya contoh) |
| `HARI_SETUJU_BELANJA` | 3 | hari | Waktu tunggu |
| `HARI_KIRIM_APOTEK` | 2 | hari | Waktu tunggu |
| `LAMA_TUNGGU` | 3 + 2 = 5 | hari | Waktu tunggu total |
| `JARAK_BELANJA_HARI` | 32 | hari | Jarak belanja |
| `Z_LAYANAN` | 1,65 | simpangan baku | Cadangan (layanan 95%) |
| `PELUANG_CUKUP` | 95 | % | Teks "Cukup untuk 95 dari 100 kemungkinan" |
| `BAGIAN_SENIN` | 0,22 | pecahan pekan | Pasien Senin |
| `WAPE_TERBAIK` | 20 | % | Batas terang-gelap peta panas |
| `WAPE_TERBURUK` | 50 | % | Batas terang-gelap peta panas |
| Batas "Tepat" / "Sedikit meleset" | 10 / 25 | % | Label Oktober |
| Batas merah "Kurang" | 14 | hari cukup | Warna tag |
| Ambang "buka lebih awal" | 1,15 | × dasar | Kalimat antrean |
| Ambang kenaikan merah | 5 | % | Warna persen kartu penyakit |
| Bulat belanja | 10 (1 untuk tube dan sachet) | satuan | Bulatkan jumlah kurang |
| Faktor ruang sumbu Y | 1,05 (maks dibulatkan ke atas per 10) | × nilai terbesar | Skala sumbu Y grafik |

### 8.2 Hitungan penyakit (`:269-270`, `:297-300`, `:240`)

- `kenaikan(p) = depan[0] / dasar − 1`. Ditampilkan `pct` = tanda + atau − (tanda minus sebenarnya "−", U+2212) dan persen bulat.
- `faktorObat(p) = rata(depan) / rata(4 pekan nyata terakhir)`. Contoh Batuk pilek 1,205.
- Cara terpilih (`pilih`) = cara dengan WAPE terkecil, abaikan `null`; sama besar menang yang lebih awal. `meleset` = WAPE itu. `lama` = WAPE cara pertama ("Cara lama").
- Semua penyakit (`:296-299`): nyata, tebak, depan = jumlah per pekan semua penyakit; dasar = jumlah dasar; `meleset` = rata-rata `meleset` per penyakit dibulatkan (32); `lama` = rata-rata `lama` dibulatkan (41).
- Contoh semua: depan 153, 163, 173, 183; dasar 132; nyata 12 pekan 105 … 148.

### 8.3 Hitungan obat (`kebutuhan`, `:271-274`)

```
h        = pakai_per_hari × faktorObat(penyakit obat)
sd       = max(√h, 0,35 × h)
cadangan = ceil(Z_LAYANAN × sd × √LAMA_TUNGGU)
pakai    = ceil(h × (JARAK_BELANJA + LAMA_TUNGGU))
butuh    = pakai + cadangan
kurang   = stok < butuh ? ceil((butuh − stok) / bulat) × bulat : 0
cukup    = floor(stok / h)   (hari)
```
Rupiah belanja = jumlah (kurang × harga) untuk obat kurang. Obat golongan `keras` dikeluarkan sebelum dihitung.
Urutan baris obat kurang: `cukup` naik (paling genting dulu).

### 8.4 Lain-lain
- Antrean Senin: `round(depan[0] × 0,22)`.
- Rentang perkiraan: `depan × (1 ± meleset/100)` dibulatkan (`:325`). Dipakai di kotak angka, pita, tooltip.
- Label Oktober: `m = |terpakai − perkiraan| / terpakai`; rata-rata = rata-rata `m` enam obat × 100, dibulatkan (contoh 10).
- Nomor pekan: ISO 8601 (Kamis menentukan tahun). Pekan mulai Senin (`:280`).
- Warna peta panas per cara: `RAMP[clamp(floor(t × 5), 0, 4)]`.
- Obat per penyakit: `pct`, `ibu` → demam; `amb`, `dmp`, `ctz`, `ctm`, `amx` → ispa; `ant`, `ome` → lambung; `ora`, `znc` → diare; `mik` → kulit (`:242-255`).

**Perbedaan dengan keputusan pemilik:** rumus di `:271-274` adalah versi sederhana (`ponytail:` di `:272`: tanpa variasi lama tunggu). Keputusan 7: versi lengkap dengan σd dan σL, ROP, isi-sampai-batas. Bangun versi lengkap. "Contoh hitungan" dan "Detail teknis" mengikuti rumus yang dipakai.

## 9. Teks dan saran SEDIA ✦

Setiap angka layar berasal dari rumus atau model. LLM tidak menulis angka (desain 12 Nov, K13). Prototipe tidak memakai LLM sama sekali; semua kalimat adalah templat dengan angka.

| Kartu/kalimat | Masukan | Jenis | Komponen AI (desain 12 Nov §2) |
|---|---|---|---|
| "SEDIA ✦ · PERKIRAAN" (3.4a) | `depan[0]`, `dasar`, faktor pertama tiap penyakit | Templat kalimat + rumus `kenaikan` | **AI-2** (perkiraan, faktor) |
| Grafik, kotak "Pekan depan/Puncak", Rentang biasa | `perkiraan.nilai/bawah/atas` | Model | **AI-2**. Pita prototipe = ± WAPE %; AI-2 punya rentang 80% konformal (terlalu sempit, Q64). Lihat bagian 13 |
| "Kenapa naik?" dan faktor | `faktor_kelompok`, dasar | Model + aturan kalender/musim | **AI-2**. Musim hujan: lihat bagian 13 |
| Garis "Tebakan SEDIA" (nyata vs tebak) | perkiraan h=1 pekan lalu | Model (riwayat) | **AI-2** |
| ✦ "BACAAN" per penyakit (3.5, teks `catatan`) | agregat angkatan/hari, kamar | Prototipe: teks tetap. Asli: aturan atas agregat | **Belum ada komponen.** Usulan: aturan templat dari agregat (audit bagian 10 #10) |
| "Tindakan perawat" | pola kunjungan per kamar, lonjakan | Prototipe: teks tetap. Asli: aturan peringatan lonjakan | **Belum ada komponen** (audit bagian 10 #9; bendera outlier desain §5.3 butir 6 baru disimpan) |
| "Antrean" (Senin) | `depan[0] × 0,22`, ambang 1,15 | Rumus + aturan | **Belum ada komponen** (turunan AI-2) |
| "Artinya untuk UKK / Obat" | `depan`, pakai/hari, stok, harga, parameter belanja | Rumus (pesan §7.3) × faktor | **AI-3** (rumus × faktor AI-2). `06-ai-spec.md` §6.2 melarang; keputusan 13 Nov mengizinkan |
| "Perkiraan belanja … Isi cepat SEDIA" | hasil baris di atas | Rumus | **AI-3** (`usulan_pesanan`). Angkanya harus sama dengan Belanja. Lihat bagian 13 |
| "Seberapa tepat" kotak "BULAN LALU" dan Oktober | perkiraan vs terpakai per obat | Hitungan atas data nyata | **AI-2/AI-3** (`backtest`) |
| Peta panas "Nilai tiap cara" | WAPE per cara per kelompok | Hitungan | **AI-2** (`backtest`) |
| "Uji coba belanja pada data lama" | simulasi 26 pekan | Simulasi | **AI-3** × **AI-2** (`simulasi.py`; notebook juri §10 butir 9) |
| "Cara SEDIA menebak" dan "Contoh hitungan" | rumus §8.3 | Penjelasan | **AI-2** dan **AI-3** (isi dokumentasi) |
| Peta panas "Analisis" semua penyakit + "Yang menonjol: …" | `nyata` 8 pekan | Prototipe: kalimat tetap | **Belum ada komponen** (aturan: kenaikan beruntun, puncak) |

Isi teks tetap per penyakit di prototipe (salin persis; angka di dalamnya adalah contoh):

**Batuk pilek** (`:221-222`)
- catatan: "Ramai Senin–Selasa, setelah pulang kampung akhir pekan. Angkatan 2026 paling banyak (masih adaptasi)."
- tindakan: "Ambang waspada" — "≥8 kasus sepekan dari kamar yang berdekatan → lapor musyrifah, sarankan buka jendela & masker." · "Pisahkan antrean batuk" — "Beri masker sejak daftar; periksa di kursi dekat jendela." · "Batuk ≥2 pekan" — "Rujuk ke Puskesmas untuk cek TB. 2 mahasiswi masuk kriteria ini."
- faktor: "Musim hujan" +12; "Menular antarkamar" +5; "UAS 7 Des: kurang tidur" +3.

**Demam & nyeri** (`:225-226`)
- catatan: "Merata di semua angkatan."
- tindakan: "Demam ≥3 hari" — "Musim hujan: rujuk cek darah (trombosit) untuk menyingkirkan DBD." · "Catat suhu tiap kunjungan" — "Supaya pola demam terbaca dan ambang waspada bisa dihitung."
- faktor: "Musim hujan" +4.

**Maag** (`:229-230`)
- catatan: "Naik tiap 2 pekan sebelum ujian, terlihat juga Mei lalu. Banyak yang datang berulang."
- tindakan: "Maag berulang" — "9 mahasiswi datang ≥2× dalam 30 hari → konseling pola makan, catat di profil." · "Tanda bahaya" — "Nyeri hebat, muntah darah, atau BAB hitam → rujuk segera."
- faktor: "Menjelang UAS: telat makan" +6.

**Diare** (`:233-234`)
- catatan: "Sering berkelompok: beberapa kasus di hari yang sama setelah makan dari sumber yang sama."
- tindakan: "Ambang dugaan sumber bersama" — "≥3 kasus dalam 2 hari → tanya makanan & air yang sama, lapor bagian dapur." · "Cek dehidrasi" — "Lemas, jarang kencing, atau tidak bisa minum → oralit di tempat, observasi 1 jam, rujuk bila tidak membaik."
- faktor: "Air keruh saat hujan" +3.

**Gatal kulit** (`:237-238`)
- catatan: "Separuh kasus dari 3 kamar yang sama. Datanya sedikit, jadi tebakan paling sering meleset."
- tindakan: "Gudik: obati sekamar sekaligus" — "Kalau satu kena, teman sekamar ikut diperiksa. Permetrin = obat keras → rujuk." · "Kontrol ulang" — "Tandai kamar yang kena, periksa ulang 2 pekan lagi."
- faktor: "Gudik menyebar antarkamar" +3.

Isi `ambang`, ambang kasus, dan rujukan klinis di atas perlu ditinjau tenaga kesehatan (bagian 13).

## 10. Hanya demo dan disimulasikan

**Hanya demo, jangan dibangun:**
- Seluruh data contoh di `PENYAKIT`, `OBAT`, `OKTOBER`, `SIMULASI_BELANJA`, `SUMBER`, `DIBUAT`, `HARI_BIASA` (`:205-262`).
- Tanggal tetap: `PEKAN_AWAL` 17 Agu 2026, `DIBUAT` "Senin, 9 Nov 2026 · 06.00", teks "– 6 Des 2026" (`:307`), "UAS 7 Des", "Nov 2024 – 8 Nov 2026 · 24 bulan · 5.812 kunjungan".
- Angka di teks tindakan ("2 mahasiswi", "9 mahasiswi").
- Pemuat berkas `sedia.js` dengan `?v=Date.now()` (`:202`, komentar `ponytail:` "selalu ambil sedia.js terbaru …").
- Tidak ada tombol "Ganti peran" atau "Ulang contoh" di halaman ini (ada di kerangka).

**Disimulasikan, harus dibangun asli:**

| Di prototipe | Versi asli |
|---|---|
| Nilai kunjungan, tebakan, perkiraan, dasar, faktor ditulis tangan | Dari worker: `agg_kunjungan_mingguan`, `perkiraan`, `faktor_kelompok`; ramalan dihitung ulang tiap malam, model dilatih ulang tiap Minggu (desain 12 Nov §3). Prototipe menulis "diperbarui otomatis tiap Senin": lihat bagian 13 |
| WAPE per cara ditulis tangan | Dari `backtest` (rolling, latih minimum 26 minggu) |
| Cara terpilih = WAPE terkecil | Dari `model_registry`; aturan desain: model harus menang ≥10% dari cara sederhana (K4). Lihat bagian 13 |
| `kebutuhan()` sederhana, `ponytail:` di `:272` "tanpa variasi lama tunggu; worker memakai rumus lengkap" | Rumus lengkap dengan σd dan σL, ROP, isi-sampai-batas (keputusan 7). Batas yang ditandai komentar itu: tanpa variasi lama kirim |
| Stok dan pakai/hari ditulis tangan (`OBAT`) | Stok hidup dari Stok (batch yang belum lewat ED); pakai/hari dihitung dari data (`agg_pemakaian_harian`, rata-rata 90 hari) |
| Perkiraan vs terpakai Oktober (`OKTOBER`) | Perkiraan pemakaian per obat yang disimpan bulan lalu dibanding pemakaian nyata |
| `SIMULASI_BELANJA` ditulis tangan (13 vs 0) | Hasil simulasi ulang di data nyata/replika. Desain 12 Nov §13 mencatat 20 vs 2 hari-obat kosong; angka layar harus mengikuti simulasi, apa adanya |
| Tombol "Buka Belanja ›" hanya tautan | Pindah halaman Belanja; bila dijanjikan "sudah siap … lewat Isi cepat SEDIA", jumlah harus benar-benar terisi di Belanja (bagian 13) |
| Tindakan dan catatan teks tetap | Aturan tertulis dari data (lonjakan, kasus berulang, kamar berdekatan) |
| Grafik dan tooltip buatan tangan (SVG) | Boleh pustaka grafik, asal tampilan dan teks tooltip sama |
| Tooltip hanya hover | Perlu padanan sentuh di HP (bagian 13) |

## 11. Kasus tepi yang ditangani

- Cara tanpa data (`null`): sel "—", dikeluarkan dari pemilihan cara (`:236`, `:240`, `:426`).
- Skala garis mini dan peta panas saat semua nilai sama: pembagi dipaksa 1 (`:348`, `:385`).
- Penyakit tanpa faktor khusus: kalimat dan baris disesuaikan (`:322`, `:344`).
- "Kenapa naik?" berubah jadi "Kenapa segini?" bila rata-rata perkiraan tidak melebihi dasar (`:336`).
- Penyakit tanpa data hari: memakai `HARI_BIASA` (`:391`).
- Obat tube/sachet dibulatkan per 1, lainnya per 10 (`:273`).
- Obat keras tidak dihitung dan dijelaskan alasannya (`:405`).
- Kotak belanja dan tombol hanya bila ada yang kurang (`:406`).
- Grafik digambar ulang saat ukuran jendela berubah; tooltip dijepit agar tidak keluar lebar (`:374`, `:455`).
- HP: label sumbu X dijarangkan, tinggi grafik dikurangi (`:352`, `:366`).
- Pemilihan penyakit selalu bisa dibatalkan lewat "‹ Semua penyakit".
- Peran Keuangan: bagian klinis disembunyikan; perubahan peran langsung berlaku (`:458`).
- Teks yang dipecah dari `SUMBER[0][1]` bergantung pada pemisah " · " (`:309`).

## 12. Kriteria terima

Dengan data contoh prototipe (angka berbeda bila data asli berbeda):
- [ ] Halaman terbuka di `/perkiraan` untuk Perawat dan Keuangan, tidak untuk peran lain. Menu ada di grup "Obat & uang", label "Perkiraan".
- [ ] Kepala berjudul "Perkiraan kunjungan & kebutuhan" dengan sub sesuai 3.1.
- [ ] Pita periode menampilkan 4 sel; "Rincian sumber" membuka 4 baris sesuai 3.2.
- [ ] Awal: "Semua penyakit". Kotak ✦: "Pekan depan diperkirakan ±153 kunjungan, +16% dari biasanya. Kenaikan terbesar: Batuk pilek +27% karena musim hujan."
- [ ] Kotak angka "Semua penyakit": "104–202", "Pekan 49 · 30 Nov–6 Des · ±183", "meleset 32%", "cara lama 41%".
- [ ] Mengetuk "Batuk pilek" menampilkan "Batuk pilek: pekan depan ±66 kunjungan, +27% dari biasanya, terutama karena musim hujan.", kartu terpilih bergaris biru, tombol "‹ Semua penyakit" muncul, kotak angka "44–88".
- [ ] Rincian Batuk pilek: dasar 52, +12, +5, +3, total 72, judul "Kenapa naik?", kalimat "Ditebak dengan cara ikut kalender, …".
- [ ] Faktor "Musim hujan" tampil di Batuk pilek, Demam & nyeri, dan (sebagai "Air keruh saat hujan") Diare.
- [ ] Grafik 16 titik: 12 biru bertitik, garis putus-putus teal, pita hijau muda melebar dari pekan 45, garis "Hari ini". Tooltip pekan 46 laptop: "Perkiraan 66 (biasanya 44–88)".
- [ ] "Lihat sebagai tabel" memuat 12 baris "tebakan … · nyata …" dan 4 baris "perkiraan …".
- [ ] Analisis semua penyakit: peta panas 5 baris × 8 kolom (pekan 38–45) dan kalimat "Yang menonjol: …". Analisis Batuk pilek: Angkatan 41/26/19/14 %, Hari 24/20/14/12/11/9/10 %, Datang berulang 6 mahasiswi, kotak "SEDIA ✦ · BACAAN".
- [ ] Artinya untuk UKK "Semua penyakit": 6 baris Kurang (urutan Setirizin 50 merah, Zinc 60, Mikonazol 7, Ambroksol 70, Dekstrometorfan 30, Oralit 13), "Perkiraan belanja Rp 176.000 untuk 6 obat", "4 obat cukup", baris obat keras Amoksisilin dan Omeprazol.
- [ ] "Buka Belanja ›" memindahkan ke Belanja obat.
- [ ] Antrean Perawat: "Senin pagi diperkirakan ±34 pasien. Pertimbangkan buka UKK 30 menit lebih awal." (Semua penyakit).
- [ ] Peran Keuangan: "Antrean" dan "Tindakan perawat" tidak tampil; "Obat" dan rupiah tampil.
- [ ] Seberapa tepat: "meleset 10%", "90–110"; Oktober: Parasetamol Tepat, Ambroksol Sedikit meleset, Antasida doen Tepat, Ibuprofen Tepat, Oralit Meleset, Dekstrometorfan Tepat.
- [ ] Peta panas cara: Gatal kulit kolom "Belajar banyak faktor" "—"; ✓ pada Batuk pilek "Ikut kalender", Diare "Pola musiman", Gatal kulit "Cara lama"; kalimat "… di 4 dari 5 penyakit".
- [ ] Simulasi: "Rp 5,76 jt" vs "Rp 3,25 jt"; "tidak pernah" vs "13× sehari"; "turun 44%".
- [ ] Contoh hitungan Ambroksol: 9,6 tablet/hari; 37 hari → 357 tablet; cadangan 13; total 370 − 300 = kurang 70.
- [ ] "Detail teknis" menampilkan 5 nama teknis dan 4 baris istilah dengan Z = 1,65 dan "layanan 95%".
- [ ] HP (≤ 760px): satu kolom dalam urutan 2; 2 kartu penyakit per baris; label sumbu X dijarangkan; tinggi tombol ≥ 44px; konten tidak tertutup bilah bawah (padding bawah 150px).
- [ ] Halaman tidak menulis data apa pun dan tidak membuat catatan aktivitas.

## 13. Belum jelas

1. **"Isi cepat SEDIA" tidak ada di prototipe.** Teks `:406` menyebut "Jumlahnya sudah siap di Belanja lewat Isi cepat SEDIA", tetapi tidak ada tombol atau teks itu di `belanja.html` (dicari: "isi cepat"). Tautan "Buka Belanja ›" tidak membawa angka. Belum jelas apakah fitur itu harus dibangun di Belanja atau kalimat diubah.
2. **Dua sumber pakai-per-hari berbeda.** Perkiraan memakai pakai/hari dari Stok (`OBAT`, mis. Parasetamol 25, Ambroksol 8). Belanja memakai `PEMAKAIAN_HARIAN` (Parasetamol 45, Ambroksol 20; `sedia.js:82`). Angka "Kurang" di Perkiraan dan di Belanja tidak akan sama. Perlu satu sumber.
3. **Faktor "Musim hujan".** Keputusan pemilik: tetap tampil. Desain 12 Nov §5.3 butir 4 mematikan `musim_hujan` sampai ada 104 minggu data dan riset cuaca (13 Nov) tidak menemukan bukti di data. Belum diputuskan: worker menghidupkan fitur, atau layar menampilkan faktor dengan label "belum terbukti". Prototipe menampilkan "Musim hujan +12" tanpa label bukti. `analisis-ux.md` Jawaban 1 butir 4 menyarankan label "tidak dipakai" untuk faktor tak terbukti.
4. **Faktor kalender "UAS 7 Des: kurang tidur" dan "Menjelang UAS: telat makan" menaikkan kunjungan.** Data nyata (desain 12 Nov §5.2): UAS ×0,84 (turun) di klinik putri. Penyebutan "UTS" di Analisis semua penyakit juga bertentangan: UTS tidak dimasukkan ke kalender (§5.3 butir 1). Arah dan nama faktor kalender di layar belum selaras.
5. **Rentang "biasa" di grafik.** Prototipe: ± WAPE %. Desain: rentang 80% konformal, dan di data riwayat pendek mencakup 59–82% kejadian per kelompok setelah perbaikan 15 Nov, dibanding 26–31% sebelumnya (Q64). Belum jelas mana yang dipakai dan bagaimana teks "Pita hijau di grafik menunjukkan rentang ini" disesuaikan.
6. **Pilihan cara.** Prototipe memilih WAPE terkecil. Desain: model harus menang ≥10% dari cara sederhana (K4). Dengan aturan ini Maag (37 vs 41 cara lama) kembali ke "Cara lama". Juga belum dicek apakah worker punya Holt-Winters ("Pola musiman"); desain menolak musiman tahunan di riwayat pendek (K3). Nama lima cara di layar mungkin harus berubah.
7. **Kelompok penyakit.** Layar 5 kelompok; desain 12 Nov §6.3 11 kelompok (Anemia & haid, Luka & cedera, Gigi & mulut, dst.). Keputusan 1: "kelompok penyakit mengikuti layar prototipe". Belum jelas nasib kelompok yang tidak diramal (Layanan, Lainnya) dan obat milik kelompok baru; obat tanpa kelompok tidak punya `faktorObat`.
8. **Jadwal hitung.** Layar: "diperbarui otomatis tiap Senin", `DIBUAT` Senin 06.00. Desain: ramalan tiap malam 01.30, latih ulang tiap Minggu 02.00.
9. **Perkiraan vs terpakai Oktober per obat.** Model memperkirakan per kelompok, bukan per obat (desain K2). Belum ada tabel perkiraan per obat per bulan. Cara memperoleh "perkiraan Oktober" per obat belum ditentukan.
10. **Simulasi belanja.** Layar: SEDIA 13 hari-obat kosong vs cara lama 0, uang tertahan turun 44%. Desain §13/Q65: replika memberi 20 vs 2 hari dan 193 vs 17 unit. Kalimat "Cadangan obat yang sering dipakai sedang dinaikkan supaya ini tidak terjadi" menyatakan perbaikan yang belum ada; belum jelas apakah dipertahankan.
11. **Privasi Keuangan.** `konsep-solusi.md` §8: kasus per kamar tidak boleh tampil ke Keuangan; kelompok < 5 orang tidak ditampilkan. Prototipe menampilkan `catatan` Gatal kulit ("3 kamar yang sama") dan "Datang berulang: 1" (Diare) ke Keuangan, dan hanya menyembunyikan "Antrean" dan "Tindakan perawat". Belum jelas apakah Perkiraan harus disaring lebih ketat.
12. **Teks klinis tetap.** Ambang dan rujukan di `tindakan` (≥8 kasus, ≥3 kasus dalam 2 hari, rujuk TB, DBD, oralit, permetrin) tidak punya sumber di dokumen. Perlu tinjauan tenaga kesehatan sebelum dibangun. Angka dalam kalimat ("2 mahasiswi", "9 mahasiswi") harus dihitung dari data.
13. **Cacat kecil di prototipe.** Faktor pertama diubah ke huruf kecil dalam kalimat ✦ (`:321`, `:322`), sehingga "Menjelang UAS: telat makan" menjadi "menjelang uas: telat makan". Judul `<title>` "Perkiraan obat" berbeda dengan judul kepala "Perkiraan kunjungan & kebutuhan" dan menu "Perkiraan" (audit bagian 2 menyebut "Perkiraan obat"). Belum jelas judul mana yang resmi. Kalimat di Analisis (peta panas) menyebut "pekan 38" dan "pekan 42" tetap, bukan dihitung.
14. **Keadaan kosong.** Tidak ada teks untuk: klinik baru tanpa riwayat, penyakit tanpa perkiraan, backtest belum jalan, obat tanpa kelompok, stok nol. Perlu ditentukan.
15. **Parameter 0,22 untuk "Senin pagi".** Tetap untuk semua penyakit, padahal sebaran hari Batuk pilek menunjukkan Senin 24% dan rata-rata Senin 18% (`HARI_BIASA`). Belum jelas sumber asli.
16. **Tooltip grafik hanya hover.** Tidak ada padanan sentuh untuk HP. Belum jelas apakah harus ada.
17. **Stok di Perkiraan tidak hidup.** Halaman ini tidak mendengar perubahan stok (berbeda dengan Laporan). Belum jelas apakah harus segar tiap kali dibuka.
18. **Tinggi "Seberapa tepat" di HP:** kolom `.cmpbar` memindahkan batang ke bawah (`:194`); tidak ada tangkapan layar untuk dicek.
19. **Titik pindah 899px** disebut di brief tetapi tidak dipakai di halaman ini; hanya 760px dan 1100px.

## 11. Mode perkiraan per kelompok (keputusan Fariq, 15 Nov 2026)

Worker memilih model paling sederhana yang menang: model AI (`glm` dll) dipakai hanya bila mengalahkan cara dasar (naive / rata-rata) secara signifikan di data validasi. Layar menampilkannya dengan *progressive disclosure*:

- Lencana kecil di samping angka perkiraan: `Dasar` (abu-abu) atau `✦ AI` (hijau).
- Ikon ⓘ **diklik** (bukan hover; harus jalan di sentuh dan keyboard) membuka popover 2–3 baris. Dasar: "Data baru {n} minggu. Untuk kelompok ini, perkiraan AI belum terbukti lebih tepat daripada rata-rata, jadi SEDIA memakai rata-rata dulu. AI aktif otomatis begitu terbukti lebih tepat." AI: "Terbukti lebih tepat dari cara dasar (galat {a}% vs {b}%)."
- Galat, nilai p, dan model per kelompok hanya di tab "Seberapa tepat".

### Pembaruan 15 Nov untuk daftar "belum jelas" di atas

- **Butir 3 (musim hujan):** riset cuaca tidak menemukan bukti di 47 minggu. Worker tetap mematikan fitur; layar menampilkan faktor ini dengan label "belum terbukti".
- **Butir 5 (rentang):** pakai rentang 80% worker. Hasil 15 Nov: 93% di 8 minggu tertahan, 75,5% uji bergulir (Q64).
- **Butir 6 (pilihan cara):** diganti aturan "model paling sederhana menang" (06-ai-spec §14.5). Holt-Winters ada di worker. Nama cara layar dipetakan di `worker/sedia_worker/tampilan.py`.
- **Butir 7 (kelompok):** 5 kelompok layar dipetakan dari kelompok worker di `tampilan.py`; tiga kelompok lain tidak tampil (Q68, diputuskan).
- **Butir 10 (simulasi):** angka baru di `docs/backtest/backtest-report.md` dan Q65; teks layar memakai angka itu, bukan angka prototipe.
