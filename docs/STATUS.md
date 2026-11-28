# Status kerja (dibaca dan diperbarui semua agen)

Perbarui di awal dan akhir sesi. Satu baris per item. Tanggal format `2026-11-22`.

## Sedang dikerjakan
| Agen | Branch | Area / berkas | Mulai |
|---|---|---|---|
| Claude | perbaikan-tampilan | penyamaan tampilan dengan prototipe, per modul (skill `sesuaikan-prototipe`) | 2026-11-22 |

## Selesai terakhir
- 2026-11-28 Landing asli + deploy VPS (branch `landing-daftar-tunggu`): `SEDIA_MODE` landing/demo/app di `src/proxy.ts`, tabel `prospek` (migrasi 0033; cek bentrok nomor dengan branch `claude/penguncian-batas-perawat`), `POST /api/v1/landing/prospek`, `web/Dockerfile`, `deploy/`, workflow `deploy.yml`, panduan `docs/deploy-vps.md`. Sudah dideploy ke VPS 2026-11-28 lewat Actions (cabang ini ikut memicu deploy sampai digabung ke main); landing hidup di selalusedia.web.id, demo diseed tapi HTTPS-nya menunggu record DNS `demo`. Landing `/` memakai tampilan mockup (`web/src/landing/halaman.html`, rewrite di proxy).
- 2026-11-28 Mockup landing fokus daftar tunggu, harga gratis uji coba 1 bulan (`docs/mockup/landing/`, branch `landing-daftar-tunggu`). Belum ada endpoint daftar tunggu asli (`prd-landing.md` §7, §9); `/` di app masih redirect ke `/beranda`.
- `85f73da` Baca foto nota dan label tanpa Claude: OCR RapidOCR di worker (`POST /ocr`) + model teks (9router) menyusun baris; env `SEDIA_WORKER_URL`. Belum diukur pada foto nyata (hanya gambar sintetis), `docs/06-ai-spec.md` §14.8.1/§14.13 direvisi tapi belum di-commit (berkas itu punya perubahan lain)
- `c63f987` AI-7 Tanya laporan (model lewat endpoint OpenAI-compatible (env `SEDIA_LLM_URL/MODEL/KEY`, mis. 9router) memetakan ke 4 templat; kamar/nama ditolak sebelum keluar server; cadangan kata kunci) dan AI-8 narasi "Kenapa bulan ini berbeda" di Draf Belanja (cek angka + kata terlarang, cadangan templat). Belum: `laporan_log`, batas token bulanan, eval set §14.8.5, narasi belum disimpan di tabel
- Halaman login dipoles (kartu dua kolom, ikon, lihat sandi) + mode demo `SEDIA_DEMO_LOGIN`/`SEDIA_DEMO_PASSWORD`: pemilih akun satu klik, sandi hanya di server (README "Mode demo lomba")
- Perkiraan disamakan dengan prototipe (tab penyakit di kepala dibuang; selisih sisa di `docs/audit-ui/modul/perkiraan.md`)
- `46d4395` Laporan disamakan dengan prototipe (tab, kotak SEDIA, pil ICD, legenda grafik)
- `c2acca8` Barcode obat, pindai kemasan di Katalog/Opname/Terima, baca foto label

- 2026-11-27 Belanja obat: Kartu saran memakai pilihan "Mau diajukan kapan?" (Hari ini / Belanja gabungan, tidak lagi bertumpuk) dan perawat bisa membatalkan pengajuan Draf/Diajukan (tahap baru `dibatalkan`, migrasi 0032, aksi `batalkan`). Tes server lulus; e2e belanja dijalankan. Belum di-commit.

## Berikutnya / terblokir
- 2026-11-27: riset Riwayat pemeriksaan, Catat susulan (tanggal periksa ≠ dicatat pada, batas 7 hari), dan Salin dari buku (ketik banyak baris, foto, Excel) — `docs/riset-pemeriksaan-susulan.md` + mockup `docs/mockup/pemeriksaan-susulan/`. Ketiganya WAJIB. Belum dibangun; belum diuji dengan perawat (Q72).
- Progres 2026-11-26 (perkiraan kasar, ±80% untuk lingkup UKK, `docs/prd-ukk/`): selesai R1, R2, R2b, R4, R6, R7, R8; sebagian R3, R5, R9. Rincian di `docs/superpowers/plans/2026-11-02-sedia-peta-rencana.md`.
- Tampilan vs prototipe ±94%: sisa dialog Pindai/Darurat/Diambilkan teman, keadaan Selesai/Dilewati, dan `INVENTARIS.md` bagian 0 dan 15 yang usang.
- Di luar lingkup UKK (`docs/prd-ukk/00-README.md` §5): Kasir, Penjamin/invoice, dokter, resep terpisah, SATUSEHAT.
- Celah MVP lomba: penilaian bintang 1–5 lewat QR/tautan + baris "% puas" di Laporan (`prd-ukk/04-fitur-tambahan.md` §7.1); belum ada skema maupun kode. Halaman Masukan penuh = sesudah lomba.
- Belum ada: offline/PWA (PRD UKK tidak menentukan, `prd-ukk/halaman/*` bagian 13; aplikasi jalan di LAN), sinkronisasi cloud, konsol operator SaaS (§16, baru spek).
- 2026-11-27: cek R3 terhadap AC-RO selesai, hasil di `docs/superpowers/laporan/r3-acceptance.md`. FEFO lulus. Permintaan tak terlayani kini dicatat di `kunjungan.tak_terlayani` (migrasi 0031); worker kini menjumlahkannya ke `agg_pemakaian_harian.tak_terlayani` dan `kebutuhan_nyata` (Q42); kolom pengganti masih 0. PIN/NIK untuk OOT dan retur belum ada; menunggu keputusan lingkup.
- 2026-11-27: riset kewenangan klinis dan verifikasi izin klinik (`docs/riset-kewenangan-klinis.md`, branch `riset-kewenangan-klinis`): regulasi, JTBD, audit K1–K10, konsep tiga lapis. Praktik mandiri perawat dan UKK dimasukkan; batas perawat tanpa dokter diputuskan (§6.4b: diagnosis bab R/Z + daftar penyakit ringan, obat keras hanya lewat pelimpahan). Label "Kode penyakit" diganti "Diagnosis (ICD-10)" di Pemeriksaan, Koreksi, Ekspor, Laporan (menyimpang dari prototipe atas keputusan Fariq). Penegakan batas belum dibangun; menunggu Q-K1 sebelum mockup dan PRD.
- 2026-11-27: penilaian bintang ditunda atas permintaan pemilik. Dialog Pindai dan Darurat di Pemeriksaan ternyata sudah ada (`CariPeriksa.tsx`); tes 683, lint, tsc lulus.
