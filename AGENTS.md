# SEDIA — aturan bersama semua agen (Claude, Codex, dll.)

Bahasa kerja: Indonesia. Teks antarmuka persis seperti mockup dan kosakata `docs/01-product.md` §3.

## Mulai dan akhiri sesi
1. Baca `docs/STATUS.md`. Klaim area kerjamu di bagian "Sedang dikerjakan" sebelum mengubah apa pun. Jangan sentuh area yang diklaim agen lain.
2. Kerja di branch/worktree sendiri.
3. Selesai: pindahkan baris ke "Selesai terakhir" (dengan hash commit), tulis "Berikutnya/terblokir" bila ada, lalu commit `docs/STATUS.md` bersama pekerjaanmu.

## Sumber kebenaran (urutan, dari `docs/00-README.md` §0.1)
1. Aturan di dokumen: data, rumus, pengaturan (`docs/04-data-rules.md`), larangan (`docs/00-README.md` §11).
2. `docs/mockup/sedia-mockup.html` untuk semua yang terlihat.
3. `docs/design-system/` untuk token dan komponen.

Peta dokumen dan urutan baca per fitur: `docs/00-README.md` §0.5. Serah terima agen baru: `docs/PROMPT-SERAH-TERIMA.md`.
Hal yang belum jelas: jangan menebak. Tambah baris di `docs/09-open-questions.md`, pakai asumsi paling aman, tandai `[ASUMSI]` di kode.

## Perintah
- Dev: `docker compose up -d db`, lalu `pnpm -C web dev`. Seed: `pnpm -C web seed`.
- Tes web: `pnpm -C web test`, e2e `pnpm -C web e2e`, lint `pnpm -C web lint`.
- Worker (Python): `cd worker && uv run pytest`.
- Env, token worker, dan detail lain: `README.md`. Aturan khusus Next.js: `web/AGENTS.md`.

## Git
- Commit kecil dan sering, pesan bahasa Indonesia seperti riwayat repo (`feat(ui): ...`, `fix(...)`).
- `git add` hanya berkas yang kamu ubah. Jangan commit `sedia-docs.zip`, folder konfigurasi agen lokal, atau `.env`.
- Jangan push, buat PR, atau merge kecuali diminta.
- Keputusan penting masuk dokumen di `docs/`, bukan hanya di chat atau memori agen.
