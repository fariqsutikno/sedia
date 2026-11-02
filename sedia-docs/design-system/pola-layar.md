# Pola layar

## Kerangka aplikasi
- **Sidebar**: merek + nama fasilitas; kelompok "Sering dipakai" (menu yang disematkan, tetap juga ada di kelompok asalnya), lalu Pelayanan, Alur obat, Pemilik. Item aktif: latar `primary-tint`, tebal, lingkaran ikon bergradasi. Tanpa garis vertikal di kiri.
- **Sematkan menu**: ikon pin muncul di kanan baris saat kursor atau fokus. Klik label = buka halaman; klik pin = sematkan/lepas.
- **Kecilkan sidebar**: tombol di kiri atas top bar. Mode ikon saja: ikon di tengah, kelompok dipisah garis tipis, angka di pojok ikon.
- **Lebar layar**: ≥ 1025px penuh (`sidebar-full`) atau kecil sesuai pilihan; 701–1024px otomatis ikon saja (72px, tombol kecilkan disembunyikan); ≤ 700px laci yang dibuka tombol menu, dengan latar gelap.
- **Top bar** (`topbar-h`): judul halaman; di kanan pita koneksi, tanggal (sembunyi < 1100px), lonceng pemberitahuan, avatar inisial + nama + paket (nama sembunyi < 1100px).

## Daftar dan detail
- Halaman dua panel (Pasien, Antrean, Resep & obat, Kasir; Pengaturan › Pemasok, Penjamin, Pengguna, Paket): di bawah 900px panel bertumpuk; di bawah 640px menjadi **daftar–detail**. Daftar tampil dulu; memilih item menampilkan detail saja dengan tombol "‹ Kembali ke daftar".
- Pengaturan di bawah 720px: daftar bagian dulu, lalu isi dengan "‹ Semua pengaturan".

## Tampilan HP
- Kartu angka 4 kolom → 2 kolom (tidak pernah 4 bertumpuk).
- Tabel menjadi kartu (lihat Komponen › Tabel).
- Laporan: angka ringkasan dulu, baru "Tanya laporan".
- Grafik mengikuti lebar wadah, maksimal `chart-max`.
- Angka rupiah besar tidak boleh patah baris.

## Jenis fasilitas
Satu aplikasi untuk tiga jenis fasilitas; yang berubah hanya menu, peran, dan batas obat bawaan.

| Jenis | Menu yang mati bawaan | Ciri layar |
|---|---|---|
| Klinik pratama | tidak ada | semua alur: antrean → periksa → resep → kasir |
| UKK sekolah / pesantren | Tagihan penjamin (bila tidak dipakai), Kasir bila ditanggung lembaga | "Kasir" menjadi "Selesaikan layanan" |
| Pos kesehatan perawat | Antrean, Kasir, Tagihan penjamin, Resep & obat | satu layar per kunjungan: keluhan → tanda vital → diagnosa → obat → **Selesai & serahkan obat** atau **Rujuk**; obat keras terkunci |

- Nama fasilitas di bawah merek ikut jenisnya (misal "UKK Pondok Al-Hikmah").
- Pilihan jenis fasilitas memakai kartu pilihan (`.opt`) di Set up klinik langkah pertama dan di Pengaturan › Profil & model layanan.

## Set up klinik
- Tombol "Set up klinik N/7" dengan bilah kemajuan di atas daftar pengaturan.
- Langkah: Jenis fasilitas → Profil & model layanan → Pengguna & paket → Daftar obat & harga → Pemasok → Stok awal → Penjamin & cara bayar → Kalender kejadian (opsional). Lencana tiap langkah: Selesai / Perlu dilengkapi / Belum.

## Mode data
- Fasilitas baru di **Mode data contoh**: pita kuning di semua halaman, tidak ada kiriman keluar.
- "Mulai pakai data asli" membuka dialog dengan PIN pemilik; tidak bisa dibalik.

## Ilustrasi dan keadaan kosong
- Ilustrasi hanya di pita sapaan, Set up klinik, dan keadaan kosong. Layar kerja tanpa ilustrasi.
- Keadaan kosong: satu kalimat apa yang terjadi + satu aksi berikutnya.
