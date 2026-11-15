# SEDIA UKK — PRD untuk agen pembangun (mulai di sini)

| | |
|---|---|
| Produk | **SEDIA** — obat, kunjungan, dan uang untuk Unit Kesehatan Kampus |
| Versi | PRD UKK v1 · 13 November 2026 |
| Pilot | UKK Asrama Putri STDI Imam Syafi'i Jember (±1.200 mahasiswi, naik ke 2.000+) |
| Pengguna | Dua peran bawaan: **Perawat** (Ns. Laila Rahmawati, S.Kep.) dan **Keuangan kampus** (Wisnu Jatmiko, S.E., M.M.) |
| Acuan tampilan dan alur | Prototipe `/home/fariqsutikno/Projects/PLAYIT/sedia-prototipe/mockup/` (`index.html` + `halaman/*.html` + `aset/sedia.js`), versi 9 Nov 2026 |
| Stack | Next.js (React) + TypeScript + PostgreSQL + Drizzle; worker Python untuk perkiraan, simulasi, dan baca foto nota |
| Menggantikan | `docs/00-README.md` … `docs/09-open-questions.md` (spek v1.2) dan `docs/mockup/sedia-mockup.html`. Keduanya **tidak dipakai lagi** (keputusan Fariq, 13 Nov). Hanya dipakai sebagai catatan sejarah |

## 1. Urutan sumber kebenaran

1. **Keputusan Fariq** di bagian 3 berkas ini.
2. **PRD ini**: `01-data.md` (entitas), `02-rumus.md` (rumus), `halaman/*.md` (tiap layar).
3. **Prototipe** untuk semua yang terlihat: teks, urutan, tombol, warna, tata letak HP. Bila PRD halaman dan prototipe berbeda tanpa alasan tertulis, prototipe yang benar dan PRD harus diperbaiki.
4. Dokumen konsep di `sedia-prototipe/docs/` (`konsep-solusi.md`, `analisis-ux.md`) untuk alasan di balik keputusan.

Aturan kesamaan: setiap halaman, tab, dialog, laci, toast, kartu hasil, dan keadaan kosong di prototipe harus ada di aplikasi dengan teks dan perilaku yang sama. Pengecualian hanya yang tertulis di bagian 10 tiap PRD halaman ("Hanya demo").

## 2. Peta berkas

| Berkas | Isi |
|---|---|
| `00-README.md` | Berkas ini: sumber, keputusan, aturan umum, larangan |
| `01-data.md` | Entitas, kolom, status, dan pemetaan ke skema yang sudah ada di `web/src/db/schema/` |
| `02-rumus.md` | Semua hitungan: stok, status, rantai hitung pesan versi lengkap, uang, biaya pelayanan |
| `04-fitur-tambahan.md` | Fitur di luar prototipe yang diminta Fariq: peran & hak fleksibel, konfirmasi berlapis + PIN, penomoran, regex NIM, templat WhatsApp, katalog tindakan, penilaian & keluhan (halaman Masukan), data mahasiswi wajib lengkap, kesiapan SaaS multi-tenant, kesiapan apoteker (tinjau katalog, cek dosis, telaah resep) |
| `../data/*.csv` | Seed katalog global: penyakit, kelompok, paket saran obat, obat + dosis (disusun sesi katalog) |
| `03-belum-jelas.md` | 15 keputusan terbuka (dengan usulan bawaan) dan 30 kekurangan prototipe yang tidak ditiru |
| `halaman/kerangka.md` | Menu, bilah atas, laci profil, notifikasi, gaya visual, Masuk (sandi + PIN) |
| `halaman/beranda.md` | Beranda per peran |
| `halaman/pemeriksaan.md` | Antrean + kunjungan + surat |
| `halaman/mahasiswi.md` | Buku induk mahasiswi dan pegawai |
| `halaman/kios.md`, `halaman/antrean-tv.md` | Layar depan |
| `halaman/stok.md` | Stok, opname, karantina |
| `halaman/belanja.md` | Belanja obat (usulan → setuju → belanja → terima), talangan, nota |
| `halaman/anggaran.md` | Anggaran & kas |
| `halaman/biaya.md` | Biaya pelayanan |
| `halaman/perkiraan.md` | Perkiraan obat |
| `halaman/laporan.md` | Laporan + Tanya laporan |
| `halaman/katalog.md` | Katalog penyakit, obat, pemasok |
| `halaman/aktivitas.md` | Catatan aktivitas |
| `halaman/pengaturan.md` | Pengaturan |
| `../audit-prototipe-vs-kode.md` | Perbedaan dengan kode yang sudah dibangun dan daftar ML yang belum dibuat |

Cara membaca untuk satu fitur: berkas ini → halaman yang dibangun → entitas di `01-data.md` → rumus di `02-rumus.md`.

## 3. Keputusan Fariq (13 Nov 2026)

1. Prototipe 9 Nov adalah acuan penuh fitur dan alur.
2. Baca foto nota otomatis **dibangun** (Belanja obat).
3. Masuk memakai **kata sandi + PIN** (kode yang sudah ada dipertahankan).
4. **Belanja obat dan Anggaran & kas dibangun bersama** sebagai satu model data uang: persetujuan butuh sisa anggaran, sisa anggaran butuh nota.
5. **Next.js** tetap dipakai.
6. "Hampir habis" memakai rumus berbasis data: `stok_tersedia ≤ titik_pesan` (bukan 14 hari tetap seperti di mockup).
7. Rumus pesan **versi lengkap** (`02-rumus.md` §3), bukan versi sederhana di mockup.
8. Faktor musim hujan **tetap tampil** di Perkiraan.
9. Perkiraan boleh menampilkan jumlah obat dan rupiah.
10. Harus **siap dikembangkan ke skala klinik dan dijual** (bagian 5).
11. (15 Nov) Semua butir `03-belum-jelas.md` bagian A dijawab. Fitur tambahan ada di `04-fitur-tambahan.md`.
12. (15 Nov) Peran dan hak bisa dibuat Admin dan ditegakkan menyeluruh di server.
13. (15 Nov) Aksi berbahaya memakai konfirmasi berlapis: dialog → PIN → ketik ulang + PIN.
14. (15 Nov) Arsitektur siap SaaS multi-tenant (tenant → klinik, RLS, modul per fasilitas), walau layanan berbayar belum dibangun.
15. (15 Nov) Cuaca diintegrasikan sebagai kandidat model yang diuji, dan data replika mencakup semua entitas.

## 4. Aturan umum (berlaku di semua halaman)

Dari `konsep-solusi.md` §0, §8, §10, §11:

1. Mulai dari benda di tangan (KTM, nota, obat, kartu Beranda); menu jalan kedua.
2. Satu layar, satu keputusan, satu tombol utama, di akhir isi yang perlu dibaca.
3. Halaman yang sedang menunggu orang lain menyebut siapa yang ditunggu, sejak kapan, dan apa yang bisa dikerjakan sekarang.
4. Aksi penting menampilkan **kartu hasil** di halaman itu; toast hanya untuk aksi kecil.
5. Satu angka, satu sumber, satu nama. Tidak ada angka yang diketik tetap di layar; semua dihitung dari data dengan `02-rumus.md`.
6. Setiap angka hasil SEDIA bisa ditelusuri ke penjelasan untuk orang awam. Saran SEDIA berwarna teal `#0E7369` dengan tanda **✦**.
7. Data kesehatan perorangan hanya untuk Perawat. Keuangan melihat uang dan jumlah. Angka kesehatan yang mencakup < 5 orang tidak ditampilkan ke Keuangan. API tidak boleh mengirimkannya, bukan hanya disembunyikan di layar.
8. **Tidak ada Hapus** untuk data transaksi dan data induk. Pakai Batalkan (alasan), Koreksi, Nonaktifkan. Setiap perubahan masuk Catatan aktivitas.
9. Laptop dulu, HP tetap nyaman: sentuhan ≥ 44px, satu kolom di HP, semua kerja perawat bisa dengan keyboard.
10. Istilah teknis (EOQ, ROP, FEFO, WAPE, nama model) hanya di penjelasan "Cara SEDIA menghitung" / "Cara SEDIA menebak".
11. Tetap jalan tanpa internet di LAN. Yang butuh internet (baca foto nota, Tanya laporan bebas, WhatsApp) turun dengan anggun.
12. Tidak ada nama, NIM, atau isi kunjungan yang dikirim ke LLM atau layanan luar.

## 5. Kesiapan skala klinik (komersial)

Prototipe adalah acuan untuk UKK. Kode tidak boleh mengunci diri pada satu UKK:

- Semua tabel berkunci `klinik_id`, dan `klinik` milik satu `tenant`. Rincian SaaS: `04-fitur-tambahan.md` §9.
- Peran adalah data dengan izin per aksi. Dua peran bawaan: Perawat dan Keuangan, dengan hak persis seperti `pengaturan.html` `HAK`. Tidak boleh ada pengecekan nama orang atau kunci peran di kode layar.
- "Mahasiswi", "NIM", "Asrama", "Kamar", "Prodi", "Angkatan" adalah **label per fasilitas**. Kolom data dibuat umum (nomor identitas, jenis identitas, unit, tempat tinggal); label diambil dari pengaturan fasilitas.
- Format NIM (`xxxx.yy.zzzz`, lima kode prodi STDI) adalah aturan validasi milik fasilitas, bukan aturan kode.
- Fitur klinik (dokter, resep terpisah, kasir, penjamin, harga jual, SATUSEHAT) **tidak dibangun sekarang**. Kolom dan status yang sudah ada dan tidak mengganggu tidak dihapus.
- Satu instalasi = satu server di LAN lembaga. Sinkronisasi ke cloud untuk versi jual menyusul.

## 6. Larangan

1. Tidak ada tombol Hapus untuk data transaksi dan data induk.
2. Tidak ada istilah teknis di luar halaman penjelasan.
3. Tidak ada angka tanpa sumber hitung; tidak ada angka disalin antarhalaman.
4. Tidak ada data kesehatan perorangan untuk Keuangan (layar maupun API).
5. Pengaju tidak boleh menyetujui usulannya sendiri.
6. Data contoh prototipe (nama, angka, tanggal 9 Nov 2026) tidak boleh ditulis tetap di kode. Seed boleh memakainya.
7. Tes otomatis tidak boleh menekan tombol ekspor/unduh di prototipe.
