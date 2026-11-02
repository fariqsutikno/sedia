SEDIA adalah aplikasi web pengelolaan obat dan stok untuk klinik.
Spesifikasi lengkap: [docs/00-README.md](docs/00-README.md).
Mulai: `docker compose up -d db`, lalu `pnpm -C web dev`.
Worker AI (Python): `cd worker && uv run pytest`; jalankan via `SEDIA_WORKER_TOKEN=... docker compose up -d worker` (health: `curl localhost:8001/sehat`). Uji lambat AC-AI-4 (opt-in, beberapa menit): `uv run pytest -m lambat`.
