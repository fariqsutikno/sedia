# SEDIA — Peta rencana implementasi [L] + [M]

Desain: `docs/superpowers/specs/2026-11-02-sedia-mvp-design.md` · Spek: `docs/00-README.md` dan seterusnya. Isi `sedia-docs/` sudah dipindah ke `docs/` (Rencana 1, Tugas 1).

Cakupan [L] + [M] terdiri dari beberapa subsistem yang saling bergantung lewat antarmuka. Karena itu pekerjaan dipecah menjadi **beberapa rencana berurutan**. Tiap rencana menghasilkan aplikasi yang jalan dan bisa diuji. Rencana berikutnya baru ditulis rinci setelah rencana sebelumnya selesai, supaya nama fungsi dan tabel yang dirujuk sudah benar-benar ada, bukan tebakan.

| # | Rencana | Isi | Rilis | Status |
|---|---|---|---|---|
| 1 | **Fondasi + Stok** | Repo, Compose, skema inti, rumus stok §7.3, login + paket + profil fasilitas, shell dari CSS mockup, seed Mode data contoh, halaman Stok + Kartu stok | `v0.1.0` | ditulis rinci: `2026-11-02-sedia-r1-fondasi-stok.md` |
| 2 | Worker AI + Perkiraan | Service Python (FastAPI + APScheduler), generator sintetis §14.9, AI-1/AI-2 + backtest + `docs/backtest/backtest-report.md` (Q10), halaman Perkiraan kebutuhan | `v0.2.0` | selesai: `2026-11-02-sedia-r2-worker-perkiraan.md` |
| 2b | AI di data nyata | pemeta diagnosa AI-0, impor log Excel, kalender akademik, model untuk riwayat pendek, replika terkalibrasi, laporan dua angka, notebook juri | `v0.2.1` | selesai, menunggu review akhir (status per 2026-11-26): `2026-11-12-sedia-r2b-ai-data-nyata.md` |
| 3 | Pemeriksaan + Resep & obat + Hari ini | Cari ICD-10, resep favorit, FEFO, obat pengganti AI-5, serahkan sebagian, PIN OOT, retur; kartu Hari ini per peran | `v0.3.0` | sebagian besar jadi (Pemeriksaan, Beranda); resep/FEFO/pengganti/PIN OOT/retur belum dicek terhadap AC-RO |
| 4 | Usulan → Persetujuan → SP + pengawasan | AI-3/AI-4/AI-8, Usulan pesanan + Aksi, Persetujuan di HP, SP otomatis, Catatan aktivitas, Temuan 5 aturan (AI-6) | `v0.4.0` | selesai (Belanja, peran Pimpinan, batas talangan, Catatan aktivitas) |
| 5 | Laporan + Tanya laporan + offline | Ringkasan laporan, AI-7 dengan penyedia LLM yang bisa diganti (Q27), deteksi koneksi asli + antrean keluar (Q28), e2e [L] | **`v0.5.0` = [L] lengkap** | sebagian: Laporan dan Tanya SEDIA jadi; offline dan antrean keluar belum |
| 6 | Pasien + Antrean + Kasir | [M] §5.1, 5.2, 5.5, 5.6, mode `lembaga` | `v0.6.0` | selesai untuk lingkup UKK: Pasien, antrean, Kios, Layar TV jadi; Kasir tidak dibangun (`prd-ukk/00-README.md` §5) |
| 7 | Penjamin + Pengadaan | Tagihan penjamin + invoice + nota koreksi, Pesanan obat (WhatsApp, mendesak), Terima barang, Stok opname | `v0.7.0` | selesai untuk lingkup UKK: Pengadaan jadi (Belanja, Terima, Opname, foto nota); Penjamin dan invoice tidak dibangun (`prd-ukk/00-README.md` §5) |
| 8 | Pengaturan + Set up klinik + impor + ekspor | Semua bagian Pengaturan, paket hak akses lengkap, sematkan menu dan sidebar ringkas, impor Excel, ekspor PDF/Excel, notifikasi, Profil/Ubah PIN/Bantuan | `v0.8.0` | selesai (16 bagian Pengaturan, wizard setup, impor, ekspor) |
| 9 | Server klinik + keamanan + sinkronisasi | Deployment mini PC, mode catat darurat (PWA), pengerasan §9.5, sinkronisasi cloud §15.9, e2e [M] | **`v1.0.0` = final + pilot** | belum (PWA mode darurat, mini PC, sinkronisasi cloud) |

Aturan antar-rencana:
- Setiap rencana diakhiri dengan menjalankan kriteria `08-acceptance.md` yang tercakup di dalamnya, lalu memberi tag rilis.
- Pertanyaan baru dicatat di `docs/09-open-questions.md` mulai Q29.

## Masukan diskusi perkiraan (2 Nov 2026)

Supaya klinik bertahan selama masa tunggu 12 bulan sebelum Perkiraan SEDIA aktif:

| Masukan | Masuk ke |
|---|---|
| Data pemakaian lahir dari kerja harian (resep, serahkan obat), bukan form laporan terpisah | Rencana 3 |
| Klinik sudah dapat manfaat sebelum perkiraan aktif: stok minimum, obat hampir kedaluwarsa, ringkasan pemakaian | Rencana 1 (sudah), Rencana 5 (ringkasan) |
| Progres terbuka di halaman Perkiraan, mis. "7 dari 12 bulan, perkiraan aktif sekitar Maret" | Rencana 2 (lanjutan) |
| Minggu bolong terdeteksi dan diingatkan cepat, tidak diisi nol diam-diam | AI-1 + pemantauan §14.11 |
| Kalender Hijriah diisi platform per tahun, `berulang` ditolak untuk Ramadan/Idul (Q53, Q54) | Rencana 8 (Pengaturan kalender) |
| Pola antar klinik untuk cold start: riset dulu, butuh data beberapa klinik dan persetujuan (Q55) | Sebelum [P] |
| Impor riwayat pemakaian lama untuk memangkas masa tunggu (Q56) | Rencana 8, pertimbangkan dimajukan |
| Laporan model untuk transparansi dan lomba: asal data (sintetis vs klinik, rentang, persetujuan), cara latih dan uji (rolling-origin, WAPE, interval konformal), hasil per kelompok vs baseline, simulasi pesan, batasan dan risiko. Dibangun di atas `docs/backtest/backtest-report.md` yang sudah otomatis | Akhir Rencana 5, diperbarui dengan data pilot di Rencana 9 |
