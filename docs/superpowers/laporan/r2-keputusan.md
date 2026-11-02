# Rencana 2 — keputusan selama eksekusi

Disalin dari ledger SDD. Format: keputusan — alasan — biaya bila keliru.

- Kerja di `main` (seperti R1) — Fariq menyetujui "build it", belum ada remote — pindahkan commit ke cabang, sepele.
- Implementer/reviewer sonnet; opus hanya bila sonnet gagal — instruksi Fariq. Ulasan akhir juga sonnet.
- Kelompok seed 6 (tanpa baris "Lainnya") — Lainnya = tak terpetakan, faktor 1 — tidak ada.
- Orientasi di Juli (18–31 Jul) per §14.9; rencana menulis Agustus, spek menang — bentuk data sedikit berubah.
- Kalibrasi konformal memakai ≤ 12 origin pemanasan tak dinilai, dan hanya residu yang minggu sasarannya sudah lewat (Q43) — cakupan naik dari ±0,5 ke ±0,7–0,9 tanpa kebocoran — interval sedikit berbeda dari pembacaan harfiah.
- Aturan 3 memakai pembanding min(WAPE snaive, WAPE ma) (Q49) — maksud spek "yang sederhana menang bila selisih kecil"; snaive saja terlalu bising — model kompleks lebih jarang terpilih.
- AC-AI-4 diukur atas seed 42–46 (≥80% sederhana, mayoritas per seed) (Q50) — satu backtest 26 origin pada data stasioner memilih glm/gbq ±1 dari 6 kelompok karena kebisingan; terukur 26/30 — bila tim ingin lulus satu seed secara ketat, perlu ubah spek.
- Tes lambat bersifat opt-in (`pytest -m lambat`) — AC-AI-4 butuh ±7 menit — harus diingat dijalankan sebelum rilis.
- Kegagalan perkiraan pertama langsung turun ke "Rata-rata pemakaian" — tidak ada perkiraan baik untuk dipertahankan — tidak ada.
- Baris `perkiraan` minggu yang sudah lewat dihapus (tabel turunan) — tepat 4 baris per kelompok — riwayat ramalan lama tidak disimpan.
- Sapuan status batch: worker yang menjadwalkan (start, 03.10, tiap jam), web menjalankan rumus TS §7.3 lewat `/api/internal/sapu-batch` bertoken (Q46) — rumus tetap satu sumber — bergantung pada token yang sama di dua tempat.
- Token salah memakai kode `BELUM_MASUK` (401) — §15.6 tidak punya kode lain — ganti kode bila spek menambah.
- Simulasi SEDIA memakai cadangan dari pita perkiraan dan pesanan mendesak bila baris menjadi HARUS (Q51); metode lama hanya bulanan — meniru alur SEDIA sungguhan — laporan menyebut pesanan mendesak termasuk.
- Hasil simulasi yang kalah diterima apa adanya — §14.0 butir 5 — perlu penyetelan kebijakan nanti.
- Isi kiriman 0,92 tetap untuk kedua kebijakan (Q52) — generator acak 0,88–0,96 — selisih kecil.
- Kolom `kelompok_penyakit.urutan` ditambahkan — §14.2 menjadikan urutan tabel aturan; `created_at` seri dalam satu transaksi — satu migrasi.
- Port worker hanya di 127.0.0.1; `.env.example` tanpa token bawaan — keamanan dasar — tidak ada.

- `isi-contoh` memuat 156 minggu, bukan 14 bulan seperti mockup (keputusan Fariq) — snaive butuh ≥ 78 minggu untuk diuji ulang, jadi kartu akurasi baru punya pembanding cara lama — muat ±2 menit, garis Dasar menyebut 35 bulan.

## Sisa catatan kecil (ditunda)
- CHECK constraint untuk `job_run.status` dan kode model.
- "N dari 12" ditulis mati walau minggu h=1 bisa < 12 bila ada minggu NULL.
- Label "Minggu depan" dan garis "Hari ini" mengikuti minggu data terakhir, bukan tanggal hari ini.
- Rerun hari yang sama yang gagal menimpa status `berhasil` sebelumnya.
- Bagian (c) review Task 6: aturan 3 jatuh ke `ma` walau `ma` gagal saringan cakupan (sesuai teks spek).
