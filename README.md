SEDIA adalah aplikasi web pengelolaan obat dan stok untuk klinik.
Spesifikasi lengkap: [docs/00-README.md](docs/00-README.md).
Mulai: `docker compose up -d db`, lalu `pnpm -C web dev`. Data contoh: setelah `pnpm -C web seed`, jalankan `cd worker && uv run sedia-worker isi-contoh --klinik auto`.
Worker AI (Python): `cd worker && uv run pytest`; jalankan via `SEDIA_WORKER_TOKEN=... docker compose up -d worker` (health: `curl localhost:8001/sehat`). Uji lambat AC-AI-4 (opt-in, beberapa menit): `uv run pytest -m lambat`.

### Worker

`SEDIA_WORKER_TOKEN` harus ada di dua tempat dengan nilai sama: `.env` di root (dibaca Docker Compose untuk worker) dan `web/.env.local` (satu-satunya file env yang dibaca web; `.env` root tidak). Buat dengan `openssl rand -hex 32`. Jika tidak cocok atau kosong: sapuan batch dijawab 401 sehingga `job_run` bernilai `gagal`, dan status batch tidak diperbarui.
Tes e2e (`pnpm -C web e2e`) memakai database sendiri `sedia_e2e` di port 3100; dibuat, dimigrasi, dan di-seed otomatis, data dev `sedia` tidak disentuh.
