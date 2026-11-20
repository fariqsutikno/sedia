# Layar depan: Layar TV (`/antrean-tv`) dan Kios (`/kios`)

HEAD awal `084d00b`. Prototipe: `antrean-tv.html`, `kios.html`. Potret awal: lihat `docs/audit-ui/tangkapan-sesudah/` (sesudah) dan perbandingan di laporan.

## Keadaan sebelum
Alur backend sudah ada (antrean per hari, nomor atomik, nomor lama tidak dobel, darurat di depan, cakupan klinik). Kedua layar **bukan publik tanpa login**: keduanya butuh sesi akun (halaman `kios`/`antrean-tv` di paket, hak `pemeriksaan`); itu mekanisme perangkat yang ada dan tidak dilemahkan.

## Selisih
### A. Tampilan murni
| # | Selisih | Berkas | Pelaksana |
|---|---|---|---|
| A1 | Kios: kepala (24px, pad 18), h1 36/44, kartu putih bergaris tanpa bayangan, kotak pindai garis #BFD3F2, kolom NIM tebal 420px, papan #F4F8FF, tombol keperluan, kartu nomor berbingkai 150px, keterangan 20px/34px, tombol Selesai biasa (bukan besar), pita galat/kuning, hitung mundur 16px | `styles/kios.css`, `Kios.tsx` | saya |
| A2 | TV: "Belum ada yang dipanggil" → "Belum ada panggilan"; daftar kosong → "Tidak ada" (36px); subjudul kampus | `LayarTv.tsx`, `tv.css` | Sonnet TV |

### B. Butuh data / fungsi (bukan sekadar tampilan)
| # | Selisih | Penanganan |
|---|---|---|
| B1 | Kios "Pindai KTM" hanya berpindah layar tanpa kamera | kamera sungguhan lewat `KameraPindai` (zxing), kode `SEDIA:NIM` atau NIM; gagal izin/tak terbaca → pesan + jalur ketik NIM |
| B2 | TV tanpa dentang dan suara | dentang dua nada (660/880 Hz) + ucapan "Nomor antrean A, 8. Silakan ke ruang periksa." (id-ID, laju 0,9) lewat Web Speech; tombol Suara di pojok = sentuhan pengguna untuk izin autoplay; kalimat ada di `lib/rumus/kios.ts` + tes |
| B3 | TV: tanggal Hijriah selalu tampil | ikut Pengaturan › Kalender (`tampil`, `geser`), `teksHijriah`; `bacaLayar` membawa `hijriah` |
| B4 | Judul kepala kios dari klinik, bukan "Judul di TV" | kios memakai `antre.judulTv` bila ada |
| B5 | Subjudul kampus ("STDI Imam Syafi'i Jember") tak ada datanya | dihapus (nama klinik apa adanya, satu baris); dicatat |

### C. Bentrok
- C1: Layar konfirmasi kios menampilkan **nama lengkap** (prototipe dan kios.md §6 menyebutnya sengaja). Dipertahankan, hanya setelah NIM cocok persis dan dibatasi laju; TV tidak pernah menampilkan nama (inisial hanya bila diatur).
- C2: `MENIT_PER_ORANG = 6` tetap `[ASUMSI]`.

### E. Keamanan / bug
- E1: `/kios/cari` tanpa batas laju → enumerasi NIM + nama. Tambah batas laju per sesi+IP (`TERLALU_SERING` 429), pesan sama untuk tidak ada/tidak aktif.
- E2: `ambilDiKios` menerima `pasien_id` dari jenis apa pun (tamu, dll.); batasi mahasiswi/pegawai aktif seperti `cari`.
- E3: sesi berakhir (12 jam) → kios menampilkan "NIM tidak ditemukan" dan TV membeku diam-diam. Kios: bedakan galat (sesi habis, terlalu sering, tak tersambung); TV/Kios: 401 → muat ulang (ke halaman masuk).

### D (tanya pemilik)
Tidak ada yang mengubah prototipe secara signifikan.

## Kriteria selesai
tsc, lint, test hijau; e2e `kios`, `pemeriksaan` hijau; potret Kios (1024×768, 390) dan TV (1920×1080, 1366×768) mirip prototipe; uji kamera dengan stream palsu.
