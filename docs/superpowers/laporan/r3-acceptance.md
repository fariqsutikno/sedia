# SEDIA Rencana 3 — Cek AC-RO (27 Nov 2026)

Tes terkait lulus: `pemeriksaan.test.ts`, `rumus/pemeriksaan.test.ts`, `auth/*` (73 tes, 7 berkas).

`docs/08-acceptance.md` (AC-RO) berasal dari spek v1.2 yang **tidak dipakai lagi** (`prd-ukk/00-README.md` baris 11). Patokan UKK adalah `prd-ukk/halaman/pemeriksaan.md`. Hasil di bawah memakai keduanya.

| Kriteria | Keadaan di kode | Status | Dalam lingkup UKK? |
|---|---|---|---|
| AC-RO-1 FEFO otomatis | `keluarkanFefo` (`server/pemeriksaan/stokKeluar.ts`); tes `stok_keluar_ED_terdekat_dulu_dan_kunjungan_selesai`; biaya memakai harga batch FEFO (`biaya.test.ts`) | Lulus | Ya |
| AC-RO-1 memilih batch lain + alasan + Catatan aktivitas | Tidak ada | Belum | Tidak (PRD: layar tidak menampilkan nomor batch, P2) |
| AC-RO-2 pengganti dan "Beri N saja" | Ada di `ObatTindakan.tsx` (`cariPengganti`, tombol Ganti, Beri N saja); tes rumus lulus | Sebagian | Ya |
| AC-RO-2 catat permintaan tak terlayani (diminta vs diberikan) | **Dibangun 27 Nov.** Kolom jsonb `kunjungan.tak_terlayani` (`[{obatId, diminta, diberikan}]`), diisi saat Jeda/Selesai (`hitungTakTerlayani` di `server/pemeriksaan/kunjungan.ts`); UI mencatatnya saat "Beri N saja" atau Ganti pada baris stok kurang. Tes `permintaan tak terlayani`. Kolom `agg_pemakaian_harian.tak_terlayani` masih belum ditulis worker | Lulus (pencatatan) | Ya |
| AC-RO-3 Tanya dokter | Tidak ada | Belum | Tidak (dokter di luar lingkup) |
| AC-RO-4 PIN untuk OOT | PIN dan kunci ada (`auth/pin.ts`, 5 salah → kunci 15 menit) tetapi hanya dipakai Belanja. Tidak dipakai saat serah OOT. AC menulis 5 menit, PRD menulis 15 menit | Belum | Tidak jelas |
| AC-PM-4 OOT wajib NIK | Tidak ditemukan pesan atau pemeriksaan | Belum | Tidak jelas |
| AC-RO-5 Retur | Hanya label (`retur_pasien`, `retur_pbf` di `stok/mutasi.ts` dan `kartu.ts`). Tidak ada aksi yang menulisnya | Belum | Tidak |

## Yang perlu diputuskan pemilik
1. Apakah `permintaan_tak_terlayani` dibangun? Ini satu-satunya celah yang berlingkup UKK dan punya dampak ke Perkiraan.
2. Apakah OOT (PIN dan NIK) dipakai di UKK? Kolom `golongan = oot` dan data seed ada, tetapi PRD UKK tidak menyebutnya di Pemeriksaan.
3. Retur dan pilih batch manual: tetap di luar lingkup?


Worker membaca `kunjungan.tak_terlayani` ke `agg_pemakaian_harian` (`simpan.tak_terlayani`, `agregasi.pemakaian_harian`). Belum: kolom pengganti (masih 0), dan UI belum diperiksa di browser.
