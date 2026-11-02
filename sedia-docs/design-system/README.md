# SEDIA

Sistem informasi klinik pratama dengan perkiraan kebutuhan obat. Tampilannya ramah dan cerah seperti aplikasi kesehatan nasional, tetapi tetap padat dan cepat dibaca sebagai alat kerja tenaga kesehatan.

Versi 2 (2 November 2026), sinkron dengan mockup v15 dan spesifikasi v1.2. Warna, huruf, jarak, dan aturan pakai ada di halaman ini; aturan tiap komponen ada di bagian **Komponen**, dan pola layar (sidebar, daftar–detail, tampilan HP, profil fasilitas) di bagian **Pola layar**. Bila ada yang berbeda, mockup adalah acuan tampilan dan spesifikasi adalah acuan aturan data.

## Prinsip

1. **Cerah dan berani, tetap padat.** Setiap halaman dibuka dengan header bergradasi biru (`hero-a` → `hero-b`, teks putih). Kartu bersudut bulat (`radius-lg`/`radius-xl`) dengan kepala berwarna sesuai jenisnya. Ilustrasi hanya di sapaan, keadaan kosong, dan Pemasangan, tidak di layar kerja. Kepadatan tabel dan form tetap.
2. **Satu warna identitas.** `primary` (biru cerah) untuk tombol utama, tautan, menu aktif, dan fokus. Satu tombol utama per layar.
3. **Teal hanya untuk SEDIA yang berpikir.** `accent` dan `accent-tint` menandai apa pun yang *dihitung* sistem: perkiraan kebutuhan, usulan pesanan, saran obat pengganti. Pengguna langsung tahu mana data catatan dan mana saran.
4. **Warna status punya arti tetap.** Hijau = aman, kuning = perlu perhatian, merah = kosong atau kedaluwarsa, abu = karantina/batal. Status selalu memakai teks juga, tidak hanya warna.
5. **Setiap hasil AI diberi pernyataan.** Semua keluaran AI (perkiraan, usulan pesanan, obat pengganti) wajib menampilkan: "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan." Sesuai etika penggunaan AI di layanan kesehatan.
6. **Ikon dalam lingkaran.** Ikon garis di lingkaran `primary-tint`; lingkaran `accent-tint` hanya untuk hal yang dihitung SEDIA.
7. **Angka harus bisa dijelaskan.** Setiap angka saran disertai alasan dalam kalimat biasa, misalnya "Pemakaian naik 30% di musim hujan; kiriman distributor biasanya 5 hari."

## Huruf

- **Manrope** untuk semua teks layar. Geometris, bersih, mudah dibaca di ukuran kecil; terasa modern dan tetap profesional.
- **IBM Plex Mono** untuk kode dan angka yang dibandingkan: kode ICD-10, nomor rekam medis, nomor batch, jumlah stok, rupiah di tabel (`metric`, `code`). Angkanya sama lebar sehingga kolom rata.
- Dimuat dari Google Fonts (Manrope 400–800, IBM Plex Mono 400/500).
- Ukuran dasar 14px (`body`). Judul halaman `heading-lg`, judul kartu `heading-md`.

## Warna

| Peran | Token | Dipakai untuk |
|---|---|---|
| Latar halaman | `surface-100` | Seluruh halaman |
| Kartu | `surface-0` + `line` | Kartu, tabel, form |
| Teks | `ink`, `ink-muted` | Isi dan keterangan |
| Identitas | `primary`, `primary-tint` | Aksi utama, menu aktif |
| Saran SEDIA | `accent`, `accent-tint` | Perkiraan, usulan pesanan, obat pengganti |
| Aman | `success` / `success-tint` | Stok cukup, Lunas, Disetujui |
| Perhatian | `warning` / `warning-tint` | Stok menipis, ED 60–90 hari, Menunggu persetujuan |
| Kritis | `danger` / `danger-tint` | Stok kosong, ED ≤30 hari |
| Netral | `neutral-status` / `neutral-tint` | Karantina, Batal |
| Mode data contoh | `warning-tint` + `warning` | Pita kuning di bawah top bar: "Mode data contoh · data ini tidak nyata" |

Semua pasangan teks dan latar di atas lolos kontras 4.5:1 di tema terang dan gelap.

## Bahasa di layar

Semua teks memakai bahasa petugas klinik, bukan istilah sistem.

| Pakai | Hindari |
|---|---|
| Stok, Sisa stok | Inventory |
| ED / Kedaluwarsa | Expiry date |
| Pesanan obat | Procurement, PO request |
| Perkiraan kebutuhan | Forecast, prediksi model |
| Obat pengganti | Substitusi, alternatif SKU |
| Serahkan obat | Dispense |
| Setujui | Approve |
| Stok opname | Stock adjustment |

Tombol memakai kata kerja yang jelas: "Simpan", "Serahkan obat", "Ajukan pesanan", "Setujui". Pesan galat menyebut apa yang harus dilakukan, bukan kode teknis.

## Tata letak

- Laptop/desktop di meja layanan, tablet di ruang periksa, **HP untuk pemilik dan perawat tunggal**. Margin halaman `space-8` (16px di HP), jarak antar kartu `space-6`, padding kartu `space-4`.
- Sidebar kiri dengan menu per peran dan per jenis fasilitas (`sidebar-full`, `sidebar-mini`); top bar `topbar-h`. Rinciannya di **Pola layar**.
- Tabel padat dengan kepala `surface-200`; di HP berubah menjadi kartu.
- Tidak ada scroll ke samping di lebar 390px. Target ketuk minimal `tap-min`.
- Sudut: tombol, kolom isian, dan baris daftar `radius-md` (12px, tinggi minimal 40px, teks satu baris, **bukan pil**); kartu `radius-lg`; header halaman `radius-xl`; `radius-pill` hanya untuk lencana dan chip satu baris. Elemen yang teksnya bisa lebih dari satu baris tidak boleh berbentuk pil.
- Tidak memakai logo, nama, atau ilustrasi SATUSEHAT/Kemenkes; hanya nuansa visualnya.
- Cincin fokus `focus` 2px untuk keyboard di semua kontrol.

## Kepala kartu berwarna

Kartu tugas dibuka dengan kepala berwarna sesuai jenis: merah muda (Mendesak), kuning (Perhatian), teal (Saran SEDIA), biru (Info). Lingkaran ikon di kepala mengikuti warna yang sama. Teks di atas `primary-tint` memakai `primary-ink`, bukan `primary`.

## Ikon dan ilustrasi buatan sendiri (untuk desainer)

Semua ikon dan ilustrasi dibuat sendiri; tidak memakai aset SATUSEHAT, Kemenkes, atau pustaka ikon pihak lain yang bisa dikenali. Di mockup, semua tempatnya sudah berupa slot bernama; menu "Cara mencoba" punya tombol **Tampilkan penanda slot** untuk melihat letak dan ukurannya.

**Ikon** (SVG, `viewBox="0 0 24 24"`, garis 1.7px, ujung dan sudut membulat, tanpa isian, warna `currentColor`, jaga 2px ruang di tepi). Di kode: objek `ICON` di mockup, kunci = nama slot.

| Nama slot | Dipakai untuk |
|---|---|
| hariini | Menu Hari ini |
| pasien | Menu Pasien |
| antrean | Menu Antrean |
| periksa | Menu Pemeriksaan |
| resep | Menu Resep & obat; kartu resep |
| kasir | Menu Kasir |
| tagihan | Menu Tagihan penjamin |
| stok | Menu Stok; kartu kedaluwarsa |
| terima | Menu Terima barang; kartu barang ditahan |
| opname | Menu Stok opname |
| usulan | Menu Usulan pesanan (saran SEDIA) |
| pesanan | Menu Pesanan obat; kartu obat hampir kosong |
| persetujuan | Menu Persetujuan |
| perkiraan | Menu Perkiraan kebutuhan |
| laporan | Menu Laporan |
| catatan | Menu Catatan perubahan |
| pengaturan | Menu Pengaturan |
| cara | Menu Cara mencoba |

Ikon fungsi yang sudah dipakai di mockup: search, filter, x, pin, laci, chev, alert, **lock** (obat terkunci untuk perawat tunggal). Disarankan menambah nanti: sedia (tanda "Hasil AI"), offline, berhasil, karantina, rujuk.

**Ilustrasi** (SVG, pakai warna token; kotak bening, tanpa latar sendiri). Di kode: objek `ILL` dan ukuran di `ILL_SIZE`.

| Nama slot | Ukuran (px) | Letak | Isi yang disarankan |
|---|---|---|---|
| sapaan | 132 × 92 | Pita sapaan Hari ini, di atas gradasi biru | Petugas klinik atau papan resep, ramah |
| pasang | 132 × 92 | Pita Pemasangan | Klinik sedang disiapkan |
| pesanan_kosong | 120 × 84 | Persetujuan, belum ada pesanan | Daftar kosong atau kotak obat tertutup |
| perkiraan_belum | 120 × 84 | Perkiraan belum aktif (klinik baru) | Grafik yang baru tumbuh |

Aturan gaya: satu bahasa visual untuk semua (ketebalan garis, sudut, proporsi), maksimal 3 warna dari token, tanpa teks di dalam gambar, tidak menggambarkan wajah pasien yang bisa dikenali, dan tetap terbaca di atas gradasi biru (untuk `sapaan` dan `pasang`).
