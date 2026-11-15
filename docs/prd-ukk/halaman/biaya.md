# Biaya pelayanan

- Berkas sumber: `sedia-prototipe/mockup/halaman/biaya.html` (285 baris) + `aset/sedia.js` blok BIAYA PELAYANAN (`sedia.js:184-223`) + `konsep-solusi.md` §6.1 dan §8. Rujukan tanpa awalan = `biaya.html:<baris>`.
- Peran yang boleh: **Perawat dan Keuangan** (`laila sari`, `index.html:142`). Isi berbeda per peran (bagian 6).
- Grup menu: **Obat & uang** (`index.html:150`; urutan Belanja obat · Anggaran & kas · Biaya pelayanan · Perkiraan; Perawat tidak melihat Anggaran & kas). Tidak ada di bilah bawah HP kedua peran (`index.html:151`); dibuka lewat menu.
- Rute usulan: `/biaya`. Judul tab browser: "Biaya pelayanan · SEDIA" (`:4`). Tab yang aktif bisa dibuka lewat perintah `{tab:'ringkas'|'cek'|'baris'|'cocok'}` (`:280`), mis. rute `/biaya?tab=cocok`.
- Tab: **Ringkasan** · **Cek keuangan ✦** · **Per kunjungan** · **Persediaan & LPJ** (`:273`).

**Keterkaitan dengan Belanja obat dan Anggaran & kas (satu model data uang, keputusan pemilik 13 Nov butir 4):**

| Besaran di halaman ini | Dari mana | Rujukan |
|---|---|---|
| Belanja November | Σ nilai nota bulan itu (Belanja obat), termasuk talangan | `:143,182` |
| Utang ke perawat | Talangan (nota bersumber "talangan") yang belum diganti Keuangan | `:143,246-250` |
| Sisa anggaran (hero, perkiraan, cek) | `anggaran − terpakai` sama dengan di Anggaran & kas dan Belanja obat | `:180`; `anggaran.md` R1–R2 |
| Biaya obat, layanan, jasa | Satu baris pelayanan per kunjungan selesai (Pemeriksaan) × harga beli × tarif berversi | `sedia.js:205-221` |
| Persediaan awal/akhir, obat rusak | Stok dan opname (Stok) | `:144-148,219` |
| Ringkasan 3 baris di Anggaran & kas | Fungsi yang sama (`ringkasBiaya`) | `anggaran.html:282-284` |
| LPJ November: bagian "Biaya pelayanan" | Angka sama dengan tab Persediaan & LPJ | `:252-256`; `anggaran.html:264-266` |

Di prototipe beberapa angka itu disalin dan tidak persis sama (bagian 13). Di aplikasi: satu sumber, tiap angka satu fungsi.

## 1. Tujuan dan JTBD

- **K5**: "Setiap kunjungan, saya ingin biaya pemeriksaan + obatnya tercatat otomatis, supaya tahu biaya per kunjungan … tanpa menghitung manual." (Biaya per kunjungan, per penanggung, per kelompok obat.)
- **K2**: tahu berapa yang terpakai dan ke mana (kelompok obat, obat terbuang).
- **K3**: perkiraan biaya sampai Desember dibanding sisa anggaran.
- **K4/LPJ**: baris tambahan LPJ bulan ini (belanja, biaya obat, biaya layanan, obat rusak, nilai persediaan akhir, nilai jasa memo).
- **K6** (dalam bentuk yang berlaku di prototipe): sebaran biaya per penanggung dan tabel silang kelompok obat × penanggung; **tanpa nama** untuk Keuangan.
- **K8** (sebagian): cek cocok persediaan dan temuan ✦ membantu menelusuri yang janggal.
- Perawat: melihat baris per kunjungan dengan nama untuk menelusuri; mengisi BHP per tindakan (di Pengaturan).
- Keuangan: melihat utang ke perawat dan mengganti talangan; menetapkan tarif acuan jasa (di Pengaturan).

Satu kalimat: "Berobat gratis, jadi berapa sebenarnya biaya yang ditanggung kampus bulan ini, apakah anggaran cukup, dan apakah stok cocok dengan belanja."

## 2. Tata letak — laptop dan HP

Urutan dari atas (`:274-278` `render`): hero (judul, subjudul, tab) → bilah periode **atau** bilah bulan → isi tab.

- **Hero**: judul, satu baris subjudul, lalu deretan tab dalam wadah kaca (`.tabs`). Tab aktif putih, teks biru; di layar sempit deret tab bisa digulir mendatar (`width:max-content; max-width:100%; overflow:auto`, `:112`).
- **Bilah periode** (tab Ringkasan dan Per kunjungan, `:160-164`): kartu satu baris, "Periode" + dua kolom tanggal + segmen "Hari ini · 7 hari · Bulan ini"; bisa turun baris.
- **Bilah bulan** (tab Cek keuangan dan Persediaan & LPJ, `:272`): kartu satu baris, "Bulan" + daftar pilih + keterangan kecil.
- **Tab Ringkasan, laptop**: `grid2` dua kolom `1.35fr / 1fr` (`:106`). Kolom kiri: **Biaya pelayanan** → **Tabel silang biaya obat**. Kolom kanan: **Perkiraan biaya** → **Utang ke perawat**. **≤ 900px**: satu kolom, urutan kiri lalu kanan.
- **Tab Cek keuangan**: satu kartu lebar penuh.
- **Tab Per kunjungan**: satu kartu lebar penuh.
- **Tab Persediaan & LPJ (November)**: `grid2`: kiri **Cek cocok persediaan**, kanan **Tambahan di LPJ November**; ≤ 900px bertumpuk.
- **Empat kotak angka** (`.angka`): 4 kolom; **≤ 560px**: 2 kolom (`:108-111`).
- Tabel lebar (tabel silang, per kunjungan) berada di pembungkus yang bisa digulir mendatar (`.geser`).
- **≤ 760px** (`:98-105`): padding halaman 10/12px; tombol `.btn.sm` dan tombol segmen tinggi 44px; judul hero 20px. Baris batang `.hb` bertumpuk (nama+angka atas, batang bawah); kolom `.hp-x` tidak dipakai di halaman ini.
- Kerangka ≤ 899px: menu samping diganti bilah bawah; Biaya pelayanan tidak ada di bilah bawah, dibuka dari lembar menu.

Warna: kartu putih bergradasi biru muda, tag hijau/kuning/biru/abu, kotak ✦ SEDIA teal `#0E7369`. Tag "Perlu ditindak" memakai kelas `t-merah` yang **tidak didefinisikan** di berkas ini (tag tampil tanpa warna); maksudnya merah `--merah #B3261E` di atas `--merah-t #FCE8E6` (bagian 13).

## 3. Isi per bagian — urutan persis

Format: `rp(n)` = `"Rp " + angka bulat dengan titik ribuan`; negatif memakai tanda minus "−" didepan "Rp" (`−Rp 2.400`) (`:132`). `rpJt(n)` = `"Rp " + (n/1e6) maks 2 desimal + " jt"` (`:133`). Teks pengguna di-escape (`esc`).

### 3.1 Hero — `:275-276`
- Judul: **Biaya pelayanan**
- Subjudul: `November 2026 · ${periode} · ${n} kunjungan · biaya ${rp(obat+layanan)} · rata-rata ${rp(rata)} per kunjungan · sisa anggaran ${rpJt(sisa)}`. `${periode}` = "9 Nov" bila satu hari, atau "3–9 Nov". Angka mengikuti **periode terpilih** di semua tab (juga di tab yang tidak memakai periode; bagian 13).
- Tab: **Ringkasan**, **Cek keuangan ✦**, **Per kunjungan**, **Persediaan & LPJ** (`role="tablist"`, `role="tab"`, `aria-selected`).
- Bawaan saat dibuka: tab Ringkasan; periode "Bulan ini" (1 sampai hari ini); bulan November.

### 3.2 Bilah periode — `:157-164`
- Kartu: tebal **Periode**; dua isian tanggal berlabel akses "Dari tanggal" dan "Sampai tanggal" dipisah "–"; segmen **Hari ini** (hari ini–hari ini), **7 hari** (hari ini−6 sampai hari ini), **Bulan ini** (tanggal 1 sampai hari ini). Segmen yang cocok dengan periode tampil aktif.
- Tanggal dibatasi 1 Nov 2026 sampai hari ini (`min`/`max`).
- Berlaku untuk tab Ringkasan dan Per kunjungan. Tab Persediaan & LPJ selalu sebulan penuh (`:155`).

### 3.3 Bilah bulan — `:272`
- Kartu: **Bulan** + daftar pilih (November (berjalan) teratas, lalu Oktober … Januari; format `${Bulan} 2026`, November diberi " (berjalan)") + keterangan kecil "Cek persediaan & LPJ dihitung per bulan penuh."
- Muncul di tab Cek keuangan dan Persediaan & LPJ. Hanya Persediaan & LPJ yang memakai pilihannya (bagian 13).

### 3.4 Tab Ringkasan — kolom kiri

**Kartu "Biaya pelayanan"** (`:223-229`)
- Judul **Biaya pelayanan**; kanan `${periode} · ${n} kunjungan`.
- Keterangan: "Gratis bagi mahasiswi & pegawai; ini biaya yang ditanggung kampus, bukan uang keluar."
- Empat kotak: **Biaya obat** · **Biaya layanan (BHP)** · **Obat rusak/kedaluwarsa** · **Rata-rata per kunjungan** (B6). "Obat rusak/kedaluwarsa" selalu seluruh bulan, tidak ikut periode.
- Kotak memo (garis putus-putus): `<b>Nilai jasa perawat (memo):</b> ${rp(jasa)} · layanan senilai ini diberikan gratis. Bukan beban; gaji dibayar terpisah.` + tombol kecil **Tarif & BHP di Pengaturan ›** (buka Pengaturan bagian "Tarif acuan jasa perawat").
- **Per penanggung** (judul 14px): tabel kolom **Penanggung** · **Kunjungan** · **Biaya obat + layanan**; baris tetap: Mahasiswi · Pegawai · Tamu darurat.
- **Biaya obat per kelompok obat**: baris batang (nama kecil · batang biru lebar `v / terbesar × 100%` · angka `rp`); urut terbesar di atas. Kelompok: Nyeri & demam · Saluran napas · Alergi & gatal · Lambung · Diare & cairan · Kulit · Vitamin · Antibiotik (`sedia.js:189-190`); hanya yang punya nilai.

**Kartu "Tabel silang biaya obat"** (`:215-221`)
- Judul **Tabel silang biaya obat**; kanan `${periode}`.
- Tabel: kolom **Kelompok obat** · **Mahasiswi** · **Pegawai** · **Tamu darurat** · **Total**. Sel nol: "—" abu. Urut: total terbesar di atas. Baris akhir **Total** (tebal) berisi jumlah per kolom dan total umum. Dapat digulir mendatar.

### 3.5 Tab Ringkasan — kolom kanan

**Kartu "Perkiraan biaya ✦ SEDIA"** (`:231-237`)
- Judul: **Perkiraan biaya** + lencana teal "✦ SEDIA"; kanan "sampai Desember".
- Kotak ✦ (label "SEDIA ✦"): `Perkiraan biaya pelayanan sampai Desember <b>${rpJt(total bawah)}–${rpJt(total atas)}</b>. Sisa anggaran ${rpJt(sisa)}: ` + bila `total atas ≤ sisa`: `<b>cukup</b>, masih ada ±${rpJt(sisa − total atas)} untuk stok awal 2027.` selain itu `<b>bisa kurang</b> bila kunjungan di batas atas.`
- Tabel: **Bulan** · **Kunjungan** · **Biaya (rentang)**. Baris "Sisa November" dan "Desember": kunjungan `${bawah}–${atas}`, biaya `${rpJt(bawah)}–${rpJt(atas)}`. Baris akhir tebal "Sisa anggaran 2026" dengan `rpJt(sisa)` di kolom biaya.
- `<details>` **Cara menghitung · per kelompok penyakit**: teks kecil "Kunjungan per kelompok (porsi 1–9 Nov × perkiraan total) × biaya rata-rata kelompok itu." (Keuangan ditambah " Kelompok di bawah 5 kunjungan tidak ditampilkan."); tabel **Kelompok** · **Porsi** (`round(porsi×100)%`) · **Rata-rata biaya** (`rp`). Kelompok penyakit: Saluran napas · Lambung · Nyeri & demam · Diare · Kulit & alergi · Lainnya (`sedia.js:191-193`). Keuangan hanya melihat kelompok dengan ≥ 5 kunjungan.

**Kartu "Utang ke perawat"** (`:246-250`)
- Judul **Utang ke perawat**; tag kanan: kuning `rp(total)` atau hijau "Lunas".
- Keterangan: "Talangan dicatat sebagai utang kampus ke Ns. Laila sampai diganti keuangan."
- Satu baris per talangan belum diganti: `<b>${nomor nota}</b> · ${keterangan}` + baris kecil abu tempat beli; kanan, untuk Keuangan tombol utama **Ganti ${rp(nilai)}**; untuk Perawat tag kuning "Menunggu Pak Wisnu".
- Kosong: "Tidak ada utang." (abu kecil).
- Seed: "NT-2611-01 · Talangan Ns. Laila · Oralit 30, Zinc 30 / Apotek Al-Falah · Rp 40.500".

### 3.6 Tab Cek keuangan ✦ — kartu "Cek kesehatan keuangan" (`:187-212`)

- Judul **Cek kesehatan keuangan** + lencana teal "✦ SEDIA"; kanan "November".
- **Kotak ✦** (label "SEDIA ✦"): `${n tindak > 0 ? '<b>N perlu ditindak</b>, ' : ''}${n perhatikan} perlu diperhatikan, ${n baik} baik. ` + (bila temuan pertama bukan "baik": `Paling dulu: ${judul temuan pertama, seluruhnya huruf kecil}.`; bila semua baik: "Keuangan UKK sehat.").
- **Daftar temuan** (garis pemisah; tiap baris: tag tingkat + judul tebal + keterangan abu kecil + tombol kecil di kanan bila ada). Urutan: **Perlu ditindak** (merah), lalu **Perhatikan** (kuning), lalu **Baik** (hijau); di dalam tingkat sama urutan aturan di tabel. Temuan:

| # | Syarat | Tingkat | Judul | Keterangan | Tombol (peran) |
|---|---|---|---|---|---|
| 1a | `sisaAkhir ≥ 0` (sisaAkhir = sisa − perkiraan atas) | Baik | "Anggaran cukup sampai Desember" | `Setelah perkiraan biaya terburuk, sisa ±${rpJt(sisaAkhir)}. Bisa untuk stok awal Januari 2027.` | **Buka Anggaran** → Anggaran & kas (Keuangan saja) |
| 1b | `sisaAkhir < 0` | Perlu ditindak | "Anggaran bisa kurang" | `Perkiraan terburuk melebihi sisa ${rpJt(-sisaAkhir)}. Tunda obat yang stoknya masih cukup.` | **Buka Anggaran** (Keuangan saja) |
| 2 | ada talangan belum diganti | Perlu ditindak | `Utang ke perawat ${rp(total)}` | `${n} talangan Ns. Laila belum diganti.` | **Ganti sekarang** (Keuangan): alur ganti talangan nota pertama |
| 3a | `|naik| < 10%` | Baik | "Biaya per kunjungan wajar" | `${rp(rata)} per kunjungan, Oktober ${rp(4600)}.` | — |
| 3b | `naik ≥ 10%` | Perhatikan | `Biaya per kunjungan naik ${N}%` | `${rp(rata)} per kunjungan, Oktober ${rp(4600)}. Cek obat yang paling banyak keluar.` | — |
| 3c | `naik ≤ −10%` | Baik | `Biaya per kunjungan turun ${N}%` | `${rp(rata)} per kunjungan, Oktober ${rp(4600)}.` | — |
| 4a | `cukupHari < 14` | Perlu ditindak | `Persediaan tinggal ±${cukupHari} hari` | "Nilai obat di lemari kurang dari 2 pekan pemakaian. Percepat usulan belanja." | **Buka Belanja** |
| 4b | `cukupHari > 60` | Perhatikan | `Persediaan ±${cukupHari} hari` | `Uang ${rp(nilai persediaan)} diam di lemari. Belanja berikutnya bisa lebih kecil.` | **Buka Stok** |
| 4c | selain itu | Baik | `Persediaan ±${cukupHari} hari` | `Cukup sampai belanja berikutnya (nilai ${rp(nilai persediaan)}).` | — |
| 5 | ada obat rusak (`rusak > 0`) | Perhatikan | `Obat terbuang ${rp(rusak)}` | "Oralit lewat ED. Beli obat yang jarang keluar dalam jumlah kecil tapi lebih sering." | **Buka Stok** (Perawat saja) |
| 6 | `|selisih| ≥ 1` | Perhatikan | `Selisih persediaan ${rp(selisih)}` | "Ada barang keluar yang belum tercatat. Dicek saat opname 30 Nov." | **Lihat cek cocok** → tab Persediaan & LPJ |
| 7 | kelompok obat terbesar > 25% biaya obat | Perhatikan | `${kelompok} = ${N}% biaya obat` | "Kelompok ini paling menentukan biaya. Bandingkan harga per tempat beli sebelum belanja." | **Bandingkan harga** → Katalog tab Pemasok |

- Kaki: "Dihitung dari angka di halaman ini; bisa meleset. Keputusan tetap di keuangan."
- Tindakan tombol (`aksiTemuan`, `:206-207`): `talangan:<no>` = alur ganti talangan; `tab:cocok` = pindah tab; `katalog` = Katalog › Pemasok; lainnya = pindah ke halaman bernama itu (anggaran, belanja, stok).

### 3.7 Tab Per kunjungan — kartu "Baris pelayanan" (`:258-268`)
- Judul **Baris pelayanan**; kanan "satu baris per kunjungan selesai · tanpa diagnosis" + (Keuangan) " · tanpa nama".
- Empat kotak (dari baris **setelah** disaring periode, penanggung, pencarian): `${periode}${ · penanggung}` / **`${n} kunjungan`**; **Biaya obat**; **Biaya layanan**; **Rata-rata / kunjungan**. Di bawahnya "Nilai jasa perawat (memo): ${rp}".
- Baris kontrol: kotak cari (maks 280px; placeholder Perawat "Cari nama atau nomor…", Keuangan "Cari nomor kunjungan…") + segmen **Semua** · **Mahasiswi** · **Pegawai** · **Tamu**.
- Tabel (dapat digulir mendatar). Kolom: **Kunjungan** · **Pasien** (Perawat) atau **Penanggung** (Keuangan) · **Obat** (kanan) · **Layanan** (kanan) · **Jasa (memo)** (kanan, abu).
  - Kunjungan: nomor tebal (mis. K-2611-014) + baris kecil `${tanggal} Nov · ${jam}`.
  - Pasien (Perawat): nama + baris kecil penanggung. Penanggung (Keuangan): hanya "Mahasiswi" / "Pegawai" / "Tamu darurat".
  - Obat: `rp(biaya obat)`; Perawat ditambah baris kecil nama obat (tanpa dosis) + jumlah, dipisah koma, atau "—".
  - Layanan: `rp(biaya layanan)`; Perawat ditambah nama tindakan (bila ada).
  - Jasa: `rp(nilai jasa)`.
  - Kosong: satu baris "Tidak ada." (merentang lima kolom).
- Urut: terbaru di atas (urutan terbalik dari data). 10 baris per halaman. Bila lebih dari satu halaman: kiri `${dari}–${sampai} dari ${total}`, kanan tombol **‹ Sebelumnya** dan **Berikutnya ›** (mati di ujung).
- Mengetik di kotak cari: kembali ke halaman 1, tampilan diperbarui, fokus dikembalikan ke kotak.

### 3.8 Tab Persediaan & LPJ (`:239-256`, `:278`)
**Bila bulan November:**
- **Kartu "Cek cocok persediaan"**: judul; tag kanan hijau "Cocok" (`|selisih| < 1`) atau kuning `Selisih ${rp(selisih)}`.
  - Blok hitung (dua kolom, angka kanan): **Belanja November** `rp(belanja)` (tebal) · **− Biaya obat** `rp(−obat)` · **− Biaya layanan (BHP)** `rp(−layanan)` · **− Obat rusak/kedaluwarsa** `rp(−rusak)` · garis · **= Perubahan persediaan (hitungan)** `rp(hitung)` (tebal).
  - Tabel: **Persediaan 1 Nov (opname 31 Okt)** · **Persediaan menurut catatan** · **Persediaan di lemari (stok)**.
  - Bila ada selisih: teks kuning tebal `Selisih ${rp}: ada barang keluar yang belum tercatat. Dicek saat opname 30 Nov.`
- **Kartu "Tambahan di LPJ November"**; kanan "baris baru". Tabel: **Belanja** · **Biaya obat** · **Biaya layanan (BHP)** · **Obat rusak/kedaluwarsa** · **Nilai persediaan akhir** (= persediaan di lemari) · *Nilai jasa perawat (memo)* (miring). Teks abu: `Kalimat di LPJ: "Selama November, UKK memberikan ${n} pelayanan gratis senilai ${rp(obat+layanan+jasa)} (obat, bahan, dan jasa perawat)."`

**Bila bulan selain November:** kartu, judul `${Bulan} 2026`, teks "Biaya pelayanan dan cek persediaan mulai dicatat November 2026. Untuk bulan sebelumnya, LPJ belanja ada di Anggaran & kas (keuangan)." Keuangan ditambah tombol kecil **Buka LPJ ${Bln} di Anggaran ›**.

### 3.9 Tarif berversi (kontrak yang dibaca halaman ini)
Halaman hanya **membaca** tarif. Mengubahnya di Pengaturan:
- **BHP per tindakan** (Pengaturan › "Bahan habis pakai per tindakan", diatur **Perawat**): Kompres 1.500 · Rawat luka 6.500 · Nebulizer 9.000 · Cek gula darah 7.500 · Cek tensi ulang 0 · Istirahat di ruang UKK 2.000 · Edukasi 0 (`sedia.js:195`).
- **Tarif acuan jasa perawat** (Pengaturan › "Tarif acuan jasa perawat", diatur **Keuangan**): per kunjungan 15.000; per tindakan tambahan: Kompres 5.000 · Rawat luka 10.000 · Nebulizer 15.000 · Cek gula darah 5.000 · Cek tensi ulang 0 · Istirahat di ruang UKK 5.000 · Edukasi 0 (`sedia.js:196`).
- Teks di Pengaturan (`pengaturan.html:218,221`): "Mengubah = membuat versi baru, berlaku mulai hari ini. Kunjungan sebelumnya tetap memakai tarif lama." Riwayat versi tampil di `<details>` "Riwayat versi (n)" dengan "Berlaku mulai ${tanggal}", tag "berlaku", keterangan perubahan, dan pengubah.
- Tindakan baru di Pilihan tindakan otomatis muncul dengan tarif Rp 0.
- Aturan data: lihat 7 dan 8 (B4–B5).

## 4. Tombol dan aksi

| Label persis | Tempat | Peran | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| **Ringkasan** / **Cek keuangan ✦** / **Per kunjungan** / **Persediaan & LPJ** | Hero (tab) | Perawat, Keuangan | selalu | Ganti tab; gambar ulang halaman (`:276`). Tab membawa bilah periode (Ringkasan, Per kunjungan) atau bilah bulan (lainnya) |
| Dari tanggal / Sampai tanggal | Bilah periode | Perawat, Keuangan | tab Ringkasan, Per kunjungan | `aturPeriode`: dari dijepit antara tanggal 1 dan hari ini; sampai dijepit antara dari dan hari ini; halaman daftar kembali ke 1 (`:159`) |
| **Hari ini** | Bilah periode | idem | idem | Periode = hari ini saja |
| **7 hari** | Bilah periode | idem | idem | Periode = hari ini−6 sampai hari ini (batas bawah tanggal 1) |
| **Bulan ini** | Bilah periode | idem | idem | Periode = tanggal 1 sampai hari ini |
| Daftar pilih **Bulan** | Bilah bulan | idem | tab Cek keuangan, Persediaan & LPJ | Ganti bulan (`S.bulan`) |
| **Tarif & BHP di Pengaturan ›** | Kartu Biaya pelayanan | idem | selalu | Pindah ke Pengaturan, bagian "Tarif acuan jasa perawat" (`{bagian:'jasa'}`, `:227`). Perawat bisa membaca; mengubah hanya pemilik bagian |
| **Ganti ${rp(nilai)}** | Kartu Utang ke perawat | Keuangan | ada talangan belum diganti | `confirm("Ganti ${rp} ke Ns. Laila untuk ${nomor nota}?")`. Batal = tidak terjadi apa-apa. OK = talangan ditandai diganti, halaman digambar ulang, toast **"Talangan diganti. Utang ke perawat lunas."** (`:250`) |
| **Buka Anggaran** | Temuan 1 | Keuangan | temuan ada | Pindah ke Anggaran & kas |
| **Ganti sekarang** | Temuan Utang ke perawat | Keuangan | ada talangan belum diganti | Sama dengan **Ganti ${rp}** untuk talangan pertama |
| **Buka Belanja** | Temuan Persediaan tinggal | Perawat, Keuangan | cukupHari < 14 | Pindah ke Belanja obat |
| **Buka Stok** | Temuan Persediaan ±N hari / Obat terbuang | Perawat, Keuangan (Persediaan > 60 hari); Perawat saja (Obat terbuang) | temuan ada | Pindah ke Stok |
| **Lihat cek cocok** | Temuan Selisih persediaan | Perawat, Keuangan | |selisih| ≥ 1 | Pindah ke tab Persediaan & LPJ |
| **Bandingkan harga** | Temuan kelompok > 25% | Perawat, Keuangan | temuan ada | Pindah ke Katalog, tab Pemasok (`{tab:'pemasok'}`) |
| Kotak cari | Per kunjungan | Perawat (nama atau nomor), Keuangan (nomor saja) | selalu | Saring baris; halaman 1; fokus dipertahankan |
| **Semua** / **Mahasiswi** / **Pegawai** / **Tamu** | Per kunjungan | Perawat, Keuangan | selalu | Saring per penanggung; halaman 1 |
| **‹ Sebelumnya** | Per kunjungan | idem | halaman > 1 (mati di halaman 1) | Mundur satu halaman |
| **Berikutnya ›** | Per kunjungan | idem | masih ada halaman | Maju satu halaman |
| **Cara menghitung · per kelompok penyakit** | Kartu Perkiraan | idem | selalu | Buka/tutup rincian |
| **Buka LPJ ${Bln} di Anggaran ›** | Persediaan & LPJ (bulan ≠ Nov) | Keuangan | bulan selain November | Pindah ke Anggaran & kas (tanpa membuka LPJ bulan itu; `:278`) |
| Mengubah tarif/BHP (di Pengaturan, bukan di sini) | Pengaturan | Perawat (BHP), Keuangan (jasa) | pemilik bagian | Versi tarif baru; lihat `pengaturan.md` |

Jumlah aksi yang terdata: **27 kontrol di halaman** (4 tab, 2 isian tanggal, 3 segmen periode, 1 daftar bulan, 1 tombol Tarif & BHP, 1 Ganti, 6 tombol temuan, 1 kotak cari, 4 segmen penanggung, 2 tombol halaman, 1 Buka LPJ, 1 rincian "Cara menghitung") + **1 dialog bawaan browser** (`confirm`) = **28**.

Perintah yang diterima dari halaman lain: `{tab}` (`:280`), mis. dari Laporan "Rincian biaya ›" (`laporan.html:236`; tanpa tab) dan Anggaran "Rincian ›" (tanpa tab).

## 5. Dialog, laci, lembar, modal

Hanya satu: **konfirmasi bawaan browser** untuk ganti talangan (`confirm`, `:250`).
- Teks: `Ganti ${rp(nilai)} ke Ns. Laila untuk ${nomor nota}?`
- Tombol: bawaan browser (OK / Batal). Tidak ada isian. Tidak ada teks galat.
- Aplikasi memakai dialog yang sama dengan Anggaran & kas (judul "Ganti talangan Rp X", isian **Cara mengganti** Transfer/Tunai, tombol Batal / **Sudah diganti**; `anggaran.md` 5.1) agar satu alur. Perbedaan prototipe dicatat di bagian 13.

Toast (gelap, bawah tengah, 2,8 detik, satu sekaligus, `:136`): hanya "Talangan diganti. Utang ke perawat lunas."

Halaman ini tidak punya laci atau lembar sendiri. Nama obat, kode penyakit, nama pemasok, dan nama orang di teks otomatis menjadi tautan profil (kerangka `sedia.js:265-289`): di Perawat, nama pasien dan nama obat pada tab Per kunjungan; di semua peran, nama pemasok pada kartu Utang.

## 6. Keadaan

- **Perawat vs Keuangan**:

| Bagian | Perawat | Keuangan |
|---|---|---|
| Per kunjungan: kolom kedua | **Pasien**: nama + penanggung | **Penanggung** saja |
| Per kunjungan: obat dan tindakan | nama obat + jumlah, nama tindakan | **disembunyikan**, hanya rupiah |
| Per kunjungan: cari | nama atau nomor | **nomor** saja |
| Per kunjungan: judul kanan | "satu baris per kunjungan selesai · tanpa diagnosis" | ditambah " · tanpa nama" |
| Perkiraan: Cara menghitung | semua kelompok penyakit | hanya kelompok ≥ **5** kunjungan; kalimat tambahan "Kelompok di bawah 5 kunjungan tidak ditampilkan." |
| Utang ke perawat | tag "Menunggu Pak Wisnu" | tombol **Ganti ${rp}** |
| Temuan Cek | tanpa **Buka Anggaran**, **Ganti sekarang**; ada **Buka Stok** untuk Obat terbuang | ada **Buka Anggaran**, **Ganti sekarang**; tidak ada **Buka Stok** untuk Obat terbuang |
| Bulan ≠ November | tanpa tombol | ada **Buka LPJ ${Bln} di Anggaran ›** |

- **Privasi (§8)**: baris pelayanan **tanpa diagnosis** untuk semua peran. Keuangan tanpa nama, tanpa daftar obat per orang, tanpa tindakan. Kelompok penyakit di Perkiraan: Keuangan hanya ≥ 5. Aplikasi: API menolak mengirim nama, nim, obat per orang, dan tindakan ke Keuangan (tidak cukup menyembunyikan di layar). Kolom `kel` (kelompok penyakit) di baris pelayanan hanya untuk perkiraan, tidak ditampilkan per baris.
- **Ganti peran**: halaman memuat ulang dengan halaman daftar kembali ke 1 (`:281`).
- **Kosong**: Per kunjungan "Tidak ada." Utang "Tidak ada utang." + tag "Lunas". Tabel silang tanpa baris: hanya baris "Total" berisi Rp 0 (aplikasi: tetap tampilkan, `Rp 0`).
- **Periode tanpa kunjungan** (n = 0): rata-rata = Rp 0 (`:174`, `:262`); batang kelompok kosong; angka subjudul Rp 0. Batang terbesar membagi nol di prototipe (bagian 13).
- **Bulan sebelum November**: pesan "mulai dicatat November 2026" (bagian 3.8). Di aplikasi bulan yang punya data tampil sungguhan (bagian 13).
- **Data hidup**: halaman memuat ulang data dan menggambar ulang bila `pelayanan`, `tarif-riwayat`, `stok`, atau `nota` berubah di tempat lain (`:279`). Aplikasi: perbarui saat kunjungan selesai, tarif baru, stok berubah, atau nota baru.
- **Offline**: tidak disebut di sumber; aturan umum README §4 butir 11 berlaku.
- **Ketergantungan hari ini**: batas tanggal periode, "hari" di temuan 4, dan pembagi memakai tanggal hari ini (9 di prototipe).

## 7. Data

Label khusus UKK di halaman ini: "Mahasiswi" (penanggung dan segmen), "Pegawai", "Tamu darurat", "Ns. Laila", "Pak Wisnu", "opname 31 Okt/30 Nov", "Asrama" (tidak muncul). **Semuanya label per fasilitas**: nama jenis penanggung, nama perawat/keuangan, dan jadwal opname diambil dari pengaturan fasilitas dan data; jangan dikeraskan di kode.

| Entitas | Kolom (tipe, contoh) | Dibaca | Ditulis |
|---|---|---|---|
| **BarisPelayanan** (satu per kunjungan selesai; ditulis Pemeriksaan, `pemeriksaan.html:513`) | `nomor` (K-2611-001) · `tanggal` + `jam` (09.15) · `penanggung` (`mahasiswi` \| `pegawai` \| `tamu`) · `pasien` (referensi orang: nama, nomor identitas) · `obat` (daftar obat_id + jumlah) · `tindakan` (daftar teks, mis. "Nebulizer") · `kelompok_penyakit` (turunan kode penyakit; hanya untuk perkiraan, bukan diagnosis) | semua tab | Pemeriksaan saat kunjungan selesai (bukan halaman ini) |
| **TarifVersi** | `berlaku_mulai` (date, 2026-01-01) · `oleh` ("Nilai awal"/nama pengubah) · `apa` (teks perubahan, "BHP Kompres: Rp 1.500 → Rp 2.000") · `kapan` (datetime) · `bhp` (peta tindakan → rupiah) · `jasa_dasar` (rupiah, 15000) · `jasa_tindakan` (peta tindakan → rupiah) | semua biaya layanan dan jasa | Pengaturan (BHP: Perawat; jasa: Keuangan). Menambah versi; **tak ada ubah/hapus** |
| **HargaBeliObat** | obat_id → harga terakhir (mis. pct 150, amx 650); `HARGA_TANPA_NOTA` ctzm 900 · dmp 150 · mef 300 | biaya obat | Belanja obat (nota) |
| **KelompokObat** | obat_id → kelompok biaya (Nyeri & demam, Saluran napas, Alergi & gatal, Lambung, Diare & cairan, Kulit, Vitamin, Antibiotik) | tabel silang, per kelompok | Katalog |
| **KelompokPenyakitBiaya** | kode ICD → Saluran napas · Lambung · Nyeri & demam · Diare · Kulit & alergi; selain itu "Lainnya" | perkiraan | Katalog/penyakit |
| **ObatRusak** | `nama` · `batch` · `jumlah` · `nilai` (13500) · `keterangan` ("Lewat ED Okt 2026 · dikarantina"), dimusnahkan/dikarantina | kotak "Obat rusak/kedaluwarsa", cek | Stok (karantina/musnah) |
| **NilaiPersediaan** | Σ stok batch belum lewat ED × harga beli, plus **persediaan BHP** (nilai 420.000 pada 1 Nov di prototipe; BHP tidak ada di daftar stok prototipe) | cek cocok, LPJ, temuan | Stok, opname, Belanja |
| **PersediaanAwalBulan** | nilai persediaan opname akhir bulan lalu (1 Nov dari opname 31 Okt) | cek cocok | Opname |
| **PerkiraanKunjungan** | per bulan sisa: bawah, tengah, atas (Nov 225/250/280; Des 205/235/265 di prototipe, keluaran Perkiraan) | kartu Perkiraan biaya | Model Perkiraan (worker) |
| **Nota** (belanja bulan) | `nomor`, `tempat_beli`, `nilai`, `sumber` (mengandung "talangan" bila talangan), `berkas` | Belanja November, Utang | Belanja obat |
| **PenggantianTalangan** | `nomor_nota` → diganti (di prototipe peta `diganti[no]=true`, **hanya memori**) | Utang, Cek | Ganti talangan (Anggaran & kas atau halaman ini) |
| **RataBiayaBulanLalu** | biaya (obat+layanan) per kunjungan bulan lalu; di prototipe tetap 4.600 | temuan "Biaya per kunjungan" | dihitung dari baris bulan lalu |

Status dan transisi: talangan `belum diganti` → `diganti`. Tarif: versi baru ditambah. Baris pelayanan: dibuat saat kunjungan selesai; koreksi/batalkan kunjungan menyesuaikan baris (aturan Pemeriksaan).

## 8. Rumus dan aturan

Satuan rupiah, kunjungan, hari. Kode: `sedia.js` dan `biaya.html`.

```text
B1 hargaBeli(obat)       = harga terakhir dari nota; bila tak ada: HARGA_TANPA_NOTA; bila tak ada: 0     (sedia.js:187-188)
   biayaObat(b)          = Σ jumlah × hargaBeli                                                            (sedia.js:215)
B2 biayaLayanan(b)       = Σ_{tindakan} tarifPada(tanggal b).bhp[tindakan]  (tak ada → 0)                 (sedia.js:217)
B3 nilaiJasa(b)          = tarifPada(tanggal b).jasaDasar + Σ jasaTindakan[tindakan]                        (sedia.js:218)
   → memo LPJ, BUKAN beban (gaji dibayar terpisah)
B4 tarifPada(tgl)        = versi terakhir (urutan penyimpanan) dengan berlaku_mulai ≤ tgl; bila tak ada,
                           versi pertama                                                                  (sedia.js:202)
B5 simpanTarif(t)        = tambah versi: salinan penuh tabel tarif + {berlaku_mulai = hari ini, oleh, apa, kapan}
                           (dua perubahan di hari sama: yang terakhir menang)                             (sedia.js:203)
B6 ringkasan(baris)      obat = Σ biayaObat ; layanan = Σ biayaLayanan ; jasa = Σ nilaiJasa
                         rusak = Σ nilai ObatRusak bulan (tidak menurut periode)
                         beban = obat + layanan + rusak ; rata = n>0 ? (obat+layanan)/n : 0
                         perPenanggung[p] = (n, Σ(obat+layanan)) untuk mahasiswi, pegawai, tamu
                         perKelompokObat[k] = Σ jumlah × hargaBeli untuk obat di kelompok k, urut besar→kecil (:171-174)
B7 perKelompokPenyakit   n_k, biaya_k per kelompok (seluruh baris November); porsi_k = n_k / N; rata_k = biaya_k / n_k;
                         urut n_k besar→kecil                                                              (:175-176)
B8 perkiraan biaya       rataCampur = Σ porsi_k × rata_k      (= biaya rata per kunjungan, seluruh November)
                         Sisa November: kunjungan = max(0, PERKIRAAN_KUNJ.Nov[i] − kunjungan November sejauh ini)
                         Desember     : kunjungan = PERKIRAAN_KUNJ.Des[i]
                         biaya[i] = kunjungan[i] × rataCampur  untuk i = bawah, tengah, atas
                         total[i] = Σ bulan biaya[i]
                         sisa = ANGGARAN_TAHUN − terpakai − talangan November (40.500 di prototipe)     (:178-181)
                         cukup bila total[atas] ≤ sisa
B9 cek cocok             belanja = Σ nilai nota November (termasuk talangan)
                         hitung  = belanja − (obat + layanan + rusak)
                         akhirCatat  = persediaanAwal + hitung
                         akhirLemari = nilaiPersediaan(obat) + persediaanBHPAwal − layanan
                         selisih = akhirLemari − akhirCatat ; "Cocok" bila |selisih| < 1                   (:182-184)
B10 temuan               naik = rata / RATA_OKT − 1 ; wajar bila |naik| < 0,10                             (:197)
                         obatHarian = obat / max(1, hari ini − 1) ; cukupHari = round(nilaiPersediaan / obatHarian)
                         BATAS_HARI_PERSEDIAAN = [14, 60] : < 14 tindak ; > 60 perhatikan ; selain itu baik (:189,191,199)
                         kelompok obat terbesar > 25% biaya obat → temuan 7                               (:204)
                         urutan: Perlu ditindak (0) < Perhatikan (1) < Baik (2) ; stabil dalam tingkat sama (:190,205)
B11 lain-lain            MIN_KELOMPOK = 5 (Keuangan); PER_HAL = 10; periode: dari ∈ [1, hari ini], sampai ∈ [dari, hari ini]
                         PENANGGUNG label: mahasiswi → Mahasiswi, pegawai → Pegawai, tamu → Tamu darurat   (:186)
```

Contoh seed (9 Nov): `SELISIH_CONTOH = 2400` dirancang agar tab Persediaan & LPJ menampilkan "Selisih −Rp 2.400" (`:146-148`); aplikasi tidak memakai angka rancangan itu.

**Kontrak "tarif berversi"**: mengubah tarif = menambah `TarifVersi` baru yang berlaku mulai tanggal pengubahan; kunjungan sebelum tanggal itu tetap dihitung dengan versi lama (B4). Tidak ada hapus.

Ambang warna: tag "Cocok" hijau bila |selisih| < 1, kuning bila tidak; tag Utang kuning bila ada utang, hijau "Lunas"; tag temuan: Perlu ditindak merah, Perhatikan kuning, Baik hijau; lencana ✦ teal.

Sortir: kelompok obat dan tabel silang turun menurut nilai/total; kelompok penyakit turun menurut jumlah kunjungan; daftar kunjungan terbaru dulu; temuan menurut tingkat.

## 9. Teks dan saran SEDIA ✦

| Teks | Tempat | Masukan | Jenis |
|---|---|---|---|
| Tab "Cek keuangan ✦" + lencana "✦ SEDIA" | Tab | | penanda |
| "N perlu ditindak, n perlu diperhatikan, n baik. Paling dulu: …" / "Keuangan UKK sehat." (`:210`) | Kotak ✦ di Cek keuangan | jumlah temuan per tingkat, judul temuan pertama | **Aturan** (templat kalimat atas hasil aturan) |
| 7 temuan (tabel 3.6) | Cek keuangan | sisa anggaran dan perkiraan atas, utang talangan, biaya per kunjungan vs bulan lalu, nilai persediaan ÷ obat harian, obat rusak, selisih persediaan, kelompok obat terbesar | **Aturan** tetap (ambang 10%, 14 hari, 60 hari, 25%); bukan model, bukan LLM. Perlu daftar aturan tertulis (audit nomor 11) |
| "Perkiraan biaya pelayanan sampai Desember Rp A–Rp B. Sisa anggaran Rp C: cukup, masih ada ±…" / "bisa kurang bila kunjungan di batas atas." (`:233`) | Kartu Perkiraan biaya ✦ | perkiraan kunjungan (bawah/tengah/atas) dari model Perkiraan; biaya rata-rata per kunjungan; sisa anggaran | **Model** (perkiraan kunjungan, keluaran worker) × **rumus** (biaya rata). Rupiah ditampilkan (keputusan 9) |
| "Cara menghitung · per kelompok penyakit: Kunjungan per kelompok (porsi 1–9 Nov × perkiraan total) × biaya rata-rata kelompok itu." | Rincian kartu Perkiraan | B7, B8 | penjelasan awam (rumus) |
| "Dihitung dari angka di halaman ini; bisa meleset. Keputusan tetap di keuangan." | Kaki Cek keuangan | | penafian wajib |

Catatan:
- Di prototipe `PERKIRAAN_KUNJ` konstanta (komentar: "perkiraan.html: total bulan"). Aplikasi mengambil dari keluaran Perkiraan yang sama (angka tidak disalin; README §4 butir 5).
- B8: karena `rataCampur = Σ porsi_k × rata_k` sama dengan biaya rata seluruh kunjungan, tabel per kelompok hanya penjelasan; biaya total tidak berubah oleh kelompok.
- Keputusan pemilik butir 8 (faktor musim hujan tetap tampil): di halaman ini musim hanya masuk lewat perkiraan kunjungan Perkiraan. Tidak ada pembobot musim sendiri di halaman ini, berbeda dari Anggaran & kas yang memakai bobot tetap (`anggaran.md` bagian 9).
- Keputusan pemilik butir 6 (hampir habis memakai `stok_tersedia ≤ titik_pesan`, bukan 14 hari tetap): ambang 14 hari di temuan 4a adalah ukuran nilai stok ÷ biaya harian, bukan status satu obat. Apakah ikut diganti belum jelas (bagian 13). Tulis sebagai konstanta bernama `BATAS_HARI_PERSEDIAAN`.

## 10. Hanya demo — jangan dibangun

- Data contoh: `PELAYANAN_CONTOH` (pembangkit acak tetap `acak(7)`, `HARI_CONTOH` 2–9 Nov dengan 26, 24, 27, 22, 14, 9, 3 kunjungan, `sedia.js:205-214`), `BELANJA_CONTOH` (talangan Rp 40.500, `:142`), `BHP_AWAL` 420000 (`:144`), `SELISIH_CONTOH` 2400 dan `PERSEDIAAN_AWAL` yang dihitung mundur agar contoh menunjukkan selisih (`:146-148`), `PERKIRAAN_KUNJ` (`:149`), `RATA_OKT` 4600 (`:188`), `RUSAK_NOV` (`sedia.js:219`), angka 40500 dalam `sisa` (`:180`). Boleh jadi seed saja.
- Tanggal demo: `HARI_KINI = 9` (`:153`, dari `HARI_INI` 9 Nov 2026), batas isian tanggal, "November 2026", "Okt", "opname 31 Okt", "opname 30 Nov", "stok awal Januari 2027", "1 Nov" tertulis tetap. Aplikasi memakai tanggal server dan jadwal opname dari Pengaturan/Kalender.
- Daftar bulan hanya Jan–Nov (`BULAN_NAMA`, `:271`).
- Nama tetap: "Pak Wisnu" di tag "Menunggu Pak Wisnu", "Ns. Laila" di keterangan Utang, konfirmasi, dan teks temuan. Aplikasi memakai nama pengguna dan perawat dari data.
- `S.diganti` hanya memori (hilang saat muat ulang).
- `confirm()` bawaan browser (prototipe).
- Kelas `.cmp` (pembanding varian) tidak dipakai.
- Komentar `ponytail:` di halaman: hanya `:125` (memuat `sedia.js` terbaru; prototipe saja).
- Tidak ada tombol "Ganti peran" atau "Ulang contoh" di halaman ini.
- Tidak ada unduhan atau ekspor di halaman ini (ekspor "Biaya pelayanan" ada di Pengaturan › Ekspor & cadangan, `pengaturan.html:316`; prototipe: contoh saja, tidak ada berkas diunduh).

**Disimulasikan — harus dibangun asli**
- **Harga beli** (`sedia.js:186-188`, komentar `ponytail:` "satu harga beli per obat (nota terakhir); versi jadi memakai harga batch FEFO yang diambil"): biaya obat memakai harga batch yang benar-benar diambil menurut FEFO. Ceiling prototipe: harga naik/turun antar nota mengubah biaya kunjungan lama. Dibangun: simpan biaya per kunjungan saat selesai atau hitung dari batch tercatat (lihat 13).
- **Persediaan BHP**: nilai BHP awal/akhir (`BHP_AWAL`) harus berasal dari stok BHP nyata (jenis BHP di Stok/Belanja, `analisis-ux.md` E-K7), dengan pembelian dan pemakaian per tindakan.
- **Persediaan awal bulan**: dari opname akhir bulan lalu, bukan dihitung mundur.
- **Obat rusak/kedaluwarsa**: dari proses karantina/musnah di Stok; teks "Oralit lewat ED" dibuat dari data (nama obat dan penyebab), bukan tertulis.
- **Perkiraan kunjungan**: dari model Perkiraan (worker), per bulan sisa dan bulan berikutnya, bukan konstanta; rentang bawah–tengah–atas.
- **Biaya per kunjungan bulan lalu** (`RATA_OKT`): dihitung dari baris bulan lalu.
- **Ganti talangan**: sama dengan Anggaran & kas (tersimpan, notifikasi ke Perawat, tulis buku kas dan Catatan aktivitas); bukan `confirm` dan bukan memori.
- **Tarif berversi**: tersimpan sebagai tabel versi dengan riwayat; kunjungan lama tetap memakai tarif saat itu (B4).
- **Periode dan bulan**: periode bisa berpindah bulan (prototipe hanya November); bulan lain memperlihatkan data sungguhan.
- **Hak akses**: server menyaring nama, obat per orang, dan tindakan untuk Keuangan; kelompok < 5 tidak dikirim.
- **Nama kelompok penyakit untuk Keuangan**: aturan ≥ 5 diberlakukan di server.

## 11. Kasus tepi yang ditangani

- Tanggal periode di luar rentang atau terbalik: dijepit (`aturPeriode`, `:159`); halaman daftar kembali ke 1.
- "7 hari" tidak melewati tanggal 1 (batas bawah 1).
- Periode tanpa kunjungan: rata-rata Rp 0, tabel "Tidak ada." (`:174,267`).
- Perkiraan kunjungan sisa November tidak negatif (`max(0, …)`, `:179`).
- "Obat rusak" tidak mengikuti periode (bulan penuh).
- Temuan "Obat terbuang" hanya bila ada obat rusak; tanpa temuan lain hasil tetap berisi minimal baris 1 (anggaran) dan 3, 4 (`:194-205`).
- Semua temuan baik: kalimat "Keuangan UKK sehat." (`:210`).
- Beberapa talangan sekaligus: tombol "Ganti sekarang" memakai yang pertama.
- Cek cocok selisih nol: tag hijau "Cocok", tanpa teks peringatan (`:240,244`).
- Bulan sebelum November: kartu pesan, bukan tabel kosong (`:278`).
- Kelompok penyakit < 5 sembunyi untuk Keuangan (`:231,236`).
- Kunjungan tamu darurat tanpa nama: "Tamu darurat"; nim "—".
- Pencarian: nomor tak peka huruf besar-kecil; nama hanya untuk Perawat (`:259`).
- Teks pengguna (judul temuan, keterangan, nama) di-escape (`esc`).
- Tombol halaman mati di ujung (`:268`).
- Perubahan data di tempat lain memperbarui halaman (`:279`).
- Tombol ke Anggaran disembunyikan dari Perawat (`uk&&`, `:194-195`).

## 12. Kriteria terima

- [ ] `/biaya` terbuka untuk Perawat dan Keuangan; menu di grup "Obat & uang"; tidak ada di bilah bawah HP.
- [ ] Hero: judul "Biaya pelayanan", subjudul sesuai pola 3.1, empat tab dengan teks persis ("Cek keuangan ✦", "Persediaan & LPJ"); membuka tab lewat `?tab=` bekerja.
- [ ] Bilah periode hanya di Ringkasan dan Per kunjungan; segmen "Hari ini / 7 hari / Bulan ini" menyorot yang cocok; tanggal dijepit; hasil berubah di semua angka.
- [ ] Ringkasan: kartu Biaya pelayanan (empat kotak, memo jasa, Per penanggung, Biaya obat per kelompok obat), Tabel silang (jumlah baris/kolom cocok dengan Total), Perkiraan biaya ✦, Utang ke perawat; di HP satu kolom.
- [ ] Angka "Biaya obat" = Σ jumlah × harga beli batch (FEFO); "Biaya layanan" memakai tarif berlaku pada **tanggal kunjungan** (uji: ubah tarif hari ini, kunjungan kemarin tidak berubah); "Nilai jasa" tampil sebagai memo dan tidak masuk beban.
- [ ] Kotak "Obat rusak/kedaluwarsa" sama dengan jumlah nilai karantina/musnah bulan itu.
- [ ] Cek keuangan ✦: kotak ringkasan kalimat benar; temuan muncul sesuai aturan 3.6 dengan teks persis; urut Perlu ditindak → Perhatikan → Baik; tag merah/kuning/hijau berwarna; tombol per peran sesuai bagian 6.
- [ ] Tombol temuan berpindah ke halaman yang benar (Anggaran & kas, Belanja obat, Stok, Katalog › Pemasok, tab Persediaan & LPJ); "Ganti sekarang" membuka alur ganti talangan.
- [ ] Per kunjungan: judul kanan benar per peran; Keuangan tidak melihat nama, nama obat, tindakan (juga tidak di respons API); pencarian per peran; 10 baris per halaman; tombol Sebelumnya/Berikutnya mati di ujung; kotak ringkasan mengikuti penyaringan.
- [ ] Persediaan & LPJ (November): blok hitung dan tabel tiga baris cocok dengan rumus B9; tag "Cocok" bila |selisih| < 1, selain itu `Selisih ${rp}` + teks kuning; kartu "Tambahan di LPJ November" memuat angka yang sama dengan bagian Biaya pelayanan di LPJ November di Anggaran & kas.
- [ ] Bulan lain: kartu pesan (sementara) atau data nyata; Keuangan melihat tombol ke Anggaran.
- [ ] Utang ke perawat: tag jumlah/"Lunas"; Keuangan bisa mengganti; Perawat melihat "Menunggu Pak Wisnu" (nama dari data); setelah diganti utang hilang di halaman ini, di Anggaran & kas dan di Belanja obat (satu data).
- [ ] Tarif & BHP di Pengaturan menampilkan versi baru; kunjungan lama tidak berubah.
- [ ] Angka Biaya pelayanan di kartu Anggaran & kas sama dengan di halaman ini.
- [ ] ≤ 560px dua kolom kotak angka; ≤ 900px satu kolom; tab dapat digulir mendatar.
- [ ] Tidak ada diagnosis di halaman maupun API; tidak ada tombol Hapus.

## 13. Belum jelas

1. **Sisa anggaran dihitung dengan kurang 40.500 tetap** (`:180`): rumus sisa di halaman ini = anggaran − terpakai − 40.500 (talangan contoh), berbeda dari Anggaran & kas (anggaran − terpakai termasuk talangan) dan Belanja obat (juga dikurangi komitmen). Aplikasi: satu fungsi. Belum jelas apakah komitmen ikut mengurangi di sini.
2. **Dua perkiraan yang berbeda.** Perkiraan biaya di sini (kunjungan × biaya rata, beban) dan kartu ✦ di Anggaran & kas (rata belanja × bobot, belanja) menghasilkan "akhir Desember tersisa" yang berbeda. Biaya pelayanan (beban) dibandingkan dengan sisa anggaran (belanja); keduanya tidak sama (persediaan). Pemilik perlu memutuskan satu angka "cukup sampai Desember".
3. **Hero memakai periode** di semua tab, termasuk tab yang tidak memakai periode (Cek keuangan, Persediaan & LPJ). Kemungkinan tidak disengaja; ikuti prototipe atau pakai bulan penuh di tab itu?
4. **Bilah bulan di tab Cek keuangan** tidak berpengaruh (temuan selalu November). Dipertahankan atau disembunyikan?
5. **Tabel silang dan per penanggung tidak menyaring kelompok kecil.** Aturan privasi (§8, README §4 butir 7) menyebut kelompok < 5 orang tidak boleh dikirim ke Keuangan, tetapi di prototipe hanya tabel "per kelompok penyakit" yang disaring; baris "Tamu darurat" (2–3 kunjungan) dan sel tabel silang kecil tidak. Pemilik perlu memutuskan: saring sel < 5 untuk Keuangan (sesuai README) atau seperti prototipe.
6. **Konfirmasi ganti talangan berbeda**: di sini `confirm` bawaan tanpa pilihan cara; di Anggaran & kas dialog dengan Transfer/Tunai (`anggaran.md` 5.1). Keduanya memakai `S` lokal terpisah. Aplikasi satu alur (diusulkan dialog Anggaran) dan satu data; belum ditetapkan.
7. **Selisih persediaan: tanda.** Teks "Ada barang keluar yang belum tercatat" hanya benar bila selisih negatif (lemari kurang dari catatan). Selisih positif (lemari lebih) tidak punya kalimat sendiri (`:203,244`).
8. **Tag "Perlu ditindak"**: kelas `t-merah` tidak ada di CSS (`:190`). Warna merah dipakai di PRD (`--merah` di atas `--merah-t`). Konfirmasi.
9. **Kalimat "Paling dulu:"** memakai huruf kecil untuk seluruh judul, termasuk "Rp" (`utang ke perawat rp 40.500`) (`:210`). Aplikasi: huruf kecil hanya awal kalimat; belum diputuskan.
10. **Teks tetap di temuan**: "Oralit lewat ED." (`:202`), "Dicek saat opname 30 Nov." (`:203`), "stok awal Januari 2027" (`:194`). Teks harus dibuat dari data; kalimat untuk obat lain atau tanggal opname lain belum ditulis.
11. **Ambang 14/60 hari** (`BATAS_HARI_PERSEDIAAN`) dan 10%, 25%: ambang tetap. Keputusan pemilik butir 6 mengganti "14 hari tetap" untuk status "Hampir habis"; belum jelas apakah temuan 4 ikut berubah.
12. **Dua rumus nilai persediaan akhir di LPJ.** Di sini = lemari + BHP (`akhirLemari`, `:183`); di LPJ Anggaran & kas = `nilaiPersediaan()` (obat saja, `anggaran.html:265`). Kalimat LPJ juga berbeda ("Selama November, UKK memberikan … (obat, bahan, dan jasa perawat)." vs "Selama November UKK memberikan … pelayanan gratis senilai …"). Aplikasi: satu fungsi dan satu kalimat; belum dipilih.
13. **Bulan sebelum November**: pesan "mulai dicatat November 2026" hanya berlaku untuk pilot. Perlakuan bulan Desember dan seterusnya (pemilih bulan menampilkan data nyata) belum ditulis.
14. **Harga beli**: apakah biaya per kunjungan disimpan sebagai angka beku saat kunjungan selesai atau dihitung ulang dari batch FEFO tercatat; prototipe menghitung ulang dengan harga terakhir dan tarif berversi (kunjungan lama stabil terhadap tarif, tidak terhadap harga). `02-rumus.md` §5 menyebut batch FEFO.
15. **Layout HP baris batang "Biaya obat per kelompok obat"**: di ≤ 760px `.hb` memakai dua kolom, tetapi batang dibungkus `<span>` sehingga tidak turun ke baris sendiri seperti di Anggaran (`:102` vs `:229`). Maksud: nama + angka di atas, batang di bawah; hasil prototipe belum diverifikasi di HP.
16. **Batang terbesar** `Math.max(...[])` saat tidak ada kunjungan menghasilkan lebar tak valid (`:223`); tampilan kosong yang dimaksud belum ditulis (usul: tanpa batang).
17. **Kotak cari**: setelah mengetik, tampilan digambar ulang dan fokus dikembalikan; posisi kursor tidak dijaga di prototipe (`:264`). Aplikasi menjaga kursor.
18. **Nama dan kamar** muncul di tab Per kunjungan Perawat sebagai tautan profil otomatis (kerangka); apakah Perawat melihat profil lengkap dari sini (kerangka.md)? Kemungkinan ya.
19. **Perintah `{tab}`** hanya dari halaman ini sendiri (temuan "Lihat cek cocok") dan luar; Laporan "Rincian biaya ›" membuka tab Ringkasan (tidak membawa tab). Tidak ada tautan ke tab lain dari halaman lain. Dipertahankan.
20. **Pemilik tarif**: BHP diatur Perawat, tarif jasa diatur Keuangan (`pengaturan.html:154,153`); apakah Perawat melihat nilai jasa (memo)? Di prototipe ya (tampil di Ringkasan dan Per kunjungan untuk kedua peran); `konsep-solusi.md` §4.2 menyebut Perawat tidak melihat biaya di Pemeriksaan. Halaman ini sengaja untuk kedua peran.
