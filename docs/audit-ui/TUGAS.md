# Tugas perbaikan tampilan (siap dioper)

Sumber masalah: [README.md](README.md). Kerjakan **T0 dulu** (ia satu-satunya yang boleh menyentuh berkas bersama). Setelah T0 masuk, T1–T10 boleh jalan paralel karena masing-masing hanya menyentuh berkas halamannya sendiri.

## Aturan untuk setiap tugas (salin ke brief)

1. **Prototipe adalah acuan**: `/home/fariqsutikno/Projects/PLAYIT/sedia-prototipe/mockup/halaman/<halaman>.html`. Baca `<style>` dan fungsi render-nya, tiru ukuran, urutan, teks tombol, ikon. Data contoh di `../aset/sedia.js`. Yang tidak ada datanya di produk: tampilkan bentuknya, jangan mengarang angka.
2. Pakai skill `pragmatic-clean-code` (langkah berpikir sebelum menulis + daftar periksa sebelum selesai).
3. Berkas yang **hanya boleh disentuh T0**: `web/src/styles/sedia.css`, `web/src/styles/kerangka.css`, `web/src/components/shell/*`, `web/src/app/layout.tsx`, `web/src/app/(app)/layout.tsx`. Tugas halaman butuh perubahan di sana → catat di laporan, jangan ubah.
4. Bukti selesai: jalankan `docs/audit-ui/tangkap.cjs` untuk halaman itu (cara pakai di baris atas berkasnya), bandingkan `<h>-proto.png` vs `<h>-app.png` dan versi `-hp.png`, lampirkan path potretnya. Cek juga lebar 1920px (G6, G4).
5. Jangan pernah mengeklik tombol unduh/ekspor/CSV/PDF dalam tes otomatis.
6. Skrip login sebagai `laila`/`wisnu` (sandi `sedia123`) dan mengeluarkan sesi akun itu di browser lain.
7. `pnpm test` dan `pnpm lint` hijau; e2e halaman terkait (`pnpm e2e e2e/<halaman>.spec.ts`) disesuaikan bila teks/selector berubah, bukan dihapus.
8. Commit di branch sendiri, satu tugas satu commit, pesan bahasa Indonesia seperti riwayat repo.

---

## T0 · Fondasi: satu sumber gaya dari prototipe  (model: sonnet; wajib duluan)

Berkas: `web/src/styles/sedia.css`, `kerangka.css`, `components/shell/Hero.tsx`, `components/shell/Ikon.tsx`, baru `app/(app)/error.tsx`, `app/(app)/loading.tsx`, `app/not-found.tsx`.

1. **Port komponen prototipe** (ambil dari `<style>` di `halaman/stok.html` dan `halaman/pemeriksaan.html`, dua halaman yang disetujui) ke `sedia.css`, ganti definisi lama yang bentrok: `.btn` (44/12/700), `.btn.sm` (36/10), `.btn.pri`, `.hbtn`, `.cari` (+ ikon), `.hero` + `.hero-row` + `.hero .sub`, `.card` (padding 16) + `h2` 16/800 + `h3` 14/800, `.seg` pil + `.seg .n`, `.chip` filter, `.tag` + `t-ok/t-kuning/t-merah/t-biru/t-abu/t-ai`, `.kosong`, `.ai` + `.ai .lbl`, input/select 44px garis `--line-2`, `.mut/.kecil/.tebal/.sp/.row/.st/.st8`. Ukuran tepat ada di tabel README §1 G1–G2.
2. **Bentrok nama** `.chip`: produk memakai `.chip` sebagai label status. Ganti semua pemakaian label status ke `.tag` (+ kelas warna) lewat cari-ganti di `components/` dan `app/`, lalu `.chip` = filter seperti prototipe. Hapus `.fchip`, `.seg2`, `.tabs`, `.seg` lama setelah tidak dipakai (grep dulu; pemakai yang tersisa = daftar untuk tugas halaman).
3. **Huruf mono dibuang** (G7): `--mono` → Manrope, `.num` = `font-variant-numeric:tabular-nums` saja. Hapus `@fontsource/ibm-plex-mono` bila tak ada pemakai.
4. **Garis bawah** (G3): hapus `a:hover{text-decoration:underline}`. `.nama-profil` tetap garis putus tipis, tapi hanya dipakai di dalam kalimat (tugas halaman yang memindahkannya dari tabel).
5. **Hero baru** (G4): `Hero({ judul, kalimat, aksiAtas, children })` → judul+kalimat di kiri, `aksiAtas` (tombol kecil putih, mis. "+ Beli mendesak") di kanan atas, `children` = baris penuh di bawah (`.hero-row`: cari, tombol kepala, tab, pita angka). Tidak pernah judul dan cari berdampingan. Ubah pemanggil yang ada agar tetap tampil (pindah isinya ke `children`); penataan rinci isi per halaman = tugas halaman.
6. **Ikon**: pastikan `Ikon.tsx` punya `magnifying-glass`, `identification` (KTM), `qr-code`/pindai, `exclamation-triangle`, `funnel`, `megaphone`, `beaker`, `calendar`, `archive-box`, `chart-bar` (heroicons outline, seperti yang sudah ada).
7. **Kosong/galat/memuat** (G10):
   - `.kosong` seperti prototipe (tengah, abu, padding 24) + opsional satu tombol.
   - `error.tsx`: kartu `.kosong` dengan judul "Halaman ini gagal dimuat", kalimat singkat, tombol "Coba lagi" (`reset()`) dan "Ke Beranda". Jangan tampilkan pesan teknis.
   - `loading.tsx`: kepala biru kosong + 2 kartu kerangka abu berdenyut (hormati `prefers-reduced-motion`).
   - `not-found.tsx`: sama gaya, "Halaman tidak ditemukan".
   - Aturan untuk semua tugas: tombol mati selalu disertai alasan (kalimat kecil di bawahnya atau `title`), atau disembunyikan.
8. **Kotak AI** (G8): label hijau 800/12px; kalimat peringatan **sekali** per kotak, satu baris kecil (tunggu keputusan pemilik README §5.1; bila belum ada, pertahankan sekali saja dan hapus duplikat di Laporan).
9. Selesai bila: potret semua halaman ulang (tangkap.cjs) tidak ada yang lebih rusak dari sebelumnya, dan tombol/kartu/tab di halaman mana pun sudah berukuran prototipe. Laporkan daftar pemakai kelas lama yang tersisa per halaman.

## T1 · Stok & opname  (sonnet)
Berkas: `app/(app)/stok/page.tsx`, `components/stok/*`, `styles/opname.css` (+ `styles/stok.css` baru bila perlu). Acuan `halaman/stok.html`.
- Judul "Stok & opname", kalimat "16 obat · 20 batch · opname terakhir …" dari data.
- Kepala: cari (ikon, "Cari obat atau no. batch… ( / )") + "Mulai opname" + "Lapor rusak / ED" (aktif, atau alasan bila mati).
- Tab `.seg` pil maks 560px: Stok (n) · Opname <bulan> · Riwayat opname.
- Dua kolom `minmax(0,1fr) 420px`: kiri kartu dengan "Tampilkan" + chip Perlu ditindak/Hampir habis/Pakai dulu (ED dekat)/Lewat ED/Semua obat + daftar `.orow`; kanan panel batch (`.batch`, `.kotak3`, kotak AI) sticky, kosong = "Pilih obat untuk melihat batch dan kedaluwarsa."
- Tombol "Kartu stok" per baris dihapus (tunggu keputusan README §5.2; riwayat bisa masuk panel kanan).
- HP: satu kolom, panel jadi laci.

## T2 · Layar TV antrean  (sonnet)
Berkas: `components/kios/LayarTv.tsx`, `styles/tv.css`, `app/antrean-tv/page.tsx`. Acuan `halaman/antrean-tv.html`.
- Perbaiki tumpang tindih jam/tanggal dan angka/label (salin grid & line-height prototipe).
- Grid 2 kolom penuh lebar layar, sejajar kepala.
- Kosong: nomor "—", judul "Belum ada yang dipanggil", Berikutnya kalimat tengah "Belum ada yang menunggu". Kepala dua baris nama UKK + kampus.
- Uji di 1440×1000 dan 1920×1080.

## T3 · Belanja obat  (sonnet)
Berkas: `components/belanja/*`, `styles/belanja.css`, `app/(app)/belanja/page.tsx`. Acuan `halaman/belanja.html`.
- Pita anggaran masuk ke dalam kepala (kotak kaca `rgba(255,255,255,.14)`), dua tombol putih di kanan atas.
- Kolom kiri: cari (ikon) → `.seg` Berjalan/Giliran saya/Selesai/Semua (muat, tidak terpotong) → dua select.
- Kolom kanan kosong: kartu `.kosong` "Belum ada pengajuan berjalan." + tombol "+ Pengajuan rutin".
- Dengan data (buat lewat UI di DB dev atau seed): samakan stepper 4 langkah, kotak SARAN SEDIA, kartu obat mendesak (bingkai merah), pilihan tanggal gabungan, tombol hijau "✦ Jadwalkan…", dan "Riwayat pengajuan".

## T4 · Anggaran & kas  (sonnet, akun wisnu)
Berkas: `components/anggaran/*`, `styles/anggaran.css`, `app/(app)/anggaran/page.tsx`. Acuan `halaman/anggaran.html`. Rincian di README §2 Anggaran: pita 5 angka di kepala, tombol LPJ kuning, kartu "Biaya pelayanan · Nov" + Rincian, sakelar Per bulan/Per kelompok obat, Buku kas `.seg` + "Tampilkan lebih banyak", lencana LPJ sejajar judul + "Lihat" untuk bulan terserahkan, stepper pencairan 3 titik, Batas persetujuan 3 baris + "Ubah". Grafik: huruf tidak ikut membesar (G6).

## T5 · Biaya pelayanan  (sonnet)
Berkas: `components/biaya/Biaya.tsx`, `styles/biaya.css`, `app/(app)/biaya/page.tsx`. Acuan `halaman/biaya.html`. Tab `.seg` di kepala; kartu Periode satu baris (tgl – tgl kiri, pil cepat kanan, tanpa Terapkan bila README §5.3 disetujui); kembalikan tombol "Tarif & BHP di Pengaturan ›", baris "Sisa anggaran 2026", tautan cara menghitung; batang tanpa rel, angka abu.

## T6 · Laporan  (sonnet)
Berkas: `components/laporan/*`, `styles/laporan.css`, `app/(app)/laporan/page.tsx`. Acuan `halaman/laporan.html`.
- Periode di kepala (`.seg` kaca + 2 select), langsung berlaku.
- Grafik: ganti `svg viewBox` yang membesarkan huruf dengan batang HTML/CSS seperti prototipe (atau SVG tinggi tetap + teks HTML). Uji 1440 dan 1920: huruf label 12–14px tetap.
- Penyakit terbanyak: nama + pil kode, angka "n · %" kanan.
- Tanya laporan: 4 tombol putih.
- Pratinjau cetak: isolasi gaya kertas dari `table/th/td` global (kelas sendiri, tanpa radius/latar), huruf pertama tidak terpotong, input Kepada bergaya input, tombol PDF + Cetak, penanda tangan pakai nama.

## T7 · Catatan aktivitas  (sonnet)
Berkas: `app/(app)/aktivitas/page.tsx`, `components/aktivitas/*`, server pembentuk kalimat catatan (cari di `web/src/server/` pemformat aktivitas). Acuan `halaman/aktivitas.html`.
- Ubah setiap catatan jadi kalimat manusia: perangkat ("dari PC UKK"/"dari HP"), bukan user-agent; nilai boolean/enum diterjemahkan; rupiah berformat; baris tanpa perubahan tidak menampilkan "—".
- Avatar inisial 2 huruf berwarna per orang; SEDIA pakai ✦ hijau.
- 20 per muat + "Tampilkan lebih banyak"; cari tanpa tombol Cari; Filter dengan ikon; `.seg` Linimasa/Tabel.
- Tes satuan untuk pemformat kalimat (masukan → kalimat).

## T8 · Beranda + Pemeriksaan  (sonnet)
Berkas: `components/beranda/*`, `styles/beranda.css`, `app/(app)/beranda/page.tsx`, `components/pemeriksaan/*`, `styles/pemeriksaan.css`, `app/(app)/pemeriksaan/page.tsx`. Acuan `halaman/beranda.html`, `halaman/pemeriksaan.html`.
- Kepala keduanya: cari + Pindai KTM + Darurat (merah, ikon) di `.hero-row` penuh (perbaikan screenshot "Darurat turun").
- Beranda: ikon & ubin Tugas cepat, tombol putih di Kerjakan sekarang, 4 ubin Hari ini, grafik per jam kosong rapi, antrean kosong tanpa tombol mati.
- Pemeriksaan: tab 3 muat tanpa batang gulir, lencana Manrope, "Panggil A-xx" di kanan judul kartu antrean, kosong kanan `.kosong`. Isi seed antrean hari ini (lewat kios/UI) untuk membandingkan baris antrean, kartu Berikutnya, dan form kunjungan.

## T9 · Katalog, Pengaturan, Pasien, Kios  (sonnet untuk Pengaturan; haiku cukup untuk Katalog, Pasien, Kios)
- **Katalog** (`app/(app)/katalog/page.tsx`, `components/katalog/*`, `styles/katalog.css`): tab + cari ke dalam kepala; lencana "✦ naik n%"/"stabil"; "8 dari 20"; "Tampilkan semua" tombol putih.
- **Pengaturan** (`components/pengaturan/*`, `styles/pengaturan.css`): cari ke kepala; menu kiri di kartu putih; tampilan tanpa hak = pilihan mati + nama pemegang hak; "Riwayat versi (n)"; lencana sejajar judul.
- **Pasien** (`components/mahasiswi/*`, `styles/mahasiswi.css`): tabel polos, baris bisa diketuk tanpa garis bawah nama, NIM Manrope, ikon Pindai KTM, angka ringkasan 22px.
- **Kios** (`components/kios/Kios.tsx`, `styles/kios.css`): tautan NIM tanpa garis, Pindai KTM biru penuh, kartu setinggi layar, nama UKK 22px.

## T10 · Perkiraan  (sonnet)
Berkas: `app/(app)/perkiraan/page.tsx`, `components/perkiraan/*`, sumber hitungan "bulan data".
1. Selidiki kenapa DB dev (seed ramai, kunjungan 75 hari) tertulis "data 0 bulan". Laporkan akar masalah dulu sebelum mengubah.
2. Judul "Perkiraan kunjungan & kebutuhan" + kalimat; tombol impor mati diberi alasan.
3. Setelah data aktif (worker/seed), bandingkan seluruh halaman dengan `halaman/perkiraan.html` dan catat selisihnya sebagai tugas lanjutan.

## T11 · Lintasan HP  (sonnet; setelah T1–T10)
Bandingkan semua `-hp.png` (390px) prototipe vs produk, terutama kepala, tab, tabel jadi kartu, tombol bawah lengket. Tulis selisih ke README §2 dan perbaiki yang kecil.
