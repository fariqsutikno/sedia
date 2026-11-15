# Audit: prototipe SEDIA UKK (9 Nov) vs kode dan spek repo

> PRD lengkap yang mengikuti prototipe ada di `docs/prd-ukk/` (mulai dari `00-README.md`).

Tanggal: 13 Nov 2026. Hanya membaca, tidak ada yang diubah.

Singkatan sumber:
- **P** = `/home/fariqsutikno/Projects/PLAYIT/sedia-prototipe/` (di luar repo). `P/mockup/aset/sedia.js` memuat semua data contoh dan rumus bersama.
- **R** = repo ini. Mockup lama = `docs/mockup/sedia-mockup.html` (2 Nov, mockup v15).
- `cadangan/` di P hanya berisi cadangan (`halaman-sebelum-gabung-20261109-0258.tgz`, `tur-v1/v3/v4.html`, `pengaturan-sebelum-setup.html`, `sisip.py`). Tidak dibaca isinya.
- `P/mockup/index-lama.html`, `P/mockup/tur.html`, `P/mockup/alternatif/waktu-pesan.html` tidak masuk menu; tidak diaudit rinci.

Batas audit: halaman prototipe dibaca dari sumber HTML/JS, tidak diklik. Tidak ada `.xlsx` yang dibuka. Klaim yang tidak sempat dicek ditandai **belum dicek**.

---

## 1. Ringkasan

1. **Produk menyempit dari "klinik pratama multi-profil" ke "UKK Asrama Putri" dengan dua peran tetap, Perawat dan Keuangan** (`P/docs/analisis-ux.md` Tahap 0; `P/mockup/aset/sedia.js` `PERAN`), padahal R dibangun untuk paket hak akses, profil fasilitas, dan mode layanan (`docs/01-product.md` §2, `web/src/db/schema/orang.ts`, `klinik.ts`).
2. **Kasir, tagihan penjamin, harga jual, resep terpisah, paket hak akses, SATUSEHAT kirim, Temuan 5 aturan dibuang** (`P/docs/analisis-ux.md` A1); Rencana 6, 7, 8 dan sebagian 3–4 di peta rencana kehilangan isinya.
3. **Usulan, Persetujuan, Pesanan, dan Terima barang digabung jadi satu halaman "Belanja obat" dengan berkas bertahap**, ditambah talangan perawat dan foto nota (`P/docs/konsep-solusi.md` §1, `P/mockup/halaman/belanja.html`), menggantikan §5.7–5.10 di `docs/02-flows.md`.
4. **Muncul domain uang baru: anggaran tahunan, dana masuk, talangan, LPJ, revisi anggaran, dan biaya pelayanan per kunjungan** (`anggaran.html`, `biaya.html`, `konsep-solusi.md` §6). Tabel untuk ini belum ada sama sekali di `web/src/db/schema/`.
5. **Rantai hitung pesanan diganti: ROP + cadangan pengaman dengan ketidakpastian lama kirim, isi-sampai-batas, EOQ hanya kelas A, ABC×VEN** (`analisis-ux.md` "Audit rumus"), menggantikan `docs/04-data-rules.md` §7.3 "Monthly order line" dan label "Hampir habis" yang sudah dikodekan di `web/src/lib/rumus/stok.ts:50`.
6. **Pasien jadi buku induk Mahasiswi (NIM `xxxx.yy.zzzz`, asrama, kamar, wali) + pegawai + tamu darurat**, dengan pindai KTM, kios ambil nomor, dan layar TV (`mahasiswi.html`, `kios.html`, `antrean-tv.html`, `sedia.js` `formatNim`).
7. **Pemeriksaan jadi satu layar (tanda vital → keluhan & kode penyakit → obat & tindakan → hasil kunjungan) tanpa dokter dan tanpa Resep & obat terpisah** (`konsep-solusi.md` §4, `pemeriksaan.html`), menggantikan `docs/02-flows.md` §5.3–5.4.
8. **Kartu stok dibuang dari UI prototipe** (`P/docs/rencana-kerja.md` Fase 1 "Buang sisa data klinik: … Kartu stok"), padahal sudah dibangun di R (`web/src/components/stok/KartuStok.tsx`, `app/api/v1/obat/[id]/kartu-stok/route.ts`).
9. **Halaman baru: Katalog (obat, penyakit, pemasok) dan laci profil yang bisa dibuka dari nama mana pun** (`katalog.html`, `konsep-solusi.md` §9.1); menu dan shell R (`web/src/lib/halaman.ts`) tidak punya ini.
10. **Peta model prototipe (`P/model/`) adalah skrip analisis kecil di atas Excel klinik putri, bukan pengganti worker**; worker R (`worker/sedia_worker/`) sudah lebih lengkap, tetapi kelompok penyakit dan nama "5 cara" harus diselaraskan.

---

## 2. Peta halaman

Menu prototipe dari `P/mockup/index.html` konstanta `HALAMAN`. Halaman lama dari `web/src/lib/halaman.ts` dan `docs/03-ui-pages.md` §6.2 (sama dengan menu mockup 2 Nov).

| Halaman prototipe (berkas) | Peran | Dibanding mockup 2 Nov | Kode di R | Rencana |
|---|---|---|---|---|
| Beranda (`halaman/beranda.html`) | Perawat, Keuangan | berubah besar: pengganti "Hari ini"; bagian Kerjakan sekarang · Tugas cepat · Menunggu orang lain · Hari ini · Akan datang (`konsep-solusi.md` §2) | belum (`/hari-ini` hanya di `halaman.ts`, tanpa page) | 3 |
| Pemeriksaan (`halaman/pemeriksaan.html`) | Perawat | berubah besar: antrean + kunjungan dalam satu layar, kode penyakit, obat dari paket, Hasil kunjungan, surat berkop + QR | belum | 3 (+6 untuk antrean) |
| Mahasiswi (`halaman/mahasiswi.html`) | Perawat | berubah besar: pengganti "Pasien"; tab Mahasiswi/Pegawai, Aktif/Alumni/Nonaktif, impor data akademik, kartu berobat QR, wali | belum | 6 |
| Stok & opname (`halaman/stok.html`) | Perawat, Keuangan (tanpa tab opname) | berubah besar: tab Stok · Opname · Riwayat opname; filter "Perlu ditindak"; tanpa Kartu stok; tanpa hitung buta | ada: `web/src/app/(app)/stok/page.tsx` | 1 (sudah), opname di 7 |
| Belanja obat (`halaman/belanja.html`) | Perawat, Keuangan | baru (menggabungkan Usulan pesanan, Persetujuan, Pesanan obat, Terima barang) | belum | 4 + 7 |
| Anggaran & kas (`halaman/anggaran.html`) | Keuangan | baru | belum | tidak ada di peta |
| Biaya pelayanan (`halaman/biaya.html`) | Perawat, Keuangan | baru (tab Ringkasan · Cek keuangan ✦ · Per kunjungan · Persediaan & LPJ) | belum | tidak ada di peta |
| Perkiraan (`halaman/perkiraan.html`) | Perawat, Keuangan | berubah besar: per penyakit + "Artinya untuk UKK" (jumlah obat) + Seberapa tepat + Cara SEDIA menebak; judul "Perkiraan obat" | ada: `web/src/app/(app)/perkiraan/page.tsx` | 2 / 2b (sudah) |
| Laporan (`halaman/laporan.html`) | Perawat, Keuangan | berubah besar: tab Kunjungan & penyakit · Obat & stok · Pertanggungjawaban; Tanya laporan dengan 4 pertanyaan tetap (`laporan.html:248-251`) | belum | 5 |
| Katalog (`halaman/katalog.html`) | Perawat, Keuangan | baru (tab Penyakit · Obat · Pemasok; kata keluhan pemicu, paket saran obat) | belum | 8 (sebagian) |
| Catatan aktivitas (`halaman/aktivitas.html`) | Perawat, Keuangan | berubah kecil–besar: Linimasa/Tabel, pola tidak biasa ✦ "bukan tuduhan", ekspor CSV, isi klinis disembunyikan untuk Keuangan | belum | 4 |
| Pengaturan (`halaman/pengaturan.html`) | Perawat, Keuangan | berubah besar: grup Uang · Pemeriksaan · Antrean & TV · Kalender · UKK & akses · Data & setup awal (`pengaturan.html:143-160`); tanpa penjamin, tarif jual, paket hak akses, kepatuhan | belum | 8 |
| Layar TV antrean (`halaman/antrean-tv.html`) | Perawat | baru (spek lama menolak layar TV untuk UKK: `analisis-ux.md` A1, lalu dihidupkan lagi) | belum | 6 |
| Kios ambil nomor (`halaman/kios.html`) | Perawat | baru | belum | 6 |
| Masuk (login) | — | tidak ada di prototipe; prototipe hanya "Ganti peran (demo)" dan layar "Anda sudah keluar" (`index.html` fungsi `keluar`) | ada: `web/src/app/masuk/` | 1 |
| Laci profil (obat, penyakit, pemasok, orang) | semua | baru, komponen kerangka (`index.html` `laci`, `sedia.js` `profil`) | belum (ada `components/shell/Laci.tsx` untuk Kartu stok, belum dicek apakah bisa dipakai ulang) | — |
| Panduan Eksplorasi (dialog) | semua | baru, khusus demo; pengganti "Coba SEDIA"/"Cara mencoba" | tidak perlu (§13.1) | — |
| Pasien, Antrean | — | **dihapus** (masuk Mahasiswi dan Pemeriksaan) | belum | 6 |
| Resep & obat | — | **dihapus** (masuk Pemeriksaan) | belum | 3 |
| Kasir, Tagihan penjamin | — | **dihapus** | belum | 6, 7 |
| Usulan pesanan, Persetujuan, Pesanan obat, Terima barang | — | **dihapus** (jadi Belanja obat) | belum | 4, 7 |
| Stok opname (halaman sendiri) | — | **dihapus** (jadi tab Stok) | belum | 7 |
| Kartu stok (laci) | — | **dihapus** (`rencana-kerja.md` Fase 1) | ada | 1 |
| Profil saya / Ubah PIN / Bantuan | — | **dihapus** (tidak ada di menu; belum dicek apakah ada di menu akun) | belum | 8 |

---

## 3. Alur dan aturan

| Prototipe | Bertentangan dengan |
|---|---|
| Dua peran tetap; keuangan "penyetuju, merangkap admin" (`analisis-ux.md` Tahap 0; `pengaturan.html:121` `HAK`) | `docs/02-flows.md` §5.18 paket hak akses; `docs/04-data-rules.md` §7.8 profil fasilitas |
| Mahasiswi dan pegawai berobat gratis; tidak ada uang masuk; istilah "biaya pelayanan" (`konsep-solusi.md` §6.1) | §5.5 Kasir, §5.6 Laci kasir, §5.13 Tagihan penjamin, §5.17 Harga jual; §7.3 "Selling price", "Bill split" |
| Keuangan melihat Rupiah; Perawat tidak melihat biaya di Pemeriksaan (`konsep-solusi.md` §4.2 "Biaya") | §7.8 dan §11.6 `lihat_rupiah` per pengguna di mode `lembaga` (aturan berbeda: R menyembunyikan rupiah per pengguna, P per layar) |
| Privasi per peran: keuangan tidak melihat isi kunjungan; kelompok < 5 orang disembunyikan (`konsep-solusi.md` §8) | §11.6 hanya menyebut "clinical content for clinical roles"; aturan kelompok kecil belum ada di R |
| Antrean: dua cara (Ambil nomor di depan / Langsung masuk), keperluan bukan keluhan, Tidak hadir setelah 2 panggilan, darurat mendahului (`konsep-solusi.md` §3; `pengaturan.html:133`) | §5.2 Antrean (per ruang, tombol Lewati) |
| Kunjungan: Tanda vital → Keluhan & kode → Obat & tindakan → Hasil (Pulang / Istirahat + surat / Rujuk); Jeda; Batal kunjungan; Selesai & panggil berikutnya (`konsep-solusi.md` §4.1–4.2) | §5.3 Pemeriksaan (dokter, diagnosa, resep) + §5.4 Resep & obat; §7.4 status Kunjungan (Menunggu → … → Menunggu bayar → Lunas) |
| Obat keras terkunci untuk perawat, muncul sebagai catatan "perlu pelimpahan dokter" (`konsep-solusi.md` §4.2) | §5.22 pos perawat (aturan mirip, tetapi tanpa paket obat per kode penyakit) |
| Stok kurang saat memberi obat: Beri sebagian · Ganti yang sama isinya (centang setuju) · Rujuk · Jumlah di lemari beda? (`konsep-solusi.md` §4.2) | §5.4 serahkan sebagian dan permintaan pengganti ke dokter (status Permintaan pengganti §7.4) |
| Alergi memblokir obat, perlu alasan (`konsep-solusi.md` §4.2) | belum ada di §5.3/§5.4 (belum dicek seluruh 02-flows) |
| Diambilkan teman: hanya obat bebas, maksimal 6 (`pengaturan.html:129,147`) | tidak ada di R |
| Surat keterangan berkop STDI, nomor `SK-UKK/2026/11/0043`, QR verifikasi, "Jangan tulis keluhan", batalkan & terbitkan ulang (`konsep-solusi.md` §4.4) | §7.7 format nomor dokumen (belum dicek apakah ada jenis SK) |
| Kabari wali hanya bila dirujuk/darurat, dengan persetujuan mahasiswi (`mahasiswi.html:306,499`) | tidak ada alur wali di §5 |
| Belanja: satu berkas Draf → Menunggu persetujuan → Disetujui → Dibelanjakan → Diterima → Ditutup; "Setujui semua" + pengecualian (`konsep-solusi.md` §1, §9) | §5.7 Usulan, §5.8 Persetujuan per baris, §5.9 Pesanan, §5.10 Terima; §7.4 status Usulan pesanan dan Pesanan obat |
| Pembeli bawaan = Keuangan; apotek dulu, PBF opsional (`analisis-ux.md` revisi 6; `sedia.js` `PEMASOK`) | §5.9 pesan ke PBF lewat WhatsApp oleh apoteker |
| Talangan perawat = utang ke perawat sampai diganti; tidak ada kas kecil (`konsep-solusi.md` §6.2, jawaban Q11) | tidak ada di R |
| Nota hilang: "Tanpa nota" + alasan + foto; foto nota dibaca otomatis ✦ (`belanja.html:489,565`) | §5.10 Terima barang memakai faktur |
| Anggaran tahunan Jan–Des, dana masuk per pencairan, komitmen, revisi anggaran, LPJ bulanan ditandai Diserahkan (`anggaran.html`, `konsep-solusi.md` §6.2) | tidak ada di R |
| Batas persetujuan pimpinan: bawaan "tidak ada" (`pengaturan.html:128`) | §11.7 pengaju ≠ penyetuju tetap berlaku; batas nilai tidak ada |
| Opname tanpa hitung buta, selisih disetujui Keuangan (`rencana-kerja.md` Fase 1; `stok.html` `RIWAYAT`) | §5.11 Stok opname (blind) |
| Status stok: Hampir habis (cukup < 14 hari) · Pakai dulu (ED ≤ 90 hari) · Lewat ED · Cukup; batch Karantina (`stok.html` `HAMPIR_HABIS_HARI`, `ED_DEKAT_HARI`) | §7.3 "Stock status label": Hampir habis bila `hari_cukup < lama_kirim + 3` (dikodekan di `web/src/lib/rumus/stok.ts:50-51`). Catatan: `analisis-ux.md` R3 mengusulkan Hampir habis = `stok ≤ titik_pesan`, dan mockup memakai 14 hari tetap. Tiga aturan berbeda |
| Rantai hitung pesanan (ROP, cadangan `z√(Lσd²+d²σL²)`, isi_sampai, EOQ kelas A, ABC, VEN, saran tunda N-C dulu) (`analisis-ux.md` "Audit rumus") | §7.3 "Monthly order line" dan dua rumus `cadangan` |
| Mockup memakai rumus sederhana `Z_LAYANAN=1.65`, tanpa variasi lama kirim, jarak belanja 32 hari (`perkiraan.html` blok HITUNGAN; `sedia.js` `JARAK_BELANJA_HARI`) | berbeda dari rantai hitung P sendiri; perlu satu sumber (`rencana-kerja.md` Fase 7 "Worker: satu sumber rumus") |
| Catatan aktivitas: "Pola yang tidak biasa … Bukan tuduhan" ✦ (`aktivitas.html:177`) | §7.5 Temuan & Apresiasi 5 aturan, §5.14 |
| Impor/ekspor dan cadangan dimajukan ke prototipe (`pengaturan.html:158-160`, `mahasiswi.html:400`) | peta rencana menaruhnya di Rencana 8 |
| Tidak ada mode data contoh ↔ asli (`analisis-ux.md` A1) | §7.8.3 mode data; `PitaModeData.tsx` di R |

---

## 4. Data

### 4.1 Ada di prototipe, belum ada di skema R

| Entitas / kolom | Sumber di P | Catatan |
|---|---|---|
| Mahasiswi: NIM `tahun.prodi.urut`, nama, prodi (5 kode), angkatan, asrama, kamar, alergi, kondisi kronis, gol. darah, alamat, tempat/tgl lahir, status Aktif/Alumni/Nonaktif | `sedia.js` `KODE_PRODI`, `MHS`; `mahasiswi.html:410` | Tidak ada tabel pasien di R sama sekali |
| Wali (banyak per mahasiswi): hubungan, nama, HP, urutan, setuju dikabari | `sedia.js` `HUBUNGAN`, `wali` | |
| Pegawai sebagai pasien (`P-014`), tamu darurat | `sedia.js` `PEGAWAI`; `konsep-solusi.md` §5 | `riwayat_kunjungan.kategori_pasien` di R hanya untuk data impor |
| Antrean: nomor seri A/D/W, keperluan, jam, kali panggil, tidak hadir | `sedia.js` `ANTREAN_AWAL` | |
| Kunjungan: tanda vital, keluhan, kode ICD (bisa 2), obat + batch, tindakan, hasil, surat, rujukan | `pemeriksaan.html` | |
| Surat keterangan + QR | `pemeriksaan.html`, `mahasiswi.html:478` | |
| Paket saran obat per kode ICD, kata keluhan pemicu | `sedia.js` `PAKET`, `KODE`; `katalog.html:260-261` | R punya `diagnosa_sinonim` untuk impor, bukan untuk saran di Pemeriksaan |
| Pengganti obat (isi sama) | `sedia.js` `PENGGANTI` | |
| Tindakan, BHP per tindakan, tarif acuan jasa berversi | `sedia.js` `TARIF_AWAL`, `riwayatTarif` | |
| Baris pelayanan per kunjungan (biaya obat, biaya layanan, nilai jasa, penanggung, tanpa diagnosis) | `sedia.js` `PELAYANAN_CONTOH` | |
| Berkas belanja bertahap, item asal `sedia`/perawat, nota (foto, tempat, sumber uang), talangan | `belanja.html` | R `pengadaan.ts` hanya `pemasok` dan `katalog_pemasok` |
| Pemasok: NPWP, cara pesan, cara bayar, hari/jam buka, minimal, cara kirim | `sedia.js` `PEMASOK` | R punya `pemasok` dengan kolom PBF (izin, apoteker PJ, termin, diskon); NPWP dan jam buka tidak ada |
| NPWP lembaga | `belanja.html` "NPWP lembaga belum diisi" | |
| Anggaran tahunan, revisi, dana masuk, LPJ per bulan | `anggaran.html` | |
| Opname: lingkup, hitung per batch, alasan selisih, penyetuju | `stok.html` `RIWAYAT` | R punya jenis mutasi; tabel opname belum ada |
| Lemari (A/B) | `sedia.js` `STOK` | R `obat.rak` setara |
| Pengaturan: batas persetujuan, periode anggaran, diambilkan teman, tujuan rujukan, aturan pakai, cara antre, teks TV, kalender akademik, data UKK & kop | `pengaturan.html:127-135` | R `klinik` hanya profil dasar |
| Cadangan berkala dan riwayat impor | `pengaturan.html:125-126` | |
| VEN, ABC, biaya per pesanan, biaya simpan, tingkat layanan | `analisis-ux.md` "Audit rumus" | Belum ada di mockup juga (belum dicek) |

### 4.2 Ada di R, tidak dipakai di prototipe

| Di R | Berkas | Keterangan |
|---|---|---|
| `paket`, `pengguna.paketId/izinOverride/lihatRupiah/pins/sidebarMini/dokter/apotekerPj` | `web/src/db/schema/orang.ts` | Dua peran tetap cukup |
| `klinik.profilFasilitas`, `modeData`, `modelLayanan`, `apotekerPj*` | `klinik.ts` | Satu jenis fasilitas, tanpa mode data |
| `golongan` (OOT, prekursor, psikotropika, narkotika), `merekFlag`, `formularium`, `kodeKfa` | `obat.ts` | Dibuang di P (`analisis-ux.md` A1); hanya golongan bebas/terbatas/keras |
| `lokasiBatch` gudang/ruang periksa | `obat.ts` | "stok ruang periksa" dibuang |
| `pemasok.jenis` pbf/apotek_rekanan/program, izin, termin, diskon, ongkir | `pengadaan.ts` | Disederhanakan |
| `pengguna.pinHash`, `percobaan_masuk`, `sesi` | `orang.ts` | P tidak punya login; tetap perlu untuk produk (lihat §8) |
| `notifikasi` | `orang.ts` | P punya notifikasi per peran (`index.html` `notif`); bentuk cocok |

### 4.3 Status yang berbeda

- Batch: R `SIAP_PAKAI` … (enum `statusBatch`, `obat.ts`); P memakai Ambil dulu / Pakai dulu / Lewat ED / Karantina (`stok.html`). Nama layar berbeda.
- Kunjungan, Usulan, Pesanan: lihat §3.

---

## 5. AI dan perkiraan

| Hal | Prototipe | `docs/06-ai-spec.md` / desain 12 Nov |
|---|---|---|
| Satuan perkiraan | Kunjungan per **pekan** per penyakit, 12 pekan lalu + 4 ke depan (`perkiraan.html` `N_LALU`, `N_DEPAN`) | Sama: mingguan, h = 1–4 (§14.4; tabel `perkiraan`) |
| Kelompok | 5 kelompok di Perkiraan: Batuk pilek, Demam & nyeri, Maag, Diare, Gatal kulit (`perkiraan.html` `PENYAKIT`); kelompok biaya lain lagi di `sedia.js` `KELOMPOK_PENYAKIT` | 11 kelompok usulan, termasuk Anemia & haid, Luka & cedera, Gigi & mulut (desain 12 Nov §6.3). Tidak sama |
| Lima cara | Cara lama, Rata-rata, Pola musiman (Holt-Winters), Ikut kalender (regresi Poisson), Belajar banyak faktor (LightGBM) (`perkiraan.html` `CARA`) | Kandidat §14.4 di R; Holt-Winters ditambah oleh P (`analisis-ux.md` revisi 6). Holt-Winters sudah ada di `worker/sedia_worker/model.py` (`hw`); pemetaan nama di `tampilan.py` (Q68) |
| Musim hujan / cuaca | Faktor "Musim hujan +12" dan sumber "musim hujan mulai Nov (BMKG Jember)" ditampilkan (`perkiraan.html` `PENYAKIT.ispa.faktor`, `SUMBER`) | Desain 12 Nov §5.3 butir 4: `musim_hujan` **dimatikan** sampai ada 104 minggu data. Bertentangan. Cuaca harian: P sendiri bilang tidak masuk prototipe (`analisis-ux.md` Jawaban 1) |
| Efek kalender | Kartu menyebut "UAS 7 Des: kurang tidur", Ramadan | Desain 12 Nov §5.2: UAS ×0,84 (turun), awal kuliah ×1,22. Arah faktor UAS di mockup tidak didukung data |
| Sebaran angkatan, hari dalam pekan, kasus berulang, ambang tindakan kesehatan (mis. "≥8 kasus sepekan dari kamar berdekatan → lapor musyrifah") | `perkiraan.html` `angkatan`, `hari`, `berulang`, `tindakan` | Tidak ada di R |
| "Artinya untuk UKK": perkiraan jumlah obat dan rupiah, tombol ke Belanja "Isi cepat SEDIA" | `perkiraan.html:401-406` | §6.2: "Group demand appears only as a reason, never as an order quantity". Bertentangan |
| Seberapa tepat | Meleset % per cara + simulasi belanja 26 pekan: SEDIA 13 hari-obat kosong vs cara lama 0 (`perkiraan.html` `SIMULASI_BELANJA`) | Kartu akurasi WAPE + cakupan rentang (§6.2; `KartuAkurasi.tsx`). Simulasi belanja belum tampil di R |
| Data sumber | "Nov 2024 – 8 Nov 2026 · 24 bulan · 5.812 kunjungan" (`perkiraan.html` `SUMBER`) | Desain 12 Nov: 47 minggu nyata + replika. Angka mockup adalah contoh, tidak cocok dengan data nyata |
| Saran ICD-10 dari kata keluhan | Kamus kata per kode di `sedia.js` `KODE`, diatur di Katalog | AI-0 kamus ±210 kunci untuk impor (desain 12 Nov §6); perlu dipakai juga di Pemeriksaan |
| Usulan belanja ✦, kapan memesan, belanja gabungan, pengajuan mendesak | `belanja.html:400-438` | AI-3 (R4) |
| Foto nota → isi otomatis (OCR) ✦ | `belanja.html:489,565` | **Tidak ada** di §14 maupun desain 12 Nov. Komponen AI baru |
| Cek kesehatan keuangan ✦, perkiraan biaya sampai Desember | `biaya.html:187-233` | Tidak ada di R |
| Perkiraan anggaran, "Ikut pola bulan ✦" | `anggaran.html:180,295` | K3 di R hanya disebut; tidak ada spek |
| Pola tidak biasa di aktivitas ✦ | `aktivitas.html:177` | AI-6 Temuan (berbeda nama dan nada) |
| Tanya laporan | Hanya 4 pertanyaan tetap; di luar itu ditolak sopan (`laporan.html:245-251`) | AI-7 LLM → template (§14.8). P tidak menunjukkan LLM sungguhan. Privasi: "datanya dihitung di server UKK" (`konsep-solusi.md` §8) cocok dengan desain 12 Nov §8 |
| Asisten RAG (AI-9) | Tidak ada | Konsep di desain 12 Nov §9 |
| Paragraf "Kenapa bulan ini berbeda" (AI-8) | Diganti "Kenapa?" per baris dan satu kalimat ✦ | AI-8 LLM |
| Pengganti obat | Daftar tetap isi sama (`sedia.js` `PENGGANTI`) | AI-5 aturan atas profil obat |

### Folder `P/model/` vs `worker/`

- Isi: `baca.py` (membaca `data/mentah/Inven Putri_2026.xlsx` sheet "Laporan Pengeluaran Obat"), `peta.py` (regex teks → ICD-10 ±25 aturan, 6 kode EXTRA, regex obat), `bersih.py` (kunjungan = satu pasien per hari; pivot per pekan ISO), `kalender.py` (kalender akademik STDI 2025/26–2026/27 tertulis tangan), `model.py` (5 cara, horizon 4), `backtest.py` (bergulir, latih minimal 20 pekan, WAPE, pilih cara hanya bila mengalahkan "pekan lalu"), `jalankan_backtest.py`, `cek.py` (assert).
- Hubungan: ini prototipe yang lebih tua dan lebih kecil dari pekerjaan R2b (`worker/sedia_worker/diagnosa.py`, `kamus_diagnosa.csv`, `backtest.py`, `model.py`). Kamus R (207 kunci, fuzzy) lebih lengkap dari regex P.
- Perbedaan yang perlu diputuskan: P memakai "pekan lalu" sebagai cara dasar karena belum ada data tahun lalu, latih minimum 20 pekan, Holt-Winters tanpa musiman, LightGBM eksperimen. Desain 12 Nov memakai latih minimum 26 minggu. Belum dicek apakah worker R punya Holt-Winters dan aturan "hanya pakai bila mengalahkan dasar".
- `P/model/` bisa diarsipkan setelah keputusan itu; tidak perlu dipindah ke repo. Folder `data/` di dalamnya berisi Excel nyata dan tidak dibuka.

---

## 6. Dampak ke kode yang sudah ada

| Bagian | Berkas | Yang tidak cocok lagi |
|---|---|---|
| Login | `web/src/app/masuk/`, `server/auth/sesi.ts`, `sandi.ts` | Tetap dibutuhkan, tapi pengguna seed harus jadi Ns. Laila (Perawat) dan Pak Wisnu (Keuangan) (`sedia.js` `PERAN`). PIN (`pinHash`) tidak dipakai P |
| Hak akses | `server/auth/izin.ts` (`izinEfektif`, `menuTerlihat` per profil), `db/schema/orang.ts` `paket` | Diganti dua peran tetap dan tabel hak `pengaturan.html:121`. Logika paket + override bisa dibuang atau diperkecil |
| Shell | `components/shell/Sidebar.tsx`, `TopBar.tsx`, `Hero.tsx`, `PitaModeData.tsx`, `lib/halaman.ts` | Menu 17 halaman → 12 + layar depan, dengan grup (Pelayanan, Obat & uang, Data, Sistem) dan menu bawah HP 4+Menu (`index.html` `GRUP`, `UTAMA_HP`). Pita mode data dibuang. Bilah atas punya tanda Online/Offline dan notifikasi per peran. Kepala halaman: `konsep-solusi.md` §10 bilang kepala berwarna besar dihapus, tetapi arahan terbaru Fariq meminta kembali gaya biru bergradasi. `Hero.tsx` perlu dicek ulang terhadap mockup 9 Nov (belum dicek visual) |
| Laci | `components/shell/Laci.tsx` | Dipakai Kartu stok; P butuh laci profil bertumpuk satu tingkat |
| Stok | `app/(app)/stok/page.tsx`, `components/stok/TabelStok.tsx`, `Urutkan.tsx`, `server/stok/daftar.ts`, `lib/rumus/stok.ts`, `lib/stokParam.ts` | Tab lama Semua · Hampir habis · Pakai dulu · ED ≤ 90 hari diganti filter "Perlu ditindak" dan tab Stok/Opname/Riwayat opname; aturan Hampir habis berbeda (§3); kolom "cukup ±N hari" dan "Pakai/hari" tetap; tombol Mulai opname dan Lapor rusak / ED |
| Kartu stok | `components/stok/KartuStok.tsx`, `app/api/v1/obat/[id]/kartu-stok/route.ts`, `server/stok/kartu.ts` | Dibuang dari UI P. Mutasi tetap dicatat di P (`sedia.js` `catatMutasi`), jadi data dan API bisa tetap, tampilannya diganti panel batch |
| Sapu batch | `app/api/internal/sapu-batch/route.ts`, `server/stok/sapu.ts` | Masih relevan (Lewat ED, Karantina) |
| Perkiraan | `app/(app)/perkiraan/page.tsx`, `components/perkiraan/GrafikPerkiraan.tsx`, `KartuAkurasi.tsx`, `server/perkiraan/` | Judul "Perkiraan kebutuhan" → "Perkiraan"/"Perkiraan obat"; tab 6 kelompok → pilihan penyakit + "Semua"; tambah "Artinya untuk UKK", Cara SEDIA menebak, simulasi belanja. Nama cara harus versi awam |
| Seed | `db/seed/data.ts` | Orang, obat (16 obat P), pemasok (4), nama klinik "UKK Asrama Putri STDI" berbeda dari seed v15 (belum dicek isi seed) |
| Skema | `db/schema/klinik.ts`, `orang.ts`, `obat.ts`, `pengadaan.ts` | §4.2 |
| Worker | `worker/sedia_worker/kelompok.py`, `faktor.py` | Kelompok penyakit dan fitur musim hujan (§5) |

---

## 7. Dampak ke peta rencana

`docs/superpowers/plans/2026-11-02-sedia-peta-rencana.md`

| Rencana | Saran |
|---|---|
| 1 Fondasi + Stok | Revisi kecil: dua peran, menu baru, Stok tanpa Kartu stok, aturan Hampir habis. Bisa jadi "1b" |
| 2 / 2b AI | Tetap. Selaraskan kelompok, musim hujan, nama cara, dan tambah simulasi belanja di layar |
| 3 Pemeriksaan + Resep + Hari ini | Tulis ulang: Pemeriksaan satu layar + Beranda + Mahasiswi + antrean sederhana. Tanpa dokter, tanpa resep terpisah, tanpa PIN OOT. Ambil sebagian Rencana 6 |
| 4 Usulan → Persetujuan → SP + pengawasan | Tulis ulang jadi "Belanja obat" (berkas bertahap, nota, talangan, terima barang). Temuan 5 aturan diganti pola tidak biasa. Ambil Terima barang dari Rencana 7 |
| 5 Laporan + Tanya laporan + offline | Tetap, isi diganti tab baru dan LPJ |
| Baru: Uang | Anggaran & kas + Biaya pelayanan. Belum ada di peta. Usul sesudah Rencana 4 karena butuh nota |
| 6 Pasien + Antrean + Kasir | Kasir dan mode `lembaga` dibuang; sisa (kios, layar TV) bisa digabung ke 3 |
| 7 Penjamin + Pengadaan | Penjamin dibuang; pengadaan pindah ke 4; opname jadi tab Stok |
| 8 Pengaturan + impor + ekspor | Disederhanakan ke grup P; Katalog masuk sini atau ke 3 (paket saran obat dipakai Pemeriksaan). Impor mahasiswi dimajukan |
| 9 Server + sinkronisasi | Tetap; sinkronisasi cloud §15.9 perlu ditanya ulang (P: data tetap di kampus) |

Spek `docs/00-README.md` … `09-open-questions.md` dan `docs/03-ui-pages.md` §0.1 "mockup is the source of truth" menunjuk mockup lama. Perlu ditulis ulang, atau prototipe dijadikan sumber baru. P sendiri merencanakan PRD baru (`rencana-kerja.md` Fase 6, belum dikerjakan).

---

## 8. Pertanyaan untuk Fariq

1. Apakah prototipe 9 Nov sekarang menggantikan spek v1.2 dan mockup 2 Nov sebagai sumber kebenaran untuk kode?
2. Apakah produk benar-benar hanya UKK dengan dua peran, sehingga paket hak akses, profil fasilitas, kasir, dan penjamin boleh dihapus dari kode dan skema?
3. Apakah Kartu stok yang sudah dibangun dibuang, atau disimpan sebagai rincian di panel batch?
4. Aturan "Hampir habis" mana yang dipakai: `lama_kirim + 3` (kode), 14 hari (mockup), atau `stok ≤ titik_pesan` (analisis-ux)?
5. Rantai hitung pesanan baru (ROP, ABC, VEN, EOQ kelas A) mau dibangun penuh, atau cukup versi sederhana di mockup?
6. Faktor musim hujan ditampilkan di mockup tetapi dimatikan di worker; mana yang diikuti?
7. Kelompok penyakit di layar: 5 versi mockup atau 11 versi desain 12 Nov?
8. Apakah Perkiraan boleh menampilkan jumlah obat dan rupiah, padahal spek lama melarang?
9. Apakah foto nota dengan baca otomatis masuk cakupan lomba, mengingat butuh layanan OCR/LLM?
10. Apakah login tetap memakai sandi per pengguna (yang sudah ada), dan PIN dibuang?
11. Anggaran & kas dan Biaya pelayanan dikerjakan sebelum atau sesudah Belanja obat?
12. Bentuk pengumpulan: `rencana-kerja.md` Fase 7 menyebut "React + Vite dari mockup v2", sedangkan R memakai Next.js; tetap Next.js?

---

## 9. Keputusan Fariq (13 Nov 2026)

1. Spek v1.2 (`docs/00`–`09`) dan mockup 2 Nov **tidak dipakai lagi**. Produk dibangun penuh mengikuti prototipe 9 Nov (fitur dan alur). Pertanyaan 1, 2, 3 dan 7 di bagian 8 ikut terjawab: dua peran, Kartu stok mengikuti prototipe, dan kelompok penyakit mengikuti layar prototipe.
2. **Foto nota → isi otomatis masuk cakupan** (pertanyaan 9).
3. **Login tetap kata sandi + PIN** (pertanyaan 10). Kode yang sudah ada (`server/auth/sandi.ts`, `pengguna.pinHash`) dipertahankan.
4. **Anggaran & kas dibangun bersama Belanja obat**, bukan satu sesudah yang lain (pertanyaan 11). Alasannya, persetujuan belanja butuh sisa anggaran, dan anggaran terpakai butuh nota belanja. Satu rencana, satu model data uang.
5. **Pakai React** (pertanyaan 12). Catatan: Next.js yang sudah ada juga React. Belum diputuskan apakah tetap Next.js atau pindah ke React + Vite seperti `rencana-kerja.md` Fase 7.

6. **Hampir habis memakai rumus berbasis data**: `stok_tersedia ≤ titik_pesan` (ROP), bukan 14 hari tetap seperti di mockup (pertanyaan 4).
7. **Rumus pesan versi lengkap** dari `analisis-ux.md` "Audit rumus": cadangan pengaman dengan σd dan σL, ROP, isi-sampai-batas, EOQ kelas A, ABC, VEN, dan urutan tunda saat anggaran kurang (pertanyaan 5).
8. **Faktor musim hujan tetap tampil** (pertanyaan 6). Konsekuensinya: worker harus menghidupkan lagi fitur ini, atau layar menampilkannya sebagai faktor yang belum terbukti. Hasil sesi riset-cuaca perlu dibaca dulu.
9. **Siap dikembangkan ke skala klinik dan dijual.** Prototipe adalah acuan fitur dan alur UKK, tetapi jangan mengunci kode pada satu UKK:
   - Semua tabel tetap berkunci `klinik_id` (sudah begitu di skema sekarang).
   - Peran disimpan sebagai data, dengan dua peran bawaan (Perawat, Keuangan). Jangan menulis `if peran === 'laila'` di kode. Tabel `paket` yang ada bisa disederhanakan, tidak perlu dibuang.
   - Istilah "Mahasiswi", "NIM", "asrama", dan "kamar" sebaiknya jadi label per fasilitas (prototipe sendiri menyebut "santri" lewat satu pengaturan, `analisis-ux.md` Tahap 1). Kolom identitas pasien dibuat umum: nomor identitas + jenis.
   - Fitur klinik (dokter, resep terpisah, kasir, penjamin) **tidak dibangun sekarang**, tetapi kolom dan status yang sudah ada jangan dihapus bila tidak mengganggu.
   - Satu instalasi = satu server LAN per lembaga; sinkronisasi cloud (Rencana 9) tetap dibutuhkan untuk versi jual.

Pertanyaan 8 (Perkiraan menampilkan jumlah obat dan rupiah) mengikuti prototipe: ya.

**Batas audit ini.** Audit ini adalah **daftar perbedaan**, bukan spek lengkap. Saya membaca dokumen prototipe dan sumber JS lewat pencarian kata kunci, bukan setiap elemen, teks tombol, keadaan kosong, dan dialog di 14 halaman. Jadi belum dipastikan "sama persis". Untuk itu perlu satu langkah lagi: **PRD per halaman** yang mengekstrak semua teks, tombol, tab, dialog, keadaan, dan rumus dari tiap berkas `halaman/*.html` dan `aset/sedia.js` (Fase 6 di `rencana-kerja.md`, belum dikerjakan).

## 10. Tambahan ML/AI yang belum dibuat

Yang sudah ada di repo: AI-0 kamus diagnosa untuk impor, AI-1 agregasi, AI-2 perkiraan + backtest, data replika, dan notebook. Yang dibutuhkan prototipe tetapi belum ada:

| # | Yang perlu dibuat | Dipakai di (prototipe) | Hal yang perlu diperhatikan |
|---|---|---|---|
| 1 | **Baca foto nota (OCR)**: tempat beli, obat, jumlah, harga | `belanja.html:489,565` | Butuh penyedia OCR/LLM visi, jadi perlu internet; saat offline, isi manual. Nama obat di nota harus dicocokkan ke katalog (fuzzy, seperti AI-0). Angka yang dibaca wajib diperiksa manusia (ditandai hijau). Simpan foto sebagai bukti LPJ. Perlu eval set nota nyata. Foto tidak boleh memuat data pasien |
| 2 | **Saran kode penyakit saat mengetik keluhan** di Pemeriksaan | `pemeriksaan.html:370`, `sedia.js` `KODE` | Kamus AI-0 sekarang hanya untuk impor. Perlu versi cepat di browser/server, maksimal 3 saran plus "paling cocok". Pilihan perawat jadi data latih kamus |
| 3 | **Paket saran obat per kode** (bukan ML, tapi aturan yang belajar) | `katalog.html:261`, `sedia.js` `PAKET` | Bisa diusulkan dari pasangan diagnosa–obat nyata di data impor. Obat keras tidak pernah masuk saran untuk perawat |
| 4 | **Kebutuhan nyata dari "Beri sebagian" dan "Ganti isi sama"** | `konsep-solusi.md` §4.2 | Permintaan tak terlayani dan obat pengganti harus tercatat, kalau tidak perkiraan obat bias ke bawah saat stok kosong. Kolomnya sudah ada di `agg_pemakaian_harian`; sumber datanya belum |
| 5 | **Rumus pesan baru**: cadangan dengan ketidakpastian lama kirim (σL), isi-sampai-batas, kapan memesan, belanja gabungan, pengajuan mendesak | `belanja.html:423-438`, `analisis-ux.md` "Audit rumus" | Satu sumber rumus untuk worker, web, dan notebook. Lama kirim per tempat beli dihitung dari tanggal Disetujui sampai Diterima. Simulasi ulang wajib: prototipe sendiri menunjukkan SEDIA 13 hari-obat kosong vs cara lama 0 |
| 6 | **Simulasi belanja** (hari kosong, uang tertahan) tampil di layar | `perkiraan.html` `SIMULASI_BELANJA` | Sudah ada `worker/sedia_worker/simulasi.py` (belum dicek isinya). Harga dan ED replika buatan, jadi rupiah hanya ilustrasi |
| 7 | **ABC otomatis + VEN** untuk tingkat layanan dan urutan tunda saat anggaran kurang | `analisis-ux.md` §8 rumus | ABC dari biaya obat 12 bulan; VEN diisi manusia (perlu tinjauan apoteker) |
| 8 | **Perkiraan biaya dan anggaran per bulan** sebagai rentang (bawah–tengah–atas), "cukup sampai bulan X", usulan anggaran tahun depan, "Ikut pola bulan" | `biaya.html:233`, `anggaran.html:180,295` | Turunan perkiraan kunjungan × biaya obat rata-rata per kelompok. Butuh harga beli nyata; belum ada di data impor |
| 9 | **Peringatan lonjakan dan wabah**: diare beberapa hari di atas biasa, gatal per kamar, batuk dari kamar berdekatan | `perkiraan.html` `tindakan`; `konsep-solusi.md` §12 | Bendera outlier sudah disimpan (desain 12 Nov §5.3 butir 6) tetapi belum jadi peringatan. Data per kamar adalah data kesehatan: hanya untuk perawat |
| 10 | **Rincian per angkatan, hari dalam pekan, kunjungan berulang 30 hari** | `perkiraan.html` `angkatan`, `hari`, `berulang` | Hitungan biasa, bukan model, tetapi perlu tabel agregat baru. Aturan kelompok < 5 orang untuk Keuangan |
| 11 | **Cek kesehatan keuangan** ✦ | `biaya.html:187-210` | Aturan atas angka uang; perlu daftar aturan tertulis |
| 12 | **Pola tidak biasa di Catatan aktivitas** ✦ (pengganti Temuan) | `aktivitas.html:177` | Aturan + ambang 90 hari (AI-6), dengan kata "bukan tuduhan" |
| 13 | **Tanya laporan** | `laporan.html:245-261` | Prototipe hanya 4 pertanyaan tetap. AI-7 (LLM → templat) tetap; perlu daftar templat yang sama dengan isi Laporan baru, termasuk LPJ |
| 14 | **Kelompok penyakit, nama cara, dan Holt-Winters diselaraskan** | `perkiraan.html` `CARA`, `PENYAKIT` | Worker memakai kelompok desain 12 Nov; layar prototipe 5 kelompok. Holt-Winters ada di worker (`model.py`, kode `hw`). Sejak 15 Nov pemetaan kode model → nama cara, 8 kelompok worker → 5 kelompok layar, dan mode Dasar/AI ada di `worker/sedia_worker/tampilan.py` (Q68, diputuskan 15 Nov); mode tersimpan di `model_registry.metrics.mode` |
| 15 | **Faktor cuaca / musim hujan** | `perkiraan.html` `SUMBER` | Worker mematikan `musim_hujan` sampai ada 104 minggu data. Sesi [riset-cuaca](#local_e82c513a-3276-48f3-b17c-e37c0a0b9bfd) sedang meneliti ini; hasilnya belum dibaca di audit ini |
| 16 | **Perkiraan obat per obat** ("Artinya untuk UKK", Isi cepat SEDIA) | `perkiraan.html:401-406` | Spek lama melarang; prototipe memakainya. Turunan dari #5 |
