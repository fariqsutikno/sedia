# Modul Stok — rencana sesuaikan-prototipe

Acuan: `sedia-prototipe/mockup/halaman/stok.html`. Rute `/stok` (tab Stok, Opname, Riwayat opname). Akun uji: laila (hitung), wisnu (setujui).
Awal: HEAD 4988dc7. Tab Stok sudah dinilai di cfcd35d (chip Lewat ED, golongan·rak, cari no. batch, tag golongan di panel).

## Selisih

### A. Tampilan murni (dikerjakan sendiri; ≤ 6 berkas, satu penulis)
| # | Selisih | Berkas |
|---|---|---|
| A1 | Tombol "Lapor rusak / ED" di kepala: mati pudar tanpa alasan terbaca, tidak ada alurnya → disembunyikan | `app/(app)/stok/page.tsx` |
| A2 | Opname: baris judul + kalimat di kiri, `.seg` lingkup di kanan (min 300px) | `FormOpname.tsx`, `opname.css` |
| A3 | Opname: bilah kemajuan `.prog` 10px gradien (bukan `<progress>` bawaan) | idem |
| A4 | Opname: daftar batch datar (tanpa kotak), baris aktif tint; pencacah menyatu (−/input/+ satu kotak); "✓ Cocok, lanjut" hijau `.btn.ok`; deretan titik navigasi di bawah; alasan selisih berbentuk pil `.alasan`; bilah aksi bawah `.aksi` | idem |
| A5 | Opname: nama obat bergaris putus (`NamaProfil`) membuka laci profil | `FormOpname.tsx`, `page.tsx`, `server/stok/opname.ts` (lihat B1) |
| A6 | Panel batch (tab Stok): nama obat bergaris putus membuka laci profil | `PanelBatch.tsx` |
| A7 | Riwayat: kartu `.rcard` (bg putih, radius 16, aktif/hover tint biru); detail: alur 3 langkah dengan garis penghubung + lingkaran 30px bergaris, kotak `.sel` dengan "Kurang/Lebih N satuan" warna tebal, `details` biru, nama obat bergaris putus | `RiwayatOpname.tsx`, `opname.css` |
| A8 | Riwayat HP: detail jadi laci dari kanan (tombol Tutup), bukan ditumpuk di bawah daftar | idem |

### B. Butuh data
| # | Selisih | Keputusan |
|---|---|---|
| B1 | Nama obat membuka profil butuh `obatId` pada batch opname dan baris selisih riwayat | Tambah bidang baca `obatId` (tanpa ubah skema/wire API) + tes |
| B2 | "Jadwal Senin, 30 Nov 2026" dan kotak "Opname berikutnya" tidak punya sumber data (tidak ada tabel/pengaturan jadwal opname) | Tidak ditampilkan; dicatat |
| B3 | Judul riwayat seed "Opname 2026-10" vs prototipe "Opname Oktober" | Data seed dev, bukan kode (judul baru dibuat `judulOpname` = "Opname November"); tidak diubah |
| B4 | Lingkup "Gudang / Ruang periksa" vs prototipe "Lemari A / B" | Mengikuti data nyata (`batch.lokasi`); dicatat |

### C. Bentrok backend (dipertahankan)
- C1 Tombol "Koreksi jumlah" / "Lapor rusak / ED" / "Pindah ke karantina" di panel dan kepala: tak ada API (Q38, Rencana 7). Tetap tidak ditampilkan.
- C2 Tombol "Alat uji: sisanya cocok": alat mockup, tidak dibuat.
- C3 Riwayat: tombol "Tolak" + alasan wajib ada di produk, tidak di prototipe (API `/opname/putuskan` mendukung tolak, docs/07). Dipertahankan.
- C4 Peran: prototipe memberi persetujuan ke Keuangan, tab Opname hanya perawat; produk sama (izin `opname.kerjakan` / `selisih_stok.setujui`), pengaju tak bisa menyetujui sendiri.
- C5 Pencarian di kepala hanya di tab Stok (di prototipe terpasang di semua tab tapi tak berfungsi di Opname mode satu-per-satu dan Riwayat): kontrol mati tidak ditampilkan.

### D. Keputusan pemilik: tidak ada.
### E. Bug nyata: dicatat bila ditemukan saat pengujian.

## Urutan dan pelaksana
B1 (server + tes) → A1, A2–A5, A7–A8 (komponen + CSS) → A6. Dikerjakan langsung oleh orkestrator (berkas sedikit, satu penulis); tanpa sub-agen paralel.

## Kriteria selesai
lint, `tsc --noEmit`, `pnpm test` hijau; e2e `stok.spec.ts`, `opname.spec.ts`, `lebar.spec.ts` hijau; potret 1440/1920/HP untuk tab Stok (terpilih), Opname (berisi + selisih), Riwayat (laila, wisnu, menunggu) mirip prototipe; bacaan terkait (Beranda, Belanja, Katalog, Pemeriksaan) dicek.

## Hasil (dikerjakan)
Semua butir A1–A8 dan B1 selesai. Bukti: lint, `tsc`, `pnpm test` (407) hijau; e2e `stok`, `opname`, `lebar` (9) hijau; potret akhir di `tangkapan-sesudah/stok-*`, `stok-opname-*`, `stok-riwayat-*` (1440, 1920, HP; Riwayat memuat keadaan Menunggu + laci HP).
Tambahan di luar daftar: aturan `.tirai` di `stok.css` dipersempit ke `.stok-grid>.tirai` karena sebelumnya menyembunyikan tirai laci profil bersama begitu halaman Stok dimuat (kini nama obat membuka laci profil).
Selisih tersisa (dicatat): B2 jadwal opname, B3 judul seed "Opname 2026-10", B4 "Gudang/Ruang periksa", C1–C5 di atas; isi laci profil obat masih judul saja (stub bersama, menunggu Katalog); keadaan Opname berisi/selisih tidak diabadikan permanen karena DB dev kini memuat opname November menunggu persetujuan (data dev, tidak di-commit).
