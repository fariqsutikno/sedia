---
name: sesuaikan-prototipe
description: Menyamakan satu modul tampilan SEDIA dengan prototipe HTML yang disetujui. Alur satu modul per giliran - ukur dan bandingkan, klasifikasi selisih, tulis rencana, perbaiki, buktikan, commit. Pakai bila diminta "sesuaikan modul X dengan prototipe", "cek perbedaan prototipe", atau melanjutkan perbaikan tampilan per modul.
---

# Sesuaikan modul dengan prototipe

Satu pemanggilan = **satu modul**. Jangan menggabung modul. Argumen: nama modul dari tabel di bawah.

## Prinsip

1. **Prototipe adalah acuan**: `/home/fariqsutikno/Projects/PLAYIT/sedia-prototipe/mockup/halaman/<halaman>.html` (CSS di `<style>`, data contoh di `../aset/sedia.js`, halaman tambahan di `../halaman-baru/`). Tiru ukuran, urutan, teks tombol, ikon, keadaan kosong.
2. **Kecuali** bila bertentangan dengan implementasi fullstack atau ML di lapangan: kontrak API (`docs/07-api-spec.md`), skema data, aturan data (`docs/04-data-rules.md`), keluaran model (`docs/06-ai-spec.md`), penerimaan (`docs/08-acceptance.md`), hak akses, catatan audit append-only. Bila bentrok: **pertahankan perilaku backend/ML, tiru tampilan prototipe sejauh mungkin, catat bentroknya**. Jangan mengarang angka atau data yang tidak ada di produk; tampilkan bentuknya saja.
3. Menambah bidang **baca** (read-only) di server demi tampilan boleh, selama format API/wire dan skema tersimpan tidak berubah dan ada tes. Mengubah skema, kontrak API, atau logika model/ambang: berhenti dan tanya.
4. Tombol tanpa alur backend: sembunyikan (atau mati dengan alasan tertulis terbaca). Jangan menampilkan tombol yang tidak berfungsi.
5. Pemilik hanya diminta izin bila perubahan **mengubah prototipe** dan **berpengaruh signifikan** (alur, urutan langkah, isi halaman, hilangnya fitur terlihat). Selebihnya langsung perbaiki dan laporkan.
6. Ikuti skill `pragmatic-clean-code` dan konvensi repo. Berkas bersama (`styles/sedia.css`, `styles/kerangka.css`, `components/shell/*`, layout) boleh diubah hanya bila selisihnya memang di komponen dasar; bila ya, perbaiki di sana sekali, jangan menambal per halaman, dan cek halaman lain yang memakainya.

## Peta modul

| Modul | Halaman (rute) | Berkas prototipe | Bacaan terkait yang harus dicek ulang |
|---|---|---|---|
| Stok | /stok (tab Stok, Opname, Riwayat opname) | stok.html | Beranda (kartu Kerjakan sekarang), Belanja (saran), Katalog (golongan, rak), Pemeriksaan (sisa stok) |
| Pemeriksaan | /pemeriksaan (+ form kunjungan, dialog Pindai/Darurat/Diambilkan teman) | pemeriksaan.html | Beranda (cari, antrean), Kios, TV |
| Beranda | /beranda | beranda.html | semua kartu mengambil dari modul lain |
| Belanja | /belanja | belanja.html | Anggaran, Stok, Biaya |
| Anggaran | /anggaran (akun keuangan) | anggaran.html | Belanja, Biaya, Laporan (LPJ) |
| Biaya | /biaya | biaya.html | Anggaran (kartu Biaya pelayanan), Pengaturan (tarif) |
| Laporan | /laporan | laporan.html | Perkiraan, Anggaran (LPJ) |
| Perkiraan | /perkiraan | perkiraan.html | Stok, Belanja, Laporan (butuh data worker aktif; lihat catatan ML) |
| Katalog | /katalog | katalog.html (+ halaman-baru/katalog-tindakan) | Stok, Pemeriksaan |
| Pasien | /mahasiswi (label "Pasien" sengaja) | mahasiswi.html (+ halaman-baru/mahasiswa-tambah) | Pemeriksaan, laci profil |
| Aktivitas | /aktivitas | aktivitas.html | catatan append-only |
| Pengaturan | /pengaturan | pengaturan.html (+ halaman-baru/pengaturan-akses, templat, penomoran) | semua modul yang membaca nilai pengaturan |
| Layar depan | /kios, /antrean-tv | kios.html, antrean-tv.html | Pemeriksaan (antrean) |
| Dialog & laci | laci profil, dialog Pindai/Darurat/Batas talangan, konfirmasi | halaman-baru/konfirmasi.html | dipakai lintas modul |

## Langkah

### 1. Siapkan
- Cek server: aplikasi di `:3000` dan prototipe di `:8765` (`cd sedia-prototipe/mockup && python3 -m http.server 8765 --bind 127.0.0.1 &`). Aplikasi dev di `:3000` harus sudah jalan.
- Akun dev: `laila` (perawat) dan `wisnu` (keuangan), sandi `sedia123`. Login skrip mengeluarkan sesi akun itu di browser lain (diizinkan). Anggaran butuh wisnu.
- Catat hash HEAD awal.

### 2. Ukur dan bandingkan (jangan percaya laporan, lihat sendiri)
- Jalankan `docs/audit-ui/tangkap.cjs` untuk halaman modul: `cd web && NODE_PATH=$PWD/node_modules node ../docs/audit-ui/tangkap.cjs <folder-scratchpad> <halaman>`. Baca `ukur.json` (tombol, judul, input, garis bawah, baris turun, kartu, luber) dan **lihat gambar** `-proto.png` vs `-app.png` dan `-hp.png` dengan Read.
- Potret tambahan: lebar 1920, dan **keadaan lain** yang prototipe punya: kosong, berisi (buat data lewat UI di DB dev bila perlu, jangan commit data), item terpilih, dialog/laci, akun lain (wisnu) bila halaman berbeda.
- Jangan pernah mengeklik tombol unduh/ekspor/CSV/PDF di tes otomatis.

### 3. Klasifikasi selisih
Tulis daftar selisih lalu beri kelas:
- **A. Tampilan murni**: ukuran, urutan, ikon, teks, tata letak, kosong/galat/memuat. Langsung perbaiki.
- **B. Butuh data**: prototipe menampilkan sesuatu yang belum dibaca halaman. Bila datanya ada di DB, tambahkan bidang baca (prinsip 3) dengan tes. Bila datanya tidak ada sama sekali: tampilkan bentuk/sembunyikan, catat.
- **C. Bentrok backend/ML**: pertahankan perilaku backend/ML, tiru tampilan sejauh bisa, catat dengan alasan (dokumen/aturan yang dilindungi).
- **D. Ubah prototipe, berdampak signifikan**: kumpulkan dan **tanya pemilik** sebelum dikerjakan (satu pesan, pilihan jelas, rekomendasi pertama).
- **E. Bug nyata ditemukan** (bukan tampilan): catat, perbaiki bila kecil dan aman dengan tes, bila besar jadikan tugas terpisah.

### 4. Rencana
Tulis `docs/audit-ui/modul/<modul>.md`: daftar selisih per kelas, urutan pengerjaan, berkas yang disentuh, kriteria selesai (potret mana harus mirip, tes mana harus hijau), dan model pelaksana per butir.
- Rencana modul besar atau berisiko (banyak berkas, data/backend): minta **Opus** (`Agent` dengan `model: "opus"`) menyusunnya dari daftar selisih; Opus hanya menulis rencana, tidak mengedit kode.
- Modul kecil: tulis sendiri.

### 5. Perbaiki
- Pekerjaan nyata didelegasikan: **Sonnet** untuk kerja halaman biasa dan perubahan data/server, **Haiku** untuk mekanis (ganti kelas, ganti teks, potret). Satu penulis per berkas, satu butir kerja per sub-agen, brief lengkap (rencana, aturan ini, berkas yang boleh disentuh, bukti yang diminta). Kerja kecil (≤ beberapa berkas) kerjakan sendiri.
- Perubahan di berkas bersama: kerjakan sendiri, bukan sub-agen paralel.

### 6. Buktikan (oleh orkestrator, bukan percaya laporan sub-agen)
- `cd web && pnpm lint && npx tsc --noEmit && pnpm test`
- e2e halaman terkait dan halaman terkait stok/hubungannya: `pnpm e2e e2e/<spec>.spec.ts` (build produksi ±3 menit, port 3100, DB e2e terpisah). Sesuaikan teks/selector spec, jangan hapus tes. Mengetik tepat setelah navigasi kalah oleh hidrasi: pakai `fill`/`toPass`.
- Ulangi langkah 2 dan **lihat gambarnya lagi**. Selisih yang tersisa harus tercatat, bukan tersembunyi.
- Periksa halaman pada kolom "bacaan terkait" bila ada perubahan data/bersama.
- Simpan potret akhir: `docs/audit-ui/tangkapan-sesudah/<halaman>-1440.png`, `-1920.png`, `-hp.png` (keadaan berisi bila bisa).

### 7. Commit dan laporan
- Satu commit (atau dua bila rapi) di branch kerja, pesan bahasa Indonesia seperti riwayat repo: `feat(ui): <modul> ...`, akhiri dengan baris `Co-Authored-By` sesuai aturan sistem. `git add` hanya berkas yang diubah. Jangan commit `.claude/` dan `sedia-docs.zip`. Jangan push, buat PR, atau merge kecuali diminta.
- Laporan singkat ke pemilik: (1) apa yang diubah, (2) bukti (tes dan potret), (3) yang belum bisa dan alasannya (butuh data/backend), (4) bentrok backend/ML, (5) keputusan kelas D yang menunggu jawaban, (6) halaman terkait yang perlu dicek berikutnya. Berhenti; jangan lanjut ke modul lain tanpa diminta.

## Catatan yang sudah diketahui
- Label "Pasien" (bukan Mahasiswi) sengaja.
- Kalimat peringatan AI wajib (`docs/05-tech.md`): tampil sekali per kotak lewat `.ai::after`; jangan ditambah manual.
- Tombol "Terapkan" dihapus; periode/filter langsung berlaku (ganti URL).
- Tab memakai `.seg` (button atau a), filter memakai `.chip`, label status memakai `.tag t-*`; huruf mono tidak dipakai; tautan tanpa garis bawah kecuali nama di dalam kalimat (`.nama-profil`).
- Perkiraan di DB dev baru aktif setelah `uv run sedia-worker isi-contoh --klinik auto` (butuh `DATABASE_URL` dan `SEDIA_WORKER_TOKEN`); itu bukan bug.
- Ringkasan hasil perbaikan sebelumnya: `docs/audit-ui/README.md` §6.
