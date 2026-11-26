# Modul Pemeriksaan: selisih dengan prototipe dan hasil

Acuan: `sedia-prototipe/mockup/halaman/pemeriksaan.html`. Potret sesudah: `docs/audit-ui/tangkapan-sesudah/pemeriksaan-{1440,1920,hp}.png`.

## Kelas A (tampilan murni), sudah dikerjakan
- Kepala kunjungan: avatar 52px gradien radius 16, tag dan "Profil & riwayat" rata kanan satu baris dengan nama, kotak "Terakhir" berlatar `#F4F8FF`.
- Bagian 1-4: garis pemisah, lencana nomor biru 26px, petunjuk rata kanan (`.pm-bagian`, `.pm-judul`).
- Kotak Lanjutan: latar `#F4F8FF`, baris label (Kemarin / Jawab / Kondisi sekarang / Obat kemarin), tombol "Ya, lanjutan" tidak primer.
- Keluhan cepat memakai `.pm-chipq` (34px, 13px); penyakit terpilih berbentuk `.kp` radius 12 dengan gradien untuk yang utama.
- Obat: kartu `.pm-okartu` dengan stepper `.pm-step`, ikon tempat sampah; Tindakan: tombol 40px, terpilih penuh biru; "Tindakan lain" dan Tambah satu baris; catatan perawat hanya placeholder (label tetap sebagai aria-label).
- Hasil kunjungan: kartu radio `.pm-opt` (radio asli); hari surat memakai stepper.
- Bilah aksi: sticky dengan blur, "Batalkan" merah berbingkai (`.btn.ghost.merah`); di HP duduk di atas menu bawah.
- Pita DIWAKILKAN dan DARURAT, kotak SEDANG DIPERIKSA (latar biru muda), baris antrean (`.qrow`), lencana nomor gradien 135deg.
- Ikon Pindai KTM (scan) dan Darurat (plus) disamakan dengan prototipe, hanya di Pemeriksaan.

## Kelas B (butuh data), sudah dikerjakan
- Baris "Terakhir <tanggal>: <penyakit> · obat" di kartu BERIKUTNYA: `berikutTerakhir` di `server/pemeriksaan/halaman.ts` dan `BarisTerakhir.tsx` (ba655e7). Dicek ulang 2026-11-26 dengan 7 nomor antrean contoh: daftar antrean, kartu Berikutnya (+ Terakhir), dan form kunjungan (`pemeriksaan-form-{1440,hp}.png`) sama dengan prototipe. Sisa selisih kecil: nama pasien dan obat di baris Terakhir tanpa garis putus-putus prototipe (`.nama-profil`).

## Kelas C (bentrok backend)
- Tidak ada. Label "Pasien" (bukan "mahasiswi") sengaja.
- Nama di prototipe bergaris putus-putus (`.nama-profil`) belum dipasang; tautan profil sudah lewat tombol "Profil & riwayat".

## Bukti
tsc, eslint, e2e pemeriksaan/beranda/shell/lebar hijau.
