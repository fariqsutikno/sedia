# Rumus — satu sumber untuk semua layar

Semua angka di layar dihitung di server dari data tersimpan dengan rumus di berkas ini. Worker Python, web, dan notebook juri memakai rumus yang sama: satu implementasi per rumus, dipanggil dari tempat lain (`rencana-kerja.md` Fase 7, K-1). Konstanta bernama dengan satuan; nilai yang bisa diubah pengguna ada di Pengaturan dan tercatat di Catatan aktivitas.

Sumber: `sedia-prototipe/docs/analisis-ux.md` "Audit rumus" (rantai hitung revisi 6), `mockup/aset/sedia.js`, `halaman/stok.html`, `halaman/belanja.html`, `halaman/perkiraan.html`, keputusan Fariq 13 Nov (`00-README.md` §3).

> Mockup memakai versi sederhana (`belanja.html:234-261`, `perkiraan.html` blok HITUNGAN, `stok.html:146-189`). Fariq memilih **versi lengkap**. Bentuk layar, kelompok, dan teks mengikuti mockup; angkanya dari rumus di bawah. Bagian 3.6 memetakan istilah mockup ke rumus lengkap.

---

## 1. Stok

```text
stok_batch            = Σ mutasi batch (masuk + keluar + opname); stok tidak pernah ditimpa
batch_aktif           = batch bukan karantina dan ED ≥ hari ini; urut ED terdekat dulu (FEFO)
stok_tersedia(obat)   = Σ stok batch_aktif
hari_ke_ED(batch)     = akhir bulan ED − hari ini   (ED disimpan per bulan: "2027-09" = 30 Sep 2027)
cukup_hari(obat)      = floor(stok_tersedia / d)     ; d = kebutuhan harian (§3.1). d = 0 → tak hingga
ED_DEKAT_HARI         = 90                            (stok.html:146)
```

Memberi obat mengambil dari batch ED terdekat (`sedia.js` `kurangiStok`). Batch lewat ED tidak dihitung stok dan diberi tanda "Lewat ED" sampai dipindah ke Karantina.

### 1.1 Status stok (satu aturan untuk Stok, Beranda, Belanja, notifikasi)

Urutan tampil: Hampir habis → Pakai dulu → Lewat ED → Cukup (`stok.html` `URUT`).

| Status | Aturan (berlaku) | Mockup (diganti) |
|---|---|---|
| **Hampir habis** (merah) | `stok_tersedia ≤ titik_pesan` (§3.3) — keputusan Fariq 13 Nov | `cukup_hari < 14` (`stok.html:147,188`) |
| **Pakai dulu** (kuning) | ada batch aktif dengan `hari_ke_ED ≤ 90` | sama |
| **Lewat ED** (merah) | ada batch bukan karantina dengan `hari_ke_ED < 0` | sama |
| **Cukup** (hijau) | selain di atas | sama |

Tahap data sebelum perkiraan aktif (§3.1): bila belum ada `titik_pesan` (data < 3 bulan), Hampir habis = `stok_tersedia ≤ stok_minimum` (Pengaturan obat).

---

## 2. Perkiraan kunjungan (worker, AI-2)

Rinci di `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` dan `docs/06-ai-spec.md` §14 untuk bagian model (tidak berubah). Yang dipakai layar:

```text
per kelompok penyakit, per pekan ISO (Senin):  nyata, tebakan sepekan sebelumnya, 4 pekan ke depan + rentang 80%
cara terpilih per kelompok = WAPE terkecil dari 5 cara; dipakai hanya bila mengalahkan "Cara lama"
faktor_kelompok(periode) = rata-rata 4 pekan ke depan ÷ rata-rata 4 pekan terakhir, dibatasi [0,5; 1,5]
                            (perkiraan.html faktorObat); kelompok rata-rata < 2 kunjungan/pekan → faktor 1
```

Lima cara dengan nama awam (`perkiraan.html` `CARA`): Cara lama · Rata-rata · Pola musiman (Holt-Winters) · Ikut kalender (regresi Poisson + kalender) · Belajar banyak faktor (LightGBM).

Faktor yang ditampilkan per kelompok (mis. "Musim hujan +12%", "UAS 7 Des") adalah koefisien model terpilih, bukan angka tulisan tangan. Arah faktor mengikuti data (keputusan A3): misalnya UAS di data klinik putri ×0,84, jadi kartu tidak boleh menulis "naik saat UAS" kecuali model menemukannya.

### 2.1 Cuaca dan musim (keputusan A2; dari `docs/riset-cuaca-musim.md`)

- **Kandidat model baru `glm_cuaca`** = GLM kalender + fitur `hujan_l1`, `rh_l1`, `hujan_l2`, `rh_l2`. Hujan dihitung sebagai log(1 + mm/pekan) dan RH sebagai rata-rata, keduanya dikurangi rata klimatologi. Suhu tidak dipakai.
- **Ikut bersaing di `backtest.pilih`** dengan aturan yang sama: dipakai hanya bila menang ≥ 10% atas baseline **dan** atas `glm` kalender, **pada dua tahun uji terpisah**.
- **Gerbang riwayat:** ≥ 104 pekan (dua musim hujan). Di bawah itu `glm_cuaca` tidak diuji.
- **Sumber:**
  - Pekan yang sudah lewat memakai ERA5 (Open-Meteo Historical untuk pemakaian nonkomersial; Copernicus CDS untuk versi jual). Data yang dikirim hanya koordinat fasilitas dan tanggal.
  - Pekan ke depan memakai klimatologi.
  - Tidak memakai ramalan cuaca BMKG (horizon 3 hari, butuh izin tertulis).
- **Luring:** `klimatologi_cuaca.csv` (52 pekan × 4 kolom, ERA5 2000–2024) ikut dalam paket worker, dan cuaca nyata disimpan dalam cache di database lokal.
- **Layar (keputusan Fariq: tetap tampil):**
  - Kartu faktor selalu menampilkan baris "Musim hujan".
  - Bila `glm_cuaca` terpilih, baris itu menulis angkanya ("+x%").
  - Bila tidak, baris itu menulis "Belum terbukti di data UKK ini · diuji ulang tiap pekan" beserta curah hujan pekan lalu dibanding biasanya.
  - Jangan pernah menulis "SEDIA meramal berdasarkan cuaca" sebelum terbukti.
- **Cuaca sebagai konteks peringatan wabah** (bukan ramalan). Bila diare melewati ambang dan hujan 1–2 pekan sebelumnya jauh di atas klimatologi, tampilkan "Hujan lebat 2 pekan lalu; periksa air minum dan kebersihan dapur".
- **Modul batas:** `worker/sedia_worker/cuaca.py` (unduh, agregasi Senin–Minggu, cache, cadangan klimatologi), memakai `urllib` stdlib.

### 2.2 Data replika (dummy) untuk demo

Disepakati di desain 12 Nov §7 dan tetap berlaku: ±2 tahun data replika yang dikalibrasi dari pola nyata, disambung dengan 47 pekan nyata, `sumber = contoh`. Tambahan untuk PRD ini:

- **Replika mencakup semua entitas baru**, supaya setiap layar prototipe bisa didemokan dengan angka yang saling cocok:
  - pasien dan wali (±1.248 dengan format NIM fasilitas, seperti `sedia.js` `MHS`);
  - kunjungan dan obat diberikan;
  - antrean harian;
  - berkas belanja, nota, dan talangan;
  - anggaran, dana masuk, dan LPJ;
  - opname;
  - tarif dan baris pelayanan;
  - penilaian dan keluhan.
- **Cuaca replika** = cuaca ERA5 nyata Jember untuk tanggal yang sama. Hubungan cuaca–kunjungan **tidak ditanam** di replika: model hanya akan menemukan pola yang memang ada di data nyata.
- **Konsistensi:** angka contoh di layar prototipe (mis. anggaran Rp 15.000.000, terpakai Rp 9.603.900 per 9 Nov) dipakai sebagai target kalibrasi seed. Semua angka dihitung dari baris seed, tidak ditulis tetap.
- Aturan tetap: replika hanya untuk mode contoh, laporan backtest menampilkan dua angka terpisah (replika vs nyata), dan rupiah replika adalah ilustrasi.

---

## 3. Rantai hitung pesan (versi lengkap)

### 3.1 Kebutuhan harian per obat

```text
kebutuhan_nyata_harian = keluar untuk pelayanan + tak terlayani (Beri sebagian) − keluar sebagai pengganti
                         + pengganti untuk obat ini            (kolom sudah ada: agg_pemakaian_harian)
tahap data (label "Dasar hitung"):
  < 3 bulan  : tidak dihitung → pakai stok_minimum
  3–12 bulan : d = maks(rata-rata 90 hari, rata-rata 28 hari) kebutuhan_nyata_harian
  ≥ 12 bulan : d = maks(rata-rata 90 hari, rata-rata 28 hari) × faktor_kelompok(periode ke depan)   ← AI
  (28 hari: rata-rata 90 hari tertinggal saat pemakaian naik; simulasi 15 Nov — tanpa ini 19 hari kosong, dengan ini 1–2)
σd   = < 12 bulan : maks(simpangan baku 90 hari, simpangan baku 28 hari)
       ≥ 12 bulan : (batas_atas − batas_bawah rentang 80%) ÷ 2,56, diskalakan ke obat
```

### 3.2 Waktu tunggu (L)

Di UKK, waktu tunggu = dari **Ajukan** sampai **Diterima**, bukan hanya lama kirim pemasok (`analisis-ux.md` revisi 6).

```text
L   = rata-rata (tanggal Diterima − tanggal Diajukan) untuk tempat beli itu, hari kalender
      awal (belum ada riwayat): HARI_SETUJU_BELANJA (3) + hari_kirim(cara kirim pemasok)
      hari_kirim: "Ambil sendiri, hari itu" 2 · "Diantar, hari itu" 2 · "Diantar, 1–3 hari" 3 · "Diantar, ±7 hari" 7
      (sedia.js KIRIM_HARI, HARI_KIRIM_APOTEK)
σL  = simpangan baku riwayat yang sama; awal = 0,3 × L  [ASUMSI]
```

### 3.3 Cadangan dan titik pesan

```text
z per VEN: V 2,33 (99%) · E 2,05 (98%) · N 1,65 (95%)    ; VEN diisi perawat per obat (Pengaturan); dasar: simulasi 15 Nov, 95% masih 5 hari kosong, 99% 1 hari
R                 = HARI_CEK_STOK (1)                     ; stok dicek sekali sehari → yang dilindungi L + R, bukan L
cadangan_pengaman = z × √( (L+R) × σd² + d² × σL² )
titik_pesan       = d × (L+R) + cadangan_pengaman         → "Pesan lagi saat sisa ≤ {titik_pesan}"
```

### 3.4 Jumlah pesan

```text
T          = jarak belanja rutin, hari                    (JARAK_BELANJA_HARI = 32 di mockup; Pengaturan)
isi_sampai = d × (T + L) + cadangan_pengaman
jumlah_dasar = max(0, isi_sampai − stok_tersedia − jumlah dalam berkas yang belum Diterima)
EOQ        = √( 2 × D × B_pesan ÷ H )                      hanya obat kelas A
             D = Σ d 12 bulan ke depan · B_pesan = biaya per belanja ÷ rata-rata baris per belanja
             H = harga × biaya_simpan_% per tahun
jumlah     = jumlah_dasar, lalu berurutan:
             1. kelas A dan 0 < jumlah_dasar < EOQ → naikkan ke EOQ
             2. batas ED: ≤ jumlah yang terpakai sebelum ED barang baru − stok_tersedia
                (ED baru asumsi 12 bulan, atau riwayat tempat beli)
             3. bulatkan ke atas kelipatan kemasan (mockup: tube 1, lainnya 10 — `belanja.html:259`)
             4. minimal belanja tempat beli
```

Pengaturan bawaan (Pengaturan › Uang, tercatat): jarak belanja 32 hari, biaya per belanja Rp 25.000 [ASUMSI], biaya simpan 20%/tahun [ASUMSI], batas ED saat terima 6 bulan, tingkat layanan V/E/N 98/95/85%.

### 3.4b Kasus khusus (dari `analisis-ux.md` revisi 6)

```text
obat jarang (d < 0,5 per hari atau < 1 pengeluaran per pekan):
    kebutuhan selama L dianggap Poisson(λ = d × L)
    titik_pesan = kuantil Poisson(λ, tingkat layanan VEN)        ; menggantikan rumus normal yang buruk untuk angka kecil
lantai obat vital (VEN = V):
    titik_pesan ≥ stok_minimum_vital (Pengaturan obat), walau d ≈ 0  ; mis. adrenalin, oralit saat wabah
gabung per tempat beli (EOI, belanja banyak barang sekaligus):
    tempat beli dengan ongkos belanja tetap → semua obat dari tempat itu yang ≤ isi_sampai ikut dalam berkas yang sama,
    jarak belanja T per tempat beli = √(2 × ongkos_belanja ÷ Σ_obat(D × H))   (dibatasi 7–60 hari)
```

### 3.5 ABC (otomatis tiap bulan)

Urutkan obat menurut biaya obat keluar 12 bulan; kumulatif ≤ 70% → A, ≤ 90% → B, sisanya C.

### 3.6 Kelompok di Belanja obat dan batas ajukan

Teks dan kelompok mengikuti `belanja.html:244-245`; aturannya dari rantai lengkap:

| Kelompok (teks mockup) | Aturan |
|---|---|
| **Mendesak** — "Stok habis sebelum barang sempat datang; ajukan hari ini" | `stok_tersedia ≤ titik_pesan` (sama dengan status Hampir habis) |
| **Belanja rutin** — "Bisa digabung dalam satu belanja; tiap obat punya batas ajukan sendiri (dalam 32 hari), atau ditambah perawat" | `stok_tersedia ≤ isi_sampai`, atau ditambah perawat dengan jumlah > 0 |
| **Tahan dulu** — "Stok masih cukup; jumlah 0, tidak dibeli bulan ini" | lainnya, atau nilai stok berisiko kedaluwarsa > 0 dan bukan pemakaian jarang, atau jumlah 0 |

```text
batas_ajukan_hari = max(0, floor( (stok_tersedia − titik_pesan) ÷ d ))     → "Ajukan paling lambat {tanggal}"
hari_kosong(tunda) = max(0, round( L − (cukup_hari − tunda) ))              → dampak bila ditunda
```

Gabung pemicu: pengajuan mendesak yang dibuat ≤ 7 hari sebelum belanja rutin digabung ke berkas rutin, kecuali stok habis sebelum tanggal itu (`analisis-ux.md` R7; mockup `HARI_JEMBATAN_MENDESAK = 7`). Jumlah saran untuk pengajuan mendesak = cukup sampai belanja rutin berikutnya: `d × (hari ke belanja rutin + L) + cadangan_pengaman − stok_tersedia`, dibulatkan seperti §3.4.

### 3.7 Anggaran saat menyusun usulan

```text
nilai_baris    = jumlah × harga terakhir di tempat beli terpilih
lewat_anggaran = Σ nilai_baris − sisa_anggaran (§4)
bila > 0: SEDIA menyarankan tunda dengan urutan N-C → N-B → E-C → N-A → E-B → E-A; V tidak pernah ditunda
```

---

## 4. Uang (Belanja obat + Anggaran & kas, satu model)

Satuan rupiah bulat. Periode anggaran Januari–Desember (Pengaturan › Periode anggaran).

```text
anggaran_tahun   = penetapan terakhir (awal atau revisi ke-n); versi lama tidak ditimpa
terpakai         = Σ nilai nota berkas belanja + Σ talangan (dihitung terpakai sejak dibayar perawat)
komitmen         = Σ (jumlah disetujui × harga) baris berkas tahap Disetujui yang belum dibeli dan tidak ditunda
                    (belanja.html:321)
sisa_anggaran    = anggaran_tahun − terpakai − komitmen        (belanja.html:322)
rata_bulan       = terpakai ÷ bulan berjalan
dana_di_tangan   = Σ dana masuk dari pusat − Σ belanja dibayar dari kas UKK
utang_talangan   = Σ talangan belum diganti                   (utang ke perawat)
```

Persetujuan menampilkan total · sisa sebelum · sisa sesudah. Batas persetujuan (Pengaturan › Batas persetujuan belanja; bawaan tidak dibatasi): talangan di atas batas perlu disetujui dulu.

---

## 5. Biaya pelayanan (per kunjungan selesai)

Sumber: `sedia.js` blok BIAYA PELAYANAN, `konsep-solusi.md` §6.1. Berobat gratis; yang dicatat biaya yang ditanggung kampus.

```text
biaya_obat(kunjungan)    = Σ jumlah × harga beli batch yang benar-benar diambil (FEFO)
                           (mockup: satu harga beli per obat dari nota terakhir — ponytail, sedia.js hargaBeli)
biaya_layanan(kunjungan) = Σ BHP per tindakan, tarif yang berlaku pada tanggal kunjungan
nilai_jasa(kunjungan)    = jasa_dasar + Σ jasa per tindakan (memo LPJ, BUKAN beban)
tarif berversi: ubah = tambah versi "berlaku mulai"; kunjungan lama tetap memakai versi saat itu
obat_rusak               = Σ nilai batch dikarantina/dimusnahkan (ED atau rusak)
nilai_persediaan         = Σ stok batch aktif × harga beli batch
cocokkan: belanja − (biaya_obat + biaya_layanan + obat_rusak) = perubahan nilai persediaan; selisih tampil saat opname
```

Satu baris pelayanan per kunjungan: tanggal, penanggung (mahasiswi · pegawai · tamu), kelompok penyakit, biaya obat, biaya layanan, nilai jasa. **Tanpa diagnosis dan tanpa nama untuk Keuangan.**

### 5.1 Perkiraan biaya dan anggaran

```text
perkiraan_biaya_bulan = Σ_kelompok perkiraan_kunjungan_bulan × biaya_obat_rata-rata_per_kunjungan(kelompok)
                        + biaya_layanan_rata-rata × perkiraan_kunjungan_bulan
rentang                = dari batas bawah/atas perkiraan kunjungan
"cukup sampai {bulan}" = bulan terakhir di mana kumulatif perkiraan ≤ sisa_anggaran
usulan anggaran tahun depan = Σ perkiraan kebutuhan × harga terakhir + kenaikan harga + cadangan kedaluwarsa, sebagai rentang
pembagian per bulan "Ikut pola bulan ✦" = proporsional perkiraan per bulan; "Rata tiap bulan" = ÷ 12
```

---

## 6. Ketepatan (layar Perkiraan › Seberapa tepat)

```text
meleset (%)  = WAPE backtest bergulir 4 pekan, per cara dan per kelompok
contoh awam  = "bila SEDIA menebak 20 kunjungan, kenyataannya biasanya {20×(1−w)}–{20×(1+w)}"
simulasi belanja (26 pekan, semua obat): hari-obat kosong dan rata-rata nilai obat di lemari,
             kebijakan SEDIA (§3) vs cara lama; ditulis apa adanya walau SEDIA kalah
```

Simulasi wajib dijalankan ulang dengan rantai §3. Target: hari kosong ≤ cara lama dengan nilai stok rata-rata lebih rendah. Bila gagal, z dinaikkan dan hasilnya ditulis apa adanya (`analisis-ux.md` "Bukti yang wajib ada").

---

## 7. Bagaimana akuntansi, manufaktur, dan ML dipadukan

Setiap rumus di atas berasal dari satu disiplin. ML hanya **menyetel masukan**; ML tidak memutuskan jumlah belanja sendiri. Dengan begitu setiap angka bisa dicek dengan kalkulator (`analisis-ux.md` Tahap 3, prinsip 3).

| Lapis | Dari disiplin | Komponen | Masukan dari | Keluaran ke |
|---|---|---|---|---|
| 1. Kebutuhan | **ML/statistik** | Perkiraan kunjungan per kelompok (5–6 model, backtest, rentang 80%), faktor kalender, cuaca bila terbukti | Kunjungan harian, kalender, cuaca | `d`, `σd` (§3.1) |
| 2. Waktu tunggu | **Operasi/manufaktur** | `L`, `σL` dari riwayat Ajukan → Diterima per tempat beli | Berkas belanja | cadangan, titik pesan |
| 3. Kapan pesan | **Manufaktur** (reorder point, safety stock dengan dua ketidakpastian) | `titik_pesan`, Poisson untuk obat jarang, lantai V | lapis 1–2, VEN | status Hampir habis, Mendesak, batas ajukan |
| 4. Berapa pesan | **Manufaktur** (periodic review order-up-to, EOQ untuk kelas A, EOI per tempat beli) | `isi_sampai`, `EOQ`, kemasan, minimal belanja | lapis 1–3, harga, ongkos | jumlah saran |
| 5. Prioritas | **Manajemen farmasi** (ABC × VEN) | ABC dari biaya 12 bulan, VEN dari perawat | biaya obat, katalog | tingkat layanan z, urutan tunda |
| 6. Batas uang | **Akuntansi** (anggaran, komitmen, persediaan) | sisa anggaran, komitmen, saran tunda N-C dulu | nota, anggaran | persetujuan |
| 7. Nilai | **Akuntansi** (identifikasi khusus per batch/FEFO, beban, persediaan, nilai terbuang) | biaya obat, nilai persediaan, obat rusak, cocok persediaan | batch, mutasi | Biaya pelayanan, LPJ |
| 8. Bukti | **Statistik** | WAPE, cakupan rentang, simulasi belanja (hari kosong vs uang tertahan), SEDIA vs cara lama | lapis 1–7 pada data lama | Seberapa tepat |

Celah yang masih ada dan harus ditutup saat membangun:

1. **Simulasi belum dijalankan dengan rantai ini.** Prototipe menunjukkan SEDIA kalah layanan: 13 hari-obat kosong vs 0. Rantai lengkap §3 harus diuji ulang sebelum diklaim lebih baik.
2. `σL` belum punya riwayat nyata (data impor tidak memuat tanggal belanja), jadi pakai 0,3 × L sampai ada ≥ 5 belanja per tempat beli.
3. Harga beli dan ED tidak ada di data impor. EOQ, ABC, nilai persediaan, dan nilai terbuang memakai harga replika sampai pilot berjalan.
4. VEN dan tingkat layanan adalah [ASUMSI] dan perlu ditinjau apoteker.
