# SEDIA — Desain AI di atas data nyata (riset 12 Nov 2026)

Melengkapi `docs/06-ai-spec.md` (§14). Dokumen ini untuk dua pembaca: tim yang membangun, dan siapa pun yang harus menjelaskan ke juri dari mana tiap angka dan keputusan berasal.

**Sumber data.** Log pengeluaran obat dua klinik STDI Imam Syafi'i Jember (klinik putri yang melayani asrama, dan klinik putra yang bukan asrama dan separuh pasiennya pegawai; 13 Des 2025 – 9 Nov 2026) dan kalender akademik 2025/2026 serta 2026/2027. Hanya agregat yang diolah. Nama pasien dan lembar tensi karyawan tidak dipakai.

**Status angka.** Semua angka di sini berasal dari skrip analisis sementara, belum dari pipeline worker. Notebook juri (§10) akan menjadi tempat angka-angka ini dihitung ulang secara terbuka.

File pendamping:
- `worker/sedia_worker/data/kamus_diagnosa.csv` — kamus teks → ICD-10 (±210 kunci).
- `docs/data/profil-obat.csv` — profil obat (zat aktif, ATC, golongan, indikasi); disusun agen terpisah, perlu tinjauan apoteker.

---

## 1. Ringkasan untuk presentasi

1. SEDIA memakai sembilan komponen "AI", tetapi hanya satu yang benar-benar dilatih dari data (perkiraan kasus). Sisanya rumus, aturan, dan LLM yang dibatasi. Ini disengaja: setiap angka di layar bisa ditelusuri ke rumus.
2. Data dua klinik menunjukkan kalender akademik adalah penggerak utama kunjungan: libur semester ×0,22, libur Ramadan ×0,04, tiga minggu awal kuliah ×1,22.
3. Karena itu perbaikan terbesar bukan model yang lebih canggih, melainkan memasukkan kalender akademik sebagai masukan model.
4. Catatan diagnosa di lapangan berupa teks bebas. Kamus 207 kunci memetakan 97% baris klinik putri dan 94% baris klinik putra ke ICD-10 tanpa LLM.
5. Riwayat nyata baru 47 minggu. Untuk demo dipakai data replika yang dikalibrasi dari pola nyata, diberi label jelas, dan tidak pernah dipakai melatih klinik sungguhan.

## 2. Peta komponen AI

| ID | Komponen | Jenis sebenarnya | Belajar dari data? | Layar | Status |
|---|---|---|---|---|---|
| AI-0 | Pemetaan diagnosa teks → ICD-10 | Kamus + fuzzy; LLM hanya memberi saran | Kamus bertambah dari konfirmasi manusia | Impor data, Pemeriksaan | baru |
| AI-1 | Agregasi mingguan | ETL | tidak | (masukan) | selesai |
| AI-2 | Perkiraan kasus per kelompok penyakit | Statistik/ML | ya, latih ulang tiap minggu | Perkiraan kebutuhan | selesai, disesuaikan §5 |
| AI-3 | Usulan pesanan (rekomendasi belanja) | Rumus §7.3 × faktor AI-2 | tidak langsung | Usulan, Persetujuan | R4 |
| AI-4 | Risiko kedaluwarsa | Rumus | tidak | Stok, Hari ini | R4 |
| AI-5 | Saran obat pengganti | Aturan atas profil obat | tidak | Resep & obat | R3 |
| AI-6 | Temuan & Apresiasi (kegiatan mencurigakan) | Aturan + ambang statistik 90 hari | ambang ikut data | Catatan aktivitas | R4 |
| AI-7 | Tanya laporan | LLM → template laporan | tidak | Laporan | R5 |
| AI-8 | Paragraf "Kenapa bulan ini berbeda" | LLM menulis ulang alasan terstruktur | tidak | Usulan | R4 |
| AI-9 | Asisten tanya-jawab (RAG) | Pencarian dokumen + LLM | tidak | Bantuan | konsep, §9 |

## 3. Arsitektur dan alur data

```text
 ┌──────────── SUMBER ────────────┐
 │ Kerja harian: resep, serah obat │      Impor Excel lama        Kalender akademik
 │ terima barang, stok opname      │   (log pengeluaran obat)     + Ramadan/Idul
 └──────────────┬──────────────────┘            │                       │
                │                      AI-0 teks → ICD-10               │
                ▼                               ▼                       ▼
   kunjungan, mutasi_stok, batch  ◄──── riwayat_kunjungan       kalender_kejadian
                │                               │                       │
                └──────────────┬────────────────┘                       │
                               ▼                                        │
      01.00  AI-1 agregasi ─► agg_kunjungan_mingguan, agg_pemakaian_harian
                               │◄───────────────────────────────────────┘
      01.30  AI-2 ramal 1–4 minggu ─► perkiraan, faktor_kelompok
 Minggu 02.00 AI-2 latih ulang + backtest ─► backtest, model_registry
                               │
      03.00  AI-3 usulan = rumus §7.3 × faktor ─► usulan_pesanan
      03.10  AI-4 risiko kedaluwarsa ─► batch.status
             AI-8 paragraf alasan (LLM, cadangan template)
      04.00  AI-6 temuan dari catatan_aktivitas ─► temuan
                               │
          Layar: Perkiraan · Usulan · Persetujuan · Hari ini · Catatan aktivitas
 Atas permintaan: AI-5 pengganti obat · AI-7 Tanya laporan · AI-9 asisten
```

Tiga lapis yang dijaga terpisah:

- **Web (Next.js + Postgres):** pemilik data dan rumus §7.3. Satu-satunya yang menulis transaksi.
- **Worker (Python):** membaca data, menghitung agregat, melatih dan menguji model, menulis tabel hasil.
- **LLM (penyedia luar):** hanya menerima teks tanpa identitas; tidak pernah menghasilkan angka.

"AI terus belajar dari data terbaru" sudah terpenuhi jadwal di atas: tiap malam ramalan dihitung ulang, tiap Minggu semua model kandidat dilatih ulang, diuji di data lama, dan yang terbaik dipilih. Model yang butuh riwayat panjang otomatis ikut bersaing saat datanya cukup.

## 4. Arsitektur data (ERD)

Skema sudah ada (24 tabel, `web/src/db/schema/`). Diagram ini menunjukkan bagian yang dipakai model. Bertanda **baru** = belum ada.

```mermaid
erDiagram
  klinik ||--o{ obat : punya
  klinik ||--o{ kalender_kejadian : punya
  klinik ||--o{ kelompok_penyakit : punya
  kelompok_penyakit ||--o{ obat : "kelompok utama"
  obat ||--o{ batch : punya
  batch ||--o{ mutasi_stok : dicatat
  obat ||--o{ agg_pemakaian_harian : diringkas
  icd10_ref ||--o{ diagnosa_sinonim : "arti dari"
  icd10_ref ||--o{ riwayat_kunjungan : diagnosa
  kelompok_penyakit ||--o{ agg_kunjungan_mingguan : diringkas
  kelompok_penyakit ||--o{ perkiraan : diramal
  kelompok_penyakit ||--o{ backtest : diuji
  kelompok_penyakit ||--o{ model_registry : "model terpilih"
  kelompok_penyakit ||--|| faktor_kelompok : faktor
  dokumen_pengetahuan ||--o{ potongan_dokumen : dipecah

  riwayat_kunjungan { date tanggal  text kode_icd10  text teks_asli_BARU  text kategori_pasien_BARU  enum sumber }
  diagnosa_sinonim { text kunci  text kode_icd10  enum status  uuid dikonfirmasi_oleh }
  icd10_ref { text kode  text nama }
  kalender_kejadian { text nama  enum kode_jenis  date mulai  date selesai  bool berulang  bool tutup }
  agg_kunjungan_mingguan { date minggu  int jumlah  int hari_buka  bool outlier }
  perkiraan { date minggu  int h  num nilai  num bawah  num atas  text model_versi }
  obat { text nama  text zat_aktif  text kekuatan  text kelas_terapi  uuid kelompok_penyakit_id }
  batch { text no_batch  date ed  bigint harga_beli }
  potongan_dokumen { text isi  tsvector cari  text sumber }
```

| Tabel | Status | Catatan |
|---|---|---|
| `riwayat_kunjungan` | ada | Tambah `teks_asli` (teks sebelum dipetakan, untuk audit) dan `kategori_pasien` (mahasiswa/pegawai). `sumber` sudah punya `impor` dan `contoh`; replika memakai `contoh`. |
| `diagnosa_sinonim` | **baru** | Kamus AI-0. `status`: `bawaan`, `dikonfirmasi`, `usulan_llm`. Hanya dua yang pertama dipakai memetakan. |
| `icd10_ref` | **baru** (direncanakan R3 untuk cari diagnosa) | WHO ICD-10 2019 (Q17). |
| `kelompok_penyakit` | ada | Isi barisnya ditambah (§6.3); skema tidak berubah. |
| `obat` | ada | Kolom profil sudah ada (`zat_aktif`, `kekuatan`, `bentuk`, `kelas_terapi`, `kelompok_penyakit_id`); diisi dari `profil-obat.csv`. |
| `kalender_kejadian` | ada | Diisi kalender akademik. "Awal kuliah" memakai `lokal` dulu. |
| `dokumen_pengetahuan`, `potongan_dokumen` | **baru**, hanya jika AI-9 dibangun | §9. |

Pengeluaran non-klinis (isi ulang kotak P3K, masker untuk kerja bakti) tetap `mutasi_stok` biasa tetapi tidak membuat baris kunjungan, supaya tidak dihitung sebagai kasus penyakit.

## 5. Temuan dari data dan penyesuaian AI-2

### 5.1 Profil dua klinik

| | Klinik putri (asrama) | Klinik putra (bukan asrama) |
|---|---|---|
| Baris pengeluaran | 9.548 | 1.944 |
| Pasien | 98% mahasiswa | 48% mahasiswa, 47% pegawai |
| Kunjungan per hari saat kuliah | 23,6 | 4,1 |
| Cara menulis diagnosa | Istilah medis singkat (166 variasi) | Kalimat keluhan (473 variasi) |
| Kekhasan | Anemia dan nyeri haid | Hipertensi, kolesterol, asam urat, luka kerja, tes gula darah |

Kedua file tidak punya harga beli, tanggal kedaluwarsa, atau catatan permintaan tak terlayani.

Dua klinik ini konteksnya berbeda, jadi tidak digabung: tiap klinik punya agregat, pengali kalender, dan model sendiri (semua tabel sudah berkunci `klinik_id`). Mahasiswi asrama tinggal di lokasi sehingga hampir semua sakitnya datang ke klinik; mahasiswa putra tinggal di luar, sehingga kliniknya lebih banyak melayani pegawai, penyakit kronis, dan luka kerja. Arah efek kalendernya sama, besarnya berbeda (§5.2).

### 5.2 Efek kalender (kalender 2025/2026 asli)

Kunjungan per hari dibagi rata-rata hari kuliah biasa.

| Periode | Putri | Putra |
|---|---|---|
| Kuliah biasa | 1,00 | 1,00 |
| 3 minggu awal kuliah | 1,22 | 1,74 (termasuk tes kesehatan gratis ajaran baru) |
| UTS | 1,01 | 0,86 |
| UAS | 0,84 | 0,62 |
| Pekan tenang | 0,86 | 0,62 |
| Ramadan, masih kuliah | 0,74 | 0,57 |
| Pekan Idul Adha | 0,47 | 0,20 |
| Pekan PKKMB | 0,59 | 0,62 |
| Libur semester | 0,22 | 0,24 |
| Libur Ramadan & Idul Fitri | 0,04 | 0,12 |

Di luar kalender ada lonjakan diare September–Oktober 2026 di klinik putri (dari ±5 ke 106 kasus per minggu).

Galat cara sederhana untuk jumlah 4 minggu ke depan di klinik putri (WAPE, 29 titik uji): naif 41%, rata-rata 4–12 minggu 48–52%.

Angka "3 minggu awal kuliah" 1,22 sudah memuat lonjakan diare September. Dengan lonjakan diratakan, pengali seluruh klinik yang dipakai replika sekitar 1,04 (ISPA saja 1,15, Lambung 1,49).

### 5.3 Penyesuaian

1. Kalender akademik masuk `kalender_kejadian`: libur → `libur_akademik`, PKKMB → `orientasi`, UAS dan pekan tenang → `ujian`, Ramadan → `ramadan`. UTS tidak dimasukkan (jadwalnya tergantung dosen, dan datanya menunjukkan tidak ada efek).
2. Tanggal Ramadan per tahun diambil dari tabel `RAMADAN` yang sudah ada di generator (ditambah 2027); libur Ramadan kampus sendiri sudah tertulis di kalender akademik. Pustaka kalender Hijriah baru diperlukan saat platform mengisi kalender semua klinik (Q53). Selisih ±1 hari dengan penetapan pemerintah tidak berarti pada data mingguan.
3. Hasil uji dengan kode worker di data klinik putri (18 titik uji, galat jumlah 4 minggu): `glm` dengan Fourier 683%, `glm` tanpa Fourier 26%, naif 45%, rata-rata 4 minggu 54%. Kelompok kecil (gigi, ±4 per minggu) tetap lebih baik dengan rata-rata. Dengan aturan akhir di data nyata (galat jumlah 4 minggu): `glm` total 27% (naif 45%, rata-rata 54%), ISPA 39%, Lambung 42%, Kulit 56%, Nyeri & demam 27%; model terpilih `glm` untuk empat kelompok itu dan rata-rata untuk Diare, Anemia & haid, Luka & cedera, Gigi & mulut. Rentang 80% `glm` hanya mencakup 26–31%.
4. Fitur Fourier dan `musim_hujan` dimatikan bersama sampai ada 104 minggu data nyata: musim tahunan tidak bisa dipisahkan dari hari libur dalam satu tahun, dan di klinik nyata fitur `musim_hujan` membalik faktor satu kelompok.
5. Uji riwayat pendek: latih minimum 26 minggu, dan galat jumlah 4 minggu ikut dilaporkan.
6. Lonjakan seperti diare ditangani deteksi (bendera outlier §14.2). Tanda itu akan menjadi peringatan dan usulan mendesak pada rencana berikutnya; saat ini baru disimpan sebagai tanda.
7. Klinik putra terlalu kecil untuk diramal per kelompok (±29 kunjungan per minggu dibagi 8 kelompok). Aturan §14.6.3 (rata-rata < 2 per minggu → faktor 1) menanganinya otomatis.

## 6. AI-0: pemetaan diagnosa ke ICD-10

Kode diagnosa dengan kurang dari 10 kunjungan dan obat dengan kurang dari 5 pengeluaran tidak ikut ditulis ke berkas kalibrasi. Teks diagnosa mentah tidak dimuat ke database mana pun (ditemukan memuat nama petugas pada log satu klinik); kategori pasien dipetakan ke himpunan tertutup mahasiswa, pegawai, lainnya (Q66).

### 6.1 Cara kerja

Berhenti di langkah pertama yang berhasil:

1. **Normalisasi.** Huruf kecil, rapikan spasi dan titik, buang awalan `obs`/`observasi`/`susp`/`post`, ambil bagian sebelum koma, `+`, `/`, atau kurung sebagai diagnosa utama.
2. **Persis.** Cari di `diagnosa_sinonim`.
3. **Memuat.** Untuk kalimat keluhan: cari kunci kamus sebagai kata utuh di dalam teks. Kunci yang muncul paling awal menang, karena keluhan pertama adalah keluhan utama; bila posisinya sama, kunci terpanjang menang.
4. **Fuzzy.** `difflib.get_close_matches` (pustaka standar), ambang 0,8, untuk salah ketik. Hanya untuk teks minimal 5 huruf; teks lebih pendek terlalu mudah "mirip" kunci lain.
5. **Antrean.** Sisanya masuk "belum terpetakan". LLM mengusulkan kode; manusia mengonfirmasi; hasilnya masuk kamus.

### 6.2 Hasil uji kamus 207 kunci

| | Putri | Putra |
|---|---|---|
| Persis | 89,3% | 47,5% |
| Memuat | 0,1% | 46,2% |
| Fuzzy | 7,3% | 0,8% |
| Kosong (tidak diisi petugas) | 3,1% | 0,1% |
| Belum terpetakan | 0,2% | 5,4% |
| Di antaranya kode Z (layanan) | 0,8% | 18,8% |
| Di antaranya bukan kunjungan | 0% | 4,4% |

Batas: ini **cakupan**, bukan **ketepatan**. Ketepatan belum diperiksa orang. Satu kesalahan fuzzy sudah terlihat ("nyeri radang" jatuh ke nyeri dada, seharusnya faringitis). Karena itu hasil fuzzy dan "memuat" harus dikonfirmasi sekali per teks unik sebelum masuk kamus, dan kode di kamus perlu tinjauan apoteker atau dokter.

### 6.3 Usulan kelompok penyakit

Kelompok menentukan obat mana ikut naik-turun bersama. Aturan bawaan §14.2 dibuat sebelum ada data; data menunjukkan tiga celah.

| Kelompok | Awalan ICD-10 | Perubahan |
|---|---|---|
| Batuk pilek (ISPA) | J00–J06, **J09–J11**, J20–J22, J30, J45, R05 | Influenza (976 baris putri) sebelumnya tidak masuk kelompok mana pun |
| Lambung | K21, K25–K31, R10, R11 | R10 diperluas dari R10.1 |
| Diare | A00–A09, K52, R19.7 | tetap |
| Kulit | B00–B02, B35–B37, B85–B86, L00–L99 | + herpes, cacar air, kutu |
| Nyeri & demam | R50–R53, R42, M25, M54, M79, G43–G44 | + lemas (R53, 615 baris), vertigo, nyeri sendi |
| **Anemia & haid** (baru) | D50–D64, N91–N94 | ±500 baris putri; penggerak Sangobion |
| **Luka & cedera** (baru) | S00–T14, T30, Z48 | penggerak plester, kassa, antiseptik |
| **Gigi & mulut** (baru) | K00–K14 | ±250 baris putri |
| Penyakit kronis | E10–E14, E78, **E79**, I10–I15, **Z76.0** | + asam urat dan pengulangan resep; relevan untuk pegawai |
| Layanan & skrining | Z00–Z13, Z20–Z29, Z71 | tidak diramal; faktor 1 |
| Lainnya | selain di atas | tidak diramal |

Kamus juga memuat penyakit yang lazim di asrama dan sekolah tetapi belum muncul di data (skabies, kutu rambut, tinea, impetigo, campak, gondongan, tifoid, demam berdarah, hepatitis A, TBC), supaya siap saat muncul.

## 7. Data replika

Tujuan: 2–3 tahun riwayat lengkap dengan harga dan tanggal kedaluwarsa, supaya semua model, simulasi pesanan, dan layar bisa didemokan sebelum data nyata cukup.

Cara: profil baru di `tools/synth/generate.py`, dikalibrasi dari data nyata.

| Bagian | Sumber |
|---|---|
| Kalender | Pola akademik STDI digeser ke tahun sebelumnya; Ramadan dihitung per tahun |
| Pengali per periode | Dari satu regresi bersama per kelompok (`kalibrasi_stdi.json`), bukan langsung dari tabel §5.2 |
| Base per kelompok, bauran diagnosa | Frekuensi nyata masa kuliah |
| Obat dan resep per diagnosa | 53 obat klinik putri dan pasangan diagnosa–obat nyata |
| Hari buka | 7 hari |
| Harga beli, tanggal kedaluwarsa, pemasok | **Buatan** (tidak ada di data); harga dari kisaran harga eceran, ED 9–24 bulan |
| Lonjakan | episode lonjakan yang benar-benar terjadi di data, diulang utuh |

Libur Ramadan di replika lebih ramai daripada yang nyata (regresi bersama tidak punya suku interaksi): sekitar 0,16 × normal lawan 0,04 yang teramati. Detektor lonjakan juga bisa menandai minggu ramai biasa bila sebaran jumlah mingguan lebar, jadi "3 episode per tahun" adalah bacaan batas atas.

Susunan: ±2 tahun replika sebelum Des 2025, disambung 47 minggu data nyata klinik putri.

Aturan pemakaian:

- Replika hanya untuk Mode data contoh (§7.8.3), `sumber = contoh`.
- Laporan backtest menampilkan dua angka terpisah: di replika dan di 47 minggu nyata.
- Rupiah kedaluwarsa dan nilai stok dari simulasi adalah angka ilustrasi karena harganya buatan.
- Akurasi di replika bukan bukti kemampuan model: model hanya menemukan kembali pola yang ditanam. Yang bisa diklaim: sistem jalan ujung ke ujung, dan pola kalender itu nyata.
- Di klinik demo, replika dikalibrasi dari minggu-minggu nyata yang disambungkan sesudahnya (wabah diare ikut terulang di riwayatnya), jadi akurasi yang tampil di sana bukan uji pada data yang belum pernah dilihat.
- Aturan model untuk riwayat pendek (musim tahunan dimatikan, batas ramalan 3 ×, minimum 26 minggu) disetel pada 47 minggu nyata yang sama dengan yang dipakai mengujinya. Angka 27% karena itu adalah hasil pada data yang sudah dilihat; uji yang sesungguhnya baru ada saat minggu-minggu berikutnya masuk.
- Sisa yang diketahui di kalibrasi: bila lonjakan satu kelompok menutupi seluruh masa sebuah kejadian pendek, pengali seluruh klinik untuk kejadian itu masih ikut terangkat, karena harapan pengganti dihitung dari taksiran putaran pertama. Arah biasnya hanya ke atas. Perbaikan yang tepat adalah satu regresi gabungan lintas kelompok dengan intersep per kelompok, yang hanya membuang baris kelompok yang sedang wabah (Q67).

## 8. LLM (AI-0, AI-7, AI-8, AI-9)

- Jalur penyedia sudah diputuskan bisa diganti (Q27). Bawaan diusulkan `openai_compat` dengan DeepSeek atau GLM kelas Flash.
- Harga dari sumber pihak ketiga saling bertentangan (DeepSeek Flash sekitar $0,14–0,30 masukan dan $0,28–1,20 keluaran per juta token). Harus dicek di halaman resmi.
- Volume kita ratusan panggilan pendek per bulan, jadi biayanya di bawah Rp 2.000 per klinik per bulan di penyedia mana pun. Penentu pilihan adalah kelulusan eval set §14.8.5 dalam bahasa Indonesia.
- Penjaga di server berlaku untuk penyedia mana pun: validasi skema JSON, validasi parameter dan hak akses, cek angka dan kata terlarang, cadangan template.
- Yang dikirim keluar: pertanyaan, katalog template, teks diagnosa tanpa pasien, potongan dokumen. Tidak pernah nama, NIK, atau baris hasil.

## 9. AI-9: asisten tanya-jawab dengan RAG (konsep)

**Masalah yang dijawab.** Petugas bertanya hal yang jawabannya ada di dokumen: cara memakai SEDIA, SOP klinik, isi formularium, arti kode ICD-10, aturan obat golongan khusus.

**Yang bukan tugasnya.** Pertanyaan angka ("obat terlaris bulan ini") tetap ke AI-7, karena angka harus dari query, bukan dari teks LLM. Asisten tidak mendiagnosa dan tidak memberi dosis di luar dokumen.

```text
pertanyaan ─► perute ─┬─ soal angka/laporan ─► AI-7 (template + query)
                      └─ soal pengetahuan ──► cari potongan dokumen (Postgres)
                                                    │ 3–5 potongan + sumbernya
                                                    ▼
                                    LLM menjawab HANYA dari potongan itu
                                                    ▼
                               jawaban + kutipan sumber · "tidak ada di dokumen" bila kosong
```

- **Korpus:** bantuan SEDIA, SOP klinik, `profil-obat.csv`, `worker/sedia_worker/data/kamus_diagnosa.csv`, pedoman yang diunggah klinik. Dikurasi; bukan internet.
- **Pencarian:** pencarian teks Postgres (`tsvector` + `pg_trgm`), diperluas dengan sinonim dari kamus diagnosa. Tanpa layanan baru.
- **Penjaga:** setiap jawaban menyebut sumber; tanpa potongan yang cocok, jawabannya "tidak ditemukan di dokumen"; data pasien tidak masuk prompt; ada eval set tanya-jawab.
- **Kapan naik ke embedding:** hanya jika eval menunjukkan pencarian teks sering gagal menemukan dokumen yang benar. Saat itu tambah `pgvector` di Postgres yang sama.

## 10. Notebook untuk juri

Tujuan: juri bisa menjalankan sendiri dan melihat dari mana tiap angka.

- Satu notebook `notebooks/sedia_perkiraan.ipynb`, bisa dibuka di Google Colab.
- Memakai kode `sedia_worker` yang sama dengan produksi (dipasang dari repo), bukan salinan rumus, supaya angka notebook = angka aplikasi.
- Data: CSV agregat mingguan per kelompok + kalender. Tanpa nama pasien. **Perlu izin klinik sebelum dipublikasikan**, walaupun hanya agregat.

Isi berurutan: (1) data mentah agregat, (2) efek kalender tabel §5.2, (3) pemetaan diagnosa dan cakupannya, (4) lima model kandidat dan rumusnya, (5) backtest rolling-origin dan WAPE, (6) rentang 80% konformal, (7) dari ramalan ke faktor (§14.6.2), (8) dari faktor ke jumlah pesan (rumus §7.3) untuk satu obat contoh, (9) simulasi cara lama vs SEDIA, (10) batasan.

## 11. Catatan keputusan

| # | Keputusan | Dasar | Alternatif yang ditolak, dan kenapa |
|---|---|---|---|
| K1 | Rumus dulu, model hanya menghasilkan faktor | Setiap angka pesanan bisa dihitung ulang; kesalahan model dibatasi 0,5–1,5 | Model langsung meramal jumlah pesan per obat: galat per obat 56–83%, tidak bisa dijelaskan ke apoteker |
| K2 | Ramal per kelompok penyakit, bukan per obat | Median 82% unit satu obat jatuh di satu kelompok; separuh obat kosong di >50% minggu | Per obat: deret terlalu jarang. Total klinik saja: kehilangan pola (diare naik saat ISPA turun) |
| K3 | Kalender akademik sebagai masukan utama | Pengali 0,04–1,22 di dua klinik | Mengandalkan musim tahunan (Fourier, Holt-Winters): butuh ≥2 tahun, dan libur Ramadan bergeser 11 hari per tahun |
| K4 | Beberapa model sederhana + pilih lewat backtest | Prinsip §14.0 butir 5; model harus menang ≥10% dari cara sederhana | Satu model canggih (LSTM, Prophet): data 47 minggu terlalu sedikit; tidak ada bukti menang |
| K5 | Model pralatih (Chronos-2) hanya pembanding | Bukti di deret pendek campur aduk; dependensi berat untuk mini PC klinik | Memakainya di produksi tanpa bukti menang |
| K6 | Lonjakan penyakit dideteksi, tidak diramal | Lonjakan diare tidak punya tanda di riwayat | Meramal wabah: tidak ada data pendukung |
| K7 | Pemetaan diagnosa dengan kamus + fuzzy; LLM hanya mengusulkan | 94–97% tercakup tanpa LLM; bisa diaudit; jalan offline; gratis | LLM untuk setiap baris: biaya per baris, hasil bisa berubah, tidak bisa diaudit. Melatih pengklasifikasi teks: tidak ada data berlabel |
| K8 | Petakan ke ICD-10 dulu, kelompok diturunkan dari kode | Satu sumber aturan; kode yang sama dipakai laporan dan SATUSEHAT | Teks langsung ke kelompok: aturan ganda, laporan penyakit tidak bisa dibuat |
| K9 | Kode Z dan "bukan kunjungan" dipisah dari penyakit | 19% baris klinik putra adalah layanan (tes, minta obat rutin), 4% isi ulang P3K | Menghitungnya sebagai kasus: menggelembungkan "awal kuliah" dan mengacaukan faktor |
| K10 | AI-6 memakai aturan + ambang statistik sekarang; anomali ML boleh masuk nanti sebagai penyaring prioritas, bukan penentu (direvisi 2026-11-27, `06-ai-spec.md` §14.7.1) | Temuan tentang petugas harus bisa dijelaskan; belum ada label. Syarat ML: alasan per fitur terhadap baseline petugas, skor tidak pernah jadi tanda sendirian, istilah "indikator risiko" bukan vonis, label dari tanda "Wajar"/"Perlu ditindak", dan terbukti mengalahkan baseline di backtest | Isolation forest sebagai penentu tanda sekarang: tanda tanpa alasan dan tanpa label untuk membuktikannya |
| K11 | Replika dikalibrasi dari data nyata, hanya untuk Mode data contoh | Demo butuh riwayat panjang, harga, dan ED yang belum ada | Mencampur replika ke data latih klinik: model belajar dari data buatan. Tidak membuat replika: tiga dari lima model tidak bisa didemokan |
| K12 | LLM lewat `openai_compat`, penyedia murah | Tugasnya sempit dan dijaga server; biaya kecil di penyedia mana pun | Mengunci ke satu penyedia; menjalankan LLM sendiri di mini PC klinik (butuh GPU) |
| K13 | LLM tidak pernah menghasilkan angka | §14.0 butir 3; AI-8 dicek angka demi angka | Chatbot bebas yang membaca database: angka bisa salah dan tidak bisa diaudit |
| K14 | RAG dengan pencarian teks Postgres dulu | Korpus kecil dan terkurasi; tanpa layanan baru; pencarian jalan offline | Basis data vektor terpisah: layanan tambahan untuk ribuan potongan. Fine-tuning: mahal, cepat usang, tanpa kutipan sumber. Memasukkan semua dokumen ke prompt: biaya tiap pertanyaan naik seiring korpus |
| K15 | Notebook memakai kode produksi | Angka notebook dijamin sama dengan aplikasi | Menyalin rumus ke notebook: dua sumber yang bisa berbeda |

## 12. Daftar tugas

1. Impor log Excel + AI-0 (kamus, normalisasi, fuzzy, antrean konfirmasi) + tabel `diagnosa_sinonim`.
2. Isi kalender akademik dan Hijriah ke `kalender_kejadian`; kelompok penyakit baru §6.3.
3. Penyesuaian AI-2 §5.3 dan laporan backtest dua angka.
4. Profil replika di generator, termasuk harga dan ED buatan.
5. Isi profil obat dari `profil-obat.csv` setelah ditinjau.
6. Notebook juri + CSV agregat publik.
7. Jalur LLM `openai_compat` + eval set (bersama R4/R5).
8. AI-9 RAG (setelah [L]).

## 13. Yang masih terbuka

- Tinjauan apoteker atau dokter atas kode ICD-10 di kamus, kelompok baru §6.3, dan profil obat.
- Izin klinik untuk mempublikasikan agregat di notebook.
- Harga resmi DeepSeek dan GLM.
- Apakah "awal kuliah" perlu `kode_jenis` sendiri atau cukup `lokal`.
- Ketepatan pemetaan (bukan hanya cakupan) belum diukur.
- Rentang 80% terlalu sempit di riwayat pendek: pada 47 minggu nyata, `glm` yang terpilih mencakup 26–31% kejadian (target 70–90%) (Q64); setelah perbaikan 15 Nov 59–82% per kelompok.
- Apakah kolom audit perlu menyimpan teks diagnosa mentah, atau cukup kunci kamus yang cocok (Q66).
- Simulasi replika: kebijakan SEDIA pada layanan 95% mengalami stok kosong lebih banyak dari cara lama (20 hari-obat dan 193 unit lawan 2 dan 17). Uji kontrol dengan semua faktor 1 (tanpa perkiraan, kebijakan sama) memberi 35 hari dan 278 unit, jadi perkiraan menurunkan stok kosong dan sisa selisih ke cara lama berasal dari stok yang sekitar sepertiga lebih tipis (Q65).
