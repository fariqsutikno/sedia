# SEDIA Landing Page — Dokumen Riset UX (JTBD, HMW, audit, konsep)

Satu dokumen yang tumbuh: Tahap 0–5 sebelum membangun, lalu audit ulang setelah mockup jadi (Tahap 6). Sumber: `docs/01-product.md` (§1–4), `docs/02-flows.md` (§5), `docs/10-saas-operator.md` (§16), `docs/referensi/analisis-ux.md`, `docs/design-system/`, dan keputusan percakapan 18 Nov 2026 (posisi SIM klinik, dua jalur demo, harga lewat konsultasi).

Belum ada wawancara dengan pengunjung landing page atau calon pembeli. **Semua profil dan keluhan di bawah adalah [ASUMSI]** yang diturunkan dari profil pengguna aplikasi (§2) dan konteks pameran. Cara memvalidasinya ada di halaman "Cara mencoba" pada mockup.

---

## Tahap 0 — Batasan

| Batasan | Isi |
|---|---|
| Bentuk | Satu file HTML statis, tanpa backend. Pelacak memakai data contoh + `localStorage` peramban ini, ditandai "Simulasi" |
| Tempat dipakai | (1) Stan pameran/lomba: tablet di stan + QR ke HP pengunjung. (2) Web profil SaaS setelah pameran |
| Perangkat | HP dulu (pengunjung memindai QR), lalu laptop (pemilik/yayasan membuka ulang di kantor) |
| Merek | Design system v2 + gaya lama berwarna: header gradasi biru dengan lingkaran, kartu bertint biru, teal `#0E7369` khusus hal yang dihitung SEDIA, Manrope + IBM Plex Mono, tanpa emoji, tanpa aset Kemenkes/SATUSEHAT |
| Harga | Tanpa angka rupiah (Q69 belum diputuskan). Tampilkan model + "Konsultasikan harga" |
| Data rahasia | Nomor WhatsApp prospek hanya untuk tim SEDIA. Nama klinik pilot UKK STDI belum boleh dipakai sebagai testimoni (izin Q62 hanya untuk data agregat) |
| Hukum | Formulir wajib centang izin dihubungi (UU PDP). Demo memakai `mode_data = contoh`, tidak mengirim apa pun keluar (§7.8.3) |
| Pengujian | Jangan klik tombol unduhan saat uji otomatis |

## Tahap 1 — Pengguna landing page

### Pengguna utama: pengambil keputusan pembelian
**Bu Sari Hartono** (pemilik klinik pratama) dan **Ustadz/Bapak pengurus yayasan** (admin lembaga UKK pesantren/sekolah/kampus). Mereka yang membayar dan menandatangani.

| | Isi |
|---|---|
| Kapan bertemu SEDIA | Berjalan di pameran, melihat stan, memindai QR di HP. Atau menerima tautan dari perawat/apoteker lewat WhatsApp |
| Waktu yang diberikan | 10 detik untuk memutuskan "ini untuk saya atau bukan", 1–3 menit kalau tertarik |
| Alat sekarang | Laporan staf lewat WhatsApp, Excel, buku stok. Sebagian klinik sudah pakai SIM klinik lain atau aplikasi kasir |
| Literasi | Rendah–sedang. Berpikir dalam rupiah dan risiko, bukan fitur. Tidak suka formulir panjang |
| Keluhan (dugaan) | "Saya tidak tahu obatnya ke mana saja." · "Laporan ke yayasan bikinnya lama." · "SIM klinik itu mahal dan ribet, staf saya cuma dua." · "Takut data pasien bocor." · "Harganya berapa sih? Pasti mahal." |

### Pengguna kedua
| Orang | Peran di landing | Kebutuhan |
|---|---|---|
| **Ns. Laila Rahmawati** (perawat tunggal UKK) / **Rina** (apoteker) | Pemberi pengaruh: menemukan SEDIA lalu mengusulkan ke pemilik/yayasan | Yakin aplikasinya tidak menambah kerja; bisa meneruskan tautan ke atasan |
| **Juri lomba** | Menilai inovasi dalam waktu singkat di stan | Langsung mencoba tanpa formulir; melihat apa yang baru (jejak obat & uang, profil fasilitas, AI yang jujur) |
| **Pengunjung umum** (mahasiswa, peserta lain) | Penasaran | Mencoba tanpa hambatan; tidak perlu masuk data penjualan |
| **Tim SEDIA (sales & onboarding)** | Pengguna **Pelacak** | Tahu berapa orang mampir, dari sumber mana, siapa yang perlu dihubungi hari ini |

### Rutinitas di pameran (dugaan)
Pengunjung lewat → melihat layar stan/QR → memindai → membaca judul (10 detik) → kalau cocok: mencoba demo di HP/tablet stan (1–3 menit) → bertanya ke penjaga stan soal harga → pulang. Keputusan beli **tidak terjadi di pameran**; yang terjadi adalah tertarik + meninggalkan kontak. Pembelian terjadi 1–8 minggu kemudian setelah sales menghubungi (onboarding sales-led, §16.0).

### Kosakata pengunjung
**Semua teks di landing memakai kolom kiri.**

| Pakai | Jangan pakai | Catatan |
|---|---|---|
| SIM klinik | SIMRS, ERP klinik, platform kesehatan | Pemilik klinik pratama menyebutnya "SIM klinik" |
| Klinik pratama, UKK sekolah / pesantren / kampus, Pos kesehatan | Faskes tingkat pertama, unit | Ikuti label profil fasilitas §7.8.1 |
| Coba sekarang | Live demo, sandbox, free trial | Jalur tanpa formulir |
| Ajukan demo untuk klinik Anda | Request demo, sign up, daftar | Jalur dengan formulir |
| Konsultasikan harga | Contact sales, minta penawaran | |
| Bayar sesuai jumlah kunjungan | Pay per use, usage-based, per transaksi | "transaksi" ambigu bagi klinik |
| Kunjungan pasien | Transaksi, encounter | |
| Klinik contoh, Mode data contoh | Dummy, demo tenant | Sesuai pita kuning §7.8.3 |
| Stok, ED / kedaluwarsa, Pesanan obat, Persetujuan, Catatan aktivitas, Temuan | Inventory, procurement, approval, audit log, fraud alert | Dari §3 |
| SEDIA ikut menghitung | AI-powered, machine learning, prediksi | AI hanya pembantu |
| Rekam medis | Data medis, EMR | |
| Tim SEDIA | Vendor, admin sistem | |
| Pelacak (halaman tim) · Kunjungan landing · Mencoba demo · Pengajuan | Analytics, traffic, leads, funnel, conversion rate | Di Pelacak: "dari 100 kunjungan, 12 mencoba" lebih jelas daripada "CTR 12%" |

## Tahap 2 — JTBD

| # | Job | Hambatan sekarang | Hasil yang diinginkan | Ukuran berhasil |
|---|---|---|---|---|
| L1 | **Saat** melihat stan/QR di pameran, **saya ingin** tahu dalam sekejap ini aplikasi apa dan untuk siapa, **supaya** saya bisa memutuskan berhenti atau lanjut jalan | Banyak aplikasi kesehatan terdengar sama ("platform AI kesehatan") | Langsung paham: SIM klinik untuk fasilitas seperti milik saya | 4 dari 5 penguji menjelaskan SEDIA dengan kata sendiri setelah 10 detik melihat hero |
| L2 | **Saat** penasaran, **saya ingin** mencoba sendiri tanpa mengisi apa pun, **supaya** saya tahu rasanya sebelum memberi data saya | Demo biasanya harus daftar dulu; juri tidak mau mengisi formulir | Masuk klinik contoh dengan satu ketukan, memilih peran | Dari halaman ke dalam klinik contoh ≤ 2 ketukan, ≤ 15 detik |
| L3 | **Sebagai** pemilik/yayasan, **saya ingin** yakin obat dan uang klinik tidak bocor, **supaya** saya tenang walau tidak di klinik | SIM klinik lain menjual fitur, bukan kendali | Melihat bukti nyata: tidak ada hapus, persetujuan pemilik, Temuan, catatan aktivitas | Penguji menyebut minimal satu cara SEDIA mencegah kebocoran |
| L4 | **Sebagai** UKK/pos dengan satu perawat, **saya ingin** tahu apakah SEDIA cocok untuk fasilitas sekecil kami, **supaya** tidak membeli sistem rumah sakit | Kebanyakan SIM dirancang untuk klinik besar | Ada bagian khusus jenis fasilitas saya | Penguji dari UKK menemukan bagian "UKK / Pos kesehatan" ≤ 20 detik |
| L5 | **Saat** tertarik, **saya ingin** tahu kira-kira biayanya dan cara bayarnya, **supaya** saya tidak buang waktu kalau di luar kemampuan | Harga disembunyikan → dikira mahal | Paham model bayar (per kunjungan, ada batas, tanpa biaya per pengguna) dan tahu cara minta angka | Penguji menjelaskan model bayar dengan kata sendiri |
| L6 | **Sebagai** pemilik, **saya ingin** yakin data pasien aman, **supaya** saya tidak melanggar aturan | Takut vendor bisa membuka rekam medis | Tahu bahwa tim SEDIA tidak bisa membuka rekam medis tanpa izin berbatas waktu dari saya | Penguji menemukan jawabannya ≤ 30 detik |
| L7 | **Saat** sudah yakin, **saya ingin** meminta demo dengan data klinik saya dengan cepat, **supaya** tim SEDIA membantu menyiapkannya | Formulir panjang, tidak jelas apa yang terjadi setelahnya | 5 isian, tahu kapan akan dihubungi | Formulir selesai ≤ 1 menit; 0 isian yang membingungkan |
| L8 | **Sebagai** perawat/apoteker, **saya ingin** meneruskan SEDIA ke atasan, **supaya** atasan yang memutuskan | Tidak ada yang bisa dikirim selain "ada aplikasi bagus" | Tautan yang bisa dibagikan, dan atasan langsung paham | Tombol bagikan ke WhatsApp ada; pesan bawaan menjelaskan SEDIA |
| L9 | **Sebagai** juri, **saya ingin** melihat apa yang inovatif, **supaya** saya bisa menilai cepat | Inovasi tenggelam di daftar fitur | Satu bagian AI yang jujur + bukti uji + keunggulan jelas | Juri menyebut minimal satu pembeda setelah 2 menit |
| T1 | **Sebagai** tim sales, **saat** pameran berlangsung dan sesudahnya, **saya ingin** tahu berapa yang mampir, mencoba, dan mengajukan per sumber, **supaya** saya tahu stan/kanal mana yang berhasil | Hitungan manual di buku tamu, tidak tahu QR dipindai berapa kali | Satu halaman dengan angka hari ini, per sumber, dan corong | Angka bisa dibaca tanpa penjelasan; satu sumber angka |
| T2 | **Sebagai** sales, **saya ingin** daftar pengajuan terbaru dengan kontak dan status, **supaya** saya menghubungi yang paling hangat dulu | Kontak tercecer di WA penjaga stan | Daftar urut terbaru, tombol hubungi WA, status tindak lanjut | Pengajuan baru terlihat ≤ 1 menit setelah dikirim; tiap pengajuan punya status |

**Fitur → job.** Hero + alur (L1) · Coba sekarang + pilih peran (L2, L9) · Keunggulan (L3) · Untuk siapa (L4) · Harga model (L5) · Keamanan (L6) · Formulir (L7) · Bagikan ke WhatsApp (L8) · SEDIA ikut menghitung (L9) · Pelacak (T1, T2). Tidak ada bagian tanpa job. Yang **sengaja tidak dibuat**: chatbot, video panjang, blog, daftar mitra/logo klien (belum ada izin), kalkulator harga (angka belum ada).

## Tahap 3 — HMW dan ide

Skor: **P** = mudah dipahami pengguna ini, **D** = dampak ke job, **U** = usaha realistis. 1–3.

**HMW1 — Bagaimana kita membuat juri dan pengunjung bisa mencoba tanpa formulir, tapi tetap mendapat kontak calon klien yang serius?** (L2, L7)
| Ide | P | D | U | Catatan |
|---|---|---|---|---|
| a. Semua wajib isi formulir dulu | 3 | 1 | 3 | Juri mundur, data kotor |
| b. Formulir hanya nama + peran (tanpa kontak) | 2 | 1 | 3 | Tidak berguna untuk follow-up |
| **c. Dua jalur dipilih sendiri: "Coba sekarang" tanpa formulir + "Ajukan demo untuk klinik Anda" dengan imbalan (data klinik sendiri, dibantu tim, penawaran pameran)** | 3 | 3 | 3 | **Dipilih**: kontak masuk karena ada imbalan, bukan paksaan |
| d. Buku tamu kertas di stan | 3 | 2 | 3 | Tetap dipakai sebagai cadangan, tapi tidak terlacak |

**HMW2 — Bagaimana calon klien yang sudah mencoba diajak mengajukan tanpa terasa didesak?** (L7)
| Ide | P | D | U |
|---|---|---|---|
| a. Pop-up formulir setelah 60 detik di demo | 2 | 2 | 2 |
| **b. Ajakan lunak di pita kuning "Mode data contoh" yang sudah ada: "Mau lihat dengan data klinik Anda? Ajukan demo"** | 3 | 2 | 3 |
| c. Penjaga stan menawari langsung | 3 | 3 | 3 |
Dipilih **b + c**: pita selalu terlihat tapi tidak menutup layar; penjaga stan mengisikan formulir dari tablet.

**HMW3 — Bagaimana kita menjelaskan harga tanpa angka?** (L5)
| Ide | P | D | U |
|---|---|---|---|
| a. "Hubungi kami" saja | 3 | 1 | 3 |
| **b. Tampilkan model (per kunjungan, ada batas per bulan, tanpa biaya per pengguna, fitur inti termasuk) + "Konsultasikan harga"** | 3 | 3 | 3 |
| c. Kalkulator perkiraan | 2 | 3 | 1 |
Dipilih **b**. Kalkulator ditunda sampai Q69 diputuskan.

**HMW4 — Bagaimana memposisikan SEDIA: SIM klinik lengkap, dengan AI sebagai daya tarik?** (L1, L3, L9)

> **Revisi 18 Nov (keputusan Fariq): AI di depan.** AI menjadi pemancing perhatian di judul, tetapi selalu ditempelkan ke hasil nyata (obat tidak kosong, ED, Temuan). Judul: "SIM klinik dengan AI yang menjaga obat dan uang Anda." Bagian "SEDIA ikut menghitung" naik ke urutan kedua. Klaim AI dibatasi perilaku §14 dan aturan evaluasi jujur (Q64). Gaya visual juga diganti ke arah SaaS modern (latar gradasi lembut, navbar mengambang, cuplikan aplikasi besar dengan kartu melayang, bento) atas permintaan Fariq karena versi pertama terlalu datar.
| Ide | P | D | U |
|---|---|---|---|
| a. Judul tentang AI | 2 | 1 | 3 |
| b. Judul tentang kendali obat & uang, AI hanya satu bagian kecil (pilihan awal, diganti) | 3 | 2 | 3 |
| **d. AI di judul, ditempelkan ke hasil nyata + alur lengkap tetap ditunjukkan** | 3 | 3 | 3 |
| c. Daftar 20 fitur | 1 | 2 | 3 |

**HMW5 — Bagaimana tim sales tahu kanal mana yang berhasil tanpa alat analitik rumit?** (T1, T2)
| Ide | P | D | U |
|---|---|---|---|
| a. Google Analytics | 1 | 2 | 2 | Istilah teknis, butuh izin cookie, tidak tersambung ke prospek |
| **b. Event sederhana milik sendiri (kunjungan, coba, ajukan) + `?sumber=` di QR; satu halaman Pelacak dengan bahasa biasa; pengajuan langsung jadi prospek §16** | 3 | 3 | 2 |
| c. Hitung manual dari buku tamu | 3 | 1 | 3 |

**HMW6 — Bagaimana meyakinkan soal keamanan data tanpa istilah hukum?** (L6)
Dipilih: 4 kalimat pendek berbasis aturan yang benar-benar ada di spesifikasi (rekam medis tidak bisa dibuka tim SEDIA tanpa izin berbatas waktu §16.8, setiap akses tercatat, data tidak bisa dihapus §11.1, data tiap klinik terpisah §16.2). Tidak memakai lencana sertifikasi yang belum dimiliki.

### Prinsip desain landing
1. **10 detik pertama milik judul.** Satu kalimat nilai + untuk siapa + dua tombol. Tidak ada karusel.
2. **Coba dulu, minta data belakangan.** Tidak ada formulir di jalur coba.
3. **Imbalan yang jelas untuk setiap isian.** Formulir menyebut apa yang didapat dan kapan dihubungi.
4. **Bukti dari aturan nyata, bukan klaim.** Setiap keunggulan merujuk perilaku aplikasi yang ada.
5. **AI sebagai daya tarik, dibuktikan dengan hasil.** Setiap klaim AI menunjuk hasil yang bisa dilihat (usulan beralasan, ED, Temuan) dan membawa pernyataan AI. Teal hanya untuk yang dihitung SEDIA.
6. **Satu sumber angka di Pelacak.** Semua angka dihitung dari daftar kejadian yang sama.

## Tahap 4 — Audit konsep (sebelum membangun)

| Kode | Tingkat | Temuan | Bukti |
|---|---|---|---|
| A1 | T | Jalur coba bersama (satu klinik contoh untuk semua) bisa diubah-ubah pengunjung lain di saat yang sama; juri bisa melihat data aneh | Tenant demo bersama |
| A2 | T | Kunjungan dihitung per muat halaman akan menggelembung (pengunjung memuat ulang, tablet stan selalu terbuka) | T1 |
| A3 | S | Tablet di stan dipakai banyak orang: semua kunjungan tercatat sebagai satu pengunjung atau, sebaliknya, setiap muat ulang dihitung | Konteks stan |
| A4 | S | Pengajuan yang diisikan penjaga stan dan pengajuan dari HP pengunjung tidak bisa dibedakan | T2 |
| A5 | S | "Bayar per kunjungan" bisa dibaca "pasien membayar SEDIA" | L5 |
| A6 | S | Klaim pilot memakai nama UKK STDI tanpa izin testimoni | Batasan |
| A7 | R | Pengunjung tidak tahu apa yang terjadi setelah formulir dikirim | L7 |
| A8 | R | Nomor WA yang salah format membuat sales tidak bisa menghubungi | L7 |
| A9 | R | Juri butuh "apa yang baru", bukan daftar fitur | L9 |
| A10 | S | Pengajuan ganda (orang yang sama mengirim dua kali) membuat angka pengajuan naik palsu | T1 |

## Tahap 5 — Konsep solusi

### Halaman landing (urutan bagian)
1. **Bilah atas**: merek SEDIA, tautan (Fitur, Untuk siapa, Keamanan, Harga, Tanya jawab), tombol "Coba sekarang" (sekunder) dan "Ajukan demo" (utama). Di HP: hanya merek + "Coba sekarang".
2. **Pita penawaran pameran** (hanya bila `?sumber=pameran-…`): "Khusus pengunjung pameran: masa coba 60 hari dan bantuan pemasangan gratis bila mengajukan sampai {tanggal}." [ASUMSI isi penawaran, Q-L1]
3. **Hero** (gradasi biru, lingkaran): judul "SIM klinik yang obat dan uangnya terkendali.", subjudul untuk siapa, dua tombol, contoh tampilan "Hari ini" di samping (bukan gambar, kartu HTML).
4. **Alur lengkap**: Pendaftaran & antrean → Pemeriksaan → Resep & obat → Kasir → Stok & pesanan → Uang & LPJ → Laporan.
5. **Semua dalam satu sistem**: tiga kelompok modul (Pelayanan pasien · Alur obat · Uang & laporan).
6. **Kenapa SEDIA** (3 keunggulan): Setiap obat dan rupiah ada jejaknya · Pas untuk fasilitas kecil · Urusan uang lembaga ikut beres. Plus "Pemilik cukup dari HP".
7. **Untuk siapa**: Klinik pratama · UKK sekolah, pesantren, kampus · Pos kesehatan perawat.
8. **SEDIA ikut menghitung** (teal, kecil): contoh satu baris usulan pesanan dengan alasan + pernyataan AI.
9. **Sudah diuji** (A6): "Diuji coba di UKK sebuah kampus di Jember" tanpa nama sampai izin ada.
10. **Data klinik aman**: 4 kalimat (HMW6).
11. **Cara bayar** (A5): "Klinik membayar sesuai jumlah kunjungan pasien yang dilayani…" + "Konsultasikan harga".
12. **Tanya jawab** (`<details>`).
13. **Ajukan demo untuk klinik Anda**: 5 isian + izin + apa yang terjadi berikutnya (A7). Validasi nomor WA (A8). Sukses: nama, kapan dihubungi, tombol "Coba klinik contoh sambil menunggu".
14. **Kaki**: kontak, bagikan ke WhatsApp (L8).

### Jalur "Coba sekarang"
Dialog "Masuk ke klinik contoh sebagai…": Bu Sari (Pemilik) · Rina (Apoteker + Kasir) · Ns. Laila (Perawat tunggal UKK) · dr. Andi (Dokter). Pilih → mockup menampilkan pratinjau aplikasi dengan pita kuning "Mode data contoh · data ini tidak nyata" + ajakan lunak "Mau lihat dengan data klinik Anda? Ajukan demo".
- A1: versi asli memberi **klinik contoh per pengunjung** (salinan dari data contoh, kedaluwarsa 24 jam) bila klinik bersama terbukti diubah-ubah; awal cukup klinik bersama yang direset tiap malam + peran Pemilik dibuat hanya-lihat untuk tindakan yang merusak (lihat PRD).

### Pelacak (halaman tim)
- Filter periode: Hari ini · 7 hari · 30 hari · Semua. Filter sumber: Semua · per sumber.
- Empat angka: **Kunjungan landing** · **Mencoba demo** · **Pengajuan demo** · **Dari pameran** (bagian pengajuan yang bersumber pameran).
- **Corong**: "Dari 100 kunjungan, 23 mencoba demo, 6 mengajukan." Batang horizontal.
- **Per sumber**: tabel sumber · kunjungan · mencoba · pengajuan · persen pengajuan.
- **Kunjungan per hari**: batang 14 hari terakhir.
- **Pengajuan terbaru**: waktu, nama, fasilitas, jenis, perkiraan kunjungan/bulan, sumber, jalur (Landing / Pita demo / Penjaga stan), status tindak lanjut (Baru · Dihubungi · Demo dijadwalkan · Masa coba · Berlangganan · Tidak lanjut), tombol "Hubungi via WhatsApp".
- Definisi (A2, A3, A10): **kunjungan** = satu pengunjung unik per hari (penanda acak di peramban), **mencoba** = pengunjung unik yang membuka klinik contoh, **pengajuan** = formulir terkirim, digabung bila nomor WA sama dalam 30 hari. Tablet stan memakai `?sumber=pameran-…&stan=1`: setiap pengajuan dari tablet ditandai "Penjaga stan" (A4) dan tablet tidak dihitung sebagai kunjungan.
- Semua angka diturunkan dari satu daftar kejadian.

### Pemetaan temuan → solusi
| Temuan | Solusi | Tempat |
|---|---|---|
| A1 | Klinik contoh direset tiap malam; klinik contoh per pengunjung bila perlu | PRD §L7, dialog Coba |
| A2, A3 | Kunjungan unik per hari; tablet stan tidak dihitung | Pelacak, PRD |
| A4 | Jalur "Penjaga stan" | Formulir (mode stan), Pelacak |
| A5 | Kalimat "Klinik membayar…" + tanya jawab "Apakah pasien yang membayar?" | Cara bayar |
| A6 | Tanpa nama klinik pilot | Sudah diuji |
| A7 | Kotak "Setelah Anda mengajukan" + layar sukses | Formulir |
| A8 | Validasi nomor WA (08… / 62…, 10–14 digit) | Formulir |
| A9 | Bagian Kenapa SEDIA + SEDIA ikut menghitung | Landing |
| A10 | Gabung pengajuan bernomor sama | Pelacak, PRD |

---

## Tahap 6 — Audit ulang pada mockup

**Diperiksa di peramban** (server statis lokal, Chromium di panel aplikasi), 18 Nov 2026:
- Laptop 1280 px dan HP 390 px: tidak ada scroll ke samping di Landing dan Pelacak (`scrollWidth = 390`).
- Alur Coba sekarang → pilih peran → pita "Mode data contoh" → "Ajukan demo" mencatat `jalur = pita`.
- Formulir: nomor "12345" ditolak dengan pesan; "+62 812-3456-7890" tersimpan `081234567890`; layar terima kasih muncul.
- Pelacak: angka KPI, corong, tabel per sumber, dan daftar pengajuan dihitung dari satu fungsi; pengajuan dari peramban muncul paling atas dengan lencana "Dari Anda".
- Akordeon modul mengganti layar contoh.
- Tidak ada galat di konsol.

**Tidak diperiksa:** warna di tangkapan layar panel tidak bisa dipercaya karena panel menyuntikkan filter `hue-rotate`; warna dicek lewat nilai CSS terhitung. Tombol unduhan tidak ada; tombol "Bagikan" dan "Hubungi" hanya memunculkan pesan mockup. Belum diuji dengan pengguna sungguhan.

| Kode | Tingkat | Temuan setelah membangun | Tindakan |
|---|---|---|---|
| M1 | S | Teks putih di ujung gradasi biru muda (`#2FA8F5`) kontrasnya 2,6:1 | Diperbaiki: tidak ada lagi teks putih di gradasi terang; tombol utama `#1F6FEB → #1758C9` |
| M2 | R | Kartu pengajuan di HP: isi sel berjejer ke samping | Diperbaiki: isi sel dibungkus, label kiri dan nilai kanan |
| M3 | R | Lencana hero terpotong dua baris di HP | Diperbaiki |
| M4 | R | Pemilih sumber di bilah uji tidak ikut berubah di halaman Pelacak | Diperbaiki |
| M5 | S | Judul AI-first belum terbukti dipahami pemilik (bukan hanya juri) | Terbuka: tugas 1 di Cara mencoba, Q-L5 |
| M6 | R | Angka "47 minggu", "8 kelompok" berasal dari riset model; perlu dipastikan tetap benar saat pameran | Terbuka: cek ulang sebelum pameran |

---

## Tahap 7 — Audit ulang dan konsep v2 (18 Nov 2026)

**Temuan audit v1** (desain, detektor, riset):
- Font: body 14px, ±60–70% deklarasi font 12–13,5px. Riset literasi kesehatan: isi minimal 16–18px.
- CTA: 4 CTA di atas lipatan, 3 label berbeda untuk aksi yang sama; nav 7 pilihan.
- Copy: ±1.377 kata di seluruh landing, ±70 kata sebelum layar aplikasi (patokan 30–50), lead 31 kata dengan 3 klaim.
- Hierarki: ±9 pesan bersaing di atas lipatan; halaman berakhir di FAQ, bukan ajakan.
- Pola AI-slop: teks gradien, pil di atas tiap judul, latar grid, kartu melayang bertumpuk, grid 3 ikon, skala h2 tidak konsisten (30–44px).
- Kekuatan yang dipertahankan: data contoh konkret, AI jujur ("bisa keliru"), AI tanpa identitas pasien, kosakata sudah sesuai pengguna.
- Celah kompetitor (perlu dicek manual): pesaing menyembunyikan harga dan tidak bicara khusus ke UKK/yayasan.

**Keputusan v2 bersama Fariq:**
- Judul "SIM klinik lengkap, dibantu AI." Bahasa membumi, AI tidak dimanusiakan. Obat bukan pembuka; SEDIA adalah SIM klinik lengkap.
- Alur: hook AI di hero → cerita "Sehari di klinik bersama SEDIA" → "Yang dibantu AI" → Apotek mitra (Segera hadir) → Aman dan jujur → Cara bayar → Tanya jawab → formulir + ajakan penutup.
- Fasilitas cukup satu baris; apotek jadi sasaran baru lewat Apotek mitra.
- Mode tombol diatur admin: daftar tunggu (bebas biaya setup, 3 isian + izin) atau coba demo; "Coba sekarang" tetap sebagai tautan kedua.
- Harga: per kunjungan, tanpa minimum, tanpa batas atas, tanpa biaya per pengguna. Menggantikan model "plafon bulanan".
- Gerak halus hanya untuk konten sekali lirik, bisa dijeda, mati bila pengguna mematikan animasi.
- Batas etis persuasi: hanya sisi operasional, tanpa angka karangan, tanpa urgensi palsu, tanpa foto stok dokter.
