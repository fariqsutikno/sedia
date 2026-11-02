# Prompt serah terima (tempel ke AI pembangun)

Kamu akan membangun **SEDIA**, sistem klinik pratama dan UKK dengan perkiraan kebutuhan obat. Semua spesifikasi ada di folder ini.

1. Baca `00-README.md` dulu, seluruhnya. Ikuti urutan sumber kebenaran di §0.1: aturan di dokumen untuk data, rumus, dan pengaturan; `mockup/sedia-mockup.html` untuk semua yang terlihat (tata letak, teks, urutan, perilaku); `design-system/` untuk token dan aturan komponen.
2. Tampilan harus **sama persis dengan mockup**: halaman, teks, urutan menu, tombol, dialog, keadaan kosong, dan perilaku di HP/tablet. Jangan mendesain ulang, mengganti nama, atau "memperbaiki" apa pun yang tidak ada di §13.3 (daftar pemolesan). Hapus yang ada di §13.1 (khusus uji). Bangun sungguhan yang ada di §13.2 (disimulasikan di mockup).
3. Semua angka di mockup hanya contoh. Jangan ditulis mati; hitung dari data dengan rumus §7.3.
4. Teks antarmuka berbahasa Indonesia persis seperti mockup dan kosakata §3. Jangan pakai kolom "Never use".
5. Kerjakan berurutan menurut fase: **[L] Demo lomba → [M] MVP pilot → [P] Produk** (§13.4). Fase belakangan tidak boleh menghambat fase sebelumnya.
6. Jenis fasilitas (§7.8) mengubah menu, peran, dan batas obat dari satu kode yang sama. Jangan membuat aplikasi terpisah.
7. Setiap keluaran AI menampilkan: "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan."
8. Patuhi §11 (Jangan dilakukan), misalnya tidak ada hapus data transaksi dan LLM tidak menulis SQL bebas. Di Mode data contoh tidak ada kiriman keluar (§7.8.3).
9. Bila menemukan hal yang belum jelas atau saling bertentangan, **jangan menebak**. Tambahkan baris baru di `09-open-questions.md` (Q26 dan seterusnya), pakai asumsi paling aman, tandai `[ASUMSI]` di kode, lalu lanjut.
10. Selesai tiap fase: jalankan kriteria `08-acceptance.md` dan tes end-to-end di §13.5, laporkan yang lulus dan yang belum.

Tugas pertama: **[isi di sini, misal "siapkan repo dan bangun fase [L] mulai dari kerangka aplikasi §6.1"]**.
