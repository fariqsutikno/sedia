# SEDIA — Desain build fase [L] + [M] (menuju final 26–28 Nov 2026)

Tanggal: 2 November 2026 · Penulis: Fariq (lead dev) + Claude · Status: draf, menunggu persetujuan

Spesifikasi lengkap ada di `sedia-docs/` (spec set v1.2). Dokumen ini **tidak mengulang spek**. Isinya hanya keputusan cara membangun yang belum ada di spek. Kalau dokumen ini dan spek berbeda soal aturan, spek yang menang (§0.1).

## 1. Maksud dan alasan

SEDIA adalah **produk untuk dijual** ke klinik pratama dan UKK, bukan sekadar aplikasi lomba. Pemakai pertamanya adalah pilot UKK STDI Imam Syafii Jember.

Ada tiga tonggak:
| Tonggak | Tanggal | Yang dibutuhkan dari build ini |
|---|---|---|
| Seleksi tahap 2 | ≤ 10 Nov | Tidak ada. Video direkam dari mockup oleh anggota tim lain. |
| **Final lomba** | **26–28 Nov** | Aplikasi asli yang menjalankan fase [L] dan [M] (panitia membolehkan MVP). |
| Pilot UKK STDI | setelah final | Rilis yang sama dipasang di server klinik. |

Target sampai final: **[L] dan [M] selesai sesuai §13.4**, dikerjakan berurutan. [L] harus lengkap lebih dulu sebelum [M] dimulai, supaya kalau waktu habis, yang sudah ada tetap utuh dan bisa didemokan.

## 2. Sasaran, bukan sasaran, anti-sasaran

**Sasaran**
- Semua halaman [L] dan [M] sama dengan mockup (`sedia-docs/mockup/sedia-mockup.html`), kecuali yang ada di §13.1 (dihapus) dan §13.2 (dibangun sungguhan).
- Semua angka dihitung dari database dengan rumus §7.3. Tidak ada angka yang ditulis mati.
- Model perkiraan lengkap sesuai §14.4–14.6 (snaive, ma, NegBin GLM, LightGBM quantile) dengan backtest dan pemilihan model sungguhan.
- Laporan backtest `docs/backtest/backtest-report.md` (Q10) dihasilkan dari skrip, memakai data sintetis §14.9.
- Kriteria `08-acceptance.md` untuk [L] dan [M] lulus, ditambah e2e §13.5 untuk tugas [L] dan [M].
- Satu Docker Compose yang jalan di cloud (untuk final) dan di mini PC klinik (untuk pilot) tanpa perubahan kode.

**Bukan sasaran (ditunda ke [P])**
- Multi-tenant + RLS, SATUSEHAT kirim sungguhan, KFA, laporan lengkap terjadwal, push/WhatsApp Business API, pemusnahan, tema gelap, konsol vendor.

**Anti-sasaran** (kalau salah satu ini terjadi, build dianggap gagal walaupun fitur jalan)
- Tampilan meleset dari mockup: teks, urutan, warna, atau tata letak berbeda.
- Ada angka di layar yang tidak bisa ditelusuri ke data dan rumus.
- Ada jalan untuk menghapus data transaksi, atau LLM menulis SQL dan angka.
- Kode khusus lomba yang harus dibuang sebelum pilot.

## 3. Batasan

- Waktu: sekitar 3,5 minggu sampai final.
- Pengembang: Fariq dibantu agen AI.
- Bahasa UI hanya Bahasa Indonesia, mengikuti kosakata §3.
- Kepatuhan: §11 (Jangan dilakukan) berlaku penuh sejak hari pertama.
- Mode data contoh: tidak boleh ada kiriman keluar (§7.8.3).

## 4. Pendekatan yang dipertimbangkan

**Lokasi hitungan AI**
| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Service Python terpisah (FastAPI + APScheduler)**, sesuai §9.2 | Persis spek. Ekosistem statsmodels/LightGBM lengkap. Worker juga bisa menjalankan pengirim antrean keluar dan aturan Temuan. | Dua aplikasi yang harus dijaga dan dideploy |
| B. Semua di TypeScript | Satu aplikasi | NegBin dan LightGBM quantile tidak tersedia, jadi model (c) dan (d) hilang |
| C. Python sebagai skrip cron, tanpa HTTP | Satu service web | Tidak ada endpoint untuk menjalankan ulang sesuai permintaan, misalnya setelah impor |

**Dipilih: A** (keputusan Fariq).

**Cara menyamakan tampilan**
| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **Pakai ulang CSS mockup**, markup diubah jadi komponen React | Paritas tampilan terjamin, kerja paling sedikit | CSS mockup jadi bagian dari kode produk dan perlu dirapikan per komponen |
| Bangun ulang dengan Tailwind/shadcn | Lebih idiomatis | Setiap layar berisiko meleset dari mockup |

**Dipilih: pakai ulang CSS mockup** (keputusan Fariq).

## 5. Keputusan cara membangun

### 5.1 Repo dan versi
- Satu repo git, satu cabang `main`. Tiap fase ditandai dengan rilis GitHub (keputusan Fariq: semua versi tetap bisa diakses dan dipakai bertahap):
  - `v0.x`: tonggak di dalam [L]
  - `v1.0.0`: [L] + [M] lengkap (target final, juga rilis pilot)
  - `v2.x`: [P]
- Perbaikan untuk versi lama dibuat di cabang `release/vX.Y` hanya kalau memang dibutuhkan. Tidak ada cabang per versi sejak awal. *(Keputusan Claude.)*

### 5.2 Struktur repo *(keputusan Claude)*
```
docs/                     ← isi sedia-docs/ dipindah ke sini supaya cocok dengan path di spek
  mockup/sedia-mockup.html
  backtest/backtest-report.md
  superpowers/specs/…
web/                      ← Next.js (App Router) + TypeScript: UI + API /api/v1
  src/styles/sedia.css    ← CSS mockup, dipecah seperlunya
worker/                   ← Python 3.12: FastAPI + APScheduler
  sedia_worker/           ← jobs AI-1…AI-8 (bagian non-LLM), outbox sender
  tools/synth/generate.py ← §14.9
  tools/backtest/report.py
db/                       ← migrasi (Drizzle), sumber skema tunggal
docker-compose.yml        ← web + postgres + worker + minio
```

### 5.3 Teknologi
| Lapisan | Pilihan |
|---|---|
| Web/API | Next.js App Router + TypeScript, route handler di `/api/v1/...` sesuai §15 (path dan kode galat normatif) |
| DB | PostgreSQL 16 + Drizzle ORM. **Skema dimiliki Drizzle.** Worker membaca/menulis lewat SQLAlchemy Core tanpa migrasi sendiri. *(Keputusan Claude.)* |
| Worker | Python 3.12, FastAPI (endpoint internal: jalankan ulang job, status job), APScheduler (jadwal §14.1), statsmodels, LightGBM, pandas |
| Web ↔ worker | HTTP internal di jaringan Docker, ditambah token rahasia bersama. Web memanggil worker hanya untuk "jalankan sekarang". Semua hasil dibaca dari tabel. |
| Berkas | MinIO (S3-compatible) |
| PDF/Excel | Playwright HTML→PDF, exceljs |
| Auth | Cookie sesi + CSRF, argon2id untuk sandi dan PIN (§9.5, §15.1) |
| LLM | Dipanggil dari server web lewat satu fungsi `panggilLLM()`. **Penyedia bisa diganti lewat env** (keputusan Fariq): `SEDIA_LLM_PROVIDER` = `anthropic` (bawaan, Claude API) atau `openai_compat` (endpoint yang kompatibel dengan OpenAI, misalnya OpenAI, OpenRouter, Gemini, atau Ollama lokal), plus `SEDIA_LLM_MODEL`, `SEDIA_LLM_BASE_URL`, dan `SEDIA_LLM_API_KEY`. Cuma dua adaptor, karena `openai_compat` sudah mencakup hampir semua penyedia lain. Timeout, retry, validasi JSON, cek angka, batas token, dan fallback template (§14.8) ada di lapisan bersama, jadi berlaku sama untuk semua penyedia. Set evaluasi §14.8.5 dijalankan ulang tiap ganti penyedia atau model. |
| Tes | Vitest (rumus §7.3 dan aturan), pytest (worker, AC-AI-2…4), Playwright (e2e §13.5) |

### 5.4 Urutan kerja
Mengikuti §13.4 apa adanya, dengan satu perubahan *(keputusan Claude)*: **login + paket hak akses minimal dibangun di awal [L]**, bukan di awal [M]. Alasannya, layar [L] bergantung pada peran (Hari ini per peran, pengaju ≠ penyetuju, Temuan hanya untuk pemilik), sedangkan "Masuk sebagai" dari mockup dilarang ikut rilis. Paket hak akses lengkap dengan halaman pengaturannya tetap dikerjakan di [M].

Rencana implementasi (dokumen berikutnya) akan memecah tiap fase menjadi tugas-tugas yang masing-masing bisa jalan dan diuji.

Urutan di dalam [M] *(keputusan Claude)*: mengikuti §13.4, dengan dua tambahan di akhir sebelum rilis pilot. Keduanya wajib sebelum ada data pasien asli, tapi tidak memengaruhi demo final:
1. **Pengerasan keamanan §9.5**: TLS LAN lewat CA lokal, enkripsi kolom §7.1, cadangan terenkripsi.
2. **Sinkronisasi klinik ↔ cloud §15.9** (bertanda [M] di spek): cermin cloud dan antrean perintah, supaya pemilik bisa menyetujui dari HP di luar LAN klinik.

### 5.4b Profil fasilitas
Termasuk v1.0.0 *(dijawab spek: prompt serah terima butir 6, AC-PG-6/7)*. Menu, paket, dan batas obat dibaca dari `klinik.profil_fasilitas` sejak layar [L] pertama. Kode yang sama juga harus jalan untuk profil "Pos kesehatan perawat". Wewenang perawat atas obat keras (Q24) dibangun sesuai §7.8.2, dengan obat keras terkunci kecuali lewat pendelegasian atau Tindakan darurat. Konfirmasi regulasinya tetap tugas tim.

### 5.5 Data contoh
- Seed = fixture mockup (§13.5) + 14 bulan riwayat dari generator sintetis §14.9, dimuat dalam **Mode data contoh**.
- Demo final memakai Mode data contoh: pita kuning tampil dan tidak ada kiriman keluar ke WhatsApp, email, atau SATUSEHAT. **Panggilan LLM boleh** di mode ini, karena yang dikirim hanya pertanyaan dan katalog template, tanpa data pasien (keputusan Fariq, Q26).

### 5.6 Tempat demo final
**Laptop menjalankan Docker Compose sebagai "server klinik"** (bentuk deployment pilot [M]). Offline didemokan dengan mencabut WiFi sungguhan: deteksi koneksi asli, antrean keluar asli, lalu terkirim saat tersambung lagi. Tidak ada tombol simulasi yang ikut rilis (§13.1) (keputusan Fariq). Akibatnya, deteksi koneksi asli dan outbox §9.3 dibangun sejak [L], bukan disimulasikan. Di Mode data contoh, kiriman antre tetap tampil di antrean, lalu ditandai "tidak dikirim (Mode data contoh)" alih-alih dikirim *(keputusan Claude)*. Deployment cloud dipakai untuk cermin (§15.9) di [M].

## 6. Diserahkan ke pembangun
- Pemecahan komponen React dan cara memecah CSS mockup.
- Desain tabel teknis tambahan (indeks, `job_run`, `idempotensi`, dan sejenisnya) selama mengikuti §7.1.
- Pilihan pustaka kecil (validasi, grafik) selama tampilannya sama dengan mockup.
- Hal yang belum jelas atau bertentangan dicatat di `09-open-questions.md` (Q26 dan seterusnya), dengan asumsi paling aman dan tanda `[ASUMSI]` di kode (prompt serah terima butir 9).
