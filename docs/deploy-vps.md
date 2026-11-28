# Deploy ke VPS (landing dan demo)

Keputusan 2026-11-28: satu image `web/Dockerfile`, tiga mode lewat env `SEDIA_MODE` (`src/lib/modeSedia.ts`).

| Alamat | Mode | Database |
|---|---|---|
| `selalusedia.web.id` | `landing`: hanya `/` dan daftar tunggu, selain itu 404 (`src/proxy.ts`) | `sedia_landing` |
| `demo.selalusedia.web.id` | `demo`: app penuh, login demo (`SEDIA_DEMO_LOGIN`) | `sedia_demo` |
| `app.selalusedia.web.id` | `app`: produksi asli, belum dipasang | `sedia` (belum) |

VPS: Rocky 8, Docker + firewalld (hanya ssh/http/https), user `deploy`, folder `/srv/sedia`. Berkasnya ada di `deploy/`
(`compose.yml`, `Caddyfile` dengan HTTPS otomatis, `init-db.sql`).

## CI/CD
`.github/workflows/deploy.yml`: push ke `main` yang menyentuh `web/` atau `deploy/` membangun image di GitHub, mengirimnya
ke VPS lewat SSH (`docker save | docker load`, tanpa registry), lalu `docker compose up -d`. Migrasi Drizzle jalan otomatis
lewat service `migrasi-*` sebelum web naik.

## Setup satu kali
1. Di VPS: `cp deploy/.env.example /srv/sedia/.env`, isi `POSTGRES_PASSWORD` dan `SEDIA_DEMO_PASSWORD`, `chmod 600`.
2. Buat kunci khusus CI di Mac: `ssh-keygen -t ed25519 -f ~/.ssh/sedia_deploy -N ""`, pasang `.pub`-nya di
   `/home/deploy/.ssh/authorized_keys` (user `deploy`, chmod 700/600).
3. Secret repo GitHub: `DEPLOY_HOST` (IP), `DEPLOY_SSH_KEY` (isi kunci privat), `DEPLOY_KNOWN_HOSTS` (hasil `ssh-keyscan -t ed25519 <IP>`).
4. Seed demo sekali, setelah deploy pertama:
   `docker compose -f compose.yml run --rm -e DATABASE_URL=postgres://sedia:<sandi>@db:5432/sedia_demo migrasi-demo pnpm seed`

## Worker (perkiraan dan OCR) untuk demo
Service `worker` di `deploy/compose.yml` memakai database `sedia_demo`, tidak terbuka ke luar, dan dibatasi 768 MB. Image-nya (±1,5 GB) hanya dibangun dan dikirim bila isi `worker/` berubah (tag = hash folder). Isi data perkiraan demo sekali: `docker compose -f compose.yml run --rm worker sedia-worker isi-contoh --klinik auto` (sudah dijalankan 2026-11-28; image lama belum membawa `tools/`, jadi saat itu ditempel dengan `-v /srv/sedia/tools:/app/tools`). Server diberi swap 2 GB (RAM 2 GB).

## Batas yang diketahui
- Landing asli = `web/src/landing/halaman.html`, turunan `docs/mockup/landing/landing.html` tanpa Pelacak, Cara mencoba, dan simulasi. Perubahan desain di mockup harus disalin ke sana (belum otomatis). "Coba sekarang" membuka `SEDIA_DEMO_URL` (bawaan demo.selalusedia.web.id). Font IBM Plex Mono belum dibundel, angka memakai font mono sistem.
- Pembatas pendaftaran ada di memori proses (`server/landing/batasLaju.ts`); cukup untuk satu replika.
- Belum ada backup Postgres terjadwal.
