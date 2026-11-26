# Modul Perkiraan: selisih dengan prototipe (2026-11-26)

Acuan: `sedia-prototipe/mockup/halaman/perkiraan.html`. Potret: `tangkapan-sesudah/perkiraan-{1440,1920,hp}.png`.

## A. Tampilan murni
- [x] Kepala biru memuat tab penyakit; prototipe tidak. Tab dibuang, ubin penyakit sudah menjadi pemilih (tes e2e memakai `.pk-ubin a`).
- [ ] Urutan ubin penyakit: prototipe menurut perkiraan terbesar, produk menurut urutan kelompok. Belum diubah (tes e2e bergantung urutan).

## B. Butuh data yang belum ada
- Kartu "Tindakan perawat · saran dari pola kunjungan": tidak ada sumber saran di produk; tidak ditampilkan.
- "Perkiraan vs terpakai, bulan lalu" per obat dan "Uji coba belanja pada data lama": tidak ada keluaran worker untuknya; tidak ditampilkan.
- Paragraf Antrean hanya satu kalimat (tanpa saran buka UKK lebih awal).

## C. Bentrok backend/ML (dipertahankan)
- Kalimat ringkasan membandingkan dengan pekan lalu, bukan "dari biasanya".
- Label "belum terbukti" pada faktor musim, dan tambahan negatif berwarna hijau: aturan model (`docs/06-ai-spec.md`).
- Hasil AI diberi satu kalimat peringatan per kotak (`docs/05-tech.md`).
