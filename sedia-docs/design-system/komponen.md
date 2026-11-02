# Komponen

Aturan tiap komponen yang dipakai di mockup v15. Nama kelas di kurung adalah nama di file mockup, supaya mudah dicocokkan.

## Tombol (`.btn`)
- Tinggi minimal `tap-min` (40px), sudut `radius-md`, teks satu baris, tebal 600. **Bukan pil.**
- Jenis: **utama** (`.pri`, gradasi `primary` → `primary-2`, teks `on-primary`), **biasa** (putih, garis `line`), **saran SEDIA** (`.acc`, teal, hanya untuk aksi atas saran yang dihitung SEDIA), **hantu** (`.ghost`, tanpa garis), **kecil** (`.sm`, 34px, hanya di dalam baris tabel atau kartu).
- **Catatan kontras:** teks putih di ujung terang gradasi (`primary-2`) hanya sekitar 2,7:1. Saat dibangun, pastikan teks tombol berada di atas bagian `primary` (misal gradasi `primary` → `primary-hover`) atau pakai `primary` polos agar lolos 4,5:1.
- Satu tombol utama per layar atau per dialog. Di header halaman, tombol utama berwarna putih di atas gradasi.
- Label: kata kerja jelas ("Simpan", "Serahkan obat", "Ajukan ke pemilik"). Tombol yang tidak bisa dipakai diberi `disabled` + keterangan siapa yang bisa ("Diisi dokter").

## Lencana status (`.chip`)
- `radius-pill`, 12px tebal 600, satu baris, selalu berisi teks.
- Warna mengikuti arti tetap: `c-ok` (aman), `c-warn` (perhatian), `c-bad` (kritis), `c-info` (info, teks `primary-ink`), abu untuk Karantina/Batal.

## Kartu (`.card`)
- `surface-0`, garis tipis, `radius-xl` (kartu besar) atau `radius-lg`, `shadow-card`, padding 18px.
- Judul kartu `heading-md`. Satu kartu = satu topik.

## Kartu tugas Hari ini (`.tcard`)
- Kepala berwarna menurut jenis: Mendesak (`k-bad`), Perhatian (`k-warn`), Saran SEDIA (`k-ai`), Info (`k-info`). Lingkaran ikon `icon-circle` di kepala.
- Isi: angka atau nama besar, satu kalimat penjelasan, satu tombol aksi di kaki kartu.
- Urutan kartu: paling mendesak dulu. Kartu berbeda per peran.

## Kartu saran SEDIA (`.ai`)
- Latar `accent-tint`, label huruf besar kecil "SARAN SEDIA · …", tombol `.acc`.
- **Wajib** memuat pernyataan: "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan."
- Setiap angka saran disertai alasan dalam kalimat biasa dan tautan "Cara menghitung".

## Header halaman (`.ph`) dan pita sapaan (`.hero`)
- Gradasi `hero-a` → `hero-b`, teks putih, `radius-xl`. Judul, satu baris tujuan, aksi di kanan (turun ke bawah di HP).
- Lencana fase ("Demo lomba", "MVP pilot", "Produk") hanya ada di mockup.

## Bar filter (`.fbar`, `.seg2`)
- Urutan: tab segmen (`.seg2`, dengan angka) → kolom cari dengan ikon → tombol **Filter** yang membuka panel (`.fpop`) berisi Urutkan dan kelompok pilihan.
- Tombol Filter berwarna saat ada filter aktif; filter aktif tampil sebagai chip yang bisa dihapus.
- Kata cari tidak membedakan huruf besar dan tanda baca.

## Tabel (`.rtable`)
- Kepala `surface-200`, angka dan kode memakai `mono`, rata kanan untuk rupiah dan jumlah.
- Di HP (≤ 700px) setiap baris menjadi kartu: sel pertama judul selebar penuh, sisanya 2 kolom label di atas nilai.

## Kolom isian, pilihan, sakelar
- Kolom isian dan `select` tinggi `tap-min`, garis `line-strong`, label di atas (`label`).
- Pilihan bergambar kartu (`.opt`): radio + judul tebal + satu kalimat. Dipakai untuk keputusan besar: model layanan, jenis fasilitas, dasar harga jual.
- Sakelar (`.tgl`) untuk nyala/mati satu pengaturan, dengan label kalimat di kiri.

## Catatan (`.note`)
- `radius-md`, 13px. Jenis: `n-info`, `n-warn`, `n-bad`. Untuk aturan, akibat, atau keterangan yang harus dibaca sebelum bertindak. Tanpa garis tebal di kiri.

## Dialog (`.modal`)
- Di dalam halaman, tidak pernah `alert/confirm/prompt` bawaan browser. Judul, isi, tombol Batal di kiri tombol utama.
- Aksi berisiko (pindah ke data asli, ganti hak akses) meminta **PIN** di dalam dialog.

## Toast (`.toast`)
- Bawah tengah, latar `ink`, tampil **12 detik**, dengan "Urungkan" bila aksinya bisa dibalik.

## Pita koneksi dan pita mode data (`.offline-bar`)
- Kuning (`warning-tint`) di bawah top bar, satu kalimat penjelasan apa yang tetap jalan dan apa yang antre.
- Pita "Mode data contoh" memakai gaya yang sama dan tampil di semua halaman selama mode itu aktif.

## Obat terkunci (perawat tunggal)
- Baris hasil cari memakai ikon `lock` + lencana `c-warn` "Perlu dokter pendelegasi"; obat yang boleh memakai lencana `c-ok` "Obat bebas" / "Bebas terbatas".
- Mengetuk baris terkunci membuka dialog dengan dua jalan: **Rujuk** dan **Tindakan darurat** (alasan wajib, minimal 10 huruf; tombol baru aktif setelah alasan cukup).
