# Katalog obat SEDIA (data seed)

Berkas: `docs/data/katalog-obat.csv` (284 baris, UTF-8, pemisah koma, kolom teks memakai tanda kutip bila perlu).

**Status: semua dosis, golongan, VEN, kemasan, dan isi adalah USULAN sampai ditinjau apoteker.** Jangan dipakai untuk memberi obat sebelum ditinjau. Daftar tinjau ada di bawah.

## Isi

| Golongan | Jumlah |
|---|---|
| bebas | 50 |
| bebas_terbatas | 42 |
| keras | 127 |
| bukan_obat (alat kesehatan dan bahan habis pakai) | 65 |
| **Jumlah** | **284** |

- Ada di UKK sekarang (`di_ukk_sekarang = ya`): 128 baris. Mencakup 124 baris `profil-obat.csv` (cocok lewat kolom `nama_di_ukk` = `nama_baku`) dan 16 id `STOK` di `sedia.js` (cocok lewat `id_prototipe`).
- Khusus gigi (`spesialisasi = gigi`): 37 baris. Klinik gigi tetap memakai baris `umum` yang relevan (amoksisilin, metronidazol, klindamisin, parasetamol, dll.). Baris `gigi` hanya untuk barang khas gigi.
- Keyakinan rendah: 47 baris. Tanpa dosis: 54 baris, semuanya alat atau bahan (bukan obat).

## Kolom

Kolom sesuai permintaan, ditambah empat kolom:

- `nama_di_ukk`: nama baku di `profil-obat.csv` (bisa lebih dari satu, dipisah `|`). Dipakai untuk menyambung impor log klinik.
- `id_prototipe`: id lama di `sedia.js` (pct, amb, ctz, ctzm, ant, ibu, ora, znc, dmp, ctm, mik, vtc, mef, amx, ome, per).
- `di_fornas_fktp`: hasil pencocokan dengan Fornas 2023 (kolom FPKTP, dibaca dari PDF resmi Kepmenkes HK.01.07/MENKES/2197/2023). Nilai: `ya` (zat, kekuatan, bentuk cocok dan ditandai FPKTP), `bukan_fktp` (ada, tetapi hanya tingkat lanjut), `beda_sediaan: ...` (zat ada, kekuatan atau bentuk lain), `tidak_ada`, kosong (kombinasi merek, herbal, alat, tidak dicek). Restriksi Fornas penting dicatat di `catatan`. Adendum 1818/2024 belum dicek (137 baris terisi).
- `golongan_cek_produk`: `ya` bila golongan berbeda antar produk (nomor izin edar). Nilai `golongan` di katalog hanyalah bawaan. Golongan sebenarnya ikut kemasan: lingkaran hijau (bebas), biru (bebas terbatas), merah dengan K (keras). Saat mencatat stok, golongan produk nyata menimpa bawaan ini.
- `kode_kfa`: **kosong semua.** API KFA SATUSEHAT butuh token OAuth (dicoba 15 Nov 2026: `401 Invalid access token`). Isi setelah pemilik punya akun SATUSEHAT.

Catatan nilai:

- `golongan`: `bebas | bebas_terbatas | keras | bukan_obat` (nilai keempat untuk alkes dan bahan).
- `satuan` untuk sirup memakai `ml`; `isi_kemasan` adalah jumlah `satuan` per `kemasan_beli`. Nilai bawaan menurut bentuk (tablet: strip 10, sirup: botol 60 ml, tube: 1) adalah tebakan, bukan harga atau kemasan beli yang sebenarnya.
- `kelompok_obat` memakai kelompok di `profil-obat.csv` (nyeri_demam, lambung, ispa, diare, kulit, mata_telinga, gigi_mulut, kronis, anemia_haid, luka_cedera, layanan, lainnya), ditambah `alergi`, `infeksi`, `cacing`, `emergensi`.
- `perlu_resep_dokter = ya` untuk semua obat keras. `boleh_diberi_perawat = tidak` untuk obat keras dan bahan khusus dokter gigi.
- `pengganti_isi_sama`: dihitung otomatis dari zat aktif + kekuatan + bentuk yang sama. Baris dengan komposisi tidak pasti tidak diberi pengganti. Alternatif beda isi dari `PENGGANTI` di prototipe dicatat di kolom `catatan`.
- `ven_usulan`: V = vital (menyelamatkan nyawa, darurat), E = esensial (penyakit umum), N = nonesensial (gejala ringan, suplemen, alat penunjang). Bawaan awal, perawat mengubahnya di Pengaturan.
- `aturan_pakai_bawaan` mengikuti gaya prototipe (mis. `3×1 sesudah makan`). Pilihan prototipe ada lima; sisanya teks bebas. Jika sistem hanya menerima lima pilihan, petakan atau tambah pilihan.

## Sumber dan lisensi

Penyusunan tidak membuka berkas `.xlsx` dan tidak memuat data pasien. Isi disusun dari:

1. **Data UKK sendiri:** `docs/data/profil-obat.csv`; `STOK`, `ISI`, `ATURAN_OBAT`, `PENGGANTI`, `BELI` di `sedia-prototipe/mockup/aset/sedia.js`; `ATURAN_OBAT` di `sedia-prototipe/model/peta.py`. Milik proyek.
2. **Pengetahuan farmakologi umum dan label produk** untuk zat aktif, dosis dewasa, kontraindikasi, interaksi, penyimpanan. **Sumber ini tidak dikutip per baris dan tidak diperiksa ulang ke dokumen resmi saat penyusunan.** Itu sebabnya semua berstatus usulan.
3. **Kode ATC** (WHO Collaborating Centre for Drug Statistics Methodology, https://atcddd.fhi.no/atc_ddd_index/). Kode ATC dipakai sebagai pengenal. Indeks ATC/DDD hak cipta WHO CC Oslo, gratis untuk penelitian. Untuk produk komersial (SaaS), pemilik perlu meminta izin tertulis atau memakai kode saja tanpa menyalin nama kelas atau DDD. Kolom `kelas_terapi` ditulis sendiri, bukan salinan nama kelas ATC.
4. **Formularium Nasional 2023** (Kemenkes RI, dokumen pemerintah, Kepmenkes HK.01.07/MENKES/2197/2023, berlaku 1 Maret 2024; PDF di https://farmalkes.kemkes.go.id/unduh/kepmenkes-2197-2023/). Kolom `di_fornas_fktp` dibaca dari PDF ini (centang FPKTP). Adendum 1818/2024 belum dicek.
5. **Kode ICD-10** (WHO). Dipakai sebagai kode saja.
6. Tidak dipakai: MIMS, ISO Indonesia, atau sumber berbayar lain. openFDA tidak dipakai.

## Tidak dimasukkan dengan sengaja

Narkotika dan psikotropika (tramadol, kodein, diazepam, alprazolam, dll.), prekursor, kontrasepsi hormonal, vaksin, obat program (OAT, ARV, antimalaria ACT), insulin dan obat rantai dingin. Alasannya: aturan pencatatan dan kewenangan berbeda, perlu keputusan pemilik dan apoteker sebelum masuk ke SaaS. Belum ada obat resep khusus spesialis.

## Cara memperbarui

1. Ubah langsung `katalog-obat.csv` (satu baris satu produk atau satu zat+kekuatan+bentuk). Jangan mengubah `id` yang sudah dipakai data lain.
2. `id` berupa slug huruf kecil dan angka dipisah `-`. Tidak boleh ganda.
3. Kolom berisi banyak nilai dipisah `|` (`indikasi_icd10`, `pengganti_isi_sama`, `nama_di_ukk`).
4. Setelah mengubah, cek: CSV terbaca oleh Python `csv`; tidak ada `id` ganda; setiap id di `pengganti_isi_sama` ada; setiap `nama_baku` di `profil-obat.csv` muncul di `nama_di_ukk`.
5. Setelah apoteker meninjau satu baris, ubah `keyakinan` menjadi `tinggi` dan catat nama peninjau serta tanggal di `catatan`. (Disarankan menambah kolom `ditinjau_oleh` dan `tanggal_tinjau` saat skema basis data dibuat.)

## Daftar wajib tinjau apoteker

1. **Semua dosis** (`dosis_dewasa`, `dosis_maks_harian`, `aturan_pakai_bawaan`, `durasi_lazim`). Semuanya usulan. Dosis ditulis untuk dewasa dan konservatif; tidak ada dosis anak.
2. **Golongan obat per produk.** Riset 15 Nov 2026: golongan ditetapkan per nomor izin edar, bukan per zat aktif. Konflik sudah diputuskan: setirizin tablet 10 mg = keras (ada produk kunyah yang bebas terbatas, jadi `golongan_cek_produk = ya`); ibuprofen 400 mg = keras, 200 mg = bebas terbatas; ambroksol tablet = keras (prototipe yang salah); mikonazol krim 2% = bebas terbatas (gel oral keras); laktulosa sirup = bebas. Baris dengan `golongan_cek_produk = ya` wajib dicek pada kemasan saat stok dicatat. Golongan menentukan kewenangan perawat. Baris lain yang masih meminta cek label: `ibuprofen-200-tablet`, `loratadin-10-tablet`, `permetrin-losion-1`, `benzoil-peroksida-gel-25`, `klindamisin-gel-1`, `benzidamin-kumur-015`.
3. **Baris berisi fenilpropanolamin (PPA)**: `tera-f-tablet`, `alpara-tablet`, `flutamol-p-kapsul`. Riset: BPOM tidak menarik PPA. Siaran pers BPOM 16 April 2009 membatasi PPA maks 15 mg per takaran dan melarangnya pada obat flu/batuk anak di bawah 6 tahun. Status izin edar terbaru tidak ditemukan, jadi cek di cekbpom.pom.go.id sebelum produk dipakai. Waspada hipertensi dan hipertiroid.
4. **Kekuatan yang diasumsikan** karena di log tidak tertulis: `sanmol-500-tablet`, `gastrucid-tablet`, `metilprednisolon-4-tablet`, `domperidon-10-tablet`, `farsifen-salfenal-tablet`, `deksametason-0-5-tablet`, `asiklovir-400-tablet`, `betametason-salep-01`, `erlamycetin-tetes-mata`, `guaifenesin-100-tablet`, `insto-tetes-mata`, `mometason-krim-01`.
5. **Baris keyakinan rendah** (47), komposisi atau varian belum jelas, cek kemasan sebenarnya: `caviplex-tablet`, `tera-f-tablet`, `demacolin-tablet`, `sangobion-kapsul`, `salonpas-merah-koyo`, `spasminal-tablet`, `teosal-tablet`, `saline-wound-wash`, `sanmaag-sirup`, `actifed-hijau-sirup`, `actifed-merah-sirup`, `alpara-tablet`, `bodrex-biasa-tablet`, `bodrex-flu-batuk-tablet`, `bodrex-extra-tablet`, `kloramfekort-salep`, `diapet-kapsul`, `flutamol-p-kapsul`, `komix-biru-sirup`, `komix-hijau-sirup`, `mixalgin-tablet`, `neurobion-biru-tablet`, `neurobion-pink-tablet`, `obh-combi-plus-sirup`, `plantacid-sirup`, `plantacid-forte-tablet`, `rohto-tetes-mata`, `siladex-expectorant-sirup`, `balsem-otot`, `attapulgit-pektin-tablet`, `laktulosa-sirup`, `salbutamol-nebul-2-5`, `balsem-inhalasi`, `karbogliserin-tetes-telinga`, `antangin-cairan`, `permetrin-losion-1`, `benzoil-peroksida-gel-25`, `klindamisin-gel-1`, `underpad`, `mepivakain-3-kartrid`, `prilokain-felipresin-kartrid`, `benzokain-gel-20`, `lidokain-spray-10`, `benzidamin-kumur-015`, `kolin-salisilat-gel`, `formokresol`, `alvogyl-pasta-dry-socket`.
6. **Aturan pakai bawaan yang beda dengan prototipe** (prototipe memakai satu dari lima pilihan; omeprazol di prototipe `1×1 malam`, padahal umumnya sebelum makan pagi): `vitamin-c-50-tablet`, `omeprazol-20-kapsul`, `oralit-sachet`, `zinc-20-tablet`, `amoksisilin-500-kapsul`, `antasida-doen-tablet`, `mikonazol-krim-2`, `parasetamol-500-tablet`, `permetrin-krim-5`.
7. **Obat suntik, infus, nebul, dan gawat darurat** (hanya atas pelimpahan dokter atau protokol): `salbutamol-nebul-2-5`, `epinefrin-1mg-ml-injeksi`, `deksametason-5mg-injeksi`, `difenhidramin-10mg-ml-injeksi`, `nacl-09-infus`, `ringer-laktat-infus`, `dekstrosa-5-infus`, `dekstrosa-40-injeksi`.
8. **Obat dan bahan gigi** (batas dosis anestesi lokal per kg, konsentrasi natrium hipoklorit, status formokresol). Perlu ditinjau bersama dokter gigi.
9. **Metamizol** (`mixalgin-tablet`): risiko agranulositosis, tentukan perlu tidaknya dibawa ke SaaS.
10. **Kemasan** (`kemasan_beli`, `isi_kemasan`) dan **penyimpanan**: nilai bawaan menurut bentuk, cocokkan dengan pembelian nyata.
11. **`ven_usulan`**: aturan penetapan V, E, N dan pembagian per baris.
12. **Kode ATC**: cocokkan dengan indeks ATC WHO. Adendum Fornas 1818/2024 belum dicek.
14. **Dasar hukum kewenangan perawat.** Prototipe merujuk UU 38/2014. UU 17/2023 tentang Kesehatan kini menjadi dasar. Permenkes 3/2021 (penggolongan obat) dicabut oleh Permenkes 28/2022. Teks pasal kewenangan perawat dan peraturan pelaksanaannya tidak ditemukan saat riset, jadi minta pemilik atau apoteker memastikan sebelum aturan 'perawat hanya obat bebas dan bebas terbatas' dikunci di SaaS.
15. **Temuan riset lain**: metamizol (Mixalgin) masih berizin dan berstatus obat keras, tidak ditemukan larangan BPOM, tetapi komposisi Mixalgin tidak terkonfirmasi (tetap keyakinan rendah). Batas domperidon 30 mg/hari dan 7 hari sesuai label produk. Zink 20 mg untuk diare adalah terapi anak, manfaat dewasa lemah. Kode KFA tidak diambil: API butuh token OAuth dan peramban KFA publik berupa aplikasi web yang tidak saya telusuri lebih jauh.
13. **Interaksi dan kontraindikasi**: ringkasan yang paling sering penting, bukan daftar lengkap.
