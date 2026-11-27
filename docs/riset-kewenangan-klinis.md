# Riset: kewenangan klinis dan verifikasi izin klinik

Status: **draf riset, tahap 0–6** · mockup: `docs/mockup/kewenangan/kewenangan.html` · 27 November 2026 · branch `riset-kewenangan-klinis`

Masalah yang diangkat Fariq (27 Nov): saat ini SEDIA memperbolehkan siapa saja memilih kode ICD-10 dan obat apa pun. Padahal di dunia nyata tidak semua dokter, perawat, atau klinik berwenang menegakkan diagnosis tertentu atau memberi obat tertentu, dan ada batasan seperti FORNAS. Target ke depan adalah klinik. Admin SaaS (tim SEDIA) harus memverifikasi izin operasional klinik, izin praktik tenaganya, dan izin lainnya.

Dokumen ini satu berkas yang terus bertambah: regulasi → pengguna → JTBD → HMW → audit kode sekarang → konsep. Mockup dan PRD baru dibuat sesudah konsep di §6 disetujui.

> **Bukan nasihat hukum.** Setiap baris regulasi diberi tingkat keyakinan. Yang bertanda **[CEK]** harus dikonfirmasi ke teks resmi atau ke apoteker/dokter penasihat sebelum dijadikan aturan yang mengunci.

---

## 0. Batasan desain

| Batasan | Sumber |
|---|---|
| Stack tetap: Next.js + PostgreSQL + Drizzle, worker Python | `docs/prd-ukk/00-README.md` |
| Pilot sekarang: UKK asrama (perawat tunggal). Target berikutnya: klinik pratama | `docs/01-product.md` §2, Fariq 27 Nov |
| SaaS sales-led: operator yang membuat tenant, tidak ada daftar mandiri | `docs/10-saas-operator.md` §16.0 |
| Pekerjaan klinis tidak pernah berhenti karena status langganan | `docs/10-saas-operator.md` §16.4 |
| Operator tidak pernah melihat data pasien tanpa izin dukungan | `docs/10-saas-operator.md` §16.1, §16.8 |
| Hak diperiksa di server; menyembunyikan tombol hanya kenyamanan | `docs/prd-ukk/04-fitur-tambahan.md` §1.4 |
| Yang berbeda per fasilitas adalah data, bukan kode | `docs/prd-ukk/04-fitur-tambahan.md` §9.1 butir 4 |

---

## 1. Temuan regulasi

### 1.1 Izin klinik

| # | Temuan | Dasar | Keyakinan |
|---|---|---|---|
| R1 | Perizinan berusaha klinik kini mengikuti **PP 28/2025** (pengganti PP 5/2021) dan **Permenkes 11/2025** (pengganti Permenkes 14/2021). Izin yang sudah terbit tetap berlaku. | Permenkes 11/2025, teks dibaca langsung | Tinggi |
| R2 | Jenis klinik: **Klinik Pratama** (rawat jalan atau rawat inap, masing-masing dengan atau tanpa persalinan), **Klinik Utama**, dan **Klinik Pratama Pendukung** (= Klinik Kesehatan Kerja, tipe 1 < 1.000 pekerja, tipe 2 > 1.000 atau risiko tinggi). | Permenkes 11/2025, Lampiran standar Klinik Pratama, butir 2–3 | Tinggi |
| R3 | Dokumen yang menandai klinik berizin: **NIB** dan **sertifikat standar** dari OSS. Papan nama wajib memuat nomor dan tanggal sertifikat standar. Data klinik juga terdaftar di registrasi fasyankes Kemenkes. | Permenkes 11/2025, butir prasarana dan "Perubahan Perizinan Berusaha" | Tinggi |
| R4 | SDM minimum Klinik Pratama: 2 dokter (atau 2 dokter gigi untuk klinik gigi saja) + 1 perawat (atau terapis gigi). Rawat inap: wajib apoteker, tenaga gizi, ATLM. Persalinan: wajib bidan. Klinik Kesehatan Kerja tipe 1: 1 dokter + 1 perawat + 1 admin. | idem, "Sumber Daya Manusia" | Tinggi |
| R5 | Kepala klinik dan penanggung jawab pelayanan harus **tenaga medis** dan **WNI**. Kepala klinik hanya boleh memimpin **satu** klinik. | idem, "Organisasi" | Tinggi |
| R6 | **Setiap** tenaga medis dan tenaga kesehatan yang praktik di klinik wajib punya **SIP di klinik itu**. Layanan dengan kewenangan tambahan (mis. estetika, khitan) wajib punya **Surat Keterangan Kompetensi Tambahan**. | idem, SDM butir 8–9 | Tinggi |
| R7 | Pergantian penanggung jawab atau tenaga medis yang praktik wajib dilaporkan lewat OSS. Penambahan layanan (mis. menambah layanan gigi) butuh perizinan baru + verifikasi lapangan. | idem, "Perubahan Perizinan Berusaha" | Tinggi |
| R8 | Akreditasi paling lambat **2 tahun** sejak izin klinik terbit. | idem, persyaratan administratif butir 6 | Tinggi |
| R9 | Masa berlaku izin operasional klinik: sumber sekunder bertentangan (5 tahun vs seumur hidup sejak Nov 2025). | situs jasa perizinan | Rendah **[CEK]** |

### 1.2 Obat di klinik

| # | Temuan | Dasar | Keyakinan |
|---|---|---|---|
| R10 | Pelayanan kefarmasian di klinik dijalankan di **instalasi farmasi** dengan **apoteker penanggung jawab**. Klinik rawat inap wajib punya. Klinik rawat jalan **boleh** punya. | Permenkes 11/2025 (pelayanan kefarmasian butir a–b, SDM butir 5); Permenkes 34/2021 | Tinggi |
| R11 | **Klinik tanpa pelayanan kefarmasian hanya boleh menyimpan obat kegawatdaruratan medis dan BMHP** di tempat khusus. Resepnya dilayani di apotek atau klinik lain. | Permenkes 11/2025 butir (h); Permenkes 34/2021 | Tinggi |
| R12 | Narkotika, psikotropika, dan obat keras hanya diserahkan **dengan resep**. Obat keras diserahkan oleh apoteker berdasarkan resep. | Permenkes 11/2025 butir (f); PP 28/2024 Ps 922 (dari cuplikan) | Tinggi / Sedang |
| R13 | Pemesanan narkotika dan psikotropika lewat surat pesanan dari apoteker penanggung jawab. | Permenkes 3/2015 (sumber sekunder) | Sedang **[CEK]** |
| R14 | **FORNAS** (KMK HK.01.07/MENKES/2197/2023, berlaku 1 Mar 2024, diubah KMK 1818/2024 yang berlaku 1 Feb 2025) adalah alat kendali mutu dan biaya **JKN**. Tidak ditemukan larangan memakai obat di luar FORNAS untuk pasien umum. | farmalkes.kemkes.go.id | Sedang **[CEK]** |

### 1.3 Kewenangan orang

| # | Temuan | Dasar | Keyakinan |
|---|---|---|---|
| R15 | **STR berlaku seumur hidup** (UU 17/2023), diurus lewat SATUSEHAT SDMK. **SIP berlaku 5 tahun**, satu SIP untuk satu tempat. Dokter dan dokter gigi boleh paling banyak 3 tempat. | PP 28/2024 Ps 682; kemkes.go.id | Tinggi |
| R16 | **Kewenangan klinis** tenaga di fasilitas ditetapkan oleh **pimpinan fasilitas** sesudah kredensial. Untuk praktik mandiri, kewenangannya mengikuti STR dan SIP. | PP 28/2024 Ps 743 | Sedang (dari cuplikan) |
| R17 | Pelimpahan kewenangan ada dua bentuk. **Mandat**: tanggung jawab tetap pada pemberi. **Delegatif**: tanggung jawab berpindah ke penerima. Pimpinan fasilitas **wajib menetapkan** jenis layanan yang boleh dilimpahkan. | PP 28/2024 Ps 745 | Sedang (dari cuplikan) |
| R18 | Perawat boleh memberi obat bebas dan bebas terbatas secara mandiri. Obat keras hanya lewat pelimpahan dokter. Ini aturan lama Permenkes 26/2019, yang statusnya kini tercatat "tidak berlaku". Pasal penggantinya di PP 28/2024 belum ditemukan. | Permenkes 26/2019; `docs/04-data-rules.md` §7.8.2 | Rendah **[CEK]** |
| R19 | **Diagnosis ditegakkan dokter** (dokter gigi untuk gigi-mulut). **Pengodean ICD-10 adalah tugas perekam medis (PMIK)** atas diagnosis dokter. | Permenkes 55/2013 (lama), sumber akademik | Sedang **[CEK]** |
| R19a | **Praktik mandiri perawat** hanya boleh dibuka oleh perawat profesi (Ners) yang punya **SIPP**. Lulusan vokasi (D3) disebut perlu pengalaman ≥ 2 tahun. Tempat praktik **tidak** perlu izin fasilitas tersendiri karena izinnya melekat pada SIPP; dinkes kabupaten/kota menilai tempatnya. Rekomendasi PPNI biasanya jadi syarat SIPP. | Pedoman Praktik Keperawatan Mandiri PPNI ed. II; persyaratan SIPP dinas daerah | Sedang **[CEK]** terhadap PP 28/2024 |
| R19b | Untuk praktik mandiri, kewenangan mengikuti **STR dan SIP** orangnya, bukan penetapan pimpinan fasilitas. | PP 28/2024 Ps 743 | Sedang |
| R20 | KMK 1186/2022 (diubah KMK 1936/2022): Panduan Praktik Klinis dokter di FKTP, **144 diagnosis** yang dituntaskan dokter umum di FKTP. Daftar ini adalah **kompetensi** dan aturan rujukan JKN, **bukan larangan** dokter umum menulis kode lain. | antaranews, halodoc | Sedang |

### 1.4 Kewajiban SEDIA sebagai penyedia RME

| # | Temuan | Dasar | Keyakinan |
|---|---|---|---|
| R21 | Fasyankes wajib RME yang terintegrasi SATUSEHAT. Penyedia RME terdaftar di SATUSEHAT (daftar `system-rme-list`). Variabel data ada di KMK 1423/2022. | Permenkes 24/2022; kemkes.go.id | Tinggi |
| R22 | Penyelenggara sistem elektronik RME harus terdaftar sebagai PSE. | Permenkes 24/2022 Ps 9 (sumber sekunder) | Sedang **[CEK]** |
| R23 | Belum ditemukan layanan publik resmi untuk memeriksa SIP atau STR orang lain secara daring. | — | **[CEK]** |

### 1.5 Kesimpulan regulasi untuk SEDIA

1. **Kewenangan punya tiga lapis, dan yang berlaku adalah irisannya:**
   - **Klinik** (izin): jenis klinik, layanan yang terdaftar (gigi, persalinan, rawat inap), ada tidaknya instalasi farmasi dan apoteker, kewenangan tambahan.
   - **Orang**: profesi, SIP aktif *di klinik ini*, kompetensi tambahan, kewenangan klinis yang ditetapkan kepala klinik, dan pelimpahan yang sedang berlaku.
   - **Penjamin**: FORNAS untuk pasien JKN, formularium penjamin lain. Lapis ini **tidak melarang**. Ia menentukan siapa yang membayar dan memberi tanda.
2. **SEDIA tidak boleh menjadi penentu kewenangan.** Hukum menyerahkan kewenangan klinis kepada **pimpinan fasilitas** (R16, R17). SEDIA menyediakan bawaan yang aman, menegakkannya, dan mencatat siapa yang menetapkan apa.
3. **Temuan terbesar (R11):** klinik pratama rawat jalan **tanpa instalasi farmasi** secara hukum hanya menyimpan obat darurat. Bagi klinik seperti itu, modul stok dan beri obat SEDIA harus dibatasi ke obat darurat. Klinik yang memakai SEDIA penuh berarti klinik **dengan apoteker penanggung jawab**.
4. **UKK di kampus atau pesantren belum tentu "klinik"** menurut Permenkes 11/2025. Status hukumnya (pos kesehatan, UKS, atau Klinik Kesehatan Kerja?) perlu dipastikan per lembaga. Sampai pasti, UKK tetap memakai profil "Pos kesehatan perawat" yang ada sekarang.
5. **Praktik mandiri perawat dan UKK perawat tunggal punya bentuk yang sama:** satu perawat, tanpa dokter tetap, dan tanpa izin klinik. Bedanya hanya siapa pemiliknya. Praktik mandiri dimiliki perawat sendiri; UKK dimiliki lembaga yang menugaskan perawat. Untuk keduanya, lapis "izin klinik" diganti **SIPP perawat** (praktik mandiri) atau **SIPP + surat tugas lembaga** (UKK). Lapis "orang" mengikuti STR dan SIPP (R19b). Tidak ada kepala klinik yang menetapkan kewenangan.

---

## 2. Memahami pengguna

### 2.1 Pengguna

| Orang | Peran dalam topik ini | Rutinitas terkait | Literasi |
|---|---|---|---|
| **dr. Andi Pratama** (kepala klinik, penanggung jawab pelayanan) | **Primer.** Menetapkan kewenangan klinis setiap tenaga, memberi pelimpahan ke perawat, bertanggung jawab saat akreditasi dan inspeksi dinkes | Jarang membuka Pengaturan. Menetapkan kewenangan sekali waktu orang baru masuk, lalu meninjau ulang saat SIP diperpanjang | Sedang–tinggi, waktu sangat sempit |
| **Rina Wulandari** (apoteker PJ) | Meninjau katalog obat, menandai FORNAS, golongan, dan obat yang boleh dari perawat | Bulanan: tinjau katalog. Harian: telaah resep | Sedang |
| **Dewi Lestari** (perawat) | Merasakan batasan saat memeriksa: obat terkunci, kode yang bukan wewenangnya | Banyak pasien, ingin cepat | Sedang |
| **Yoga Saputra** (admin klinik) | Mengunggah dokumen izin klinik dan SIP/STR tenaga, mengingat tanggal habis berlaku | Saat onboarding, lalu saat ada tenaga baru atau SIP habis | Sedang–tinggi |
| **Tim SEDIA, peran baru "Verifikator"** | **Primer di sisi operator.** Memeriksa dokumen klinik sebelum klinik boleh memakai data asli | Beberapa klinik per minggu, dari konsol operator | Tinggi |

### 2.2 Bagaimana mereka bekerja sekarang (asumsi, perlu divalidasi ke klinik nyata)

- Kewenangan klinis biasanya tertulis di **SK kepala klinik** dan **Rincian Kewenangan Klinis (RKK)** dalam map akreditasi, bukan di sistem.
- Pelimpahan dokter ke perawat berupa **SK/SPO pelimpahan** di kertas. Perawat jarang tahu batasnya persis.
- Tanggal habis berlaku SIP dicatat di Excel atau diingat-ingat. Ketahuan habis saat akreditasi atau saat BPJS menolak.
- Di klinik BPJS, dokter hafal "obat Fornas" kira-kira. Obat di luar Fornas untuk pasien BPJS ditebus sendiri oleh pasien atau tidak diberikan.

### 2.3 Kosakata

**Keputusan Fariq (27 Nov):** pengguna fitur ini tenaga kesehatan, jadi istilah kedokteran, keperawatan, dan farmasi **boleh** dipakai apa adanya: Diagnosis, ICD-10, ICD-9-CM, SIP, SIPP, SIPA, STR, kredensial, kewenangan klinis, RKK, pelimpahan mandat/delegatif, formularium, Fornas, obat keras, golongan. Yang tetap dilarang adalah istilah teknis aplikasi dan bahasa Inggris yang punya padanan di dunia kesehatan.

| Pakai (UI) | Jangan pakai | Catatan |
|---|---|---|
| Kewenangan klinis | Privilege, permission | "Hak" tetap untuk akses menu aplikasi (`04-fitur-tambahan.md` §1.3). Jangan dicampur |
| Pelimpahan (mandat / delegatif) | Standing order, delegation | |
| Di luar Fornas | Off-formulary | |
| Menunggu verifikasi · Terverifikasi · Perlu dilengkapi | Pending, approved, rejected | |
| Izin klinik, Sertifikat standar, NIB | Compliance, legalitas usaha | |

Catatan: PRD UKK sekarang memakai "Kode penyakit", bukan "Diagnosa", di layar perawat (`prd-ukk/halaman/pemeriksaan.md`). Keputusan di atas berlaku untuk fitur kewenangan. Mengganti label di layar Pemeriksaan yang sudah ada adalah keputusan terpisah (Q-K7).

---

## 3. JTBD

| # | Saat… | Saya ingin… | Supaya… | Ukuran berhasil |
|---|---|---|---|---|
| J-K1 | Kepala klinik: ada tenaga baru atau SIP diperpanjang | menetapkan apa yang boleh ia kerjakan, sekali, lalu sistem menegakkannya | saya tidak ikut disalahkan bila ia melampaui wewenang | Menetapkan kewenangan satu orang ≤ 3 menit, mulai dari templat profesi |
| J-K2 | Kepala klinik: perawat jaga tanpa dokter | memberi pelimpahan tertulis dengan daftar obat dan masa berlaku | pasien tetap terlayani dan tanggung jawabnya jelas | Setiap obat keras dari perawat punya pelimpahan yang berlaku atau alasan darurat |
| J-K3 | Perawat: memeriksa pasien | langsung melihat obat dan kode yang boleh saya pakai, dan tahu alasannya bila terkunci | saya tidak salah langkah dan tidak lambat | Kunjungan biasa tidak bertambah langkah |
| J-K4 | Dokter: pasien BPJS | tahu obat mana yang di luar Fornas sebelum menulis | pasien tidak kaget harus bayar dan klaim tidak ditolak | 0 obat di luar Fornas tanpa tanda untuk pasien BPJS |
| J-K5 | Admin klinik: menjelang akreditasi atau inspeksi | menunjukkan daftar tenaga beserta SIP, STR, dan kewenangannya | lolos tanpa lembur menyusun map | Ekspor satu klik |
| J-K6 | Admin klinik: SIP seseorang hampir habis | diingatkan jauh hari | layanan tidak terhenti | Pengingat 60 dan 30 hari sebelumnya |
| J-K7 | Verifikator SEDIA: klinik baru mendaftar | memastikan klinik dan tenaganya berizin sebelum memakai data pasien asli | SEDIA tidak menjadi alat praktik tanpa izin | Verifikasi satu klinik ≤ 1 hari kerja |
| J-K8 | Pemilik klinik: menunggu verifikasi | tetap bisa mencoba dan menyiapkan data | waktu tidak terbuang | Bisa memakai mode data contoh sejak hari pertama |

Fitur tanpa JTBD: tidak ada. **Jangan dibuat**: pemeriksaan otomatis ke OSS atau SATUSEHAT SDMK sebelum ada layanan resmi untuk itu (R23).

---

## 4. HMW dan pilihan ide

Skor: **Paham** (mudah dimengerti pengguna ini) · **Dampak** (menyelesaikan job) · **Usaha** (realistis). Skala 1–3.

### HMW-1: Bagaimana kewenangan bisa ditegakkan tanpa membuat dokter mengisi matriks raksasa?

| Ide | Paham | Dampak | Usaha | Catatan |
|---|---|---|---|---|
| a. Matriks centang per orang × 447 kode × 284 obat | 1 | 3 | 1 | Tidak akan diisi |
| **b. Templat per profesi + pengecualian per orang** | 3 | 3 | 2 | **Dipilih.** Dokter umum, dokter gigi, perawat, bidan, apoteker. Kepala klinik hanya mengubah yang berbeda |
| c. Tanpa penegakan, hanya peringatan | 3 | 1 | 3 | Tidak menjawab keluhan Fariq |
| d. Unggah SK kepala klinik, tanpa aturan di sistem | 3 | 1 | 3 | Tetap disimpan sebagai bukti, tetapi tidak cukup sendirian |

### HMW-2: Bagaimana layar periksa memberi tahu batas tanpa memperlambat?

| Ide | Paham | Dampak | Usaha | Catatan |
|---|---|---|---|---|
| a. Sembunyikan semua yang tidak boleh | 2 | 2 | 3 | Perawat bingung "obatnya ke mana?" |
| **b. Yang boleh tampil normal. Yang tidak boleh tampil abu-abu dengan gembok dan satu alasan pendek ("perlu pelimpahan dokter", "bukan layanan klinik ini")** | 3 | 3 | 3 | **Dipilih.** Sudah menjadi pola prototipe untuk obat keras |
| c. Boleh dipilih, lalu ditolak saat Selesai | 1 | 2 | 3 | Mengejutkan di akhir |
| Tambahan: **"Perlu diperiksa dokter"** | 3 | 3 | 2 | Kunjungan perawat diteruskan ke antrean dokter lengkap dengan catatannya |

### HMW-3: Bagaimana FORNAS dipakai tanpa melarang yang sah?

| Ide | Paham | Dampak | Usaha | Catatan |
|---|---|---|---|---|
| a. Kunci semua obat di luar Fornas | 2 | 1 | 3 | Salah untuk pasien umum (R14) |
| **b. Tag "Di luar Fornas" hanya bila penjamin pasien memakai Fornas; saran paket mengutamakan yang Fornas; porsi bayar ikut aturan `non_formularium` yang sudah ada** | 3 | 3 | 2 | **Dipilih** |
| c. Pengaturan per klinik: wajib Fornas untuk semua pasien | 2 | 2 | 3 | Disediakan sebagai pilihan, bawaan mati |

### HMW-4: Bagaimana SEDIA memverifikasi klinik tanpa memperlambat penjualan?

| Ide | Paham | Dampak | Usaha | Catatan |
|---|---|---|---|---|
| a. Klinik tidak bisa masuk sebelum terverifikasi | 3 | 2 | 3 | Penjualan macet |
| **b. Masa coba berjalan dengan mode data contoh. "Data asli" baru bisa dinyalakan sesudah terverifikasi** | 3 | 3 | 2 | **Dipilih.** Memakai `mode_data` dan status langganan yang sudah ada |
| c. Percaya pernyataan klinik, periksa belakangan | 3 | 1 | 3 | Risiko hukum untuk SEDIA |
| Cara periksa: **unggah dokumen + diperiksa manual oleh verifikator + cocokkan nomor di papan nama atau foto** | 3 | 3 | 3 | Sampai ada layanan resmi (R23) |

### Prinsip desain hasil HMW

1. **Kewenangan = irisan klinik ∩ orang ∩ pelimpahan.** Penjamin hanya memberi tanda dan menentukan siapa yang membayar.
2. **Bawaan aman, bisa diubah oleh kepala klinik, dan setiap perubahan tercatat** dengan nama dan alasan.
3. **Terkunci selalu punya alasan dan jalan keluar** ("Minta pelimpahan", "Perlu diperiksa dokter", "Tindakan darurat").
4. **Kunjungan biasa tidak bertambah satu langkah pun.** Batasan hanya terasa saat melampaui wewenang.
5. **SEDIA memeriksa dokumen, bukan menetapkan kewenangan.** Yang menetapkan tetap kepala klinik.

---

## 5. Audit kode dan spek sekarang

Dilihat dari mata dr. Andi (kepala klinik) dan verifikator. Hanya masalah. Solusinya di §6.

| Kode | Tingkat | Temuan | Bukti |
|---|---|---|---|
| K1 | Tinggi | Pemilihan kode penyakit **tidak disaring** menurut profesi atau layanan klinik. Perawat bisa memilih "Tifus" (A01.0), dokter umum bisa memilih kode gigi. Kolom `spesialisasi` di katalog (353 umum, 94 gigi) tidak dibaca | `web/src/lib/rumus/pemeriksaan.ts:46` `urutkanKode` |
| K2 | Tinggi | Penyaring obat hanya melihat `golongan` (keras atau bukan). Kolom per obat `boleh_diberi_perawat` (150 "tidak") dan `di_fornas_fktp` ada di data seed tetapi tidak dipakai di kode | `pemeriksaan.ts:73-75`; `docs/data/katalog-obat.csv` |
| K3 | Tinggi | Tidak ada data **SIP/STR per orang** dan tidak ada **kewenangan per orang**. Hak (`periksa.obat_keras`) melekat ke peran aplikasi, bukan ke izin praktik orangnya | `04-fitur-tambahan.md` §1.3 |
| K4 | Tinggi | Tidak ada **data izin klinik** (jenis klinik, sertifikat standar, layanan terdaftar, instalasi farmasi) dan tidak ada langkah **verifikasi** di konsol operator | `10-saas-operator.md` §16.4, §16.10 |
| K5 | Sedang | Pelimpahan dokter hanya disebut dalam teks (`dokter_pendelegasi` di spek lama §7.8.2). Tidak ada entitas, masa berlaku, maupun daftar obat atau diagnosis yang dilimpahkan | `docs/04-data-rules.md` §7.8.2 |
| K6 | Sedang | `bolehOleh` pada tindakan hanya dipakai untuk menyaring tombol cepat. Tidak ditegakkan di server saat Selesai | `web/src/lib/tindakan.ts:21` |
| K7 | Sedang | Modul stok dan beri obat menganggap setiap fasilitas boleh menyimpan dan memberi obat apa pun. Ini bertentangan dengan R11 untuk klinik tanpa instalasi farmasi | `profil_fasilitas` hanya mengatur menu |
| K8 | Sedang | Paket saran obat diam-diam membuang obat keras (mis. permetrin untuk Gudik) tanpa memberi tahu perawat bahwa ada obat yang perlu dokter | `halaman/pemeriksaan.md` kekurangan #12 |
| K9 | Rendah | FORNAS di data punya nilai campuran (`ya`, `bukan_fktp`, `tidak_ada`, `beda_sediaan: …`, 147 kosong) dan versi Fornas tidak dicatat (2023 vs perubahan 2024) | `katalog-obat.csv` |
| K10 | Rendah | Kosakata "Kode penyakit" untuk perawat sudah benar, tetapi tidak ada pembeda saat dokter yang mengisi (diagnosis) dan tidak ada jejak siapa yang menetapkan kode | `halaman/pemeriksaan.md` |

**Penelusuran tugas, "perawat memberi obat untuk gatal skabies":** perawat memilih kode B86 → paket menyarankan permetrin (keras) → obat **hilang tanpa penjelasan** (K8) → perawat mencari manual → menemukan permetrin dengan gembok "perlu pelimpahan dokter" → **tidak ada tombol apa pun** untuk minta pelimpahan atau meneruskan ke dokter (K5) → buntu.

---

## 6. Konsep (usulan, belum disetujui)

### 6.1 Tiga lapis kewenangan sebagai data

```
Izin klinik (diverifikasi SEDIA)          ┐
  jenis, layanan terdaftar, farmasi       │
Kewenangan orang (ditetapkan kepala klinik)├─► boleh / perlu pelimpahan / tidak boleh
  profesi, SIP di klinik ini, pengecualian│      + alasan satu kalimat
Pelimpahan berlaku (dari dokter)          ┘
Penjamin pasien ─────────────────────────────► tag "Di luar Fornas" + porsi bayar
```

Satu fungsi di server, mis. `nilaiKewenangan(orang, klinik, butir)`, mengembalikan `boleh | perlu_pelimpahan | perlu_dokter | bukan_layanan_klinik` beserta alasannya. Layar periksa, saran paket, dan pemeriksaan saat Selesai memakai fungsi yang sama.

### 6.2 Data baru (garis besar)

| Entitas | Isi pokok |
|---|---|
| `izin_klinik` | jenis (`pratama_rawat_jalan`/`pratama_rawat_inap`/`utama`/`kesehatan_kerja`/`pos_perawat`), NIB, nomor dan tanggal sertifikat standar, layanan terdaftar (umum, gigi, persalinan, estetika…), punya instalasi farmasi, apoteker PJ, kode registrasi fasyankes, berkas, status verifikasi, catatan verifikator |
| `tenaga_klinik` | pengguna, profesi, nomor STR, nomor SIP, SIP berlaku sampai, tempat SIP = klinik ini (ya/tidak), kompetensi tambahan, berkas, status verifikasi |
| `kewenangan_tenaga` | templat profesi + pengecualian (tambah/cabut) untuk kelompok kode, kode, golongan obat, obat, tindakan; ditetapkan oleh (kepala klinik), alasan, tanggal |
| `pelimpahan` | dari dokter → ke perawat, bentuk (mandat/delegatif), daftar obat dan/atau kode, berlaku dari–sampai, berkas SK, dicabut pada |
| Katalog | `spesialisasi` kode (umum/gigi/kebidanan), `fornas` per obat + versi Fornas, `boleh_diberi_perawat` (sudah ada di CSV) |

### 6.3 Perilaku di layar

- **Pemeriksaan (perawat):** ubin kode di luar kewenangan tampil abu-abu dengan alasan. Obat dari paket yang perlu dokter tidak dibuang. Obat itu tampil di baris "Perlu pelimpahan dokter: Permetrin krim" dengan dua tombol: **Perlu diperiksa dokter** dan **Tindakan darurat** (alasan wajib, Temuan T-KERAS-TANPA-DOKTER yang sudah ada).
- **Pemeriksaan (dokter):** judul "Diagnosis". Obat di luar Fornas diberi tag hanya bila penjamin pasien memakai Fornas.
- **Pengaturan › Tenaga & kewenangan** (kepala klinik): daftar tenaga dengan SIP/STR dan sisa masa berlaku, templat profesi, pengecualian, dan pelimpahan. Bisa diekspor untuk akreditasi.
- **Pengaturan › Izin klinik** (admin): unggah dokumen, status "Menunggu verifikasi / Terverifikasi / Perlu dilengkapi" dengan catatan verifikator.
- **Konsol operator › Verifikasi** (peran baru Verifikator): antrean klinik, daftar periksa per dokumen, Setujui / Minta dilengkapi. Sesudah disetujui, pemilik klinik bisa menyalakan "Data asli". Operator hanya melihat dokumen izin, tidak pernah data pasien.

### 6.4 Bawaan per jenis fasilitas (usulan)

| Jenis | Diagnosis | Obat | Stok obat |
|---|---|---|---|
| **Praktik mandiri perawat** | Golongan A–C di §6.4b. Selebihnya kode gejala + rujuk | Bebas + bebas terbatas. Keras lewat pelimpahan atau Tindakan darurat | Bebas + bebas terbatas + BMHP. Keras hanya bila ada pelimpahan |
| **UKK / pos kesehatan perawat** (pilot sekarang) | Sama dengan praktik mandiri perawat | Sama. Dokter visit atau dokter mitra lembaga bisa memberi pelimpahan | Sama, dengan masa peralihan untuk stok keras yang sudah ada (§6.4b) |
| Klinik pratama tanpa instalasi farmasi | Dokter: umum. Dokter gigi: gigi | Hanya obat darurat dan BMHP. Selebihnya resep keluar | Dibatasi ke obat darurat |
| Klinik pratama dengan instalasi farmasi | Dokter: umum. Dokter gigi: gigi. Perawat: tidak menetapkan diagnosis, hanya keluhan | Sesuai kewenangan. Keras dan psikotropika lewat resep dan telaah apoteker | Penuh |
| Klinik kesehatan kerja | Dokter: umum | Sesuai kewenangan | Sesuai ada tidaknya farmasi |

### 6.4b Batas perawat tanpa dokter (keputusan Fariq 27 Nov: "batasi")

Berlaku untuk praktik mandiri perawat, UKK/pos kesehatan perawat, dan perawat di klinik saat tidak ada dokter jaga. Prinsipnya: **perawat menetapkan masalah yang bisa ia tangani sendiri. Yang butuh penegakan diagnosis medis atau obat keras diberi kode gejala lalu diteruskan ke dokter.** Batas ini bawaan yang aman. Pelimpahan dokter yang tercatat bisa membuka kode atau obat tertentu.

**Diagnosis ICD-10 yang boleh dicatat perawat**

| Golongan | Isi | Contoh |
|---|---|---|
| A. Gejala dan tanda | Seluruh bab R (R00–R99) | R50.9 Demam, R51 Sakit kepala, R05 Batuk, R10.1 Nyeri ulu hati, R11 Mual muntah, R19.7 Diare, R21 Ruam, R69 Belum pasti |
| B. Alasan kunjungan | Bab Z untuk layanan (Z00–Z13, Z71) | Z00.0 Cek kesehatan, Z71.9 Konseling |
| C. Penyakit ringan yang lazim ditangani perawat dengan obat bebas/bebas terbatas atau rawat luka | Daftar tetap, kolom baru `boleh_perawat = ya` di `katalog-penyakit.csv` | J00 Pilek, J06.9 Batuk pilek, J11.1 Flu, K30 Maag, K59.0 Sembelit, A09 Diare, N94.6 Nyeri haid, M79.1 Pegal otot, G44.2 Sakit kepala tegang, T75.3 Mabuk perjalanan, T63.4 Sengatan serangga, T14.0 Lecet dan memar, T14.1 Luka, S61.9 Luka tangan, S81.8 Luka kaki, S91.3 Luka telapak kaki, L74.3 Biang keringat, L85.3 Kulit kering, L55.9 Kulit terbakar matahari, B35.3 Kutu air, B35.6 Kurap selangkangan, B36.0 Panu, B85.0 Kutu rambut, H53.1 Mata lelah, H04.1 Mata kering, H61.2 Kotoran telinga |

**Di luar A–C** (mis. A01.0 Tifus, A91 DBD, A16.9 TBC, I10 Hipertensi, J45.9 Asma, B86 Skabies, J02.9 Faringitis, K29.7 Gastritis): ubin tampil terkunci dengan alasan "perlu diperiksa dokter". Perawat memilih kode gejala (golongan A), menulis dugaan di catatan ("curiga tifus"), lalu memilih hasil **Rujuk** atau **Perlu diperiksa dokter**. Kode di luar A–C hanya terbuka bila tercantum di pelimpahan dokter yang berlaku.

Laporan dan Perkiraan tetap berjalan karena kode gejala sudah masuk kelompok penyakit (`kelompok-penyakit.csv`: R05 → ISPA, R10/R11 → Lambung, R19.7 → Diare, R50–R53 → Nyeri & demam). Yang berubah: porsi kode R di "10 besar penyakit" akan naik.

**Obat yang boleh disimpan dan diberikan**

| Golongan | Simpan di stok | Berikan |
|---|---|---|
| Obat bebas, obat bebas terbatas | Boleh | Boleh, dengan cek dosis maksimal dan alergi yang sudah ada |
| BMHP dan alat rawat luka (kassa, plester, antiseptik, oralit) | Boleh | Boleh |
| Obat keras | Hanya bila tercantum di **pelimpahan dokter yang berlaku**. Tanpa pelimpahan: tidak bisa diusulkan di Belanja maupun diterima di Terima | Hanya lewat pelimpahan, atau **Tindakan darurat** dengan alasan (Temuan T-KERAS-TANPA-DOKTER) |
| Narkotika, psikotropika, prekursor | Tidak boleh | Tidak boleh |

**Peralihan untuk UKK pilot:** stok obat keras yang sudah ada tidak dihapus. Stok itu muncul di Stok dengan tanda "perlu pelimpahan dokter". Pilihannya: catat pelimpahan dari dokter mitra, atau habiskan lewat Tindakan darurat, karantina, atau retur. Selama belum ada pelimpahan, obat itu tidak bisa dibeli lagi.

Yang diubah di data: `katalog-penyakit.csv` + kolom `boleh_perawat`. Golongan A dan B dihitung dari awalan kode, jadi tidak perlu ditulis per baris. Kolom `boleh_diberi_perawat` di `katalog-obat.csv` sudah ada. Daftar golongan C adalah usulan dan perlu ditinjau perawat/dokter penasihat sebelum dikunci.

### 6.4a Yang diverifikasi SEDIA per jenis fasilitas

| Jenis | Dokumen wajib | Lapis kewenangan "orang" ditetapkan oleh |
|---|---|---|
| Praktik mandiri perawat | STR, **SIPP dengan alamat praktik = alamat yang didaftarkan**, KTP pemilik | STR + SIPP (R19b). Tidak ada kepala klinik |
| UKK / pos kesehatan perawat | STR + SIPP perawat, **surat tugas atau SK dari lembaga** (kampus/pesantren), pernyataan penanggung jawab lembaga | STR + SIPP. Lembaga hanya menyetujui uang dan stok, bukan kewenangan klinis |
| Klinik pratama, utama, kesehatan kerja | NIB, sertifikat standar, profil klinik, SK kepala klinik, STR + SIP setiap tenaga di klinik itu, SIPA apoteker PJ bila punya instalasi farmasi | Kepala klinik (R16) |

Pelimpahan di praktik mandiri dan UKK datang dari **dokter di luar fasilitas**. Karena itu dokter pemberi pelimpahan dicatat sebagai pihak luar (nama, nomor SIP, berkas SK pelimpahan, daftar obat atau diagnosis, masa berlaku), bukan sebagai pengguna aplikasi.

### 6.5 Perkiraan ukuran

Ini **proyek**, bukan perubahan kecil: 4 entitas baru, satu fungsi penilai kewenangan, perubahan di Pemeriksaan, dua halaman Pengaturan, dan satu halaman konsol operator. Usul urutan: (1) penilai kewenangan + katalog (`spesialisasi`, `boleh_diberi_perawat`, Fornas) + baris "Perlu pelimpahan dokter" di Pemeriksaan → (2) tenaga dan kewenangan + pelimpahan → (3) izin klinik + verifikasi operator.

---

## 7. Pertanyaan terbuka

| # | Pertanyaan | Bawaan aman sementara |
|---|---|---|
| Q-K1 | Klinik yang dibidik dulu: hanya **klinik pratama dengan apoteker**, atau juga klinik tanpa farmasi (stok terbatas obat darurat)? | Dengan apoteker saja |
| Q-K2 | Klinik yang belum terverifikasi: boleh masa coba dengan data contoh saja, atau sama sekali tidak bisa masuk? | Data contoh saja |
| Q-K3 | UKK kampus atau pesantren: diperlakukan sebagai pos kesehatan perawat (tanpa izin klinik), atau wajib berizin klinik bila ingin pakai SEDIA? | Pos kesehatan perawat, verifikasi berupa surat tugas lembaga + STR/SIP perawat |
| Q-K4 | Perawat di klinik saat ada dokter jaga: tetap boleh golongan A–C (§6.4b), atau hanya keluhan dan dokter yang menetapkan? | Hanya keluhan bila ada dokter jaga |
| Q-K5 **[CEK]** | Pasal pengganti Permenkes 26/2019 tentang obat yang boleh diberikan perawat | Tetap bebas + bebas terbatas |
| ~~Q-K7~~ | Label "Kode penyakit" diganti? | **Diputuskan 27 Nov:** diganti "Diagnosis (ICD-10)" di Pemeriksaan, Koreksi, Ekspor, Laporan |
| ~~Q-K8~~ | Batas stok dan diagnosis perawat | **Diputuskan 27 Nov:** batas di §6.4b. Daftar golongan C tetap perlu ditinjau tenaga kesehatan penasihat |
| Q-K6 **[CEK]** | Masa berlaku izin operasional klinik (R9) dan cara cek SIP/STR daring (R23) | Simpan tanggal berlaku bila ada, pengingat 60/30 hari |

---

## Sumber

- Permenkes 11/2025, standar kegiatan usaha subsektor kesehatan (teks dibaca langsung): <https://jdih.kemkes.go.id/storage/documents/pdfs/2025permenkes011.pdf>
- PP 28/2025 perizinan berusaha berbasis risiko: <https://peraturan.bpk.go.id/Download/381375/PP%20Nomor%2028%20Tahun%202025.pdf>
- PP 28/2024 pelaksanaan UU Kesehatan: <https://peraturan.bpk.go.id/details/294077/pp-no-28-tahun-2024>; Ps 743/745: <https://pasal.id/peraturan/pp/pp-no-28-tahun-2024/pasal-745>; SIP tiga tempat: <https://nasional.kontan.co.id/news/pp-nomor-28-tahun-2024-dokter-tetap-bisa-praktik-di-tiga-tempat-ini-syaratnya>
- Permenkes 34/2021 standar pelayanan kefarmasian di klinik: <https://farmalkes.kemkes.go.id/2022/01/sosialisasi-pmk-nomor-34-tahun-2021-tentang-standar-pelayanan-kefarmasian-di-klinik/>
- Permenkes 26/2019 (status perlu dicek): <https://peraturan.bpk.go.id/Details/138617/permenkes-no-26-tahun-2019>
- Permenkes 3/2015 narkotika dan psikotropika: <https://peraturan.bpk.go.id/Download/105809/Permenkes%20Nomor%203%20Tahun%202015.pdf>
- Fornas: <https://farmalkes.kemkes.go.id/2024/12/kemenkes-tingkatkan-mutu-pelayanan-kesehatan-melalui-penerapan-formularium-nasional/>
- 144 diagnosis FKTP: <https://jatim.antaranews.com/berita/880905/bpjs-kesehatan-ungkap-144-diagnosis-penyakit-yang-ditangani-fktp>
- RME dan SATUSEHAT: <https://www.kemkes.go.id/id/begini-cara-terintegrasi-ke-satusehat-bagi-fasyankes-dan-penyedia-rekam-medis-elektronik>; Permenkes 24/2022: <https://jdih.kemkes.go.id/common/dokumen/2022permenkes024.pdf>
- Pedoman Praktik Keperawatan Mandiri PPNI ed. II: <https://perawat.org/wp-content/uploads/2022/07/Pedoman-Praktik-Keperawatan-Mandiri-Edisi-II.pdf>; syarat SIPP contoh daerah: <https://nakes.malangkab.go.id/frontend/sipp>; <https://mediaperawat.id/mau-buka-praktik-keperawatan-mandiri-pahami-syarat-dan-ketentuannya/>
- STR seumur hidup lewat SATUSEHAT SDMK: <https://kemkes.go.id/id/penerbitan-str-seumur-hidup-lebih-mudah-lewat-portal-satusehat-sdmk>
