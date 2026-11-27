# Pemeriksaan

- Berkas sumber: `sedia-prototipe/mockup/halaman/pemeriksaan.html` (575 baris). Data bersama: `mockup/aset/sedia.js` (295 baris).
- Peran yang boleh: **hanya `laila` (Perawat, "Ns. Laila")**. Sumber: `index.html:137` (`HALAMAN`, kolom peran = `'laila'`). Keuangan (`sari`, "Pak Wisnu") tidak punya menu ini dan tidak boleh membuka rutenya.
- Grup menu: **Pelayanan** (`index.html:150`, `GRUP`). Di HP, menu bawah perawat: Beranda, Pemeriksaan, Stok, Belanja (`index.html:151`).
- Rute Next.js usulan: `/pemeriksaan`.
- Cara baca nomor baris: `:NNN` tanpa nama berkas = `pemeriksaan.html`. Berkas lain ditulis lengkap (`sedia.js:NNN`).
- Prototipe memakai varian `B` saja (`S.varian='B'`, `:266`). Tidak ada tombol pengganti varian. Varian A (tiga kolom, profil di kolom kanan) hanya sisa kode; **jangan dibangun**.

## 1. Tujuan dan JTBD

Satu layar untuk melayani mahasiswi dari antrean sampai kunjungan selesai. Perawat memanggil, mencatat tanda vital, keluhan, kode penyakit, obat, tindakan, hasil kunjungan, lalu menerbitkan surat bila perlu.

| Kode | Pekerjaan | Dipenuhi oleh |
|---|---|---|
| P1 | Catat kunjungan cukup dengan memindai KTM; catatan pemakaian obat terbentuk dari kerja harian | Tombol Pindai KTM, kotak cari, `selesai()` mengurangi stok per kunjungan (`:512`) |
| P2 | Tahu batch mana dipakai dulu | `SEDIA.kurangiStok` mengambil batch ED terdekat dulu (`sedia.js:157-159`). Layar tidak menampilkan nomor batch |
| P3 | Obat kosong: tahu pengganti atau rujuk | Baris kuning stok kurang, tombol Ganti, pengganti saat alergi (`:395-399`) |
| P6 | Mengabari wali saat dirujuk | Kotak centang "Kabari wali" (`:426`). Prototipe hanya menyimpan pilihan, tidak mengirim apa pun |
| P8 | Saran kode penyakit dari kata sehari-hari | `kodeBox()` (`:362-372`) |
| P9 | Memanggil sesuai urutan, adil | Panel Antrean, tombol Panggil, Lewati |
| K5 | Biaya kunjungan tercatat otomatis | `SEDIA.tambahPelayanan` menulis satu baris pelayanan (`:514`) |
| Diwakilkan | Obat diambilkan teman (`konsep-solusi.md` §4, keputusan pemilik di `pengaturan.html:147`) | Dialog "Obat diambilkan teman" |

Sumber konsep: `konsep-solusi.md` §3 (Antrean), §4 (Pemeriksaan), §5 (jenis pasien), §8 (privasi), §11 (kosakata), §12 (kasus tepi). Kosakata wajib di layar perawat: "Diagnosis (ICD-10)" (keputusan Fariq 27 Nov 2026, menggantikan "Kode penyakit" di prototipe; lihat `docs/riset-kewenangan-klinis.md` §2.3); "Hasil kunjungan"; "Dilewati" (prototipe memakai "Dilewati", konsep §11 menyebut "Tidak hadir". **Tulis versi prototipe**).

## 2. Tata letak

Kepala biru bergradasi (`.hero`) di atas, lalu `grid` dua kolom (`:51-55`).

| Lebar | Susunan |
|---|---|
| Laptop (> 1100px) | Kolom kiri 320px = panel **Antrean hari ini**. Kolom kanan (sisa lebar) = panel kunjungan. Kolom profil disembunyikan (`.vB .kolProfil{display:none}`, `:55`). Profil dibuka sebagai laci bersama lewat tombol "Profil & riwayat" |
| 761–1100px | Kolom kiri 300px, kanan sisa (`:206`) |
| HP (≤ 760px) | Satu kolom (`:209`). Muncul **bilah tab lengket** di atas (`.hpnav`, `:210`): Antrean (dengan jumlah) · Sedang diperiksa / Periksa · Profil. Hanya satu panel tampil sesuai tab (`.hp-antre`, `.hp-periksa`, `.hp-profil`, `:211-214`). Tab Profil mati bila belum ada yang diperiksa. Tab Profil menampilkan profil sebaris (`profil()`) di kolom profil (`:214`) |
| HP, bilah aksi | Bilah **Jeda / Batalkan / ringkasan / Selesai** menjadi tetap di dasar layar (`position:fixed`, `:218-219`). Ringkasan (`#ringkas`) disembunyikan. Tombol utama melebar |
| HP, lain-lain | Padding `.wrap` 10px 12px 90px. Isian tanda vital 2 kolom (bukan 4). `.duakol` (Obat | Tindakan) dan `.hasilK` (pilihan hasil) jadi 1 kolom. Tombol Pindai KTM dan Darurat memanjang sama lebar; kotak cari satu baris penuh. Tinggi sentuh minimal 44px untuk chip, tombol kecil, tombol × (`:216-217`). Baris hasil cari: tombol Periksa dan Diambilkan teman turun ke baris sendiri (`:223`). Kotak "Lanjutan" 1 kolom di bawah 560px (`:229`) |
| Lengket | Hanya kartu profil yang `sticky` (`:63`); di HP `static` |
| Bilah aksi di laptop | `position:sticky; bottom:0` di dalam kartu kunjungan (`:141`) |

Urutan vertikal kartu kunjungan: pita (Diwakilkan / Darurat, bila ada) → kepala pasien → baris "Terakhir …" → ① Tanda vital → ② Keluhan dan penyakit → ③ Obat dan tindakan (dua kolom) → ④ Hasil kunjungan → bilah aksi.

Tinggi huruf dasar 14px, baris 22px, font Manrope (judul/UI) dan Open Sans (surat). Radius kartu 22px.

## 3. Isi per bagian

Warna pakai token (`:9-16`): biru `#1F6FEB`, hijau-toska SEDIA `#0E7369` (selalu dengan tanda ✦), hijau beres `#1A7239`, kuning `#8A5300` di latar `#FFF2D9`, merah `#B3261E` di latar `#FCE8E6`, abu `#ECEFF2` teks `#5B6875`.

Kelas chip status (`:74`): `t-ok` hijau · `t-kuning` kuning · `t-merah` merah · `t-biru` biru muda · `t-abu` abu · `t-ai` hijau-toska.

### 3.1 Kepala halaman (`kepala()`, `:298-303`)

- Judul: **Pemeriksaan**.
- Sub: `${n} menunggu · ${jumlahSelesai} selesai hari ini · cara antre: ambil nomor di meja depan`. `n` = jumlah antrean menunggu. Kalimat "cara antre: …" tertulis tetap; versi asli mengikuti Pengaturan › Cara antre (`pengaturan.html:154`).
- Kotak cari: ikon kaca pembesar, `type=search`, placeholder `Cari nama, NIM, atau kamar mahasiswi… (tekan /)`, tinggi 48px.
- Tombol putih **Pindai KTM** (ikon pindai), `title="Pindai KTM mahasiswi di depan Anda"`.
- Tombol putih bergaris merah **Darurat** (ikon plus), `title="Layani tanpa antre"`.

### 3.2 Hasil cari (`hasilCari()`, `:305-308`)

- Muncul bila isi cari ≥ 2 karakter (setelah `trim`).
- Kepala daftar: bila ada hasil `Dari ${MHS.length (format id-ID)} mahasiswi dan ${PEGAWAI.length} pegawai · ↑↓ lalu Enter`; bila kosong `Tidak ditemukan. Coba NIM atau pindai KTM.`
- Satu baris per orang (maks 8). Baris terpilih (indeks `qSel`) berlatar biru muda.
- **Mahasiswi**: nama tebal, chip merah `alergi` bila ada, baris kecil `${nim} · Kamar ${kamar} · ${prodi}`. Tombol utama kecil: `Panggil ${nomor}` bila orang itu sudah di antrean menunggu, selain itu `Periksa`. Tombol kedua: ikon teman + `Diambilkan teman`.
- **Pegawai**: satu tombol penuh: nama tebal, chip alergi bila ada, baris kecil `prodi` (jabatan). Chip kanan: `di antrean ${nomor}` (biru) bila ada di antrean, selain itu `Datang sendiri` (abu).
- Cocok bila `nama` mengandung kata cari (huruf kecil), atau `nim` mengandung kata cari, atau `kamar` sama persis (huruf kecil) (`:304`). Cari ke seluruh mahasiswi lalu pegawai (termasuk tamu yang pernah dibuat).

### 3.3 Panel Antrean hari ini (`panelAntre()`, `:314-322`)

- Judul **Antrean hari ini**. Di kanan judul, tombol kecil biru `Panggil ${nomorTeratas}` hanya bila ada yang menunggu dan belum ada yang diperiksa.
- Kartu **SEDANG DIPERIKSA** (bingkai biru 2px) bila ada: huruf kecil tebal biru `SEDANG DIPERIKSA`, lalu `${nomor} · ${nama}`.
- Segmen tiga tab, masing-masing dengan lencana jumlah: **Menunggu** · **Selesai** · **Dilewati**. Tooltip (`title`) isi panel:
  - Menunggu: `Sudah ambil nomor, belum dipanggil. Urut menurut nomor.`
  - Selesai: `Sudah diperiksa hari ini. Ketuk untuk melihat atau mencetak ulang surat.`
  - Dilewati: `Dipanggil 2 kali tidak datang. Bisa dipanggil lagi kapan saja.`
- **Tab Menunggu**: tiap baris = kotak nomor (46×40, biru muda; baris teratas bergradasi biru bila belum ada yang diperiksa) + nama tebal + chip `alergi` + `${keperluan} · ${menit} mnt` (kecil, abu). Di kanan tombol tanpa bingkai **Lewati** (`title="Dipanggil tidak datang"`). Kosong: kotak abu `Tidak ada yang menunggu.`
- **Tab Selesai**: tiap baris = kotak hijau `✓` + nama tebal + `${jam} · ${namaPenyakit1, namaPenyakit2}${' · surat' bila istirahat}${' · dirujuk' bila rujuk}`. Urutan: terbaru di atas. Kosong: tidak ada teks (prototipe tidak menyediakan, lihat 13).
- **Tab Dilewati**: tiap baris = `**${nomor}** ${nama}` + `dipanggil 2×, tidak datang` + tombol **Panggil lagi**. Kosong: `Tidak ada.`
- Lama menunggu (`menunggu(jam)`, `:278`): `max(1, (9×60 + menitKini) − (jam×60 + menit))` menit, dari jam daftar `HH.MM`. `menitKini` awal 16 (jam demo 09.16).
- Urutan Menunggu: urut nomor (susunan larik antrean). Dijeda masuk paling atas (`unshift`).

### 3.4 Kartu "BERIKUTNYA" (belum ada yang diperiksa, `:326-328`)

- Antrean kosong: kartu `Antrean kosong` (judul h2) + `Cari nama di atas atau pindai KTM bila ada yang datang.`
- Ada antrean: huruf kecil tebal abu `BERIKUTNYA`; avatar inisial (dua huruf pertama dari kata nama); `h2` `${nomor} · ${nama}` (20px); baris kecil `${keperluan} · menunggu ${n} menit · Kamar ${kamar} · ${prodi}`; tombol biru `Panggil ${nomor}`.
- Chip: merah `Alergi: ${alergi}` bila ada, selain itu hijau `Alergi: tidak ada`; kuning `${kondisiKronis}` bila ada.
- Kotak `ket`: `Terakhir ${tanggal}: <b>${namaPenyakit}</b> · ${obat}` dari riwayat terbaru, atau `Belum pernah berobat ke UKK.`

### 3.5 Kepala kartu kunjungan (`:329-335`)

- Pita **DIWAKILKAN** (abu): `DIWAKILKAN · obat diambilkan oleh <b>${namaPengambil}</b> (kamar ${kamarPengambil}) · hanya obat bebas, tanpa surat`.
- Pita **DARURAT** (gradasi merah muda): `DARURAT · dilayani tanpa antre` + ` · tamu` bila tamu.
- Avatar inisial; baris kecil `${nomor} · ${keperluan}`; `h2` nama (20px); baris kecil: mahasiswi `NIM ${nim} · Kamar ${kamar} · ${prodi} ${angkatan}`; pegawai/tamu hanya `${prodi}` (jabatan/keterangan).
- Chip: merah `Alergi: ${alergi}`; atau hijau `Alergi: tidak ada` (tidak tampil untuk tamu); kuning kondisi kronis; abu `${n} kunjungan sebelumnya` bila ada riwayat; tombol kecil **Profil & riwayat** (bukan untuk tamu).
- Kotak `ket` bila ada riwayat: `Terakhir ${tgl}: <b>${namaPenyakit}</b> · ${obat}` + ` · ${hasil}` bila hasil bukan `—`.

### 3.6 ① Tanda vital (`:337-341`)

- Judul `1 · Tanda vital`; sub abu `bila perlu, boleh dilewati`. Untuk kunjungan diwakilkan, seluruh isian diganti sub `tidak diukur, yang sakit tidak datang`.
- Empat isian teks (`inputmode=decimal`): `Suhu °C` (contoh `36,8`) · `Tensi` (`110/70`) · `Nadi /menit` (`80`) · `Napas /menit` (`18`).
- Tombol tanpa bingkai `+ SpO₂, gula darah, berat, skala nyeri` membuka baris kedua: `SpO₂ %` (`98`) · `Gula darah` (`110`) · `Berat kg` (`50`) · `Skala nyeri 0–10` (`3`).
- Peringatan merah di bawahnya (lihat 8).

### 3.7 ② Keluhan dan penyakit (`:343-347`, `:362-372`)

- Judul `2 · Keluhan dan penyakit`; sub `boleh lebih dari satu`.
- Kotak **Lanjutan** (lihat 3.9) di atas, kecuali diwakilkan atau tidak ada kunjungan ≤ 30 hari.
- Label: `Keluhan, dengan kata-kata mahasiswi` (diwakilkan: `Keluhan menurut cerita teman`). Textarea, placeholder `mis. demam sejak semalam, batuk, tenggorokan sakit`.
- Chip cepat (10): `+ demam`, `+ batuk`, `+ pilek`, `+ pusing`, `+ nyeri haid`, `+ maag`, `+ diare`, `+ gatal`, `+ luka`, `+ mual` (`:244`). Ketuk menambah kata ke keluhan: bila keluhan kosong = kata itu; bila ada = isi lama (spasi akhir dibuang) + `, ` + kata.
- Peringatan merah hanya untuk kunjungan diwakilkan bila keluhan cocok `KELUHAN_BERAT`: `Keluhan terdengar berat. Minta yang sakit datang sendiri, atau minta musyrifah menengok ke kamar.`
- Label `Penyakit (kode untuk laporan)`.
  - Belum dipilih: kotak `ket` `Belum dipilih. Ketuk salah satu di bawah; ketuk lagi untuk membatalkan. Yang pertama dipilih menjadi penyakit utama.`
  - Sudah dipilih: kapsul per kode `${i==0?'Utama: ':''}${namaUKK} <kode>`. Kapsul pertama bergradasi biru tua teks putih. Kapsul kedua dan seterusnya punya tombol `↑` (`title="Jadikan utama"`) dan `×` (`title="Hapus"`); kapsul pertama hanya `×`.
- Baris kendali: kiri `✦ Saran SEDIA` (chip `t-ai`) + ` yang cocok dengan keluhan ditaruh paling depan` bila ada kode yang cocok dengan keluhan; selain itu teks abu `Urut dari yang paling sering di UKK ini`. Kanan: kotak cari `Saring: nama atau kode…` (lebar maks 220px).
- Grid ubin kode (kolom otomatis min 170px, tinggi maks 260px, gulir): semua 20 kode. Ubin = nama UKK tebal + `${kode} · ${namaMedis}`. Gaya: terpilih = bingkai biru 2px latar biru muda; cocok keluhan = bingkai hijau-toska muda latar `t-ai`; lainnya putih.
- Kosong (hasil saring nihil): `Tidak ada yang cocok. Pilih <b>Belum pasti (R69)</b> lalu koreksi nanti.`

### 3.8 ③ Obat dan tindakan (`:349-350`)

Judul `3 · Obat dan tindakan`; sub `keduanya boleh diisi bersamaan`. Dua kolom: **Obat** kiri, **Tindakan** kanan.

**Kolom Obat (`obatBox`, `:385-405`)**
- Judul `Obat` (tebal); di kanan `${n} obat` bila ada.
- **Kartu ✦ SARAN SEDIA** (latar hijau-toska) tampil bila ada saran paket atau ada obat paket yang kena alergi:
  - Label: `✦ SARAN SEDIA untuk ${namaKode1 + namaKode2}`.
  - Baris saran: `${namaObat} ${jumlah}` dipisah koma. Tambahan kecil: ` (isi sama, stok ${namaPendek} kurang)` bila diganti isi sama; atau ` (stok ${n})` bila stok < jumlah. Tombol **Tambahkan** di kanan.
  - Per obat paket yang kena alergi: kotak merah kecil: ikon segitiga + `${namaObat} tidak disarankan: alergi ${alergi}.` lalu ` Pengganti:` diikuti tombol `+ ${nama} · stok ${n}` per pengganti, atau ` Tidak ada pengganti di lemari; cari obat lain atau rujuk.`
  - Catatan kaki kecil abu: `Dari kebiasaan UKK ini. Periksa sebelum memberi.`
- Kotak cari obat: placeholder `Cari obat untuk ditambahkan… (mis. para, ambro)`. Daftar hasil mengambang (maks 8): nama tebal + `stok ${n} ${satuan}`; chip merah `Alergi ${alergi}` (ikon segitiga) bila kena; chip golongan:
  - bebas: `Obat bebas` (hijau), bebas terbatas: `Bebas terbatas` (biru), keras: ikon gembok + `perlu pelimpahan dokter` (merah).
  - Obat yang dikunci (keras, atau bukan bebas pada kunjungan diwakilkan): tombol nonaktif; chip golongan diganti ikon gembok + `bukan obat bebas · diwakilkan` bila bukan keras.
  - Obat yang kena alergi tetap bisa diketuk (diblokir kemudian).
  - Kosong: `Tidak ada. Cek ejaan atau nama dagang.`
- Daftar kartu obat (`okartu`): baris 1 = nama tebal · stepper `−  n  +` · satuan · tombol tong sampah (`aria-label="Hapus ${nama}"`). Baris 2 = `<select aria-label="Aturan pakai">` berisi lima aturan. Baris 3 = peringatan (3.8.1).
- Kosong: `Belum ada obat. Boleh kosong bila hanya tindakan atau edukasi.`

**3.8.1 Peringatan di kartu obat (`:395-399`)**
- Alergi (merah): `Alergi ${alergi}. Obat ini tidak boleh diberikan.` + tombol pengganti (maks 2) + tombol merah **Hapus obat ini**.
- Stok kurang (kuning; hanya bila tidak alergi dan jumlah > stok): `Stok tinggal ${stok} ${satuan}, kurang ${jumlah − stok}.` + tombol **Beri ${stok} saja** (hanya bila stok > 0) + tombol pengganti (maks 2) + tombol tanpa bingkai **Masukkan ke usulan belanja**.
- Tombol pengganti: `Ganti ${namaObat}${' (isi sama)' bila isi sama} · stok ${n}`. Daftar pengganti = obat isi sama dulu, lalu pengganti fungsi (`PENGGANTI`); hanya yang stok > 0, boleh, tidak alergi, dan belum ada di kartu.

**Kolom Tindakan (`tindakanBox`, `:414-417`)**
- Judul `Tindakan`; sub `Yang dikerjakan perawat di ruang UKK. Ketuk untuk memilih.`
- Chip: tujuh tindakan baku (`Kompres`, `Rawat luka`, `Nebulizer`, `Cek gula darah`, `Cek tensi ulang`, `Istirahat di ruang UKK`, `Edukasi`) lalu tindakan lain yang diketik. Terpilih = biru penuh teks putih dengan awalan `✓ `.
- Baris isian: `Tindakan lain… (mis. ganti perban)` + tombol kecil **Tambah** (Enter juga menambah). Yang ditambah ikut terpilih.
- Textarea `Catatan perawat (opsional, hanya terlihat perawat)`.

### 3.9 Kotak Lanjutan (`lanjutBox`, `:549-574`)

Muncul bila ada kunjungan terakhir berkode dan umurnya ≤ `BATAS_LANJUT_HARI` (30) hari, dan bukan kunjungan diwakilkan. Tiga keadaan:
1. **Belum dijawab**: kotak biru muda. Judul `Lanjutan kunjungan ${tgl}?` di kiri, di kanan `${kapan}`. Baris `Kemarin` + ringkasan `<b>${namaPenyakit}</b> (${kode}) · ${obat} · ${hasil atau 'kembali beraktivitas' bila —}`. Baris `Jawab`: tombol **Ya, lanjutan** dan **Bukan, keluhan baru**.
2. **Keluhan baru**: `Keluhan baru, bukan lanjutan ${tgl}.` + tombol tanpa bingkai **Ubah** (kembali ke keadaan 1).
3. **Lanjutan**: chip biru `Lanjutan` + `dari ${kapan}`; tombol tanpa bingkai **Bukan lanjutan**. Baris `Kemarin` (ringkasan sama). Baris `Kondisi sekarang`: tiga chip **Membaik** · **Sama saja** · **Memburuk** (`aria-pressed`). Baris `Obat kemarin`: ringkasan obat atau `Tidak ada`; di kanan tombol **Pakai lagi**, atau chip hijau `Sudah ditambahkan` bila semua obat sudah ada di kartu. Bila Memburuk: kotak merah `Memburuk setelah diobati: pertimbangkan rujuk (bagian 4).`
- `kapan` = `kemarin` bila selisih ≤ 1 hari; selain itu `${tgl}, ${n} hari lalu`.
- Label baris tetap `Kemarin` walau kunjungan beberapa hari lalu.

### 3.10 ④ Hasil kunjungan (`hasilBox`, `:421-426`)

Judul `4 · Hasil kunjungan`.

**Biasa** (tiga kartu radio, bawaan `kembali`):
| Nilai | Judul | Keterangan |
|---|---|---|
| `kembali` | Kembali beraktivitas | Kuliah/asrama seperti biasa |
| `istirahat` | Istirahat di asrama | Dengan surat keterangan untuk dosen |
| `rujuk` | Dirujuk | Ke puskesmas, klinik, atau RS |

- Istirahat: baris `Surat istirahat` + stepper `−  n  +` (1–3, bawaan 1) + `hari` + tombol kecil **Lihat surat**.
- Rujuk: dua kolom. `Tujuan` (pilihan: Puskesmas Sumbersari, Klinik Pratama Al-Huda, RS Citra Husada, IGD RSD dr. Soebandi; bawaan yang pertama) dan `Alasan (wajib)` (placeholder `mis. demam 3 hari, suhu 39,5`). Kotak centang (bukan untuk pegawai/tamu): `Kabari wali (${Hubungan Nama, ...} atau 'belum ada kontak')` + chip hijau `mahasiswi sudah setuju` atau kuning `tanyakan persetujuan mahasiswi dulu`. Tombol kecil **Lihat surat rujukan**.

**Diwakilkan** (dua kartu, bawaan `cukup`):
| Nilai | Judul | Keterangan |
|---|---|---|
| `cukup` | Cukup obat | Diantar teman ke kamar |
| `datang` | Minta datang sendiri | Bila belum membaik dalam 1–2 hari |
- Kotak `ket`: `Surat istirahat dan rujukan hanya bisa setelah yang sakit diperiksa langsung.`

### 3.11 Bilah aksi (`:354-355`)

Kiri: tombol **Jeda**, tombol tanpa bingkai merah **Batalkan**. Kanan: ringkasan kecil (`ringkas()`) + tombol biru utama `Selesai & panggil ${nomorBerikut}` (bila masih ada antrean) atau `Selesai`.
- Ringkasan: gabungan dengan ` · `: `${namaPenyakit, ...}` atau `penyakit belum dipilih`; `${n} obat` bila ada; `${n} tindakan` bila ada.

### 3.12 Profil inline (`profil()`, `:429-457`)

Dirender sebagai kartu lengket di kolom profil. Di laptop varian B kolom ini disembunyikan; **hanya terlihat di HP (tab Profil)**. Di laptop, perawat membuka profil lewat laci bersama (`SEDIA.profil('orang', nim)`, `sedia.js:249`), yang memuat halaman Mahasiswi (lihat PRD Mahasiswi). Cabang `S.laci` (laci lokal `:291`) tidak pernah aktif (`S.laci` tidak pernah `true`).
- Tamu: `<h2>Tamu</h2>` + `Tamu hanya dilayani lewat Darurat; tidak ada buku induk.`
- Kepala: avatar 60px, nama (18px), `Mahasiswi · ${prodi} ${angkatan}` (pegawai: `${prodi}`). Chip: merah `Alergi ${a}` per alergi atau hijau `Tidak ada alergi`; kuning kondisi kronis; abu `${n} kunjungan`.
- Blok **Data mahasiswi** (pegawai: **Data pegawai**), tombol pena (`title`/`aria-label` `Ubah`; saat mengubah `Simpan` dengan ikon centang):
  - Mahasiswi: NIM · Angkatan · Program studi (penuh) · Asrama · Kamar · Tempat, tanggal lahir (penuh) · Alamat rumah (penuh).
  - Pegawai: NIP · Jabatan (penuh). Kolom kosong tampil `—`. NIM/NIP tidak bisa diubah.
- Blok **Kesehatan** (pena): Alergi obat (chip merah; saat ubah: kapsul merah dengan `×`, kotak `Ketik nama obat…` dengan daftar saran `DAFTAR_ALERGI`, tombol **Tambah**; kosong `Belum ada.` / `Tidak ada`), Golongan darah, Penyakit menahun.
- Blok **Kontak wali** (pena; tidak untuk pegawai): tiap kontak: nama dengan sapaan (`namaWali`), chip abu hubungan, chip biru `utama` bila pertama dan ada lebih dari satu, nomor HP; tombol **Telepon** dan **WhatsApp**. Saat ubah: Hubungan (pilihan `HUBUNGAN`, `Pilih…` bila kosong), No. HP (`08xx-xxxx-xxxx`, `Nomor belum lengkap` merah bila tak sah), Nama (awalan sapaan dari hubungan; placeholder `Nama tanpa sapaan`), tombol **Jadikan utama** (bila bukan yang pertama), **Hapus**, dan **+ Tambah kontak**. Kosong: `Belum ada kontak.` Kaki: `Mahasiswi setuju wali dikabari saat dirujuk/darurat.` atau kuning tebal `Belum ada persetujuan mahasiswi untuk mengabari wali.`
- Blok **Riwayat berobat** (3.13).
- Pegawai: kotak `Pegawai berobat ditanggung kampus, tidak ditagih.`

### 3.13 Riwayat berobat (di dalam profil)

- Tiga saringan: `Hasil kunjungan` (Semua · Kembali beraktivitas · Istirahat (surat) · Dirujuk), `Penyakit` (Semua + penyakit yang pernah ada), `Tanggal` (Semua waktu · 30 hari terakhir · 3 bulan terakhir · Setahun terakhir).
- Baris ringkasan `${tampil} dari ${total} kunjungan` + tombol **Hapus filter** bila ada saringan.
- Baris linimasa (bisa dibuka): `${Hari}, ${tglPanjang} · pukul ${jam}`, `<b>${penyakit}</b> ${kode}`, chip `Diwakilkan` (abu) bila diwakilkan, chip hasil, obat; panah ▾/▴.
  - Chip hasil: surat → `Istirahat ${n} hari` (biru); rujuk → `Dirujuk ke ${tujuan}` (kuning); `Diminta datang` (kuning); selain itu `Kembali beraktivitas` (hijau).
- Detail terbuka (pasangan label-nilai): Keluhan (`—`), Tanda vital (`Tidak diukur`), Penyakit `${nama} (${kode})`, Obat, Tindakan (`—`), Hasil (`Kembali beraktivitas` bila `—`), Alasan rujuk (bila ada), Diambilkan oleh `${nama} (tidak diperiksa langsung)` (bila diwakilkan), Perawat (`Ns. Laila` bawaan). Tombol **Lihat surat istirahat** / **Lihat surat rujukan** bila hasil bukan kembali.
- Kosong: `Belum pernah berobat ke UKK.` / `Tidak ada kunjungan yang cocok.`
- Jam kunjungan lama yang tak tercatat: dibuat tetap dari tanggal (`jamRiw`, `:468`). Itu data contoh; versi asli selalu punya jam.

### 3.14 Dialog surat (`suratHtml`, `:480-492`, `:527-528`)

Kertas A4 (rasio 1414:2000) berkop `kop-stdi.png`; ukuran huruf mengikuti lebar kertas.
- Pojok kanan atas: `UNIT KESEHATAN KAMPUS` + baris kecil emas `Asrama Putri`.
- **Surat istirahat**: judul `SURAT KETERANGAN ISTIRAHAT` (rata tengah, bergaris bawah); `No. SK-UKK/${tahun}/${bulan 2 digit}/${urut 4 digit}`; `Yang bertanda tangan di bawah ini, perawat Unit Kesehatan Kampus STDI Imam Syafi'i Jember, menerangkan bahwa:`; tabel identitas; paragraf `telah diperiksa di Unit Kesehatan Kampus pada ${tglPanjang}${' karena <b>${penyakit huruf kecil}</b>' bila ada}, dan perlu istirahat selama <b>${n} hari</b> (${n>1 ? '${tglMulai} – ${tglAkhir}' : '${tglMulai}'}).`; `Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.`
- **Surat rujukan**: judul `SURAT RUJUKAN`; `No. RJ-UKK/${tahun}/${bulan}/${urut}`; `Kepada Yth.` / `Dokter / petugas jaga <b>${tujuan}</b>` / `di tempat`; `Mohon pemeriksaan dan penanganan lebih lanjut untuk:`; tabel identitas; tabel klinis (`Keluhan`, `Tanda vital`, `Dugaan penyakit` = `${nama} (${kode})`, `Sudah diberikan` = obat dan tindakan dipisah `; `, `Alasan dirujuk` tebal, `—` bila kosong); `Atas perhatian dan kerja samanya kami ucapkan terima kasih.` Baris tabel yang nilainya kosong tidak ditampilkan.
- Tabel identitas: `Nama` (tebal) · `NIM` (pegawai: `NIP`) · `Prodi / angkatan` (pegawai: `Jabatan`) dengan ` · ${angkatan}` bila ada · `Kamar` = `${asrama} ${kamar}` (bila punya asrama). Khusus rujukan tambahan: `Tempat, tgl lahir`, `Alamat`, `Alergi obat` (`Tidak ada` bila kosong).
- Kaki: kiri kotak QR (`https://sedia.stdiis.ac.id/cek/${nomor}`, lebar 16% kertas) + `Pindai untuk cek keaslian`; kanan `Jember, ${tglPanjang}` / `Perawat UKK,` / kotak tanda tangan elektronik (ikon centang) `Ditandatangani secara elektronik` + `${tglPanjang}, ${jam atau '09.16'} WIB` / `Ns. Laila, S.Kep.` (bergaris bawah) / `Perawat Unit Kesehatan Kampus`.
- Bila pustaka QR tak termuat, kotak QR berisi teks `QR` (`:293`).
- Tanggal akhir istirahat = tanggal surat + `n − 1` hari.

## 4. Tombol dan aksi

Peran semua baris = Perawat (`laila`). "Syarat aktif" kosong = selalu aktif. Kolom "Yang terjadi" mencatat apa yang **dilakukan prototipe**. Hal yang diklaim teks tetapi tidak ditulis ada di bagian 10/13.

### 4.1 Kepala dan antrean

| # | Label persis | Tempat | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| 1 | Kotak cari (ketik) | Kepala | Ketik ≥ 2 huruf | `S.q` diisi, daftar hasil dibuat ulang tanpa render penuh (`:300`). `↑` `↓` menggeser pilihan (`qSel`), `Enter` = `mulaiDari(terpilih)`, `Esc` = kosongkan dan render (`:309`) |
| 2 | Pindai KTM | Kepala | | Buka dialog Pindai (5.1) |
| 3 | Darurat | Kepala | | Buka dialog Darurat (5.2) |
| 4 | Periksa / Panggil ${nomor} | Hasil cari, baris mahasiswi | | `mulaiDari(nim)` (4.4) |
| 5 | Diambilkan teman | Hasil cari, baris mahasiswi | | Kosongkan cari, `S.wk={pasien:nim}`, buka dialog Wakil (5.4) |
| 6 | (baris pegawai, seluruh tombol) | Hasil cari | | `mulaiDari(nim)` |
| 7 | Antrean · Sedang diperiksa / Periksa · Profil | Bilah tab HP | Profil: ada yang diperiksa | `S.hp = antre / periksa / profil`, render, gulir ke atas (`:311`) |
| 8 | Panggil ${nomor} | Panel antrean, judul | Ada antrean dan belum ada yang diperiksa | `panggil(nomor)` |
| 9 | Menunggu / Selesai / Dilewati | Panel antrean | | `S.tab`, render |
| 10 | (baris antrean: nomor + nama) | Tab Menunggu | | `panggil(nomor)` |
| 11 | Lewati (`title="Dipanggil tidak datang"`) | Tab Menunggu | | Pindahkan baris ke daftar Dilewati. Toast `${nomor} dilewati. Ada di tab Dilewati; bisa dipanggil lagi.` (`:497`) |
| 12 | Panggil lagi | Tab Dilewati | | Keluarkan dari Dilewati, `mulai(baris)`. Tidak ada toast tambahan (`:498`) |
| 13 | (baris selesai) | Tab Selesai | | `SEDIA.profil('orang', nim)`: buka laci profil bersama |
| 14 | Panggil ${nomor} | Kartu BERIKUTNYA | | `panggil(nomor)` |

### 4.2 Kartu kunjungan

| # | Label persis | Tempat | Syarat aktif | Yang terjadi |
|---|---|---|---|---|
| 15 | Profil & riwayat | Kepala kartu | Bukan tamu | `SEDIA.profil('orang', nim)`: laci profil bersama |
| 16 | (4 isian tanda vital) | ① | Bukan diwakilkan | Simpan teks di `vital`, hitung ulang peringatan (`:339`). Nilai disimpan saat `change` (keluar isian) |
| 17 | + SpO₂, gula darah, berat, skala nyeri | ① | Bukan diwakilkan | `lain=true`, tampil 4 isian tambahan |
| 18 | + ${kata} (10 chip) | ② | | Tambah kata ke keluhan (3.7), perbarui kotak kode |
| 19 | Keluhan (textarea) | ② | | `keluhan` diisi tiap ketikan; ubin kode dihitung ulang (`:345`) |
| 20 | Ya, lanjutan | Kotak Lanjutan | Ada kunjungan ≤ 30 hari | `samaKemarin(false)`: lihat 8.5 |
| 21 | Bukan, keluhan baru | Kotak Lanjutan | idem | `baru=true` |
| 22 | Ubah | Kotak Lanjutan (keadaan baru) | `baru` | `baru=false` |
| 23 | Membaik / Sama saja / Memburuk | Kotak Lanjutan | `lanjut` | `samaKemarin(false, kondisi)` |
| 24 | Pakai lagi | Kotak Lanjutan | Ada obat kemarin yang cocok dan belum ditambahkan | `samaKemarin(true)`. Toast `Penyakit & obat disalin dari kunjungan lalu. Cek lagi sebelum selesai.` |
| 25 | Bukan lanjutan | Kotak Lanjutan | `lanjut` | `batalLanjut()`: hapus kode kunjungan lalu dari pilihan, kosongkan keluhan, `lanjut=null`, `kondisi=null`, `baru=true` |
| 26 | (ubin kode) | ② | | Pilih / batal pilih kode (`pilihKode`); yang pertama dipilih jadi Utama |
| 27 | ↑ (`title="Jadikan utama"`) | Kapsul kode | Bukan kapsul pertama | `utamakan(kode)`: pindah ke urutan pertama |
| 28 | × (`title="Hapus"`) | Kapsul kode | | Hapus kode |
| 29 | Saring: nama atau kode… | ② | | Saring ubin (nama UKK, kode, nama medis, kata pemicu) |
| 30 | Tambahkan | Kartu ✦ SARAN SEDIA | Ada saran paket | `pakaiPaket()`: tambahkan semua obat saran. Aturan awal: `oles 2×sehari` untuk satuan `tube`, selain itu `3×1 sesudah makan` (`:411`) |
| 31 | + ${nama} · stok ${n} | Kartu saran (alergi) | Ada pengganti | `tambahObat(id)` |
| 32 | (hasil cari obat) | Daftar cari obat | Tidak dikunci | `tambahObat(id)`; kosongkan cari |
| 33 | − / + | Kartu obat | | `ubahJml(i, ±1)`; minimal 1. Diwakilkan: toast `Diwakilkan: paling banyak 6 per obat.` saat mencapai 6 lewat `+` |
| 34 | Aturan pakai (pilihan) | Kartu obat | | Simpan aturan pada obat itu |
| 35 | Hapus ${nama} (ikon sampah) | Kartu obat | | Hapus obat dari kartu |
| 36 | Ganti ${nama}… | Peringatan kartu obat | Ada pengganti | `gantiObat(i, id)`: ganti obat pada baris itu; jumlah = `min(jumlahLama, stok baru)` (diwakilkan: maks 6). Toast `Diganti ${nama}.` |
| 37 | Hapus obat ini | Peringatan alergi | Alergi | Hapus obat |
| 38 | Beri ${stok} saja | Peringatan stok | Stok > 0 | Jumlah = stok tersisa |
| 39 | Masukkan ke usulan belanja | Peringatan stok | | `SEDIA.ke('belanja')`: hanya pindah halaman, tanpa membawa obat atau jumlah (lihat 13) |
| 40 | ${tindakan} (chip) | Tindakan | | Pilih / batal pilih |
| 41 | Tambah | Tindakan | Isian tidak kosong | Tambah tindakan lain dan pilih. Enter di isian sama |
| 42 | Catatan perawat… | Tindakan | | `catatan` (disimpan saat keluar isian) |
| 43 | Kembali beraktivitas / Istirahat di asrama / Dirujuk · Cukup obat / Minta datang sendiri | ④ | | `hasil` diisi, render |
| 44 | − / + hari | ④ istirahat | Hasil istirahat | `surat` 1–3 |
| 45 | Lihat surat | ④ istirahat | | Buka dialog surat istirahat (5.3) |
| 46 | Tujuan | ④ rujuk | | Simpan tujuan |
| 47 | Alasan (wajib) | ④ rujuk | | Simpan alasan (saat keluar isian) |
| 48 | Kabari wali (…) | ④ rujuk | Bukan pegawai/tamu | Hanya mengubah `wali` true/false |
| 49 | Lihat surat rujukan | ④ rujuk | | Buka dialog surat rujukan |
| 50 | Jeda | Bilah aksi | | Kunjungan dikembalikan ke posisi pertama antrean, `aktif=null`, `k=null`, tab HP Antrean. Toast `Dijeda. Isian disimpan; buka lagi dari antrean.` (`:506`). **Prototipe tidak menyimpan isian** (lihat 10) |
| 51 | Batalkan | Bilah aksi | | Buka dialog Batalkan (5.6) |
| 52 | Selesai & panggil ${nomor} / Selesai | Bilah aksi, juga `Ctrl+Enter` atau `⌘+Enter` | Ada yang diperiksa | `selesai(true)` (4.3) |
| 53 | `/` (papan ketik) | Seluruh halaman | Fokus bukan di isian/area teks/pilihan | Fokus ke kotak cari (`:539`) |

### 4.3 `selesai(lanjut)` (`:508-518`)

Urutan pemeriksaan, berhenti pada yang pertama gagal:
1. Tidak ada kode penyakit: toast `Pilih minimal satu penyakit (boleh "Belum pasti").`, gulir halus ke kotak kode.
2. Ada obat kena alergi: toast `Ada obat yang cocok dengan alergi ${alergi}. Hapus dulu.`
3. Hasil rujuk dan alasan kosong (setelah `trim`): toast `Tulis alasan rujukan dulu.`

Bila lolos:
1. Tiap obat: `SEDIA.kurangiStok(id, jumlah)` lalu segarkan stok (`:512`). Mutasi stok `keluar`, ket `Diberikan ke pasien` (`sedia.js:157-159`).
2. `SEDIA.tambahPelayanan({tgl, jam, penanggung, nama, nim, obat, tindakan, kel})` (`:514`, `sedia.js:214`). `penanggung` = `pegawai` / `tamu` / `mahasiswi`. `kel` = `kelPenyakit(kodeUtama)`. Satu baris per kunjungan, tanpa kode atau teks diagnosis.
3. Tambah ke daftar Selesai: `[nomor, nim, jam, daftarKode, {surat, rujuk}]` (`:515`).
4. Mahasiswi saja (bukan pegawai/tamu): tambah riwayat paling atas: tanggal, kode utama, nama penyakit, ringkasan obat, hasil, detail (`:516`). Pegawai dan tamu tidak punya riwayat.
5. `aktif=null`, `k=null`, `menitKini += 4`.
6. Bila `lanjut` dan masih ada antrean: `panggil(antreanTeratas)` dan toast `${nama} selesai. Memanggil ${nomorBerikut}.` Selain itu: tab HP Antrean, toast `${nama} selesai.`

### 4.4 Alur antrean (`:495-506`)

- `mulai(baris, darurat)`: bila sedang ada yang diperiksa, orang itu dikembalikan ke posisi pertama antrean dengan toast `${nama} dijeda dan kembali ke antrean.`; lalu baris baru jadi aktif, kunjungan kosong dibuat (`KUNJ0`, `:271`: vital kosong, keluhan kosong, hasil `kembali`, surat 1 hari, tujuan rujuk pertama), `darurat` diisi, cari/ubah/riwayat dikosongkan, tab HP `periksa`, gulir ke atas.
- `panggil(nomor)`: keluarkan dari antrean, `mulai`, toast `Memanggil ${nomor} · ${nama} (suara dan layar depan)`. Versi asli: benar-benar memanggil ke layar TV dan suara (`SEDIA` antrean bersama, 9).
- `mulaiDari(nim)`: bila sudah di antrean → `panggil(nomor-nya)`. Bila belum antre dan (ada yang menunggu atau diperiksa) → simpan `calon`, kosongkan cari, buka dialog "belum antre" (5.5). Bila tidak ada keduanya → `periksaSekarang(nim)`.
- `barisBaru(nim)`: nomor `A-${nomorBerikut 2 digit}`, keperluan `Berobat`, jam `09.${menitKini 2 digit}`.
- `periksaSekarang(nim)`: tutup dialog, beri nomor, `mulai`, toast `${nama} diberi nomor ${nomor} dan langsung diperiksa.`
- `masukAntrean(nim)`: tutup dialog, nomor baru ditambah ke **akhir** antrean, tab Menunggu, toast `${nama} masuk antrean ${nomor}, urutan ke-${panjangAntrean}.`
- Antrean bersama (`:541-548`): tiap render menyimpan `{antri, dipanggil, kaliPanggil, selesai, no}` ke `antrean-demo`; perubahan dari layar TV/kios (nomor baru) masuk ke sini. Perintah dari halaman lain: `{mulai: nim}` dan `{panggil: nomor}` (`:548`, dikirim Beranda lewat `SEDIA.ke('pemeriksaan', …)`, `beranda.html:196`).

## 5. Dialog, laci, lembar, modal

Semua dialog = lapis gelap penuh layar + kartu putih (maks 460px). **Tidak ada penutup lewat `Esc` atau klik di luar**; hanya tombol Tutup. Satu toast pada satu waktu (menggantikan yang lama), lama tampil 3200 ms, di tengah bawah, maks lebar 560px/92vw (`:276`).

### 5.1 Pindai KTM (`:523-524`)
- Judul `Pindai KTM`. Kotak kamera abu-biru bergaris, teks `Arahkan barcode KTM ke kamera laptop`.
- `Bisa juga dengan pemindai barcode USB: cukup arahkan, data langsung terisi. Contoh untuk dicoba:`
- Tiga tombol contoh: `Khadijah Nur (sudah di antrean)` (NIM 2024.03.3019), `Fatimah Az-Zahra (sudah di antrean)` (2022.33.1854), `${nama} (belum antre)` (mahasiswi ke-401). Tiap tombol menutup dialog lalu `mulaiDari(nim)`.
- Tombol **Tutup** (kanan bawah).
- Hanya demo: kamera dan contoh. Asli: kamera laptop/HP membaca barcode KTM; pemindai USB mengetik NIM; hasil pindai = `mulaiDari(nim)`. NIM tak dikenal: belum ada teksnya (lihat 13).

### 5.2 Kunjungan darurat (`:525-526`)
- Judul merah `Kunjungan darurat`; `Langsung dilayani, mendahului antrean. Pilih siapa yang datang:`
- **Mahasiswi · cari nama/NIM**: tutup, kosongkan cari, fokus ke kotak cari, toast `Ketik nama atau NIM mahasiswi di kotak cari, lalu pilih.` (mahasiswi yang dipilih kemudian **tidak** ditandai darurat, lihat 13).
- **Pegawai · Ustadzah Rina Musyrifah (contoh)**: tutup, `mulai(['D-01','P-022','Darurat','09.${menit}'], true)`. Asli: pilih pegawai dari daftar.
- **Tamu · tulis nama**: `prompt('Nama tamu', 'Ibu tamu (wali santri)')`; kosong/batal = tidak terjadi apa-apa. Membuat tamu `{nim:'T-${waktu}', nama, prodi:'Tamu · darurat', tamu:true}` yang ditambahkan ke daftar orang, lalu `mulai(['D-02', nim, 'Darurat', jam], true)`.
- **Tutup**.
- Alasan darurat: tidak ada isian (konsep §3 meminta alasan tercatat; lihat 13).

### 5.3 Pratinjau surat (`:527-528`)
- Judul `Pratinjau surat rujukan` atau `Pratinjau surat istirahat`. Lebar maks 600px, tinggi maks 94vh, bisa digulir. Isi = surat (3.14).
- Tombol: **Coba pindai QR** (toast `Halaman cek keaslian: ASLI · a.n. ${3 huruf pertama nama}*** · terbit ${tglPanjang} (contoh)`), **Tutup**, **Cetak** (biru; tutup dialog, toast `Mockup: surat dikirim ke printer.`).
- Dari kunjungan berjalan: tanggal = hari ini (demo `9 November 2026`), nomor urut tetap 47, hari dari stepper, penyakit = kode utama, tujuan/alasan dari isian, keluhan, tanda vital (`Suhu 38 · Tensi 120/80 …`), obat (`${nama} ${jumlah}` dipisah koma), tindakan.
- Dari riwayat (profil): tanggal dan jam dari riwayat, nomor urut = tanggal + 7, hari dari teks hasil `Surat ${n} hari`, tujuan dari teks `Dirujuk ${tujuan}`. Data contoh.

### 5.4 Obat diambilkan teman (`:529-530`)
- Judul `Obat diambilkan teman`; `Hanya obat bebas, paling banyak 6 per obat, tanpa surat.`
- Dua bagian bernama `Yang sakit` dan `Yang mengambil`. Tiap bagian: kotak cari `Cari nama, NIM, atau kamar…`; hasil (maks 5, hanya mahasiswi, bukan orang yang sama dengan bagian lain) berupa tombol `${nama}` kiri dan `${nim} · ${kamar}` kanan. Setelah dipilih: kartu `nama` tebal + `${nim} · Kamar ${kamar}` (+ ` · alergi ${alergi}` merah, hanya untuk yang sakit) + tombol kecil **Ganti**.
- Kotak cari kosong tidak menampilkan hasil (cari butuh ≥ 2 huruf).
- Tombol **Tutup**, **Mulai** (biru; nonaktif sampai kedua orang dipilih). Mulai: `mulai(['W-${noWakil 2 digit}', pasien, 'Diwakilkan', jam])` lalu `wakil = nimPengambil`, `hasil='cukup'`.

### 5.5 "belum antre" (`:531-532`)
- Judul `${nama} belum antre`. Baris kecil: `Masih ada ${n} orang menunggu` dan/atau `${namaYangDiperiksa} sedang diperiksa`, dengan ` dan ` di antara keduanya, diakhiri titik.
- Tombol biru **Masukkan ke antrean · urutan ke-${n+1}**; tombol **Periksa sekarang** (+ ` (yang sedang diperiksa dijeda)` bila ada yang diperiksa); **Tutup**.

### 5.6 Batalkan kunjungan (`:533`)
- Judul `Batalkan kunjungan?`; `Isian dibuang. Alasan tercatat di Catatan aktivitas.`
- Tiga alasan (tombol): `Salah pilih orang`, `Mahasiswi pergi sebelum diperiksa`, `Tercatat dua kali`. Pilih salah satu: tutup dialog, `aktif=null`, `k=null`, tab HP Antrean, toast `Kunjungan dibatalkan: ${alasan}.` Orang itu **tidak** dikembalikan ke antrean dan tidak masuk Selesai/Dilewati.
- **Tutup**.
- Dialog tidak punya isian bebas.

### 5.7 Laci profil bersama
Dibuka lewat `SEDIA.profil('orang', nim)` dari tombol "Profil & riwayat" dan baris tab Selesai. Isi dan perilaku laci ada di PRD Mahasiswi (`mahasiswi.html?laci=`, `index.html:217`). Di sini hanya pemicunya.

## 6. Keadaan

| Keadaan | Tampilan |
|---|---|
| Antrean kosong, tak ada yang diperiksa | Panel kanan: kartu `Antrean kosong`. Panel kiri: `Tidak ada yang menunggu.` Tombol Panggil tidak ada |
| Ada antrean, belum diperiksa | Kartu BERIKUTNYA + baris teratas bergradasi |
| Sedang diperiksa | Kartu SEDANG DIPERIKSA di antrean; kartu kunjungan di kanan; tombol Panggil di judul antrean hilang |
| Tab Selesai kosong | Tidak ada teks |
| Tab Dilewati kosong | `Tidak ada.` |
| Hasil cari kosong | `Tidak ditemukan. Coba NIM atau pindai KTM.` |
| Kunjungan darurat | Pita DARURAT; nomor `D-xx`, keperluan `Darurat` |
| Kunjungan diwakilkan | Pita DIWAKILKAN; tanpa tanda vital; lanjutan disembunyikan; obat dibatasi bebas dan maks 6; hasil hanya Cukup obat / Minta datang sendiri; tidak ada surat/rujukan |
| Pegawai | Tanpa kotak wali, tanpa riwayat tersimpan; surat memakai label NIP/Jabatan; tanpa kata "Mahasiswi" di profil |
| Tamu | Tanpa tombol Profil & riwayat; tanpa chip alergi; tanpa riwayat |
| Belum ada obat | `Belum ada obat. Boleh kosong bila hanya tindakan atau edukasi.` |
| Belum ada kode | Kotak `ket` penuntun; tombol Selesai menolak |
| Belum ada kontak wali | Rujuk: `belum ada kontak` di label kotak centang; profil: `Belum ada kontak.` |
| Peran Keuangan | Halaman tidak ada di menu dan tidak boleh diakses. Isi kunjungan (keluhan, kode penyakit, obat, catatan) tidak pernah terlihat Keuangan (`konsep-solusi.md` §8). Keuangan hanya menerima baris pelayanan tanpa diagnosis |
| Privasi | Catatan perawat: `hanya terlihat perawat`. Antrean di layar depan hanya menampilkan nomor (konsep §8), di halaman ini nama dan keperluan tampil |
| Offline | Prototipe tidak menyebut offline di halaman ini. Pustaka QR dan font dimuat dari internet (`:5-6`, `:235`) dan surat memakai teks `QR` bila gagal. Lihat 13 |
| Layar sempit | 2 |

## 7. Data

Label khusus fasilitas (keputusan pemilik, `audit-prototipe-vs-kode.md` §9 butir 9): **"Mahasiswi", "NIM", "asrama", "kamar", "Program studi", "Angkatan", "Prodi", "Musyrifah"** tertulis apa adanya di layar. Di data dan kode, jadikan label per fasilitas, kolom identitas dibuat umum (`nomor_identitas` + `jenis_pasien`). Semua tabel berkunci `klinik_id`. Tidak ada `if peran === 'laila'`; peran sebagai data (Perawat, Keuangan).

### 7.1 Entitas yang dibaca/ditulis

| Entitas | Kolom (domain) | Contoh | Dibaca/ditulis |
|---|---|---|---|
| Pasien (mahasiswi / pegawai / tamu) | `jenis` (mahasiswi, pegawai, tamu), `nomor_identitas` (NIM `2022.03.1811` / NIP `P-014` / `T-<waktu>`), `nama`, `prodi_atau_jabatan`, `angkatan` (angka), `asrama` (A–D → nama asrama), `kamar` (`B-12`), `tempat_tgl_lahir`, `alamat`, `golongan_darah`, `alergi` (daftar teks), `kondisi_kronis`, `setuju_wali` (bool) | Aisyah Rahmawati | Dibaca. Profil HP menulis (data, kesehatan, wali). Tamu dibuat oleh Darurat |
| Wali | `hubungan` (13 pilihan `HUBUNGAN`), `nama` (tanpa sapaan), `hp`, urutan | Ibu · Halimah · 0812-3301-1011 | Dibaca; profil HP menulis |
| Antrean | `nomor` (`A-07`, `D-01`, `W-01`), `nomor_identitas`, `keperluan` (Berobat, Kontrol, Surat keterangan, Darurat, Diwakilkan), `jam_daftar` (`HH.MM`), `status` (menunggu, dipanggil, selesai, dilewati), `kali_panggil` | A-07 · Berobat · 08.52 | Dibaca, ditulis (panggil, lewati, jeda, masuk) |
| Kunjungan (sementara, dikerjakan) | `vital` (suhu, tensi, nadi, napas, spo2, gds, bb, nyeri), `keluhan`, `kode[]` (urut; pertama = utama), `obat[]` (`obat_id`, `jumlah`, `aturan`), `tindakan[]`, `catatan`, `hasil` (`kembali`, `istirahat`, `rujuk`, `cukup`, `datang`), `hari_surat` (1–3), `rujuk_tujuan`, `alasan_rujuk`, `kabari_wali` (bool), `wakil` (pengambil), `darurat` (bool), `lanjut_dari` (tgl), `kondisi` (membaik, sama saja, memburuk), `baru` (bool) | | Ditulis di memori; jadi kunjungan tetap saat Selesai |
| Riwayat kunjungan (per mahasiswi) | `tanggal`, `kode`, `nama_penyakit`, `obat` (teks ringkas), `hasil` (teks: `—`, `Surat 2 hari`, `Dirujuk RS Citra Husada`, `Diminta datang bila belum membaik`), detail: `keluhan`, `jam`, `vital` (teks), `tindakan` (teks), `alasan`, `diwakilkan_oleh`, `perawat` (bawaan `Ns. Laila`) | 14 Okt · J06.9 · Batuk pilek | Dibaca; ditulis saat Selesai (mahasiswi saja) |
| Baris pelayanan (biaya) | `no` (`K-2611-001`: tahun dua digit + bulan + urut tiga digit), `tgl`, `jam`, `penanggung` (mahasiswi, pegawai, tamu), `nama`, `nomor_identitas` (`—` bila tamu), `obat[] (id, jumlah)`, `tindakan[]`, `kelompok_penyakit` | | Ditulis saat Selesai (`sedia.js:214`) |
| Stok obat per batch | `obat_id`, `no_batch`, `ed` (`YYYY-MM`), `jumlah`; `stok` = jumlah batch yang ED-nya belum lewat | Parasetamol 500 mg: PCT2508 2026-12 400; PCT2603 2027-09 2000 | Dibaca; dikurangi per obat saat Selesai, ED terdekat dulu |
| Mutasi stok | `tgl`, `obat_id`, `jumlah` (negatif), `keterangan` (`Diberikan ke pasien`) | | Ditulis oleh `kurangiStok` |
| Nomor surat | per jenis (`SK`, `RJ`), tahun, bulan, urut | `SK-UKK/2026/11/0043` | Prototipe tidak menyimpan; lihat 10 |

### 7.2 Data acuan (disalin dari kode; ubah di Katalog/Pengaturan pada versi asli)

**Kode penyakit** (`sedia.js:8-27`): `[kode, nama UKK, nama medis, kata pemicu, kunjungan per bulan]`
J06.9 Batuk pilek / ISPA / `batuk pilek flu hidung meler tenggorokan demam` / 41 · K30 Maag / Dispepsia / `maag perih ulu hati mual kembung` / 27 · N94.6 Nyeri haid / Dismenore / `haid menstruasi perut kram nyeri haid` / 22 · R51 Sakit kepala / Sefalgia / `pusing sakit kepala migrain` / 19 · R50.9 Demam / Demam tanpa sebab jelas / `demam panas meriang` / 17 · A09 Diare / Gastroenteritis / `diare mencret buang air mules` / 11 · L30.9 Gatal kulit / Dermatitis / `gatal ruam merah kulit bentol` / 10 · B86 Gudik / Skabies / `gatal malam gudik kudis sela jari` / 8 · J02.9 Radang tenggorokan / Faringitis / `tenggorokan sakit menelan radang` / 8 · T14.1 Luka terbuka / Luka / `luka berdarah tergores jatuh` / 7 · H10.9 Mata merah / Konjungtivitis / `mata merah belekan gatal mata` / 5 · K29.7 Radang lambung / Gastritis / `lambung perih muntah` / 5 · M79.1 Pegal otot / Mialgia / `pegal nyeri otot capek` / 4 · R11 Mual muntah / Mual dan muntah / `mual muntah` / 4 · J45.9 Asma / Asma / `sesak napas mengi asma` / 3 · T78.4 Alergi / Reaksi alergi / `alergi biduran bentol gatal` / 3 · S93.4 Keseleo / Terkilir pergelangan kaki / `keseleo terkilir kaki jatuh` / 3 · K59.0 Sembelit / Konstipasi / `susah bab sembelit` / 2 · G47.0 Susah tidur / Insomnia / `susah tidur begadang` / 2 · R69 Belum pasti / Belum diketahui / (kosong) / 1.

**Paket obat per kode** (`sedia.js:28`, `[obat_id, jumlah]`): J06.9 [pct 10, amb 10] · K30 [ant 10] · N94.6 [ibu 6] · R51 [pct 6] · R50.9 [pct 10] · A09 [ora 6, znc 10] · L30.9 [ctz 5, mik 1] · T78.4 [ctz 5] · J02.9 [pct 10] · H10.9 [] · B86 [per 1]. Kode lain: tanpa paket.

**Katalog obat** (`sedia.js:39-55`, `[id, nama, satuan, golongan, lemari, pakai/hari, batch]`): pct Parasetamol 500 mg tablet bebas · amb Ambroksol 30 mg tablet terbatas · ctz Setirizin 10 mg tablet terbatas · ctzm Ozen 10 mg tablet terbatas · ant Antasida doen tablet bebas · ibu Ibuprofen 400 mg tablet terbatas · ora Oralit sachet bebas · znc Zinc 20 mg tablet bebas · dmp Dekstrometorfan 15 mg tablet terbatas · ctm Klorfeniramin (CTM) 4 mg tablet terbatas · mik Mikonazol krim 2% tube terbatas · vtc Vitamin C 50 mg tablet bebas · mef Asam mefenamat 500 mg tablet keras · amx Amoksisilin 500 mg kapsul keras · ome Omeprazol 20 mg kapsul keras · per Permetrin krim 5% tube keras. Stok awal batch ada di `sedia.js:40-55`. Setirizin hanya 3 butir (sengaja, supaya jalur stok kurang dan Ganti Ozen muncul).

**Isi zat** (`ISI`, `sedia.js:60`): ctz dan ctzm sama (Setirizin 10 mg); tiap obat lain unik. **Pengganti fungsi** (`PENGGANTI`, `sedia.js:62`): ctz→[ctm] · ctzm→[ctm] · ctm→[ctz] · ibu→[pct] · pct→[ibu] · amb→[dmp] · dmp→[amb] · ome→[ant] · mef→[ibu] · per→[] · amx→[].

**Golongan** (`GOL`, `sedia.js:29`): bebas `Obat bebas` (`t-ok`) · terbatas `Bebas terbatas` (`t-biru`) · keras `Obat keras` (`t-merah`).

**Aturan pakai** (`ATURAN`, `sedia.js:30`), urut: `3×1 sesudah makan` · `2×1 sesudah makan` · `1×1 malam` · `bila perlu, maks 3×1` · `oles 2×sehari`.

**Tujuan rujukan** (`RUJUKAN`, `sedia.js:132`): Puskesmas Sumbersari · Klinik Pratama Al-Huda · RS Citra Husada · IGD RSD dr. Soebandi. **Tindakan baku** (`TINDAKAN`, `sedia.js:133`): Kompres, Rawat luka, Nebulizer, Cek gula darah, Cek tensi ulang, Istirahat di ruang UKK, Edukasi.

**Hubungan wali → sapaan** (`HUBUNGAN`, `sedia.js:107`): Ibu→Ibu, Ayah→Bapak, Kakak laki-laki→Saudara, Kakak perempuan→Saudari, Paman→Bapak, Bibi→Ibu, Kakek→Bapak, Nenek→Ibu, Suami→Bapak, Ayah mertua→Bapak, Ibu mertua→Ibu, Ipar laki-laki→Saudara, Ipar perempuan→Saudari, Wali lain→(kosong).

**Kelompok penyakit untuk baris pelayanan** (`sedia.js:191-193`): J06.9 J02.9 J45.9→Saluran napas · K30 K29.7 R11→Lambung · N94.6 R51 R50.9 M79.1→Nyeri & demam · A09→Diare · L30.9 B86 T78.4→Kulit & alergi · lainnya→`Lainnya`.

**Asrama** (`ASRAMA`, `sedia.js:123`): A Asrama Khadijah · B Asrama Aisyah · C Asrama Fatimah · D Asrama Saudah; huruf pertama kamar menentukan asrama.

**Format NIM** `tahun.kodeProdi.urut` (`sedia.js:75-80`); kode prodi: Hukum Keluarga Islam 03, Ilmu Hadis 38, Hukum Ekonomi Syariah 33, Bahasa & Sastra Arab 13, Idad Lughawiy MB. Dipakai untuk mencocokkan dan membuat NIM di PRD Mahasiswi.

### 7.3 Status dan transisi

- Antrean: `menunggu` → `dipanggil` (aktif) → `selesai`. `menunggu` → `dilewati` (tombol Lewati) → `dipanggil` (Panggil lagi). `dipanggil` → `menunggu` (Jeda; naik ke urutan pertama, atau terdorong saat memanggil orang lain). `dipanggil` → hilang (Batalkan). Nomor tidak pernah dipakai ulang.
- Nomor: seri `A` (antre biasa, `A-NN`), `D` (darurat), `W` (diwakilkan). Nomor berikut disimpan bersama (`no.A`, `no.D`, `no.W`, awal 14, 1, 1).
- Kunjungan: aktif → selesai. Tidak ada status "koreksi" atau "batal tersimpan" di halaman ini.

## 8. Rumus dan aturan

### 8.1 Konstanta

| Nama | Nilai | Satuan | Sumber |
|---|---|---|---|
| `BATAS_WAKIL` | 6 | jumlah per obat (satuan obat) | `:254` (komentar: "nanti jadi pengaturan perawat"; tersambung ke Pengaturan, `pengaturan.html:147`) |
| `BATAS_LANJUT_HARI` | 30 | hari | `:550` |
| Ambang demam | suhu ≥ 38 | °C | `:358` |
| Ambang rujuk suhu | suhu ≥ 39,5 | °C | `:358` |
| Ambang tensi tinggi | sistol ≥ 140 atau diastol ≥ 90 | mmHg | `:358` |
| Ambang tensi rendah | sistol < 90 (dan sistol terisi) | mmHg | `:358` |
| Hari surat istirahat | 1 sampai 3, bawaan 1 | hari | `:424` |
| Jumlah obat minimal | 1 | | `:412` |
| Jumlah obat bawaan saat menambah obat di luar paket | 6 | satuan obat | `:410` |
| Kata cari minimal | 2 | huruf | `:304`, `:306` |
| Hasil cari maksimal | 8 | baris | `:304` |
| Hasil cari obat maksimal | 8 | baris | `:406` |
| Hasil cari teman maksimal | 5 | baris | `:535` |
| Pengganti ditampilkan per obat | 2 | tombol | `:396` |
| Kata keluhan dihitung | panjang > 2 huruf, huruf a–z | | `:361` |
| Tambahan jam demo per kunjungan selesai | 4 | menit (jam demo) | `:517` |
| Menit awal jam demo | 16 (09.16) | menit | `:270` |
| `NO_SURAT_BERIKUT` | 47 | nomor urut surat | `:476` |
| Panjang toast | 3200 | ms | `:276` |
| Ukuran QR | 256 × 256, koreksi galat M | px | `:293` |
| `KELUHAN_BERAT` | `sesak\|pingsan\|kejang\|darah\|demam tinggi\|tidak sadar\|nyeri dada\|lemas sekali` (tanpa beda huruf) | pola | `:257` |

### 8.2 Aturan izin obat (`boleh`, `:255`)
- Obat `keras`: **tidak boleh** untuk perawat tanpa pelimpahan dokter (komentar `:246`, UU 38/2014). Hanya bisa tampil di daftar cari sebagai nonaktif dengan chip `perlu pelimpahan dokter`.
- Kunjungan diwakilkan: hanya golongan `bebas` (bebas terbatas ikut dikunci).
- `batasJml(j)`: diwakilkan → `min(j, 6)`; selain itu `j`.

### 8.3 Alergi
- `alergiDaftar(m)` = isian `alergi` dipecah koma, dipangkas, kosong dibuang.
- `alergiKena(m, obat)` = alergi pertama yang **terkandung** (huruf kecil) di nama obat.
- Obat paket yang kena alergi tidak disarankan; hanya dikabarkan dengan kotak merah. Obat yang sudah di kartu dan kena alergi memblokir Selesai.

### 8.4 Saran kode penyakit (`skorKode`, `:361-372`)
- Kata keluhan = huruf kecil, dipecah pada selain a–z, panjang > 2.
- Skor kode = jumlah kata keluhan yang merupakan **bagian teks** dari `kata pemicu + ' ' + nama UKK huruf kecil`.
- Urut ubin: skor turun, lalu `kunjungan per bulan` turun. Kosong keluhan: skor semua 0, sehingga urut kunjungan per bulan.
- Saringan teks: `kode nama nama-medis kata-pemicu` mengandung kata saring (huruf kecil).
- Penanda: skor > 0 = "cocok" (hijau-toska). Terpilih menimpa penanda.
- Tidak dibatasi 3 saran; semua kode ditampilkan.

### 8.5 Lanjutan kunjungan
- `kunjunganLalu` = riwayat terbaru yang punya kode dan selisih hari (`round((HARI_INI − tanggal) / 86 400 000)`) ≤ 30. Tahun tanggal riwayat dianggap 2026 (`:465`); asli: simpan tanggal lengkap.
- `samaKemarin(denganObat, kondisi)`: set `lanjut = tanggal`; bila ada `kondisi` simpan; sisipkan kode lama di depan bila belum ada; **timpa keluhan** dengan `Lanjutan ${nama penyakit huruf kecil} (${tgl})` + `: ${kondisi}` bila ada; bila `denganObat`: tambahkan tiap obat kunjungan lalu yang bisa dikenali, boleh, tidak alergi, belum ada di kartu, jumlah = `batasJml(jumlah lama)`, aturan `oles 2×sehari` bila satuan `tube` selain itu `3×1 sesudah makan`.
- Penguraian obat lama: teks `Nama N, Nama N` → pasangan (obat yang namanya diawali `Nama`, jumlah `N`). Yang tak cocok (mis. `Salbutamol inhaler (milik sendiri)`) dilewati.
- Toast tanpa obat: `Penyakit disalin. Obat pilih lagi.` (juga tampil tiap ketuk chip Kondisi).

### 8.6 Paket saran obat (`paketSemua`, `saranPaket`, `:376-384`)
1. Gabungkan paket semua kode terpilih; kunci gabung = **isi zat** (`isiObat(id)`); bila isi sama muncul dua kali, ambil jumlah terbesar.
2. Per saran: jumlah dibatasi `batasJml`; lewati bila kartu sudah memuat obat dengan isi zat sama; lewati bila obat tidak boleh atau kena alergi.
3. Bila stok ≥ jumlah: saran apa adanya. Bila stok kurang: cari obat lain berisi sama, stok ≥ jumlah, boleh, tidak alergi; bila ada = saran memakai obat itu dengan keterangan `isi sama, stok ${nama} kurang`; bila tidak ada = saran obat asal dengan keterangan `stok ${n}`.
4. Pengganti alergi (`altAlergi`): obat isi sama dulu, lalu `PENGGANTI`; syarat stok > 0, boleh, tidak alergi, belum di kartu.

### 8.7 Tanda vital (`vitWarn`, `:358`)
- Suhu: koma desimal diubah titik. ≥ 38 → `Suhu ${teks}°C: demam`; ≥ 39,5 → tambahan `pertimbangkan rujuk`.
- Tensi: dipecah `/`. sistol ≥ 140 atau diastol ≥ 90 → `Tensi ${teks}: tinggi`; sistol terisi dan < 90 → `Tensi ${teks}: rendah`.
- Semua kalimat digabung ` · ` dalam kotak merah. Nadi, napas, dan isian lain tidak punya ambang.

### 8.8 Stok (`sedia.js:149-159`)
- Batch kedaluwarsa jika `ED` (tanggal terakhir bulan ED) < hari ini. Stok = jumlah batch yang belum kedaluwarsa.
- Pengurangan: batch belum kedaluwarsa diurut `ED` naik (ED terdekat dulu); ambil `min(isiBatch, sisaKebutuhan)` per batch.
- Mutasi dicatat dengan jumlah yang benar-benar terambil (negatif).
- Stok tidak pernah ditimpa; hanya mutasi.

### 8.9 Lain-lain
- `menunggu(jam)` = `max(1, menitSekarang − menitDaftar)` menit.
- Nomor surat: `SK` (istirahat) atau `RJ` (rujuk) `-UKK/${yyyy}/${mm}/${urut 4 digit}`.
- Tanggal surat memakai nama bulan Indonesia dan nama hari (`HARI`, `BULAN`, `:461-466`).
- Penyakit utama = kode pertama; hanya itu yang masuk `kel` baris pelayanan dan riwayat.
- Teks hasil riwayat: istirahat `Surat ${n} hari`; rujuk `Dirujuk ${tujuan}`; datang `Diminta datang bila belum membaik`; lainnya `—`.
- Ringkasan obat riwayat: `${kata pertama nama obat} ${jumlah}` dipisah `, `; `—` bila tak ada obat.

## 9. Teks dan saran SEDIA ✦

| Tempat | Teks | Masukan | Jenis |
|---|---|---|---|
| Kotak kode, `✦ Saran SEDIA` + `yang cocok dengan keluhan ditaruh paling depan` (`:370`) | Penanda dan pengurutan ubin kode | Teks keluhan, kata pemicu tiap kode, kunjungan per bulan | **Aturan** (kecocokan kata). Audit §10 butir 2 menyebut kamus AI-0 versi cepat sebagai pengembangan; prototipe hanya kata kunci |
| Kartu `✦ SARAN SEDIA untuk …` (`:389`) | Obat paket dengan jumlah | Kode terpilih, paket per kode, golongan, alergi, stok, isi zat, diwakilkan | **Aturan** (paket tetap per kode). Audit §10 butir 3: paket belajar dari pasangan penyakit-obat data impor; bukan model |
| `(isi sama, stok … kurang)`, `(stok n)` | Alasan penggantian | Stok, isi zat | Aturan |
| `${obat} tidak disarankan: alergi …` | Peringatan alergi dan pengganti | Alergi pasien, `ISI`, `PENGGANTI` | Aturan |
| `Dari kebiasaan UKK ini. Periksa sebelum memberi.` | Catatan kaki kartu saran | | Teks tetap. Klaim "kebiasaan UKK" = paket tetap dari data contoh |
| `Keluhan terdengar berat…` | Peringatan diwakilkan | Keluhan, `KELUHAN_BERAT` | Aturan (regex) |
| `Suhu …: demam`, `pertimbangkan rujuk`, `Tensi …: tinggi/rendah` | Peringatan tanda vital | Suhu, tensi | Aturan (ambang) |
| `Memburuk setelah diobati: pertimbangkan rujuk (bagian 4).` | Saran rujuk | Pilihan Kondisi = memburuk | Aturan |
| Kotak Lanjutan | Penawaran lanjutan | Kunjungan terakhir ≤ 30 hari | Aturan |

Tidak ada LLM dan tidak ada model di halaman ini. Semua ✦ adalah aturan. Ingat: peringatan ditulis "Periksa sebelum memberi"; perawat yang memutuskan. Obat keras tidak pernah masuk saran (audit §10 butir 3).

## 10. Hanya demo dan disimulasikan

### Hanya demo (jangan dibangun)
- Antrean awal, daftar Selesai awal (3 baris: A-03, A-04, A-06) dan Dilewati awal (A-05) (`:268-269`, `sedia.js:164-165`).
- Mahasiswi hasil bangkitan (1.248 orang), 2 pegawai contoh, 10 mahasiswi berriwayat (`sedia.js:83-129`).
- Jam demo: `menitKini` mulai 09.16, maju 4 menit per kunjungan selesai; jam daftar `09.xx`; tanggal demo `9 November 2026` (`sedia.js:135`); tanggal riwayat baru ditulis `9 Nov` tetap (`:516`); tahun riwayat 2026 tetap (`:465`).
- Dialog Pindai KTM: kotak kamera, tiga tombol contoh (`:523-524`).
- Tombol Darurat › Pegawai `Ustadzah Rina Musyrifah (contoh)` (nomor `D-01` tetap) dan Tamu `D-02` tetap, `prompt()` bawaan peramban (`:526`, `:537`).
- Toast demo: `Mockup: menelepon …`, `Mockup: WhatsApp ke …`, `Mockup: surat dikirim ke printer.`, `Halaman cek keaslian: … (contoh)`.
- `NO_SURAT_BERIKUT = 47`, nomor urut surat riwayat = tanggal + 7, jam tanda tangan `09.16`, jam kunjungan lama sintetis (`:468`).
- Penyimpanan `localStorage`, `storage` event, `SEDIA.dengar`, `ulangContoh`, `document.write` pemuat `sedia.js?v=` (`:236`, komentar `ponytail:`: "selalu ambil sedia.js terbaru… berkas kecil & lokal"; hanya mekanisme demo).
- Pita pembanding varian `.cmp` dan varian A (`:24-27`, `:52-53`).
- Penanda otomatis nama → laci profil (`sedia.js:265-289`, komentar `ponytail:`): perilaku kerangka, di PRD Kerangka.
- "Ganti peran": ada di kerangka, bukan di halaman ini.

### Disimulasikan (harus dibangun asli)
| Di prototipe | Versi asli |
|---|---|
| Toast `Memanggil … (suara dan layar depan)` tanpa suara | Panggilan nyata: kirim ke layar TV antrean dan suara peramban (JTBD P9). Nomor saja di layar depan (konsep §8) |
| Antrean lewat `localStorage` antar tab | Antrean di server (satu server LAN per lembaga), sinkron ke TV dan kios; nomor tidak pernah mundur atau hilang |
| Tombol **Lewati** langsung memindahkan, teks "dipanggil 2×" hanya tulisan | Aturan konsep §3: pindah ke Dilewati setelah dipanggil 2 kali tanpa datang. Hitung `kali_panggil` per nomor. Tombol Lewati mencatat satu panggilan gagal (lihat 13) |
| **Jeda**: toast bilang isian disimpan, kenyataannya `k=null` | Simpan draf kunjungan (semua isian). Saat dipanggil lagi, isian kembali |
| **Batalkan**: toast dan dialog bilang alasan tercatat di Catatan aktivitas, tidak ada panggilan `catatAktivitas` | Tulis catatan aktivitas (`SEDIA.catatAktivitas`, `sedia.js:231`): `[kapan, siapa, jenis, apa, sebelum, sesudah, alasan, isiKlinis]`, dengan `isiKlinis = true` supaya Keuangan hanya melihat bahwa ada pembatalan tanpa isi (konsep §8). Nomor dan orang jelas |
| **Selesai** tidak menulis catatan aktivitas | Tentukan di PRD Aktivitas apakah kunjungan selesai dicatat (lihat 13). Perubahan data kesehatan di profil juga harus tercatat |
| `kurangiStok` memotong stok sesuai kebutuhan dan menulis mutasi `Diberikan ke pasien` | Sama, tetapi atomik di server; dalam satu transaksi dengan penulisan baris pelayanan, riwayat, dan antrean |
| Stok kurang: `Beri N saja`, `Ganti …` tidak mencatat kebutuhan yang tak terlayani | Catat kebutuhan nyata (audit §10 butir 4): jumlah yang tak terlayani dan penggantian harus tercatat agar perkiraan tak bias ke bawah |
| `Masukkan ke usulan belanja` hanya pindah halaman | Bawa obat (dan kekurangan) ke usulan belanja |
| Biaya obat memakai satu harga beli per obat (`sedia.js:187`, komentar `ponytail:` "satu harga beli per obat (nota terakhir); versi jadi memakai harga batch FEFO yang diambil") | Baris pelayanan menyimpan batch yang diambil; harga = harga beli batch (FEFO) |
| Nomor surat tetap 47, tidak disimpan | Nomor berurut per jenis (SK, RJ), per tahun dan bulan, dialokasikan saat Selesai bila ada surat, atau saat Cetak (lihat 13) |
| Tanda tangan elektronik berupa kotak teks | Tanda tangan elektronik asli oleh perawat yang masuk, waktu server |
| QR menunjuk `https://sedia.stdiis.ac.id/cek/${nomor}` dan `Coba pindai QR` hanya toast | Halaman cek keaslian nyata yang memverifikasi nomor surat dan menampilkan nama disamarkan serta tanggal terbit, tanpa isi klinis |
| `Cetak` toast | Cetak A4 asli (jendela cetak) dengan kop |
| Kabari wali: kotak centang hanya disimpan | Kirim kabar ke kontak wali yang disetujui mahasiswi (JTBD P6, ≤ 1 menit); jangan tulis keluhan |
| Pindai KTM: tiga contoh | Baca barcode lewat kamera atau pemindai USB |
| Edit profil di HP (`m[key]=…`) langsung mengubah objek, tidak memanggil `SEDIA.simpanOrang` | Simpan ke buku induk (dengan catatan aktivitas, hak "Mengubah alergi & data kesehatan" = Perawat, `pengaturan.html:121`) |
| `SEDIA.antrean` memfilter antrean berisi NIM tak dikenal | Pastikan antrean selalu merujuk pasien yang ada |
| QR dan font dimuat dari internet | Muat lokal agar tetap jalan tanpa internet (JTBD P7) |

## 11. Kasus tepi yang ditangani

- Alergi: obat di kartu yang kena alergi diblokir di kartu (merah) dan saat Selesai; pengganti disarankan (`:395-397`, `:510`).
- Obat keras dikunci; obat bebas terbatas dikunci pada kunjungan diwakilkan (`:255`, `:407`).
- Stok kurang: pilihan Beri sebagian, Ganti isi sama / pengganti, Masukkan ke usulan (`:398`). Data contoh sengaja membuat kasus ini muncul (setirizin 3 butir).
- Obat paket diganti isi sama bila stok asal kurang (`:383`).
- Orang yang sama tidak dapat dipilih dua kali sebagai yang sakit dan pengambil (`:535`).
- Memanggil orang lain saat ada yang diperiksa: yang diperiksa dijeda dan naik ke atas antrean dengan toast (`:495`).
- Pegawai dan tamu: tanpa riwayat tersimpan, tanpa wali, label NIP/Jabatan di surat; tamu hanya lewat Darurat (`:333-334`, `:430`, `:516`).
- Kunjungan kedua pada hari yang sama, kunjungan 0–1 hari lalu: ditulis `kemarin` (`:552`). (Konsep §3 minta "Lanjutkan kunjungan itu / Kunjungan baru"; prototipe memakai kotak Lanjutan.)
- Keluhan berat pada kunjungan diwakilkan: peringatan (`:367`).
- Suhu ≥ 39,5: tambahan saran rujuk (`:358`).
- Kunjungan lama tanpa jam: jam dibuat tetap dari tanggal (`:468`).
- Kode "Belum pasti (R69)" tersedia sebagai pengganti saat tidak ada kecocokan (`:372`).
- Tombol Selesai tidak menolak jumlah obat melebihi stok; `kurangiStok` mengurangi sebanyak stok yang ada (`sedia.js:158`). Lihat 13.
- `Esc` di kotak cari mengosongkan; `Enter` memilih baris terpilih (`:309`).
- Antrean tersimpan yang menyebut orang tak dikenal dibuang, bukan membuat halaman kosong (`sedia.js:166`).
- Pustaka QR gagal termuat: kotak QR diisi teks `QR` (`:293`).
- Tombol Panggil lagi, Lewati, Panggil: `findIndex` negatif pada `lewati`/`panggilLagi` tidak dijaga (`:497-498`); asli harus menolak nomor yang sudah tidak ada.

## 12. Kriteria terima

- [ ] Halaman `/pemeriksaan` hanya bisa dibuka Perawat; Keuangan ditolak.
- [ ] Kepala menampilkan judul, sub dengan jumlah menunggu dan selesai, kotak cari, Pindai KTM, Darurat, persis teksnya.
- [ ] Cari mulai pada 2 huruf, menampilkan maks 8 hasil, header `Dari … mahasiswi dan … pegawai · ↑↓ lalu Enter`, atau `Tidak ditemukan. Coba NIM atau pindai KTM.`
- [ ] `↑` `↓` `Enter` `Esc` bekerja di kotak cari; `/` memfokus kotak cari bila tidak sedang mengetik.
- [ ] Baris mahasiswi punya tombol `Periksa` atau `Panggil ${nomor}` dan `Diambilkan teman`; baris pegawai satu tombol dengan chip `di antrean …` atau `Datang sendiri`.
- [ ] Panel Antrean: tiga tab dengan jumlah, tooltip, urutan menurut nomor, lama menunggu menurut rumus, `Lewati`, `Panggil lagi`, baris Selesai membuka laci profil.
- [ ] Mahasiswi yang belum antre dan ada antrean: dialog `${nama} belum antre` dengan dua pilihan; "Masukkan ke antrean" menaruh di akhir dan memberi nomor `A-NN`.
- [ ] Memanggil saat ada yang diperiksa menjeda yang lama ke atas antrean dengan toast persis.
- [ ] Empat bagian bernomor 1–4 dengan judul dan sub persis.
- [ ] Chip 10 kata keluhan menambah kata dengan pemisah `, `.
- [ ] Ubin kode: 20 kode, urut skor lalu kunjungan per bulan, penanda cocok/terpilih, kapsul Utama, `↑` dan `×`, saring, `Belum pasti (R69)` tersedia.
- [ ] Kotak Lanjutan muncul hanya bila kunjungan terakhir ≤ 30 hari, bukan diwakilkan; ketiga keadaannya dan semua tombolnya bekerja.
- [ ] Kartu saran obat menampilkan obat paket tanpa duplikasi isi zat, mengganti isi sama saat stok kurang, melewati obat keras dan alergi, dan **Tambahkan** menambahkan semua dengan aturan awal yang benar.
- [ ] Daftar cari obat: maks 8, stok, chip golongan, obat keras dan terkunci tidak bisa diketuk, obat alergi bertanda.
- [ ] Kartu obat: stepper (min 1; diwakilkan maks 6 dengan toast), pilihan aturan pakai, hapus.
- [ ] Peringatan alergi dan stok kurang muncul dengan tombol persis, termasuk `Beri ${n} saja` hanya bila stok > 0.
- [ ] Tindakan: tujuh chip baku, tambah tindakan lain, catatan perawat.
- [ ] Hasil kunjungan: tiga kartu (biasa) atau dua kartu (diwakilkan); istirahat menampilkan stepper 1–3 hari; rujuk menampilkan tujuan, alasan wajib, kotak Kabari wali dengan chip persetujuan.
- [ ] Selesai menolak (dengan toast persis) bila kode kosong, obat kena alergi, atau rujuk tanpa alasan, berurutan seperti 4.3.
- [ ] Selesai mengurangi stok per obat (ED terdekat dulu), menulis satu baris pelayanan tanpa diagnosis, menambah Selesai dan riwayat (mahasiswi), lalu memanggil berikutnya atau kembali ke antrean dengan toast persis.
- [ ] `Ctrl+Enter` / `⌘+Enter` = Selesai & panggil.
- [ ] Jeda menyimpan isian dan dapat dilanjutkan (versi asli, lihat 10).
- [ ] Batalkan memunculkan tiga alasan, mencatat ke Catatan aktivitas tanpa isi klinis untuk Keuangan (versi asli).
- [ ] Pindai KTM, Darurat (mahasiswi, pegawai, tamu), Obat diambilkan teman, Pratinjau surat memiliki teks, tombol, dan perilaku di bagian 5.
- [ ] Kunjungan diwakilkan: pita DIWAKILKAN, tanpa tanda vital, obat bebas maks 6, hasil Cukup obat / Minta datang sendiri, tidak ada surat/rujukan.
- [ ] Kunjungan darurat menampilkan pita DARURAT; tamu tidak punya profil.
- [ ] Surat istirahat dan rujukan berkop, bernomor `SK-UKK/` atau `RJ-UKK/`, dengan QR, tanda tangan elektronik, tanggal akhir istirahat benar.
- [ ] Di HP: tab Antrean / Periksa / Profil, bilah aksi tetap di dasar, tanda vital dua kolom, semua target sentuh ≥ 44px.
- [ ] Profil HP: edit Data, Kesehatan (alergi tambah/hapus), Kontak wali (format HP, sapaan, jadikan utama, hapus, tambah), Riwayat dengan tiga saringan dan detail.
- [ ] Label "Mahasiswi", "NIM", "asrama", "kamar" tampil apa adanya, tetapi diambil dari pengaturan label fasilitas.
- [ ] Tidak ada `if peran === 'laila'` di kode.

## 13. Belum jelas

Jangan ditebak oleh pembangun; tanyakan ke pemilik.

1. **Jeda**: toast bilang "Isian disimpan" tetapi kode membuangnya (`:506`). Pilih: draf benar-benar disimpan (konsep §4.2 "draf disimpan").
2. **Batalkan**: teks bilang alasan masuk Catatan aktivitas, tetapi `catatAktivitas` tidak dipanggil di halaman ini. Apa persisnya jenis, isi, dan apakah nomor dikembalikan ke antrean? Konsep §4.2 minta alasan bebas; prototipe hanya tiga pilihan.
3. **Catatan aktivitas lain**: apakah Selesai, Jeda, Lewati, Panggil, dan perubahan profil dicatat? Prototipe tidak mencatat satu pun di halaman ini.
4. **Lewati vs "Dipanggil 2 kali"**: prototipe memindahkan ke Dilewati pada ketukan pertama; teks tab bilang setelah dipanggil 2 kali. Aturan mana yang berlaku? Istilah konsep §11 "Tidak hadir" vs layar "Dilewati".
5. **Alasan darurat**: konsep §3 meminta alasan tercatat; dialog Darurat tidak punya isian alasan. Mahasiswi yang dipilih lewat Darurat › Mahasiswi tidak ditandai darurat (`mulaiDari` tidak mengoper `darurat`).
6. **Nomor surat**: kapan dialokasikan (saat Lihat surat, saat Cetak, saat Selesai)? Apakah Batalkan & terbitkan ulang surat ada (konsep §4.3/§4.4)? Format `0043` (konsep) vs `0047` (kode). Urut per bulan atau per tahun? Prototipe tidak menyimpan surat.
7. **"Jangan tulis keluhan"** (konsep §4.4, PR-6): tidak ada di prototipe. Surat istirahat memuat ` karena <penyakit>`. Apakah versi asli menyediakan pilihan itu?
8. **Surat dan hasil ulang**: surat tidak diterbitkan/dicetak otomatis saat Selesai; hasil istirahat tidak mensyaratkan membuka surat. Apakah surat harus otomatis dibuat/tersimpan?
9. **Kabari wali**: format pesan, saluran (WhatsApp/telepon), siapa mengirim, dan apa yang dicatat. Prototipe hanya menyimpan kotak centang. Aturan persetujuan: kotak centang tetap bisa dipilih meski belum setuju (hanya chip kuning).
10. **Catatan perawat** dan `lanjut`/`kondisi`/`baru` tidak ikut tersimpan ke riwayat atau baris pelayanan. Apakah catatan perawat disimpan permanen (privasi: hanya perawat)?
11. **Stok melebihi**: Selesai tetap berjalan bila jumlah > stok (stok hanya turun sebanyak yang ada). Apakah harus ditolak atau diwajibkan "Beri sebagian"? Konsep §4.2 juga minta pilihan "Rujuk" dan "Jumlah di lemari beda?" (koreksi stok cepat) yang tidak ada di prototipe. Persetujuan "mahasiswi setuju" untuk Ganti isi sama (konsep) juga tidak ada.
12. **Obat keras di paket**: konsep §4.2 minta catatan "perlu pelimpahan dokter" bagi obat keras dalam paket; prototipe membuangnya diam-diam (mis. permetrin untuk Gudik).
13. **Nomor batch dan lemari**: konsep §4.2 minta "ambil: batch · rak" per baris obat; prototipe tidak menampilkannya. Wajib dibangun atau tidak?
14. **Kode penyakit**: konsep §4.2 menyebut radio maks 3 + "+ kode kedua"; prototipe menampilkan semua 20 kode dan boleh banyak. Versi pemilik adalah prototipe; audit §10 butir 2 menyebut "maksimal 3 saran plus paling cocok" untuk versi AI. Mana yang dibangun?
15. **Aturan pakai bawaan**: `ATURAN_OBAT` (aturan bawaan per obat, `sedia.js:61`, dipakai Katalog) **tidak dipakai** di Pemeriksaan; Pemeriksaan memakai `3×1 sesudah makan` (atau `oles 2×sehari` untuk `tube`). Samakan?
16. **Privasi baris pelayanan**: `tambahPelayanan` menulis `nama` dan `nim`, tetapi konsep §6.1 bilang Keuangan melihat baris ini tanpa nama. Siapa yang menyaring?
17. **Antrean Keuangan/layar**: konsep §8 "layar depan hanya nomor"; halaman ini menampilkan nama dan keperluan ke perawat (benar menurut konsep).
18. **Offline** (JTBD P7): tidak disebut di halaman ini. Apa yang tetap berjalan tanpa internet (QR, font, antrean)?
19. **Pegawai dan tamu**: label Surat `NIM` bagi tamu; `Kamar` hilang; tamu tidak punya NIK. Aturan kolom identitas umum (`jenis` + `nomor_identitas`) belum ditentukan. Cari pegawai memakai `nim` dengan `includes` tanpa huruf kecil, sehingga `p-014` tidak cocok; `PEGAWAI.length` pada header hasil cari ikut menghitung tamu.
20. **Tab Selesai** kosong tanpa teks; tombol "Koreksi", "Cetak ulang surat", "Batalkan & terbitkan ulang", "Retur obat", "Kirim ulang kabar wali", cari dan saring (konsep §4.3) tidak ada di prototipe; baris Selesai hanya membuka laci profil.
21. **Alt+1…4** dan `↑ ↓` untuk memilih kode (konsep §4.2 "Keyboard") tidak ada di prototipe; yang ada hanya `/`, `Ctrl+Enter`, dan `↑ ↓ Enter Esc` di kotak cari.
22. **Hasil kunjungan** konsep §4.2 meminta "mulai hari ini atau kemarin", "keperluan", "pengantar, kendaraan"; prototipe tidak punya. Tampilan HP konsep §4.5 (langkah dilipat, menu ⋯) berbeda dari prototipe (tab, bilah aksi). Tulis versi prototipe.
23. **Nilai di luar batas tanda vital** konsep (SpO₂ dan lain) tidak memberi peringatan di prototipe selain suhu dan tensi.
24. **Notifikasi kunjungan kedua pada hari yang sama** (konsep §3 "Sudah berkunjung jam 09.10 …"): tidak ada.
25. **Tanggal Hijriah** pada surat (konsep §4.4) tidak ada di prototipe.
26. **Tooltip tab antrean** memakai atribut `title` pada daftar, bukan pada tab; di HP tidak terbaca.
27. **Kunci penyimpanan** isian profil di HP: profil laci bersama (`mahasiswi.html`) dan profil inline memegang data yang sama; belum jelas mana yang jadi satu-satunya jalur ubah.
