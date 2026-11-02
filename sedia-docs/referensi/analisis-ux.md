# SEDIA — Dokumen Analisis UX

Satu dokumen yang terus bertambah: batasan → pengguna → JTBD → HMW → audit → konsep → mockup → PRD.
Status: Tahap 0–4 selesai. Semua profil pengguna masih **asumsi** (belum ada wawancara klinik pratama).

---

## Tahap 0 — Batasan

- Target: **klinik pratama umum**, produk layak jual (bukan sekadar lomba). Pilot: UKK STDI Imam Syafii Jember.
- Cakupan mockup: semua modul spesifikasi SIMRS (pendaftaran, antrean, rekam medis, resep, kasir, pembelian, stok, laporan) + area unggulan SEDIA (perkiraan kebutuhan, usulan pesanan, obat pengganti, peringatan ED).
- Mockup: satu file HTML statis, data contoh, tanpa backend. Utama laptop/desktop, bisa tablet.
- Design system: **SEDIA** (sudah dibuat) — biru tua `primary`, teal `accent` khusus saran SEDIA, IBM Plex Sans + Plex Mono, garis tipis, tanpa gradasi.
- Acuan aturan bisnis: dokumen *Spesifikasi SIMRS Sederhana* (prinsip P1–P6, state machine kunjungan, aturan J/K/L/M).
- **SATUSEHAT: ditunda dari MVP**, bukan dibuang. Alasan: kredensial diberikan per faskes terdaftar (izin + verifikasi), tim bukan faskes. MVP: struktur data siap FHIR (NIK, ICD-10, KFA), status kirim di mockup berlabel *simulasi*, pitch jujur sebagai roadmap.
- API/data acuan: KFA (Kemenkes, via SATUSEHAT) untuk obat, WHO ICD-API / tabel lokal untuk ICD-10, dataset kode wilayah Kepmendagri untuk alamat. Distributor: belum ada API standar → katalog sendiri + WhatsApp.

## Tahap 1 — Pengguna (asumsi)

**Utama: Apoteker klinik pratama** (sering satu orang, kadang dibantu TTK). Pegang resep, stok, gudang, pesanan.
- Rutinitas: pagi cek stok & ED → siang layani resep sesuai antrean → sore terima kiriman → akhir bulan stok opname & susun pesanan.
- Alat sekarang: Excel, kartu stok kertas, WhatsApp ke sales distributor, ingatan.
- Literasi: sedang; biasa tabel, tidak sempat baca grafik rumit.
- Keluhan (dugaan): "Obatnya kosong pas pasien banyak", "Ada yang ED numpuk di gudang", "Owner tanya kenapa belanja segini, saya susah jelasinnya".

**Penyetuju & pembeli: Pemilik klinik.** Dokter atau pengusaha. Buka sebentar; ingin tahu uang keluar/masuk dan risiko. Menyetujui pesanan obat.

**Lainnya:** petugas pendaftaran, perawat, dokter, kasir.

**Kosakata**

| Pakai | Hindari |
|---|---|
| Stok, Sisa stok | Inventory |
| ED / Kedaluwarsa | Expiry date, kadaluarsa |
| Pesanan obat | Procurement, PO request |
| Perkiraan kebutuhan | Forecast, prediksi model |
| Obat pengganti | Substitusi, alternatif SKU |
| Serahkan obat | Dispense |
| Setujui | Approve |
| Stok opname | Stock adjustment |

## Tahap 2 — JTBD

1. Apoteker — saat menyusun pesanan bulanan, ingin tahu obat apa & berapa, supaya tidak kosong dan tidak ED. → Usulan pesanan + alasan.
2. Apoteker — saat obat di resep habis, ingin tahu pengganti yang tersedia, supaya pasien tidak pulang tanpa obat. → Obat pengganti.
3. Apoteker — saat obat mendekati ED, ingin diingatkan lebih awal, supaya terpakai dulu. → Peringatan ED.
4. Pemilik — saat pesanan diajukan, ingin tahu alasan & nilainya, supaya menyetujui dengan yakin. → Persetujuan pesanan.
5. Pendaftaran/dokter/kasir — alur daftar → antre → periksa → resep → serahkan → bayar (spesifikasi SIMRS).

## Tahap 3 — HMW, ide terpilih, prinsip

| HMW | Pilihan |
|---|---|
| 1. Pesanan bisa dipertanggungjawabkan | Usulan berlapis: rumus dasar (7c) + koreksi perkiraan AI bila data cukup; tiap baris berisi alasan kalimat |
| 2. Pasien tetap dapat obat saat stok habis | Pengganti bertingkat: T1 zat aktif/kekuatan/bentuk sama (apoteker boleh), T2 kelas terapi sama (wajib setuju dokter). Muncul saat dokter menulis resep. Data dari KFA |
| 3. Obat dekat ED terpakai dulu | Peringatan 90/60/30 + FEFO otomatis + hitung "akan habis sebelum ED?" + tahan pesanan obat yang sama |
| 4. Owner setuju yakin ≤1 menit | Halaman persetujuan: satu angka, satu kalimat, pembanding (bulan lalu, anggaran, nilai ED terhindar); ubah/tolak per baris |
| 5. Berguna di klinik tanpa riwayat | Tahap kematangan: stok minimum → rata-rata 3 bln → + AI ≥12 bln; impor Excel lama; label dasar hitung selalu tampil |
| 6. Catat lebih cepat dari buku | Cari 3 huruf (pasien, diagnosa bahasa sehari-hari → ICD-10, obat); resep favorit per diagnosa; alamat dari data wilayah |
| 7. Tahu ketersediaan distributor | Katalog distributor dari riwayat (harga, lama kirim, tingkat pemenuhan) + distributor cadangan + kirim pesanan via WhatsApp; API distributor = roadmap |
| 8. Kepatuhan tanpa kerja tambahan | ICD-10 otomatis, status kirim SATUSEHAT di latar (simulasi di MVP), audit akses otomatis, perkiraan tanpa identitas; layar "Status kepatuhan" untuk owner |
| 9. Tetap melayani saat jaringan putus | Jalan di jaringan lokal; kiriman SATUSEHAT mengantre; mode catat darurat |
| 10. Klinik baru siap dalam sehari | Wizard pemasangan 5 langkah; impor daftar obat dicocokkan ke KFA |

**Prinsip desain**
1. Saran selalu membawa alasan dan dasar hitungnya.
2. SEDIA menyarankan, manusia memutuskan.
3. Mencegah lebih awal.
4. Rumus dasar dulu, AI di atasnya.
5. Pencatatan harus lebih cepat dari buku.
6. Kepatuhan tak terlihat.
7. Rupiah sebagai bahasa owner.
8. Pelayanan tidak boleh berhenti karena teknologi.

## Tahap 4 — Audit konsep (sebelum membangun)

Objek audit: alur spesifikasi SIMRS + keputusan Tahap 3, dilihat dari kacamata apoteker dan owner. Hanya masalah; solusi di Tahap 5.
Tingkat: **T** = tinggi (menggagalkan job / merusak data), **S** = sedang (memperlambat / membingungkan), **R** = rendah.

### a. Kecocokan dengan rutinitas
| Kode | Tingkat | Temuan | Bukti |
|---|---|---|---|
| R1 | T | Spesifikasi memisahkan 7 peran dan meminta sesi jelas per peran. Klinik pratama kecil sering merangkap (apoteker = kasir, perawat = pendaftaran). Berganti peran tiap pasien menambah langkah. | Spek §3 |
| R2 | T | Banyak klinik menyerahkan obat langsung di ruang periksa dari stok poli. Spek hanya mencatat penyaluran gudang → poli, tidak pemakaian per pasien di poli. Pemakaian per diagnosa hilang → bahan perkiraan bolong. | Spek §6.0d, permintaan_obat |
| R3 | S | Alur pesanan formal (draf → setuju owner → terkirim) tidak punya jalur mendesak. Saat obat habis siang hari, apoteker biasa langsung WhatsApp sales; kalau harus menunggu owner, ia akan memotong jalur di luar sistem. | Spek J1, M2 |
| R4 | S | Barang datang sering tanpa faktur lengkap atau batch berbeda dari pesanan. Aturan K3 (tanpa batch/ED tidak boleh masuk) benar, tapi tidak ada tempat "barang ditahan, data menyusul" — barang menumpuk di meja tanpa tercatat. | Spek K3 |
| R5 | S | Stok opname nyata dilakukan dengan lembar hitung di rak. Spek hanya menyediakan endpoint penyesuaian, tidak ada lembar hitung per lokasi/rak atau penghitungan bertahap. | Spek L4 |
| R6 | S | Urutan "obat dulu, bayar kemudian" dikunci di state machine. Di banyak klinik pasien bayar dulu baru ambil obat (atau sebaliknya). Urutan tetap akan dilanggar. | Spek §5.1 |
| R7 | R | Owner jarang membuka aplikasi. Persetujuan hanya di dalam aplikasi berisiko macet; tidak ada pemberitahuan keluar (WA/notifikasi) bahwa ada pesanan menunggu. | Tahap 3 HMW 4 |

### b. Beban kognitif
| Kode | Tingkat | Temuan | Bukti |
|---|---|---|---|
| K1 | T | Usulan pesanan per obat memuat 6 kolom (7c) + lapisan AI + label tingkat data. Untuk 100–300 jenis obat, ini tabel raksasa tanpa titik mulai. | Spek 7c, HMW 1 |
| K2 | T | Dua satuan bercampur: perkiraan dibuat per **kelompok penyakit** (pasien), usulan per **obat** (tablet/botol). Owner dan apoteker akan bingung angka mana yang dipercaya. | Proposal §2 |
| K3 | S | Rentang perkiraan (kuantil 10–90%) tidak bermakna bagi pengguna. Tanpa terjemahan, rentang akan diabaikan atau disalahpahami sebagai angka pasti. | Proposal §2 |
| K4 | S | Peringatan ED 90/60/30 ke apoteker dan manajer untuk setiap batch → puluhan peringatan per minggu, cepat diabaikan. | Spek L5 |
| K5 | S | Pengganti T1/T2: istilah "tingkat" tidak menjelaskan konsekuensi (boleh langsung vs harus tanya dokter). | HMW 2 |
| K6 | R | Label kematangan data ("rata-rata 3 bulan" / "perkiraan SEDIA") bisa terasa teknis bila ditulis sebagai nama metode, bukan arti. | HMW 5 |

### c. Bahasa
| Kode | Tingkat | Temuan |
|---|---|---|
| B1 | S | Status mentah dari spek akan bocor ke layar: RESEP_DIBUAT, MENUNGGU_BAYAR, PIUTANG, KARANTINA, DITERIMA_SEBAGIAN. |
| B2 | S | Istilah teknis di rumus: "faktor musim", "lead time", "FEFO", "stok dalam perjalanan", "stok minimum". Apoteker paham sebagian, owner tidak. |
| B3 | R | Ejaan tidak konsisten: spek "kadaluarsa", KBBI "kedaluwarsa". |
| B4 | R | "Poli" vs "ruang periksa", "kunjungan" vs "pasien hari ini" — perlu dipastikan kata yang dipakai klinik sasaran. |

### d. Keterkaitan data
| Kode | Tingkat | Temuan |
|---|---|---|
| D1 | T | Resep terhubung ke kunjungan, bukan ke diagnosa. Satu kunjungan bisa punya beberapa diagnosa. Rumus "pemakaian obat per kasus" tidak tahu obat mana untuk diagnosa mana. |
| D2 | T | **Permintaan yang tak terlayani tidak tercatat.** Saat stok 0, obat tidak keluar, sehingga data pemakaian turun tepat ketika kebutuhan tinggi. Perkiraan akan makin meremehkan obat yang sering kosong. |
| D3 | T | Penggantian obat menggeser pemakaian: obat A kosong diganti B → data A turun, B naik palsu. Tanpa penanda "pengganti untuk A", perkiraan keduanya rusak. |
| D4 | S | Status usulan pesanan tidak didefinisikan: diusulkan → diubah apoteker → diajukan → disetujui sebagian/ditolak → jadi pesanan. Persetujuan per baris oleh owner belum punya tempat di model data (po hanya disetujui_oleh di tingkat dokumen). |
| D5 | S | Nilai usulan memakai "harga beli terakhir" (7c), sementara katalog distributor punya harga sendiri. Dua sumber harga → total rupiah bisa berbeda antar halaman. |
| D6 | S | Salah serah tidak bisa dibatalkan: tidak ada retur obat dari pasien atau koreksi penyerahan (salah jumlah/batch). Stok fisik dan sistem akan selisih. |
| D7 | S | Obat yang ditahan (R4) dan stok di poli (R2) tidak masuk "stok tersedia" → usulan pesanan berlebih. |
| D8 | R | Hitungan "akan habis sebelum ED?" butuh kecepatan pemakaian per obat; untuk obat jarang dipakai, angka ini sangat tidak stabil dan bisa memberi rasa aman palsu. |

### e. Telusur tugas (titik ragu)
1. **Apoteker cek pagi** — Buka aplikasi: apa yang harus dikerjakan dulu? Tanpa satu daftar "perlu tindakan hari ini", ia akan membuka stok, ED, dan pesanan satu per satu. (terkait K1, K4)
2. **Serahkan obat, stok kosong** — Saran pengganti muncul. Ragu: "Kalau T2, dokternya sudah pulang, bagaimana?" Tidak ada jalur bila dokter tidak bisa dihubungi. Ragu kedua: apakah pasien perlu diberi tahu dan apakah harga berubah di tagihan? (K5, D3)
3. **Susun pesanan bulanan** — Membuka tabel 200 baris. Ragu: "Saya harus cek semua?" dan "Angka ini dari mana?" bila alasan tersembunyi. (K1, K2)
4. **Owner menyetujui** — Melihat total Rp 18 jt. Ragu: "Mahal tidak? Biasanya berapa?" bila tidak ada pembanding. Ingin mengurangi satu obat: tidak jelas apakah itu menolak semua. (D4, R7)
5. **Terima kiriman** — Barang kurang 20 dan satu dus tanpa ED tercetak. Ragu: catat sebagian atau tunggu? (R4)
6. **Klinik baru hari pertama** — Halaman perkiraan kosong. Ragu: "Fitur AI-nya mana?" (keadaan kosong belum dirancang)

### f. Heuristik umum
| Kode | Tingkat | Temuan |
|---|---|---|
| H1 | S | Keadaan kosong/belum cukup data belum dirancang untuk perkiraan, laporan, dan usulan. |
| H2 | S | Status sistem tidak terlihat: kiriman SATUSEHAT yang mengantre, mode jaringan putus, data kurang lengkap. |
| H3 | S | Pencegahan salah: penyerahan obat dengan jumlah tidak wajar (100 tablet alih-alih 10) tidak diperiksa. |
| H4 | R | Kontrol di tablet: tabel padat dan tombol kecil berisiko di layar sentuh. |
| H5 | R | Jejak siapa mengubah usulan (apoteker vs owner) perlu terlihat, bukan hanya tersimpan. |

### Ringkasan prioritas
- **Tinggi (8):** R1, R2, K1, K2, D1, D2, D3 + titik ragu tugas 2 (dokter tidak ada).
- Temuan D1–D3 paling berbahaya bagi nilai jual: menyangkut **kualitas data yang memberi makan AI**. Bila tidak diselesaikan, perkiraan akan salah secara sistematis — tepat di kritik mentor soal kesiapan data.

## Tahap 5 — Konsep solusi

Acuan utama aturan bisnis: Spesifikasi SIMRS. Penanda:
- **[SPEK]** = mengikuti spesifikasi apa adanya.
- **[+SEDIA]** = tambahan mengisi celah, tidak melanggar P1–P6.
- **[PERLU SETUJU]** = mengubah aturan spesifikasi; perlu disetujui penulis spesifikasi.

### 5.1 Prinsip anti-curang (berlaku di semua layar)

Tujuan: tidak ada celah untuk menghilangkan jejak, memanipulasi stok, atau menyetujui sendiri.

| # | Aturan | Sumber |
|---|---|---|
| A1 | **Tidak ada tombol Hapus di seluruh aplikasi** untuk data transaksi (pasien, kunjungan, rekam medis, resep, penyerahan, tagihan, pembayaran, pesanan, penerimaan, stok). Yang ada: **Batalkan** (alasan wajib) dan **Koreksi** (catatan baru, versi lama tetap terlihat). | [SPEK] P1, F4 |
| A2 | Data master (obat, distributor, tarif, pengguna) juga tidak dihapus; hanya **Nonaktifkan**. Riwayat tetap merujuk data lama. | [+SEDIA] |
| A3 | **Pengaju ≠ penyetuju.** Orang yang menyusun pesanan, memberi diskon besar, atau mengajukan penyesuaian stok tidak bisa menyetujui miliknya sendiri, meskipun ia merangkap peran. | [+SEDIA] memperluas H3 |
| A4 | **Stok opname buta:** petugas menghitung tanpa melihat angka sistem. Selisih baru muncul setelah hitungan dikunci, lalu disetujui owner/supervisor dengan alasan per obat. | [+SEDIA] memperluas L4 |
| A5 | Setiap pembatalan, koreksi, penyesuaian, dan perubahan usulan masuk **Catatan perubahan** yang bisa dibaca owner, disaring per orang dan per jenis. | [SPEK] P2 + [+SEDIA] layar |
| A6 | Nomor dokumen (RM, kuitansi, pesanan, penerimaan) dibuat server, berurutan per jenis; **nomor yang loncat ditampilkan** di Catatan perubahan beserta alasannya. | [SPEK] P4, H5 |
| A7 | Penyerahan obat di luar FEFO, harga terima ≠ harga pesanan, dan diskon di atas batas otomatis masuk daftar **Perlu ditinjau** owner. | [SPEK] L2, K5, H3 + [+SEDIA] daftar |
| A8 | Tanggal setelah tutup kasir dan periode stok opname yang sudah dikunci tidak bisa diubah kecuali dibuka supervisor dengan alasan. | [SPEK] I3 + [+SEDIA] opname |
| A9 | Owner menerima **ringkasan harian** (dalam aplikasi + notifikasi): jumlah pembatalan, koreksi, selisih kasir, selisih stok, penyerahan non-FEFO. | [+SEDIA] |

### 5.2 Pengaturan klinik (keputusan yang beda antar klinik)

| Pengaturan | Pilihan | Default |
|---|---|---|
| Tempat penyerahan obat | Apotek saja / Apotek + stok ruang periksa | Apotek saja |
| Urutan bayar | Ambil obat dulu, baru bayar / Bayar dulu, baru ambil obat | Ambil obat dulu [SPEK] — pilihan kedua **[PERLU SETUJU]** (menambah transisi di state machine) |
| Jenis pemasok | PBF (utama) / Apotek rekanan (pembelian mendesak) / Program pemerintah atau hibah | PBF aktif; dua lainnya bisa dinyalakan |
| Peran dirangkap | Daftar orang + peran yang dirangkap; ganti peran satu klik tanpa keluar | — |
| Jalur pesanan mendesak | Aktif/nonaktif; batas nilai tanpa persetujuan awal (mis. Rp 500.000) | Aktif, Rp 500.000 |
| Ambang ED | 90 / 60 / 30 hari | [SPEK] L5 |
| Batas diskon tanpa persetujuan | Rupiah atau % | 10% |
| Persetujuan obat pengganti beda zat | Wajib dokter / Dokter atau apoteker penanggung jawab | Wajib dokter |
| Tahap perkiraan | Otomatis menurut lama data / Kunci ke rumus dasar | Otomatis |
| Faktor musim per kelompok obat | Angka pengali | 1,0 [SPEK] 7c |

### 5.3 Perubahan model data (tambahan SEDIA)

Semua tabel di bawah mengikuti kolom jejak standar [SPEK] P2 dan tidak punya hapus.

| Tabel / kolom | Isi | Menjawab |
|---|---|---|
| `resep_detail.diagnosa_id` | Diagnosa yang menjadi alasan obat ini. Diisi otomatis = diagnosa utama; dokter bisa memilih diagnosa lain per obat. | D1 |
| `permintaan_tak_terlayani` | id, kunjungan_id, resep_detail_id, obat_id, jumlah_diminta, jumlah_diberikan, sebab (STOK_KOSONG, STOK_KURANG, ED), diganti_dengan_obat_id, waktu | D2 |
| `resep_detail.pengganti_untuk_obat_id`, `tingkat_pengganti`, `disetujui_oleh` | Penanda obat ini pengganti obat lain, tingkatnya, siapa menyetujui | D3, K5 |
| `pemakaian_ruang_periksa` | Penyerahan per pasien dari stok poli, terhubung ke kunjungan & batch | R2 (bila pengaturan stok ruang periksa aktif) |
| `penerimaan_ditahan` | Barang datang tanpa data lengkap; tidak masuk stok tersedia; batas waktu 2 hari kerja; status DITAHAN → DILENGKAPI / DIKEMBALIKAN | R4, D7 |
| `usulan_pesanan`, `usulan_detail` | Usulan dengan jumlah_dasar, koreksi_perkiraan, jumlah_usulan, jumlah_diubah_apoteker, jumlah_disetujui, alasan_teks, dasar_hitung, status per baris | D4, K1 |
| `retur_penyerahan` | Obat kembali dari pasien / koreksi penyerahan; kembali ke batch asal bila layak, atau ke KARANTINA | D6 |
| `opname_sesi`, `opname_hitung` | Sesi per lokasi/rak, hitungan buta, status | R5, A4 |
| `katalog_distributor` | obat × distributor: harga terakhir, lama kirim rata-rata, tingkat pemenuhan, jenis pemasok | HMW 7, D5 |
| `kirim_satusehat` | entitas, status (MENUNGGU, TERKIRIM, GAGAL), percobaan, pesan — **simulasi di MVP** | H2, HMW 8 |
| `perkiraan` | obat_id/kelompok, periode, angka, batas bawah, batas atas, dasar_hitung, versi | K2, K3 |

### 5.4 Rumus turunan (satu sumber)

```
kebutuhan_nyata_harian(obat) = (keluar_untuk_pelayanan + permintaan_tak_terlayani
                                 − keluar_sebagai_pengganti_obat_lain
                                 + pengganti_yang_diberikan_untuk_obat_ini) / hari
   → dipakai untuk semua perkiraan (bukan sekadar stok keluar)               [D2, D3]

stok_tersedia = batch AKTIF (gudang + ruang periksa) + pesanan TERKIRIM belum datang
   (penerimaan DITAHAN dan KARANTINA tidak dihitung)                         [SPEK 7c, D7]

Tahap perkiraan:
   data < 3 bulan  → "Stok minimum"       : usulan = stok_minimum − stok_tersedia
   3–12 bulan      → "Rata-rata"          : rumus 7c dengan kebutuhan_nyata
   ≥ 12 bulan      → "Perkiraan SEDIA"    : rata-rata × koreksi dari perkiraan kelompok penyakit
                                            koreksi dibatasi ±50% dan selalu disertai alasan

kebutuhan_periode = kebutuhan_harian × hari_periode × faktor_musim
cadangan          = (batas_atas_perkiraan − perkiraan) selama lama_kirim distributor
usulan_beli       = max(0, kebutuhan_periode + cadangan − stok_tersedia)          [SPEK 7c]
   dibatasi: tidak melebihi jumlah yang bisa terpakai sebelum ED terdekat batch baru

akan_habis_sebelum_ED(batch) = sisa_batch ≤ kebutuhan_harian × hari_ke_ED
   → bila TIDAK: nilai_berisiko = (sisa − terpakai_sampai_ED) × harga_beli          [HMW 3]
   → obat jarang (< 1 pakai/minggu): tidak dihitung, ditandai "pemakaian jarang"   [D8]

nilai_usulan = jumlah × harga dari katalog distributor terpilih (satu sumber)        [D5]
```

**Penerjemahan untuk layar** (K2, K3):
- Perkiraan kelompok penyakit hanya tampil sebagai **alasan** ("Kasus batuk pilek diperkirakan naik 25%"), tidak pernah sebagai angka pesanan.
- Rentang ditulis sebagai kalimat: "Biasanya 120–160 tablet sebulan; disiapkan 150."
- Label dasar hitung: "Dasar: stok minimum (data baru 2 bulan)" / "Dasar: rata-rata 6 bulan" / "Perkiraan SEDIA dari 14 bulan data".

### 5.5 Status objek (nama di layar)

| Objek | Status (layar) | Catatan |
|---|---|---|
| Kunjungan | Menunggu · Diperiksa · Resep dibuat · Menunggu bayar · Lunas · Belum lunas · Selesai · Batal | Ganti RESEP_DIBUAT, MENUNGGU_BAYAR, PIUTANG (B1). Urutan bayar mengikuti pengaturan |
| Resep | Dibuat · Disiapkan · Diserahkan · Diserahkan sebagian · Batal | "Diserahkan sebagian" bila ada permintaan tak terlayani |
| Usulan pesanan | Draf · Diajukan · Disetujui · Disetujui sebagian · Ditolak · Jadi pesanan | Per baris: Setuju / Diubah / Ditolak |
| Pesanan obat | Draf · Dikirim ke pemasok · Datang sebagian · Selesai · Batal | Mendesak ditandai label "Mendesak" |
| Penerimaan | Diterima · Ditahan · Dikembalikan | |
| Batch | Siap pakai · Perlu dipakai dulu · Karantina · Kedaluwarsa · Habis | "Perlu dipakai dulu" = tidak akan habis sebelum ED |
| Stok opname | Sedang dihitung · Menunggu persetujuan · Selesai | |
| Kiriman SATUSEHAT | Menunggu · Terkirim · Gagal (simulasi) | |

### 5.6 Menu final (per peran; orang yang merangkap melihat gabungannya)

| Menu | Pengguna | Isi |
|---|---|---|
| **Hari ini** | semua | Daftar "perlu tindakan" sesuai peran — pintu masuk utama (telusur tugas 1) |
| **Pasien** | pendaftaran | Cari/daftar pasien, buat kunjungan |
| **Antrean** | pendaftaran, perawat, dokter | Antrean per ruang periksa, panggil |
| **Pemeriksaan** | perawat, dokter | Rekam medis, diagnosa, resep |
| **Resep & obat** | apoteker | Resep masuk, serahkan obat, obat pengganti |
| **Kasir** | kasir | Tagihan, pembayaran, tutup kasir |
| **Stok** | apoteker | Sisa stok, batch & ED, stok opname, penerimaan barang |
| **Pesanan obat** | apoteker, owner | Usulan pesanan, pesanan, pemasok |
| **Persetujuan** | owner | Pesanan, diskon, selisih stok, pengganti beda zat |
| **Laporan** | owner, apoteker, keuangan | Pembelian, pemakaian, perencanaan [SPEK 7a–c] + ringkasan owner |
| **Catatan perubahan** | owner, supervisor | Jejak pembatalan, koreksi, nomor loncat (A5–A6) |
| **Pengaturan** | owner/admin | Pengaturan 5.2, pengguna & peran, master data, wizard pemasangan |

### 5.7 Spesifikasi halaman utama

**Hari ini (Apoteker)**
- Tujuan: tahu apa yang dikerjakan dulu tanpa membuka menu satu per satu.
- Isi: 3–6 kartu tindakan, urut paling mendesak: resep menunggu (n), obat kosong yang dibutuhkan hari ini, obat "perlu dipakai dulu" (Rp berisiko), usulan pesanan siap ditinjau, barang ditahan, stok opname terjadwal.
- Aksi utama: tombol di tiap kartu ("Layani resep", "Tinjau usulan").
- Keadaan: kosong → "Tidak ada yang mendesak hari ini"; peringatan ED dikelompokkan per obat, bukan per batch (K4).

**Serahkan obat**
- Isi: resep, batch FEFO terpilih otomatis, jumlah, harga.
- Stok kurang/kosong → panel teal **Obat pengganti**:
  - "**Sama isinya**" (zat aktif, kekuatan, bentuk sama) → apoteker boleh langsung pakai.
  - "**Beda isi, perlu dokter**" → kirim permintaan ke dokter; bila dokter tidak menjawab dalam batas waktu → apoteker penanggung jawab (sesuai pengaturan) atau "Serahkan sebagian, sisanya menyusul".
  - Selalu tampil: selisih harga untuk pasien.
- Otomatis tercatat: permintaan tak terlayani + penanda pengganti (D2, D3).
- Pencegahan: jumlah > 3× kebiasaan resep obat itu → konfirmasi (H3).

**Pemeriksaan (dokter) → resep**
- Diagnosa dicari bahasa sehari-hari ("maag" → K30 Dispepsia).
- Resep favorit per diagnosa.
- Saat menambah obat yang stoknya kosong → peringatan + pengganti "sama isinya" langsung di sini (mencegah lebih awal).
- Tiap obat terhubung ke diagnosa (default diagnosa utama).

**Usulan pesanan (Apoteker)**
- Tujuan: menyusun pesanan yang bisa dipertanggungjawabkan.
- Isi bagian atas: total Rp, jumlah obat, dibanding bulan lalu.
- Tabel dikelompokkan, bukan 200 baris rata (K1): **Harus dipesan** (akan habis sebelum barang datang) → **Disarankan** → **Tahan dulu** (stok lama belum terpakai / risiko ED). Baris yang tidak perlu dipesan disembunyikan, bisa dibuka.
- Tiap baris: obat, sisa stok, usulan, pemasok, Rp, **alasan satu kalimat**, label dasar hitung. Klik → rincian hitungan yang bisa dicek manual.
- Aksi utama: **Ajukan ke pemilik**. Apoteker bisa mengubah jumlah (alasan wajib bila berbeda >20%).

**Persetujuan pesanan (Owner)**
- Satu angka besar (total Rp) + satu kalimat ("Naik 12% dari bulan lalu karena musim hujan; mencegah 3 obat kosong").
- Pembanding: bulan lalu, rata-rata 3 bulan, nilai ED yang terhindar.
- Daftar ringkas per kelompok; per baris: Setuju / Ubah / Tolak.
- Aksi utama: **Setujui** (semua atau yang dipilih). Notifikasi ke owner saat ada yang menunggu (R7).

**Pesanan mendesak**
- Dari kartu "obat kosong" → pilih pemasok (PBF / apotek rekanan) → kirim via WhatsApp.
- Di bawah batas nilai: langsung jalan, owner diberi tahu; di atas batas: persetujuan cepat satu tombol (R3).

**Terima barang**
- Per baris pesanan: jumlah datang, batch, ED, harga.
- Data belum lengkap → "**Tahan dulu**" (tidak masuk stok, muncul di Hari ini sampai dilengkapi) (R4).
- Kurang/lebih/rusak dicatat [SPEK K2]; harga beda → masuk Perlu ditinjau [SPEK K5].

**Stok opname**
- Pilih lokasi/rak → cetak atau isi lembar hitung tanpa angka sistem → kunci → lihat selisih → alasan → ajukan persetujuan (A4, R5).

**Perkiraan kebutuhan**
- Grafik garis per kelompok penyakit: catatan nyata (biru) + perkiraan (teal) dengan pita rentang.
- Kalimat di atas grafik, bukan angka teknis.
- Klinik baru: "Perkiraan SEDIA aktif setelah 12 bulan data. Sekarang: rata-rata 2 bulan. [Impor data Excel lama]" (H1, K6).

**Ringkasan owner (Laporan)**
- Uang obat bulan ini (beli, pakai, ED dibuang), obat kosong (hari), nilai stok, ringkasan anti-curang (A9), status kirim SATUSEHAT (simulasi).

**Catatan perubahan**
- Daftar kronologis: siapa, apa, kapan, alasan, sebelum/sesudah. Saring per orang & jenis.

### 5.8 Pemetaan temuan → solusi

| Temuan | Solusi | Di mana |
|---|---|---|
| R1 | Peran dirangkap, ganti peran satu klik; menu gabungan | Pengaturan, header |
| R2 | Pemakaian ruang periksa per pasien (pengaturan) | Pemeriksaan, Stok |
| R3 | Pesanan mendesak + batas nilai | Hari ini, Pesanan obat |
| R4 | Penerimaan "Tahan dulu" | Terima barang, Hari ini |
| R5 | Stok opname per rak, hitung buta | Stok |
| R6 | Urutan bayar sebagai pengaturan **[PERLU SETUJU]** | Pengaturan, Kasir |
| R7 | Notifikasi persetujuan + ringkasan harian | Persetujuan |
| K1 | Usulan dikelompokkan: Harus/Disarankan/Tahan | Usulan pesanan |
| K2 | Kelompok penyakit hanya sebagai alasan | Usulan, Perkiraan |
| K3 | Rentang sebagai kalimat | Usulan, Perkiraan |
| K4 | ED dikelompokkan per obat + "perlu dipakai dulu" | Hari ini, Stok |
| K5 | "Sama isinya" / "Beda isi, perlu dokter" | Serahkan obat, Resep |
| K6 | Label dasar hitung dalam bahasa biasa | Usulan, Perkiraan |
| B1–B4 | Status & istilah layar (5.5); ejaan "kedaluwarsa" | Semua |
| D1 | resep_detail.diagnosa_id | Pemeriksaan |
| D2 | permintaan_tak_terlayani + kebutuhan_nyata | Serahkan obat, rumus |
| D3 | Penanda pengganti, dikoreksi di rumus | Serahkan obat, rumus |
| D4 | Usulan dengan status per baris | Usulan, Persetujuan |
| D5 | Harga dari katalog distributor (satu sumber) | Pesanan obat |
| D6 | Retur penyerahan | Resep & obat |
| D7 | Stok tersedia mengecualikan ditahan & karantina | Rumus |
| D8 | Obat jarang tidak dihitung risikonya | Stok |
| H1 | Keadaan kosong & klinik baru | Perkiraan, Laporan |
| H2 | Status kirim & jaringan di header | Header, Ringkasan owner |
| H3 | Konfirmasi jumlah tidak wajar | Serahkan obat |
| H4 | Ukuran tombol min. 40px, tabel bisa digeser di tablet | Semua |
| H5 | Jejak perubahan terlihat di baris usulan | Usulan, Catatan perubahan |
| Tugas 2 | Batas waktu dokter → apoteker PJ / serahkan sebagian | Serahkan obat |

### 5.8a Hak akses: diatur admin + paket siap pakai (revisi R1)

Menggantikan "pengalih peran" di mockup. [+SEDIA], memperluas spek §3 (spek per peran → kini per izin, dengan paket sebagai peran bawaan).

- **Admin klinik** menentukan siapa boleh apa, per orang. Izin dikelompokkan per menu, dengan tiga tingkat: Lihat · Kerjakan · Setujui.
- **Paket** = kumpulan izin siap pakai agar cepat: Pendaftaran, Perawat, Dokter, Apoteker, Kasir, Pemilik, serta paket rangkap umum ("Apoteker + Kasir", "Perawat + Pendaftaran"). Admin pilih paket lalu boleh menambah/mengurangi izin; orang itu ditandai "Paket Apoteker (diubah)".
- Paket bisa dibuat sendiri oleh klinik ("Paket TTK shift malam").
- **Pagar yang tidak bisa dimatikan admin:**
  - Pengaju ≠ penyetuju (A3) tetap berlaku walau seseorang punya izin keduanya.
  - Kombinasi berisiko memunculkan peringatan saat disimpan (mis. satu orang: terima barang + stok opname + setujui selisih).
  - Tidak ada izin menghapus apa pun, termasuk untuk admin/superadmin.
  - Setiap perubahan izin masuk Catatan perubahan dan ringkasan harian owner.
  - Admin tidak bisa mengubah izinnya sendiri; perlu admin lain atau owner.
  - Rekam medis: hanya izin klinis (dokter/perawat) yang bisa membuka isi lengkap [SPEK §3 aturan tambahan].
- **Superadmin** = pihak vendor SEDIA (pemasangan, dukungan). Tidak bisa membuka rekam medis tanpa izin tertulis klinik yang tercatat (UU PDP).
- **Mockup:** pengalih di header menjadi "Masuk sebagai" berisi orang contoh (mis. "Rina — Paket Apoteker + Kasir", "dr. Andi — Paket Dokter", "Bu Sari — Pemilik"); halaman Pengaturan › Pengguna & hak akses menampilkan paket, tabel izin, dan peringatan kombinasi.

### 5.8b Konteks industri: bagaimana klinik, apotek, dan PBF bekerja

Catatan: sebagian rincian regulasi di bawah dari pengetahuan umum + penelusuran singkat; nomor peraturan & isi pasal wajib diverifikasi ulang sebelum dipakai di dokumen resmi/pitch.

**Pengadaan obat (klinik ↔ PBF)**
- Klinik/apotek membeli dari **PBF** (Pedagang Besar Farmasi) dengan **Surat Pesanan (SP)** yang ditandatangani apoteker penanggung jawab (nama, nomor SIPA, stempel). Tanpa SP sah, PBF tidak boleh melayani.
- Jenis SP berbeda per golongan: **reguler**, **narkotika**, **psikotropika**, **prekursor farmasi**, dan **OOT (obat-obat tertentu**, mis. tramadol, triheksifenidil, dekstrometorfan tunggal). Golongan khusus punya format & arsip sendiri; narkotika biasanya satu SP untuk satu jenis.
- Dokumen saat barang datang: **faktur** (nomor batch, ED, harga, diskon), surat jalan/tanda terima, faktur pajak. Pembayaran umumnya **tempo** (mis. 30–60 hari) → hutang dagang [SPEK K4].
- Praktik umum yang perlu didukung: diskon di faktur, **bonus barang** (beli 10 gratis 1), retur ke PBF (rusak/ED dekat), pembelian mendesak dari apotek lain.
- Pengawasan BPOM: kartu stok per obat, arsip SP & faktur, **pelaporan narkotika/psikotropika bulanan** (SIPNAP), pemusnahan obat ED dengan berita acara.
- Standar pelayanan kefarmasian di klinik mengatur: perencanaan, pengadaan, penerimaan, penyimpanan, pemusnahan, pengendalian, pencatatan & pelaporan.

**Kodefikasi**
- Diagnosa: **ICD-10** (versi WHO 2010 yang dipakai luas di Indonesia, termasuk klaim). Tindakan: **ICD-9-CM**. ICD-11 belum menjadi standar operasional sehari-hari.
- Di klinik kecil, kodefikasi sering dilakukan dokter/perawat, bukan perekam medis (PMIK); akurasi kode menjadi masalah umum di penelitian kodefikasi FKTP.
- Obat: **KFA** untuk kode resmi (SATUSEHAT).

**Penjamin dan pembayaran di klinik**
- Jenis penjamin umum: **Pasien umum** (bayar sendiri), **Asuransi swasta** (cashless lewat administrator/TPA, atau reimburse oleh pasien), **Perusahaan/instansi** (tagihan kolektif bulanan), **BPJS** (kapitasi FKTP — *di luar versi 1 sesuai spek §1.2*).
- Pola institusi (pondok, kampus, perusahaan): pasien tidak membayar di kasir, klinik menerbitkan **invoice periodik** ke institusi dengan rincian per kunjungan; institusi membayar setelah verifikasi.

**Pola kecurangan yang dikenal di layanan kesehatan** (regulasi anti-fraud JKN + kajian KPK/ICW + literatur kontrol internal farmasi)
- Tagihan: tagihan fiktif (pasien hantu), *upcoding*, *unbundling*, tagihan ganda, memungut biaya dari pasien yang sudah dijamin.
- Farmasi: obat keluar tanpa resep, pengalihan obat (khususnya narkotika/psikotropika/OOT), stok dilaporkan rusak/ED padahal diambil, penerimaan fiktif, bonus PBF tidak dicatat, *mark-up* harga faktur, kickback pemasok.
- Kasir: pembayaran tunai tidak dicatat, pembatalan setelah bayar, diskon tidak wajar, refund fiktif.

### 5.8c Analisis kecurangan dan pembatasnya

Prinsip: setiap kecurangan butuh salah satu dari tiga hal — **menghapus jejak, bertindak sendiri tanpa pemeriksa, atau memasukkan data yang tak bisa dicocokkan**. SEDIA menutup ketiganya. Kode C = celah, dengan pembatas.

**Kasir & pembayaran**
| Kode | Modus | Pembatas |
|---|---|---|
| C1 | Terima tunai, tidak dicatat / tagihan dibatalkan setelah bayar | Tagihan terbentuk otomatis dari layanan [SPEK H1]; kunjungan berstatus Selesai tanpa tagihan lunas/terkirim ke penjamin muncul di ringkasan harian; pembatalan tagihan yang sudah dibayar wajib persetujuan + pengembalian dana tercatat |
| C2 | Diskon untuk kenalan / diskon lalu ambil selisih | Batas diskon [SPEK H3]; diskon dicatat per orang; laporan diskon per kasir |
| C3 | Refund fiktif | Refund hanya terhubung ke pembayaran asli, metode sama, persetujuan owner, bukti tanda tangan pasien |
| C4 | Selisih kas ditutup diam-diam | Tutup kasir buta (kasir mengisi uang fisik sebelum melihat total sistem) [+SEDIA], selisih wajib keterangan [SPEK I2] |
| C5 | Pembayaran non-tunai dialihkan ke rekening pribadi | Daftar rekening/QRIS klinik terkunci di pengaturan; perubahan rekening = persetujuan owner + tercatat |

**Penjamin (asuransi, institusi)**
| Kode | Modus | Pembatas |
|---|---|---|
| C6 | **Pasien hantu**: kunjungan fiktif ditagihkan ke pondok/kampus | Kepesertaan diverifikasi dari daftar peserta yang dikirim institusi; kunjungan wajib tanda vital + diagnosa + **tanda tangan/cap jempol digital pasien atau bukti pelayanan**; institusi bisa meminta rincian per kunjungan; pola tidak wajar (kunjungan beruntun, jam di luar praktik) ditandai |
| C7 | Tagihan ganda: penjamin dan pasien sama-sama ditagih | Satu tagihan, porsi dibagi (porsi penjamin / porsi pasien), jumlah porsi = total; tidak bisa menagih porsi yang sama dua kali |
| C8 | *Upcoding/unbundling*: tindakan/obat dimahalkan untuk penjamin | Tarif per penjamin dari kontrak (data, bukan ketik); tindakan wajib dari daftar ICD-9-CM + tarif; obat di luar daftar jaminan otomatis menjadi porsi pasien atau butuh persetujuan |
| C9 | Invoice institusi diubah setelah dikirim | Invoice terkunci saat diterbitkan; perubahan = **nota koreksi** yang merujuk invoice asal, bukan edit |
| C10 | Pembayaran institusi dialokasikan sembarangan | Pembayaran dialokasikan ke invoice tertentu; umur piutang terlihat |

**Farmasi & stok**
| Kode | Modus | Pembatas |
|---|---|---|
| C11 | Obat keluar tanpa resep / tanpa pasien | Stok keluar hanya lewat: penyerahan resep, penyaluran ke ruang periksa (per pasien bila diatur), retur ke PBF, pemusnahan, penyesuaian opname. Tidak ada "kurangi stok" bebas |
| C12 | Diambil lalu dilaporkan rusak/ED | Pemindahan ke Karantina perlu dua orang (yang melapor ≠ yang menyetujui) + foto; pemusnahan dengan berita acara + saksi |
| C13 | Penerimaan fiktif / jumlah faktur ≠ barang datang | Penerimaan wajib merujuk pesanan + nomor faktur + foto faktur; penerima ≠ pembuat pesanan (bila ada ≥2 orang); harga beda dari pesanan masuk Perlu ditinjau [SPEK K5] |
| C14 | Bonus barang PBF tidak dicatat (dijual sendiri) | Kolom bonus di penerimaan; perbandingan harga efektif per PBF; opname buta akan menemukan kelebihan/kekurangan |
| C15 | *Mark-up* / kickback pemasok | Riwayat harga per obat per PBF; peringatan bila membeli dari PBF lebih mahal padahal ada yang lebih murah dengan lama kirim setara; alasan wajib |
| C16 | Pengalihan narkotika/psikotropika/OOT | Penanda golongan pada master obat; SP khusus; penyerahan wajib resep dokter + identitas pasien; kartu stok khusus; opname golongan ini lebih sering; laporan bulanan siap untuk pelaporan resmi; batas jumlah per resep |
| C17 | Manipulasi stok opname | Hitung buta (A4); dua penghitung untuk golongan khusus; selisih disetujui owner |

**Rekam medis & data**
| Kode | Modus | Pembatas |
|---|---|---|
| C18 | Diagnosa/rekam medis diubah untuk menutupi | Koreksi dengan versi lama tetap [SPEK F4] |
| C19 | Tanggal mundur (backdate) | Waktu dari server [SPEK §9.7]; tanggal layanan berbeda dari waktu input ditandai |
| C20 | Pinjam akun / berbagi kata sandi | Keluar otomatis bila tidak aktif; PIN cepat per orang untuk aksi penting (setujui, serahkan narkotika); satu akun satu sesi aktif |
| C21 | Kebocoran data pasien | Audit akses baca [SPEK P5]; ekspor data pasien hanya oleh izin khusus + tercatat; laporan ke owner tanpa identitas pasien |
| C22 | Admin menaikkan izinnya sendiri | Lihat 5.8a: tidak bisa ubah izin sendiri, tercatat, masuk ringkasan owner |

### 5.8d Konsep pembayaran & penjamin (revisi M4)

[+SEDIA]; memperluas spek M4. **Mengubah model tagihan spesifikasi → [PERLU SETUJU].**

**Master Penjamin** (Pengaturan › Penjamin)
- Jenis: Pasien umum · Asuransi · Perusahaan/Instansi (pondok, kampus, perusahaan).
- Per penjamin: nama, kontak penagihan, **tarif khusus** (atau ikut tarif umum), **cakupan** (tindakan & obat yang dijamin, plafon per kunjungan/per bulan), syarat (kartu peserta, surat jaminan, persetujuan untuk biaya > X), **siklus invoice** (per kunjungan / mingguan / bulanan), tempo bayar.
- **Daftar peserta** (untuk instansi): diimpor dari Excel institusi (NIM/NIS/nomor pegawai, nama, status aktif). Pasien dikaitkan ke peserta saat pendaftaran.

**Alur**
1. Pendaftaran: pilih penjamin pasien → sistem cek kepesertaan aktif → kunjungan menyimpan penjamin.
2. Tagihan terbentuk otomatis; tiap baris dihitung: **porsi penjamin** (sesuai cakupan & plafon) dan **porsi pasien** (di luar cakupan/kelebihan plafon).
3. Kasir hanya menagih porsi pasien (bisa Rp 0). Pasien menandatangani **bukti pelayanan** (digital) yang memuat rincian porsi penjamin.
4. Porsi penjamin masuk **Tagihan penjamin**, menunggu dikumpulkan.
5. Akhir siklus: admin keuangan menyusun **Invoice penjamin** (rincian per kunjungan: tanggal, nama, nomor peserta, diagnosa ringkas sesuai izin data, layanan, nilai) → terbit, terkunci, nomor unik → kirim (PDF/Excel).
6. Pembayaran penjamin dialokasikan ke invoice; sebagian → status Dibayar sebagian; penolakan item oleh penjamin → **nota koreksi** + porsi dialihkan ke pasien atau dihapusbukukan dengan persetujuan owner.

**Status**
- Tagihan kunjungan: Terbuka · Lunas · Belum lunas · Menunggu penjamin · Batal
- Invoice penjamin: Draf · Terbit · Terkirim · Dibayar sebagian · Lunas · Dikoreksi

**Privasi**
- Invoice ke institusi berisi diagnosa hanya bila kontrak & persetujuan pasien mengizinkan; default: kelompok layanan saja (mis. "Pemeriksaan umum + obat"), bukan diagnosa rinci (UU PDP).

**Layar tambahan untuk mockup**
- Pendaftaran: pilih penjamin + status kepesertaan.
- Kasir: tagihan dengan kolom porsi penjamin / porsi pasien.
- **Tagihan penjamin**: daftar per penjamin, susun invoice, umur piutang.
- Pengaturan › Penjamin: kontrak, cakupan, daftar peserta.

### 5.8e Tambahan dari pengecekan saran juri

**Kalender kejadian** (menjawab action item mentor: lonjakan saat kalender akademik padat; digeneralisasi untuk klinik pratama umum)
- Pengaturan › Kalender kejadian: klinik mengisi kejadian berulang yang memengaruhi kunjungan — ujian/libur (klinik kampus/pondok), musim hujan, Ramadan/mudik, event lokal, jadwal vaksinasi.
- Dipakai sebagai masukan perkiraan dan sebagai **alasan** di usulan ("UTS mulai 3 minggu lagi").
- Template: Kampus/pondok (kalender akademik diimpor), Umum (musim + hari besar).

**Keamanan data teknis** (catatan evaluator: skema payload JSON & enkripsi data sensitif)
- Enkripsi saat dikirim (HTTPS/TLS) dan saat disimpan untuk kolom sensitif (NIK, telepon, alamat, isi rekam medis); cadangan harian terenkripsi.
- Kontrak data antar-modul dan contoh payload FHIR (Patient, Encounter, Condition, MedicationDispense) dicantumkan di PRD (Tahap 7).

## Tahap 6 — Mockup & audit ulang

Mockup: `sedia-mockup.html` (diterbitkan sebagai artifact "SEDIA Klinik Pratama").
Revisi 1 (31 Okt): ikon menu, lebar konten penuh (maks 1680px), menu laci di HP (≤700px), dialog di dalam halaman menggantikan `prompt()`, keluhan utama berkode ICD-10 bab R + diagnosa "sering dipakai", anamnesa tetap teks bebas.
Diuji: render tanpa error di 1600px, 820px, 390px; tanpa geser samping halaman.

**Audit ulang (masalah saja)**
| Kode | Tingkat | Temuan |
|---|---|---|
| M1 | T | Data tidak menyambung: pesanan yang disetujui pemilik tidak muncul sebagai surat pesanan di halaman Pesanan obat |
| M2 | T | Persetujuan pengganti oleh dokter mengubah resep menjadi "serahkan sebagian", bukan "Sefadroksil disetujui" (bug alur) |
| M3 | T | Skenario jaringan putus belum bisa didemokan (diminta evaluator) |
| M4 | S | Usulan pesanan belum punya cari/saring per pemasok; untuk 200+ obat kelompok "Disarankan" akan panjang |
| M5 | S | Alasan apoteker mengubah jumlah tidak terlihat di layar pemilik, hanya label "Diubah apoteker" |
| M6 | S | Kasir hanya menampilkan satu pasien; belum ada daftar tagihan hari ini |
| M7 | S | Angka Laporan pemilik masih tulisan tetap, belum dihitung dari data (melanggar satu sumber) |
| M8 | S | Tabel resep di HP menggeser ke samping dan kolom sempit |
| M9 | S | Tanda tangan pasien baru kotak centang |
| M10 | R | "Masuk sebagai" adalah alat uji; versi nyata perlu masuk + PIN |
| M11 | R | Tema gelap belum dirancang (sengaja, mockup tema terang) |

### Audit ulang 2 — kesesuaian dengan rencana & kemudahan pakai (sudut pandang UX researcher)

Catatan metode: ini evaluasi ahli (heuristik + telusur kognitif per persona), bukan hasil uji pengguna. Semua temuan U adalah **hipotesis** yang harus dibuktikan di sesi uji.

**A. Kesesuaian dengan rencana Tahap 5**

Sudah sesuai: Hari ini per peran, ED dikelompokkan per obat, obat pengganti dua tingkat + selisih harga, usulan tiga kelompok + alasan + rincian hitung + alasan wajib >20%, persetujuan dengan pembanding, pesanan mendesak + batas nilai, terima barang "Tahan dulu" + foto faktur + bonus, opname buta per rak, perkiraan + klinik baru + kalender kejadian, catatan perubahan, pengaturan klinik, paket hak akses + pagar, penjamin (cek peserta, porsi, invoice terkunci, nota koreksi), OOT dengan PIN, tanpa tombol Hapus.

| Kode | Rencana | Di mockup |
|---|---|---|
| P1 | Wizard pemasangan klinik baru (HMW 10) | Tidak ada |
| P2 | Jaringan putus tetap melayani (HMW 9, wajib demo) | Tidak ada |
| P3 | Obat di resep terhubung ke diagnosa per obat (D1) | Kolom "Untuk" selalu diagnosa utama; tidak bisa dipilih |
| P4 | Konfirmasi jumlah tidak wajar (H3) | Tidak ada |
| P5 | Status "Diserahkan sebagian" & retur penyerahan (D6) | Hanya pesan sementara |
| P6 | Status kirim SATUSEHAT per kunjungan | Hanya hitungan di header |
| P7 | Notifikasi ke pemilik saat ada persetujuan (R7) | Hanya pesan sementara |
| P8 | Penerima barang ≠ pembuat pesanan; karantina dua orang (C12–C13) | Hanya kalimat |
| P9 | Pemakaian stok ruang periksa (R2) | Hanya pengaturan, tanpa layar |
| P10 | Satu sumber angka (prinsip 6) | Laporan & sebagian kartu pemilik masih angka tetap; pesanan disetujui tidak menjadi surat pesanan |

**B. Kemudahan pakai per persona**

| Kode | Tingkat | Persona | Temuan (hipotesis) | Bukti |
|---|---|---|---|---|
| U1 | T | Apoteker | **Kartu stok per obat tidak ada.** Apoteker berpikir dalam kartu stok (masuk, keluar, sisa per tanggal) dan wajib menyimpannya untuk pengawasan. Saat ditanya "ke mana 20 tablet ini?", mereka akan mencarinya dan tidak menemukan. | Stok: hanya tabel ringkas |
| U2 | T | Dokter | **Dokter tidak bisa mencari obat lain** saat menulis resep; hanya resep favorit dan satu tombol Amoksisilin. Penguji dokter akan mencoba menambah obat dan berhenti di sini. | Pemeriksaan › Resep |
| U3 | T | Pemilik | **Pemilik kemungkinan membuka dari HP** (dari notifikasi), tapi Persetujuan berupa tabel 5 kolom dengan menu tarik-turun per baris; di HP harus digeser ke samping. | Persetujuan pada 390px |
| U4 | T | Perawat/Dokter | **Tidak ada cara memilih pasien** di Pemeriksaan. Hari ini menyebut 2 pasien menunggu, tapi layar langsung terbuka di Siti; penguji akan bingung cara pindah pasien. | Pemeriksaan |
| U5 | T | Kasir | **Kasir tidak punya daftar tagihan hari ini**; tidak jelas pasien mana yang menunggu bayar. | Kasir |
| U6 | S | Apoteker | Panel obat pengganti berisi kalimat panjang; di meja apotek dengan pasien menunggu, apoteker memindai, bukan membaca. Selisih harga (yang paling sering ditanyakan pasien) terselip di tengah kalimat. | Resep & obat |
| U7 | S | Apoteker | Usulan dikelompokkan menurut kemendesakan, padahal apoteker memesan **per PBF** (satu surat pesanan per PBF). Mereka akan bertanya "total ke Anugrah berapa?" dan menjumlah sendiri. | Usulan pesanan |
| U8 | S | Apoteker | Kalimat "Sisa cukup 0,3 hari" janggal; orang berkata "habis hari ini". Angka desimal hari tidak alami. | Usulan › alasan |
| U9 | S | Dokter | Pencarian diagnosa tidak toleran salah ketik ("mag", "batuk-pilek", "dbd"). Dokter mengetik cepat dan singkatan. | Pemeriksaan › Diagnosa |
| U10 | S | Pemilik | Alasan apoteker mengubah jumlah tidak terlihat oleh pemilik, padahal itu yang ingin pemilik ketahui. | Persetujuan |
| U11 | S | Semua | Pesan konfirmasi hilang dalam 6 detik dan muncul di bawah; di layar loket dengan pasien di depan, pesan mudah terlewat, termasuk tombol Urungkan. | Semua halaman |
| U12 | S | Kasir | Istilah "OOT", "PBF", "porsi penjamin" dipahami apoteker, belum tentu kasir/pendaftaran baru. | Kasir, Resep |
| U13 | S | Penguji | Tugas 3 (pemilik) bergantung pada tugas 2; penguji pemilik yang langsung mencoba tugas 3 menemukan "belum ada pesanan". | Cara mencoba |
| U14 | S | Semua | Keadaan salah belum terlihat: NIK ganda, stok tidak cukup saat serah, peserta penjamin nonaktif. Penguji tidak bisa menilai apakah pesan salah dapat dipahami. | Pasien, Kasir |
| U15 | R | Penguji | "Masuk sebagai" dengan lima orang memudahkan uji, tapi penguji awam bisa mengira itu fitur ganti akun di aplikasi nyata. | Header |
| U16 | R | Pemilik | Saringan "orang" di Catatan perubahan belum berfungsi. | Catatan perubahan |

**C. Yang kemungkinan besar sudah mudah (juga hipotesis)**
- "Hari ini" sebagai pintu masuk: satu kartu = satu tindakan, warna + teks status.
- Kelompok "Harus dipesan / Disarankan / Tahan dulu" mengurangi tabel panjang.
- Diagnosa dengan kata sehari-hari + daftar sering dipakai.
- Tutup kasir & opname buta: alurnya pendek dan jelas urutannya.

**D. Rencana uji yang disarankan**
- 5 sesi × 45 menit: 2 apoteker, 1 dokter, 1 kasir/perawat, 1 pemilik klinik pratama; di klinik mereka, di perangkat yang biasa dipakai (pemilik di HP).
- Metode berpikir keras (think-aloud), tugas dari halaman Cara mencoba; catat waktu, titik ragu, dan kata yang mereka pakai.
- Ukuran berhasil: tugas selesai tanpa bantuan; pemilik yakin dalam ≤1 menit; dokter menulis resep maag ≤1 menit.
- Pertanyaan kunci yang harus terjawab: apakah apoteker memesan per PBF atau per kebutuhan? apakah pemilik mau menyetujui di aplikasi? apakah opname buta diterima?

### Revisi 2 (31 Okt) — status perbaikan
Semua temuan P1–P10, U1–U16, dan M1–M9 sudah ditangani di mockup versi 2:
kartu stok per obat · cari obat & diagnosa per obat di resep · persetujuan berbentuk daftar dengan tombol Setuju/Ubah/Tolak (nyaman di HP) + alasan apoteker terlihat · pilih pasien di Pemeriksaan · daftar tagihan di Kasir (termasuk kasus peserta penjamin tidak aktif) · wizard Pemasangan (5 langkah, cocokkan obat ke KFA) · simulasi internet putus · persetujuan otomatis membuat surat pesanan per pemasok · subtotal & saringan per PBF + cari di usulan · panel pengganti yang bisa dipindai (harga tampil terpisah) · kalimat "habis hari ini" · pencarian diagnosa toleran salah ketik & singkatan · pesan konfirmasi 12 detik · penjelasan istilah OOT/PBF · tugas 3 bisa berdiri sendiri · contoh pesan salah (NIK ganda, peserta tidak aktif, diagnosa tidak ditemukan) · label "alat uji" · saringan orang di Catatan perubahan · peringatan jumlah tidak wajar · status "Diserahkan sebagian" + retur penyerahan · status SATUSEHAT per kunjungan · lapor rusak/ED dengan penyetuju kedua · tab stok ruang periksa · tabel menumpuk di HP · tanda tangan coret di layar · angka Laporan & piutang dihitung dari data.
Diuji: alur dokter → apoteker → kasir → pengajuan → persetujuan → surat pesanan tanpa error di 1440, 820, dan 390px; tidak ada geser samping.
Belum: uji dengan pengguna nyata (lihat rencana uji D).

## Lampiran A — Pemetaan saran mentor & juri

| Sumber | Saran | Status | Di mana |
|---|---|---|---|
| Mentor 1 | Regulasi UU PDP, jenis klinik, integrasi Kemenkes, kode medis | ✅ Sebagian besar | Klinik pratama; ICD-10/ICD-9-CM/KFA; audit akses; privasi invoice; superadmin dibatasi (5.8a, 5.8d). SATUSEHAT: ditunda, siap FHIR, simulasi di mockup |
| Mentor 2 | Fungsi AI: prediksi stok saja atau sampai pemesanan | ✅ | AI: perkiraan kebutuhan, usulan pesanan, obat pengganti, risiko ED. Non-AI: pencatatan, opname, FEFO (Tahap 3, 5.4) |
| Mentor 3 | AI alat bantu atau operasional; siapa pengguna | ✅ | Prinsip 2: SEDIA menyarankan, manusia memutuskan; pengguna per paket hak akses (5.8a) |
| Mentor 4 | Koneksi distributor, alternatif saat kosong | ✅ dengan batas | Katalog distributor, pemasok cadangan, WA, pesanan mendesak; API distributor = roadmap (HMW 7) |
| Mentor 5 | Kesiapan teknis, kontrol, akurasi data | ⚠️ Desain ✅, bukti ❌ | Tahap kematangan, kebutuhan nyata D1–D3, anti-curang. **Angka backtest belum ada** |
| Evaluator | Pendekatan hybrid (moving average/rule + ML) | ✅ | 5.4 tahap perkiraan |
| Evaluator | Integrasi kalender akademik | ✅ | 5.8e kalender kejadian |
| Evaluator | Format pencatatan ICD-10 | ✅ | Cari diagnosa bahasa sehari-hari → ICD-10 |
| Evaluator | Skema payload JSON & enkripsi | ⚠️ Konsep ✅, rinci di PRD | 5.8e |
| Evaluator | Demo skenario jaringan putus | ⚠️ Konsep ✅, wajib didemokan | HMW 9; harus terlihat di prototipe |
| Evaluator | Uji ketahanan latensi inferensi | ❌ Belum | Perlu: perkiraan dihitung terjadwal (malam), layar membaca hasil tersimpan → latensi layar tidak tergantung model |
| Evaluator | Roadmap faskes mitra dalam MoU | ❌ Belum | Perlu MoU/nota kesepakatan dengan UKK + minimal 1 klinik pratama calon pengguna |
| Juri Tahap 1 | Hasil kuantitatif backtest (WAPE, cakupan interval, ED, stockout, nilai stok) belum ada | ❌ Belum | **Prioritas tertinggi sebelum Seleksi Tahap 2** |

## Lampiran B — Kritik & saran untuk proposal dan rencana proyek

Ditulis terus terang; tujuannya memperkuat, bukan melemahkan.

**1. Cerita produk berubah, proposal belum.** Proposal bercerita tentang UKK asrama putri; produk sekarang klinik pratama umum. Juri bisa melihatnya sebagai tidak konsisten. Saran: bingkai ulang menjadi *"UKK sebagai klinik pilot pertama → pasar klinik pratama"*, dan tunjukkan bahwa masalah UKK adalah versi kecil masalah klinik pratama. Cek juga: apakah UKK berizin sebagai klinik pratama? Jika tidak, pilot tidak bisa mendapat kredensial SATUSEHAT dan tidak mewakili pasar.

**2. Cakupan melebar jauh melampaui kapasitas tim.** Konsep sekarang adalah SIMRS penuh + AI + penjamin + anti-curang. Satu programer utama (Fariq) tidak mungkin membangun semuanya untuk tahap Prototyping. Saran: tetapkan tiga lapis — *Demo lomba* (alur obat end-to-end + AI + 2–3 pembatas anti-curang yang paling meyakinkan), *MVP pilot* (+ pendaftaran, kasir, penjamin), *Produk* (+ SATUSEHAT, laporan lengkap). Mockup boleh lengkap; kode jangan.

**3. Bukti angka adalah titik lemah utama.** Juri Tahap 1 dan mentor sama-sama menyorotnya. Saran: segera jalankan backtest pada data sintetis dengan pembanding sederhana, laporkan WAPE, cakupan rentang, simulasi rupiah ED & minggu kosong. Paralel: kejar data Excel UKK nyata, walau hanya 6–12 bulan. Satu tabel hasil nyata lebih kuat dari halaman konsep mana pun.

**4. Klaim model perlu realistis.** Di satu klinik, jumlah kasus per kelompok penyakit per minggu kecil dan bergejolak; XGBoost quantile pada data sekecil ini mudah overfit (tepat kritik evaluator). Saran: bandingkan juga model sederhana (seasonal naive, rata-rata bergerak, regresi Poisson/negatif binomial dengan kalender). Pakai XGBoost hanya bila menang di backtest — dan katakan itu di pitch. Kejujuran ini justru meyakinkan juri.

**5. Tidak ada orang farmasi/klinis di tim.** Keputusan obat pengganti, kewenangan apoteker, golongan OOT, dan SP khusus menyangkut regulasi kefarmasian. Saran: tambahkan apoteker sebagai penasihat (dari UKK, klinik mitra, atau dosen farmasi) dan sebut di proposal.

**6. Pasar sudah ramai.** Ada banyak aplikasi klinik/SIMKlinik. Bersaing sebagai "SIMRS lagi" lemah. Pembeda yang kuat dan bisa dijual: **(a)** obat tidak kosong & tidak ED dengan alasan yang bisa dijelaskan ke owner, **(b)** anti-curang bawaan, **(c)** penjamin institusi (pondok/kampus/perusahaan). Saran: posisikan sebagai "kendali obat & uang klinik", bukan SIMRS umum; pertimbangkan juga menjual modul obat+AI yang bisa berdampingan dengan SIMRS lain.

**7. Model bisnis belum berangka.** Proposal hanya menyebut lisensi tahunan + pemasangan. Saran: hitung harga per klinik, biaya pemasangan & dukungan, dan **ROI owner** (contoh: klinik dengan belanja obat Rp X/bulan, ED turun Y% = hemat Rp Z/tahun > harga lisensi). Angka Jombang (3,62% ED) bisa jadi dasar simulasi.

**8. Kemitraan dengan penulis spesifikasi.** Spesifikasi SIMRS berasal dari pihak yang kini punya agensi SIMRS. Perjelas sejak awal: apakah ia mitra, penasihat, atau calon kanal penjualan; siapa pemilik kode & desain; bagaimana pembagian hasil. Ini juga bisa menjadi kekuatan di pitch (kemitraan industri) bila diformalkan.

**9. Kewajiban regulasi sebagai penyedia sistem.** Menjual sistem RME ke faskes kemungkinan membawa kewajiban bagi penyedia (pendaftaran sistem elektronik, standar keamanan, kerahasiaan). Perlu dicek aturan terbaru sebelum menjual; untuk lomba cukup disebut sebagai rencana kepatuhan.

**10. Rencana validasi pengguna perlu jadwal.** Tim validasi (Ammar, Tsabit) sudah ada, tapi belum ada target. Saran: minimal 3 apoteker dan 2 owner klinik pratama mencoba mockup sebelum Seleksi Tahap 2, hasil "Cara mencoba" dirangkum sebagai bukti.

## Lampiran C — Keputusan tim atas Lampiran B (31 Okt 2026)

1. **UKK = klinik pratama.** Standar produk: klinik pratama. Cerita pitch: "klinik pratama pertama kami adalah UKK".
2. **Tiga lapis** dipakai: Demo lomba · MVP pilot · Produk. Kode dibangun dengan bantuan AI; target semua lapis tertangani baik. Mockup lengkap, setiap layar diberi tanda lapis yang tidak mencolok.
3. **Strategi model (saran Claude, disetujui):**
   - Kandidat per kelompok penyakit: (a) minggu yang sama tahun lalu, (b) rata-rata bergerak 4–8 minggu, (c) regresi Poisson/negatif binomial dengan kalender kejadian & musim, (d) gradient boosting quantile (XGBoost/LightGBM).
   - Pemilihan lewat **backtest rolling-origin**; model yang dipakai per kelompok = pemenang WAPE dengan cakupan rentang 70–90%; bila tidak ada yang mengalahkan (a) secara berarti, pakai (b).
   - Rentang dikalibrasi ulang dari galat backtest (conformal sederhana) agar "biasanya 120–160" benar-benar memuat ~80% kejadian.
   - Dihitung terjadwal tiap malam; layar membaca hasil tersimpan (menjawab latensi).
   - Laporan wajib sebelum Seleksi Tahap 2: tabel WAPE per model per kelompok, cakupan rentang, simulasi kebijakan (Rp ED, minggu kosong, nilai stok) vs cara lama.
4. **Penasihat farmasi:** cari apoteker (UKK/klinik mitra/dosen farmasi) untuk meninjau obat pengganti, OOT, dan SP; dicantumkan di proposal.
5. **Positioning** "kendali obat & uang klinik" — diperiksa dosen pembimbing (mantan direktur keuangan RS).
6. **Model bisnis (draf, perlu dihitung dosen):** lisensi tahunan per klinik bertingkat menurut jumlah pengguna; biaya pemasangan + migrasi; ROI owner dihitung dari penurunan ED & obat kosong.

### 5.9 Asumsi & pertanyaan terbuka
- Persetujuan pengganti beda zat oleh apoteker penanggung jawab saat dokter tidak ada — perlu dicek ke regulasi kefarmasian dan apoteker sungguhan.
- Batas nilai pesanan mendesak (Rp 500.000) — angka contoh.
- Pengaturan "bayar dulu" mengubah state machine spesifikasi — perlu persetujuan penulis spesifikasi.
- Hitung buta stok opname mungkin dirasa lambat oleh klinik kecil — validasi lewat mockup.

---

## Revisi 3 (2 Nov 2026) — jenis fasilitas, mode data, jawaban pertanyaan terbuka

**Temuan baru.** SEDIA juga harus bisa dipakai di UKK kecil (sekolah, pondok pesantren) yang tenaga kesehatannya **hanya satu perawat**, dan nantinya di fasilitas yang melayani pasien umum.

**Pengguna tambahan (asumsi):** Ns. Laila Rahmawati, perawat tunggal UKK pondok. Melayani santri satu per satu, memberi obat bebas, mencatat stok, merujuk bila perlu. Lebih sering memakai HP. Persetujuan pesanan dan selisih stok oleh admin pondok.

**JTBD tambahan:** "Perawat tunggal, saat santri datang: mencatat keluhan dan memberi obat dalam satu layar, tahu obat mana yang boleh diberikan sendiri, supaya santri cepat dilayani dan tidak salah obat."

**Keputusan desain**
1. **Jenis fasilitas** dipilih di langkah pertama Set up klinik: Klinik pratama · UKK sekolah / pesantren · Pos kesehatan perawat. Menentukan menu, peran, dan batas obat bawaan; semuanya masih bisa diubah. Satu kode, bukan aplikasi terpisah.
2. **Pos kesehatan perawat:** menu Antrean, Kasir, Tagihan penjamin, dan Resep & obat dimatikan; satu layar per kunjungan dengan "Selesai & serahkan obat" dan "Rujuk".
3. **Obat keras terkunci** bagi perawat tanpa dokter pendelegasi; jalan keluarnya Rujuk atau Tindakan darurat dengan alasan wajib (menjadi temuan untuk admin lembaga). Narkotika, psikotropika, prekursor tidak pernah bisa. Perlu konfirmasi regulasi (Q24).
4. **Pemisahan tugas tetap berlaku:** perawat tunggal tidak menyetujui pesanan atau selisih stoknya sendiri.
5. **Mode data contoh / Data asli:** fasilitas baru mulai di data contoh (pita kuning, tanpa kiriman keluar); pindah ke data asli dengan PIN pemilik, tidak bisa dibalik.
6. **Format nomor RM** bisa diatur (bawaan `RM-{YY}-{NNNN}`), termasuk memakai nomor lama.
7. **SATUSEHAT/KFA** ditunda ke fase Produk dan hanya wajib bila "Layanan untuk pasien umum" dinyalakan; MVP memakai kamus obat lokal.
8. Jawaban pertanyaan terbuka lainnya: urutan bayar, model tagihan penjamin, dan batas pesanan mendesak bisa diatur; "Beda isi" boleh disetujui apoteker PJ setelah 15 menit dengan alasan; ICD-10 edisi 2019; harga langganan per pasien unik per bulan.

**Audit singkat atas perubahan**
- Rutinitas: perawat tunggal tidak lagi berpindah 4 menu untuk satu kunjungan. ✔
- Beban kognitif: obat yang tidak boleh terlihat terkunci dengan alasan, bukan disembunyikan, jadi perawat tahu harus merujuk. ✔
- Bahasa: "santri", "Rujuk", "Tindakan darurat", "dokter pendelegasi" — perlu diuji apakah "pendelegasi" dipahami perawat (masuk sesi uji).
- Risiko: Tindakan darurat bisa dipakai berlebihan → setiap pemakaian jadi temuan; pantau frekuensinya di pilot.

**Artefak:** mockup v15 (tugas uji 23 dan 24), spesifikasi v1.2 (§5.22, §7.8, §8), design system v2.
