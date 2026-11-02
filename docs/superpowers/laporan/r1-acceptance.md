# SEDIA Rencana 1 (v0.1.0) — Pemeriksaan penerimaan

Hasil (setelah gelombang perbaikan akhir): `pnpm -C web test` 96 lulus; `lint` bersih; `build` berhasil; `e2e` 10 lulus.

## Kriteria Rencana 1

| Kriteria | Bukti (file · nama tes) | Status |
|---|---|---|
| AC-ST-1 Tabel Stok urut per kolom, tab menyaring | `web/e2e/stok.spec.ts` · "t13 Rina: tab ED, urut ED terdekat, Kartu stok"; `web/src/server/stok/daftar.test.ts` · `tab_ed90_dan_urut_ed`, `tab_hampir_habis_dan_pakai_dulu`, `urut_habis_dan_ed_menaruh_kosong_di_akhir_dan_status_berurutan`; kontrol "Urutkan" di HP: e2e "Stok desktop: tanpa Urutkan…; 390 px: Urutkan tampil…" | Lulus |
| AC-ST-2 Saldo Kartu stok cocok dengan `stok(obat)` | `web/src/server/stok/kartu.test.ts` · `kartu_rekonsiliasi (AC-ST-2)` | Lulus |
| AC-CA-1 Tidak ada endpoint hapus | `web/src/server/auth/sesi.test.ts` · `setiap_rute_dibungkus_dan_tanpa_delete` (memindai semua `route.ts`: tanpa DELETE/PUT/PATCH, semua dibungkus `bungkus`). Tidak diduplikasi. Cakupan: hanya rute Rencana 1. | Lulus (untuk rute yang ada) |
| AC-SH-1 Tanpa scroll mendatar di 390/820/1100/1440 px | `web/e2e/stok.spec.ts` · "AC-SH-1: Stok tanpa scroll mendatar di 390, 820, 1100, 1440 px". Hanya halaman Stok; halaman lain belum ada. | Sebagian (Stok saja) |
| Izin: pengguna tanpa izin Stok (yoga) | `web/e2e/stok.spec.ts` · "yoga (Paket Admin klinik) tanpa izin Stok: API 403, halaman menampilkan pesan" | Lulus |

## Review Focus

| # | Hal yang dijaga | Bukti | Status |
|---|---|---|---|
| 1 | Obat tanpa pemakaian: "lebih dari setahun", bukan Infinity/NaN | `web/src/lib/rumus/stok.test.ts` · `habisAtauLama` (kasus `habisAtauLama(50, 0)`). Tampilan di halaman tidak diuji e2e. | Sebagian |
| 2 | Batch lewat ED: KEDALUWARSA, tidak dihitung stok, diabaikan ED terdekat | Jalur baca nyata (`bacaStokObat`, `kartuStok`) menyaring `ed >= hari ini` (WIB) tanpa menunggu sapuan status: `web/src/server/stok/mutasi.test.ts` · `ed_kemarin_dengan_status_tersimpan_siap_pakai_tidak_dihitung` dan `stok_mengabaikan_batch_kedaluwarsa`. Sapuan harian dalam proses: `web/src/server/stok/sapu.test.ts` | Lulus |
| 3 | Pencarian `%`, `_`, `'` dibaca apa adanya | `web/src/server/stok/daftar.test.ts` · `cari_karakter_khusus`; e2e "cari: URL menjadi keadaan, simbol dibaca apa adanya…" (`_`) | Lulus |
| 4 | Hari ke ED dihitung per hari kalender WIB | `web/src/lib/rumus/stok.test.ts` · `hariKeEd_zona_jakarta` | Lulus |
| 5 | Sesi kedaluwarsa/palsu: ke `/masuk` atau 401 berbahasa Indonesia, tanpa jejak tumpukan | `web/src/server/auth/sesi.test.ts` · `sesi_tidak_valid`, `tanpa_sesi_401_dengan_tubuh_galat`, `me_tanpa_sesi_401`; e2e "API stok: galat sesuai katalog" (401). Pengalihan halaman ke `/masuk` dengan cookie palsu tidak diuji e2e khusus. | Sebagian |

## Belum tercakup di Rencana 1

- **Rencana 2** (Worker AI + Perkiraan): halaman Perkiraan kebutuhan, AI-1/AI-2, AC-AI-1 (penafian blok AI).
- **Rencana 3** (Pemeriksaan, Resep & obat, Hari ini): AC-HI-1, AC-HI-2, AC-PM-1..4, AC-RO-1..5.
- **Rencana 4** (Usulan, Persetujuan, SP, pengawasan): AC-UP-1..3, AC-PJ-1..3, AC-PO-1, AC-CA-2, AC-CA-3.
- **Rencana 5** (Laporan, offline): AC-LP-1..3, AC-OF-1 (bagian [L]).
- **Rencana 6** (Pasien, Antrean, Kasir): AC-KS-1..6.
- **Rencana 7** (Penjamin, Pengadaan): AC-TP-1, AC-TP-2, AC-TB-1, AC-TB-2, AC-SO-1, AC-SO-2, AC-PO-1 (bagian mendesak).
- **Rencana 8** (Pengaturan): AC-PG-1..9, AC-SH-2, AC-SH-3.
- **Rencana 9** (Server klinik, keamanan, sinkronisasi): AC-OF-1 [M] penuh, pengerasan, e2e [M].
- AC-SH-1 untuk halaman selain Stok menyusul bersama halamannya.
