SEDIA adalah aplikasi web pengelolaan obat dan stok untuk klinik.
Spesifikasi lengkap: [docs/00-README.md](docs/00-README.md).
Mulai: `docker compose up -d db`, lalu `pnpm -C web dev`. Data contoh: setelah `pnpm -C web seed`, jalankan `cd worker && uv run sedia-worker isi-contoh --klinik auto`.
Worker AI (Python): `cd worker && uv run pytest`; jalankan via `SEDIA_WORKER_TOKEN=... docker compose up -d worker` (health: `curl localhost:8001/sehat`). Uji lambat AC-AI-4 (opt-in, beberapa menit): `uv run pytest -m lambat`.

### Worker

`SEDIA_WORKER_TOKEN` harus ada di dua tempat dengan nilai sama: `.env` di root (dibaca Docker Compose untuk worker) dan `web/.env.local` (satu-satunya file env yang dibaca web; `.env` root tidak). Buat dengan `openssl rand -hex 32`. Jika tidak cocok atau kosong: sapuan batch dijawab 401 sehingga `job_run` bernilai `gagal`, dan status batch tidak diperbarui.
Tes e2e (`pnpm -C web e2e`) memakai database sendiri `sedia_e2e` di port 3100; dibuat, dimigrasi, dan di-seed otomatis, data dev `sedia` tidak disentuh.

### Mode demo lomba (login satu klik)

Env di `web/.env.local` atau env hosting; keduanya wajib, dan nilai sandi tidak boleh di-commit: `SEDIA_DEMO_LOGIN=1` dan `SEDIA_DEMO_PASSWORD=<sandi akun demo>`. Bila menyala, halaman `/masuk` menampilkan kartu tiap akun aktif; satu klik masuk lewat `POST /api/v1/auth/masuk-demo` yang memanggil `masuk()` yang sama (batas laju, kunci akun, audit). Browser hanya mengirim nama pengguna; sandi dibaca di server (`web/src/server/konfigurasi.ts`) dan tidak pernah masuk HTML. Tanpa kedua env itu kartu tidak tampil dan rute itu menjawab 404. Semua akun demo harus memakai sandi yang sama dengan `SEDIA_DEMO_PASSWORD`.

## Model teks dan baca foto (Tanya laporan, narasi Usulan, foto nota dan label)
Semua opsional; tanpa env ini fitur memakai cadangan atau input manual. Di `web/.env.local`:
- Model teks: `SEDIA_LLM_URL` (endpoint kompatibel OpenAI, mis. 9router `http://localhost:20128/v1`), `SEDIA_LLM_MODEL` (nama model atau combo di router), `SEDIA_LLM_KEY` (bila router meminta). Tanpanya Tanya laporan memakai kata kunci dan narasi memakai kalimat templat. Yang dikirim hanya pertanyaan, fakta, atau teks hasil OCR, tanpa data pasien.
- Baca foto: `SEDIA_WORKER_URL` (mis. `http://127.0.0.1:8001`) dan `SEDIA_WORKER_TOKEN`. OCR berjalan di worker (RapidOCR, gratis, tanpa GPU; `POST /ocr`), lalu model teks di atas menyusun barisnya. Foto nota/label butuh keduanya.
