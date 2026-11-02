# SEDIA Rencana 1 — Fondasi + Stok Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A running SEDIA web app where a seeded user signs in and sees the real Stok page and Kartu stok, with every figure computed from stock mutations using §7.3, inside the mockup's shell.

**Architecture:** One repo. `web/` is a Next.js App Router + TypeScript app. Server-side services live in `web/src/server/<domain>/`. Route handlers under `/api/v1` are thin wrappers over those services, and server components call the same services directly. Pure formulas from §7.3 live in `web/src/lib/rumus/` with no DB access. PostgreSQL 16 runs in Docker Compose. Drizzle owns the schema and migrations. The Python worker arrives in Rencana 2.

**Tech Stack:** Node 24, pnpm, Next.js (latest stable, pinned by lockfile), TypeScript strict, Drizzle ORM + drizzle-kit + `postgres` (postgres.js), `@node-rs/argon2`, Vitest, Playwright, Docker Compose (postgres:16).

**Spec:** `docs/superpowers/specs/2026-11-02-sedia-mvp-design.md` (design) and the spec set `docs/00-README.md` … `docs/09-open-questions.md`, the mockup `docs/mockup/sedia-mockup.html`, and `docs/design-system/`. Task 1 moved them here from the former `sedia-docs/`.

## Global Constraints

- UI copy in Bahasa Indonesia, character for character as in the mockup; vocabulary §3 (left column only). No emoji, no native `alert/confirm/prompt` (§11).
- No DELETE route for any business resource; no physical delete (§7.1, §15.1).
- Every table has `id uuid`, `klinik_id`, `created_at`, `created_by`, `updated_at`, `updated_by`, `version` (§7.1). Timestamps come from the DB server clock (`now()`), never from the client.
- Money is integer rupiah (`bigint`); quantity is `numeric(12,2)` (§7.1). Format: `Rp 1.523.900` (dot thousands, no decimals). Decimal quantities use a comma (`0,6`) (§3).
- Stock = sum of `mutasi_stok.jumlah` over batches with status `SIAP_PAKAI` or `PERLU_DIPAKAI_DULU`. Never a stored counter (§7.2, §7.3).
- Dates and "days to ED" are computed in the clinic time zone `Asia/Jakarta`.
- Every state change writes one `catatan_aktivitas` row (§7.1).
- Styling: the mockup's CSS (`<style>` lines 6–389 of `docs/mockup/sedia-mockup.html`), ported as-is. Fonts: Manrope 400–800, IBM Plex Mono 400/500.
- Anything unclear: add a row Q29+ to `docs/09-open-questions.md`, use the safest assumption, mark `// [ASUMSI] Qnn` in code.

## Review Focus

1. **A medicine with no usage** (`harian = 0`): "Perkiraan habis" shows "lebih dari setahun" (mockup), never `Infinity`, `NaN`, or a crash. → Task 4 test `habisAtauLama(0, 50)`.
2. **A batch whose ED has passed**: its status is `KEDALUWARSA`, it is excluded from `stok`, and ED terdekat ignores it. → Task 5 test `stok_mengabaikan_batch_kedaluwarsa`.
3. **Search text with `%`, `_`, or `'`**: it matches literally, with no error and no wildcard expansion. → Task 9 test `cari_karakter_khusus`.
4. **"Days to ED" near midnight**: computed as a calendar-day difference in Asia/Jakarta, not UTC. 23:30 WIB on 2 Nov for a batch with ED 3 Nov is 1 day. → Task 4 test `hariKeEd_zona_jakarta`.
5. **An expired or forged session cookie**: the user is redirected to `/masuk` (pages) or gets 401 with an Indonesian message (API). It never leaks a stack trace. → Task 7 test `sesi_tidak_valid`.

---

### Task 1: Repo, docs move, Compose with Postgres

**Files:**
- Create: `.gitignore`, `README.md`, `docker-compose.yml`, `.env.example`
- Move: `sedia-docs/*` → `docs/` (merge with existing `docs/superpowers/`)
- Modify: `docs/superpowers/specs/2026-11-02-sedia-mvp-design.md` (replace `sedia-docs/` with `docs/`; in §5.2 replace the `db/` line with `web/src/db/` + `web/drizzle/`, per Task 3)

**Interfaces:**
- Produces: Postgres reachable at `postgres://sedia:sedia@localhost:55432/sedia` and `.../sedia_test`. Env var `DATABASE_URL`.

- [ ] **Step 1:** `git init -b main` in `/home/fariqsutikno/Projects/PLAYIT/code`. Move the docs. `.gitignore` covers `node_modules`, `.next`, `.env`, `*.log`, `playwright-report`, `test-results`, `__pycache__`, `.venv`.
- [ ] **Step 2:** `docker-compose.yml` with a `db` service: `postgres:16`, env `POSTGRES_USER=sedia POSTGRES_PASSWORD=sedia POSTGRES_DB=sedia`, `TZ=Asia/Jakarta`, a named volume, port `55432:5432` (host 5432 is taken by a local Postgres), and an init SQL that also creates database `sedia_test`. `.env.example` holds `DATABASE_URL` and `DATABASE_URL_TEST`.
- [ ] **Step 3:** Run `docker compose up -d db && docker compose exec db psql -U sedia -lqt | cut -d'|' -f1 | grep -w sedia_test`. Expected: prints `sedia_test`.
- [ ] **Step 4:** `README.md` holds three lines: what SEDIA is, the link to `docs/00-README.md`, and how to start (`docker compose up -d db`, `pnpm -C web dev`).
- [ ] **Step 5: Commit** `chore: init repo, move spec to docs/, add postgres compose`.

### Task 2: Next.js app with the mockup CSS and test tooling

**Files:**
- Create: `web/` (create-next-app: TypeScript, App Router, `src/` dir, ESLint, no Tailwind), `web/src/styles/sedia.css`, `web/src/app/layout.tsx`, `web/vitest.config.ts`, `web/playwright.config.ts`
- Test: `web/src/styles/sedia.test.ts`

**Interfaces:**
- Produces: `pnpm -C web test` (Vitest), `pnpm -C web e2e` (Playwright, baseURL `http://localhost:3000`), and global CSS classes identical to the mockup (`.app`, `.side`, `.nav`, `.btn`, `.tbl`, `.chip`, `.hero`, `.offline-bar`, …).

- [ ] **Step 1: Write the failing test** `sedia.test.ts`: read `src/styles/sedia.css` and assert that it contains `--accent:#0E7369`, `--radius-md:12px`, and `.app{display:grid;grid-template-columns:232px 1fr`. Then assert it is byte-identical to lines 6–389 of `../docs/mockup/sedia-mockup.html` (inner text of `<style>`, excluding the tags). This guards against "improvements".
- [ ] **Step 2:** Run `pnpm -C web test`. Expected: FAIL (file missing).
- [ ] **Step 3:** Copy the CSS verbatim. In `layout.tsx`, import `sedia.css` and load Manrope (400–800) and IBM Plex Mono (400, 500) with `next/font/google`, exposed as the `--sans`/`--mono` font families. `<html lang="id">`.
- [ ] **Step 4:** Run `pnpm -C web test && pnpm -C web build`. Expected: PASS, build succeeds.
- [ ] **Step 5: Commit** `feat(web): next app with mockup stylesheet`.

### Task 3: Core schema and migrations

**Files:**
- Create: `web/drizzle.config.ts`, `web/src/db/index.ts`, `web/src/db/kolom.ts`, `web/src/db/schema/{klinik,orang,obat,pengadaan,audit}.ts`, `web/drizzle/` (generated)
- Test: `web/src/db/schema.test.ts`, `web/test/setup-db.ts` (Vitest globalSetup: migrate `sedia_test`)

**Interfaces:**
- Produces:
  - `db` (drizzle instance from `DATABASE_URL`) and `type Tx` for transactions.
  - `kolomJejak()`: spread into every table. Returns `id uuid pk default gen_random_uuid()`, `klinikId uuid not null`, `createdAt timestamptz default now()`, `createdBy uuid null` (null = Sistem), `updatedAt`, `updatedBy`, `version integer default 1`.
  - Tables (fields per §7.2, names in snake_case in SQL, camelCase in TS):
    - `klinik`: + `profil_fasilitas` enum (`klinik_pratama`|`ukk`|`pos_perawat`) and `mode_data` enum (`contoh`|`asli`), default `contoh`
    - `paket`
    - `pengguna`: + `gagal_masuk int default 0`, `terkunci_sampai timestamptz null`, `dokter bool`, `apoteker_pj bool`
    - `sesi`
    - `kelompok_penyakit`
    - `pemasok`: + `lama_kirim_hari int` (seeded; "dihitung otomatis" from receipts arrives in Rencana 7)
    - `katalog_pemasok`
    - `obat`: + `harga_beli_acuan bigint` [ASUMSI Q29] + `pemasok_utama_id`
    - `batch`
    - `mutasi_stok`
    - `catatan_aktivitas`
    - `nomor_dokumen` (klinik_id, jenis, periode, terakhir; unique)
  - Enum `status_batch`: `SIAP_PAKAI`, `PERLU_DIPAKAI_DULU`, `KARANTINA`, `KEDALUWARSA`, `HABIS`, `DITAHAN`.
  - Enum `jenis_mutasi`: per §7.2 (`masuk`, `keluar_resep`, `keluar_ruang`, `retur_pasien`, `retur_pbf`, `karantina`, `pemusnahan`, `penyesuaian`).

- [ ] **Step 1: Write the failing test** `schema.test.ts` against `sedia_test`:
  - `semua_tabel_punya_kolom_jejak`: query `information_schema.columns`. Every table in `public` (except `__drizzle_migrations`) has the 7 trace columns.
  - `uang_bigint_jumlah_numeric`: `mutasi_stok.jumlah` is `numeric(12,2)`, `batch.harga_beli` is `bigint`.
  - `tidak_ada_kolom_dihapus`: no column named `deleted_at`/`is_deleted`.
- [ ] **Step 2:** Run `pnpm -C web test src/db`. Expected: FAIL.
- [ ] **Step 3:** Write the schema files, run `pnpm drizzle-kit generate`, and add the globalSetup that runs `migrate()` on `DATABASE_URL_TEST`.
- [ ] **Step 4:** Run `pnpm -C web test src/db`. Expected: PASS.
- [ ] **Step 5:** Add the Q29 row to `docs/09-open-questions.md`: *"Which purchase price values stock (`nilai_berisiko`, `nilai_stok`): batch.harga_beli per batch (§7.3 says per batch) — `obat.harga_beli_acuan` only as fallback when a batch has none"* | [ASUMSI] | team.
- [ ] **Step 6: Commit** `feat(db): core schema with trace columns`.

### Task 4: Stock formulas §7.3 (pure)

**Files:**
- Create: `web/src/lib/rumus/stok.ts`, `web/src/lib/format.ts`
- Test: `web/src/lib/rumus/stok.test.ts`, `web/src/lib/format.test.ts`

**Interfaces:**
- Produces (all pure, no DB):
  - `type BatchHitung = { id: string; ed: string /* YYYY-MM-DD */; jumlah: number; hargaBeli: number }`
  - `hariKeEd(ed: string, sekarang: Date): number`: calendar days in Asia/Jakarta.
  - `habisTeks(hari: number): string`: exact §7.3 copy.
  - `habisAtauLama(stok: number, harian: number): string`: `harian <= 0 || stok/harian > 365` → `"lebih dari setahun"`, else `habisTeks(stok/harian)`.
  - `pemakaianJarang(harian: number): boolean`: `harian < 1/7`.
  - `risikoEd(batches: BatchHitung[], harian: number, sekarang: Date): { nilai: number; sisa: number; perBatch: Record<string, number>; jarang: boolean }`: the FEFO loop from §7.3. When `jarang`, `nilai = 0`.
  - `statusStok(hariCukup: number, lamaKirim: number, nilaiBerisiko: number, jarang: boolean): "Hampir habis" | "Perlu dipakai dulu" | "Cukup"`: priority order as listed in §7.3.
  - `rp(n: number): string` → `"Rp 1.523.900"`. `angka(n: number): string` → `id-ID`, max 1 decimal.

- [ ] **Step 1: Write the failing tests.** Fixture values come from the mockup `OBAT` table. `sekarang = 2026-11-02T09:00+07:00`; ED = sekarang + days.
  - `habisTeks(0.36) === "habis hari ini"`, `habisTeks(1.5) === "habis besok"`, `habisTeks(9.8) === "habis dalam 9 hari"`
  - `habisAtauLama(0, 50) === "lebih dari setahun"`, `habisAtauLama(10, 28) === "habis hari ini"` (Amoksisilin)
  - `risikoEd` Asam mefenamat: batches `[25d,100,Rp300],[330d,80,Rp300]`, harian 10 → `nilai 0`
  - `risikoEd` Vitamin C: `[40d,1500,Rp100]`, harian 12 → `sisa 1020`, `nilai 102000`
  - `risikoEd` Deksametason: `[60d,1000,Rp80]`, harian 6 → `nilai 51200`
  - `risikoEd` Lansoprazol: `[50d,300,Rp1200]`, harian 1 → `nilai 300000`, `jarang false`
  - `risikoEd` Permetrin: harian 0.4 → `jarang false`. Harian 0.1 → `jarang true`, `nilai 0`
  - `statusStok(0.36, 5, 0, false) === "Hampir habis"`, `statusStok(80, 3, 102000, false) === "Perlu dipakai dulu"`, `statusStok(80, 3, 0, false) === "Cukup"`
  - `hariKeEd_zona_jakarta`: `hariKeEd("2026-11-03", new Date("2026-11-02T16:30:00Z")) === 1` (23:30 WIB)
  - `rp(1523900) === "Rp 1.523.900"`, `angka(0.6) === "0,6"`
- [ ] **Step 2:** Run `pnpm -C web test src/lib`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use `Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jakarta'})` to get the local calendar date. No date library.
- [ ] **Step 4:** Run `pnpm -C web test src/lib`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(rumus): stock, ED risk, and text formulas from §7.3`.

### Task 5: Mutation service, batch status, audit writer

**Files:**
- Create: `web/src/server/audit/catat.ts`, `web/src/server/stok/mutasi.ts`, `web/src/server/stok/baca.ts`
- Test: `web/src/server/stok/mutasi.test.ts`

**Interfaces:**
- Consumes: `db`, `Tx`, tables (Task 3); `risikoEd`, `hariKeEd` (Task 4).
- Produces:
  - `catatAktivitas(tx: Tx, a: { klinikId; penggunaId: string | null; jenis: JenisAktivitas; objekJenis: string; objekId: string; apa: string; alasan?: string; sebelum?: unknown; sesudah?: unknown }): Promise<void>`. `JenisAktivitas` is the §7.6 list as a string union.
  - `catatMutasi(tx: Tx, m: { klinikId; batchId; jenis: JenisMutasi; jumlah: number; dokumenJenis: string; dokumenId: string; olehId: string | null }): Promise<void>`. It also refuses a decrease that would make the batch negative (throws `GalatSedia("STOK_TIDAK_CUKUP")`), and sets the batch to `HABIS` at 0.
  - `perbaruiStatusBatch(tx: Tx, klinikId: string, sekarang: Date): Promise<void>`. Sets `KEDALUWARSA` when `hariKeEd < 0`. Sets `PERLU_DIPAKAI_DULU` / `SIAP_PAKAI` from `risikoEd.perBatch` (share of sisa > 0). Leaves `KARANTINA`/`DITAHAN`/`HABIS` alone.
  - `bacaStokObat(klinikId: string, sekarang: Date): Promise<StokObat[]>` with `StokObat = { obatId; nama; isi; golongan; satuan; stok: number; harian: number; hariCukup: number; edTerdekatHari: number | null; nilaiBerisiko: number; jarang: boolean; lamaKirim: number; status: string; batches: BatchHitung[] }`. `harian` = §7.3 `kebutuhan_nyata_harian` over the last 90 days. Rencana 1 uses only `keluar_resep` + `keluar_ruang`. `// [ASUMSI] tak_terlayani dan pengganti ditambahkan di Rencana 3 saat tabelnya ada`.
  - `class GalatSedia extends Error { kode: string; status: number }` in `web/src/server/galat.ts`. Its messages come from §15.6.

- [ ] **Step 1: Write the failing tests** (sedia_test, each test in a rolled-back transaction):
  - `stok_adalah_jumlah_mutasi`: batch masuk 100, keluar_resep −30 → `stok 70`
  - `stok_mengabaikan_batch_kedaluwarsa`: a batch with ED yesterday, masuk 50, after `perbaruiStatusBatch` → status `KEDALUWARSA`, `stok` excludes it, `edTerdekatHari` ignores it
  - `keluar_melebihi_stok_ditolak`: keluar −80 from 70 → throws `STOK_TIDAK_CUKUP`; no row written
  - `mutasi_menulis_catatan`: one `catatMutasi` → exactly one new `catatan_aktivitas` row
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Do the sum in SQL with `GROUP BY batch_id` and the risk computation in TS via `risikoEd`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(stok): mutation service, batch status, audit writer`.

### Task 6: Seed for Mode data contoh

**Files:**
- Create: `web/src/db/seed/data.ts` (fixtures transcribed from the mockup `PEMASOK`, `OBAT`, `GOLOBAT`, `KELOMPOK`, `USERS`), `web/src/db/seed/index.ts`, script `pnpm -C web seed`
- Test: `web/src/db/seed/seed.test.ts`

**Interfaces:**
- Consumes: `catatMutasi`, `perbaruiStatusBatch` (Task 5).
- Produces: `seed(db, sekarang: Date): Promise<{ klinikId: string }>`. It is idempotent and refuses to run when `klinik.mode_data = 'asli'`. Seed users with password `sedia123` and PIN `123456` (argon2id), recorded in `.env.example` comments, never in UI:
  - `rina` Paket Apoteker + Kasir
  - `andi` Paket Dokter (`dokter = true`)
  - `dewi` Paket Perawat + Pendaftaran
  - `sari` Paket Pemilik
  - `yoga` Paket Admin klinik
  - `laila` Paket Perawat tunggal
  - `fajar` with no package
- Paket `izin` JSON for Rencana 1 is derived from the mockup `USERS.menus` (a menu present = `kerjakan`; Pemilik on `persetujuan_pesanan` = `setujui`). `// [ASUMSI] paket bawaan lengkap §5.18 di Rencana 8`.
- Klinik: "Klinik Pratama Sehat Sentosa", `profil_fasilitas = klinik_pratama`, `mode_data = contoh`.
- Per medicine: current batches from `OBAT.b` as `[no_batch, ed_days, qty]` (ED = sekarang + ed_days), via mutasi `masuk`. A history batch `RIW-{id}` receives masuk = 90 × harian, then 90 daily `keluar_resep` mutations totalling 90 × harian with deterministic ±30% noise (seeded PRNG, seed 42), ending at 0 (`HABIS`), so `harian` ≈ the mockup value. `harga_beli` = mockup `harga`. `lama_kirim_hari` from `PEMASOK.lama`.

- [ ] **Step 1: Write the failing test** `seed.test.ts`:
  - 23 obat, 4 pemasok, 7 pengguna
  - `bacaStokObat` → Amoksisilin `stok 10`, `status "Hampir habis"`; Vitamin C `nilaiBerisiko` within 102000 ± 15% (noise; Q14)
  - running `seed` twice yields the same counts
  - `seed` on a clinic with `mode_data = 'asli'` throws
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS. Also run `pnpm -C web seed` against the dev DB.
- [ ] **Step 5: Commit** `feat(seed): mode data contoh fixtures from the mockup`.

### Task 7: Sign in, sessions, effective permissions

**Files:**
- Create: `web/src/server/auth/{sandi,sesi,izin}.ts`, `web/src/app/api/v1/auth/masuk/route.ts`, `web/src/app/api/v1/auth/keluar/route.ts`, `web/src/app/api/v1/me/route.ts`, `web/src/app/masuk/page.tsx`, `web/src/middleware.ts`
- Test: `web/src/server/auth/izin.test.ts`, `web/src/server/auth/sesi.test.ts`

**Interfaces:**
- Produces:
  - `type Level = "none" | "lihat" | "kerjakan" | "setujui"`. `type KunciIzin` = the §15.2 keys.
  - `izinEfektif(paket: Record<KunciIzin, Level>[], override: Partial<Record<KunciIzin, Level>>, profil: ProfilFasilitas): Record<KunciIzin, Level>`: union by max level across packages, then override.
  - `menuTerlihat(izin, profil): HalamanKey[]`: §6.1 groups and order. A menu needs ≥ `lihat`. Profile switches off menus per mockup `PROFIL_OFF` (`ukk: [tagihan]`, `pos_perawat: [antrean, kasir, tagihan, resep]`).
  - `masuk(username, sandi, device): Promise<{ token }>` (throws `GalatSedia`). Sessions: random 32-byte token, sha256 hash stored in `sesi`, cookie `sedia_sesi` (HttpOnly, SameSite=Lax, Secure in prod). Idle timeout 15 min (§8). One active session per account (§5.20; a new sign-in revokes older ones).
  - `ambilSesi(): Promise<SesiAktif | null>` with `SesiAktif = { penggunaId; klinikId; nama; paketNama; izin; flags: { dokter; apotekerPj; lihatRupiah }; profil; modeData }`. `wajibSesi()` throws a 401 `GalatSedia("SESI_HABIS")`.
  - CSRF: on every non-GET `/api/v1` call, the header `X-CSRF-Token` must equal the cookie `sedia_csrf` (double submit, token bound to the session, compared with `crypto.timingSafeEqual`). Requests whose `Origin` doesn't match the app's own origin are also rejected.
  - **Hardening (Fariq: "seproper mungkin, pastikan kuat"):**
    - argon2id with `memoryCost 19456 KiB, timeCost 2, parallelism 1` (OWASP minimum). Rehash on sign-in when the params change.
    - The same generic error for an unknown username and a wrong password: `MASUK_GAGAL` "Nama pengguna atau kata sandi salah." The unknown-user path still runs one argon2 verify against a dummy hash, so response time does not reveal whether the account exists.
    - Per-account lock: 5 consecutive failures → `terkunci_sampai = now() + 5 min`, `MASUK_TERKUNCI` "Terlalu banyak percobaan. Coba lagi dalam 5 menit.", plus a `notifikasi` row for the owner (§9.5). Per-IP limit: 20 failed attempts / 15 min → 429 `TERLALU_SERING` "Terlalu banyak percobaan dari perangkat ini. Coba lagi sebentar lagi." Counters live in the DB (table `percobaan_masuk`: ip, username, waktu, berhasil), not in memory, so they survive restarts and work with more than one instance.
    - Session fixation: issue a fresh token on every sign-in and revoke the older sessions of the account. The token is stored only as a sha256 hash. Cookie: `__Host-sedia_sesi` in production (`Secure; Path=/; HttpOnly; SameSite=Lax`). Absolute session lifetime 12 h on top of the 15 min idle timeout.
    - Inactive accounts (`aktif = false`) and users with no package (Fajar) cannot sign in: `MASUK_GAGAL` for inactive accounts, `BELUM_PUNYA_AKSES` "Akun Anda belum punya hak akses. Hubungi admin klinik." for users with no package.
    - Every sign-in and sign-out (success and failure) writes `catatan_aktivitas` jenis "Masuk/keluar" (§7.6), with the IP address and device but never the password.
    - Security headers in `next.config` for every response: `Content-Security-Policy` (self + Google Fonts), `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `Permissions-Policy` minimal, `Strict-Transport-Security` in production.
    - Password rule for new or changed passwords (Rencana 8 uses it): at least 10 characters and not equal to the username. `cekSandi(sandi, username): string | null` lives in `sandi.ts`.
  - Error messages: Claude writes the Indonesian text (Fariq approved). Keep them in one catalog, `web/src/server/galat.ts` (`KODE → { status, pesan }`), in plain §3 vocabulary, and use the §15.6 text when a code already exists there.
  - Sign-in page `/masuk`: the mockup has no sign-in screen. Build one card on `surface-100` using existing classes (`.card`, `.btn.primary`, inputs as in the mockup forms), with fields "Nama pengguna", "Kata sandi" and button "Masuk". Add Q31: *"Mockup has no sign-in screen; built minimal from design-system classes — designer to confirm."*
- [ ] **Step 1: Write the failing tests:**
  - `izinEfektif`: Rina (Apoteker + Kasir) has `resep: kerjakan` and `persetujuan_pesanan: none`. Two packages with `stok: lihat` and `stok: kerjakan` → `kerjakan`.
  - `menuTerlihat` Sari, `klinik_pratama` → contains `persetujuan`, `laporan`, `stok`, not `resep`. Laila, `pos_perawat` → does not contain `antrean`, `kasir`, `tagihan`, `resep`.
  - `sesi_tidak_valid`: a forged token → `ambilSesi() === null`. An idle 16-minute session → null.
  - `masuk_lima_kali_gagal`: the 6th attempt → `MASUK_TERKUNCI`, even with the correct password.
  - `pesan_sama_untuk_pengguna_tak_ada`: unknown username and wrong password return identical `{kode, pesan}` and status.
  - `token_baru_tiap_masuk`: two sign-ins → different tokens; the first token no longer resolves.
  - `csrf_wajib`: POST `/api/v1/auth/keluar` without `X-CSRF-Token` → 403.
  - `fajar_tanpa_paket`: → `BELUM_PUNYA_AKSES`.
  - `batas_ip`: 21 failures from one IP across different usernames → 429.
  - `catatan_masuk`: a successful and a failed sign-in each write one `catatan_aktivitas` row; neither contains the password.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `middleware.ts` redirects pages without the session cookie to `/masuk`. API routes return a JSON error body per §15.1.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(auth): sign in, sessions, effective permissions`.

### Task 8: App shell

**Files:**
- Create: `web/src/app/(app)/layout.tsx`, `web/src/components/shell/{Sidebar,TopBar,Hero,PitaModeData,Ikon}.tsx`, `web/src/lib/halaman.ts`
- Test: `web/e2e/shell.spec.ts`

**Interfaces:**
- Consumes: `ambilSesi`, `menuTerlihat` (Task 7).
- Produces:
  - `HALAMAN: Record<HalamanKey, { judul: string; href: string; ikon: string }>`. Titles come from the mockup `PAGES` (without the phase label and without `cara`, per §13.1). Hrefs in kebab-case Indonesian, e.g. `/stok`, `/resep-obat`, `/hari-ini`.
  - `<Hero judul kalimat aksi?>` reproducing the mockup hero markup.
  - The shell renders the mockup markup classes: brand "SEDIA" + "Klinik Pratama {nama}", groups Pelayanan / Alur obat / Pemilik in §6.1 order, active item styling, top bar (connection pill "Tersambung", date, bell, avatar + name + package). The avatar dropdown has Keluar, which posts to `/api/v1/auth/keluar`. Profil saya / Ubah PIN / Bantuan arrive in Rencana 8. No "Alat uji", no phase label (§13.1). Mode data contoh ribbon text copied from mockup `render()` without the test-only sentence (§13.1b). Drawer behavior ≤ 700 px and icon-only 701–1024 px per the mockup CSS. Pins and collapse arrive in Rencana 8.
  - Icons: the mockup's inline SVG line icons, wrapped in `<Ikon nama>` using the §9.6 slot names.
- [ ] **Step 1: Write the failing e2e** `shell.spec.ts` (runs `seed` first):
  - Rina signs in → sidebar shows group "Alur obat" with "Stok". No "Persetujuan". No text "Alat uji" or "Demo lomba" anywhere.
  - Ribbon text "Mode data contoh" is visible.
  - At 390 px width, `document.documentElement.scrollWidth <= 390`, and the menu button opens the drawer.
  - Keluar → lands on `/masuk`.
- [ ] **Step 2:** Run `pnpm -C web e2e shell`. Expected: FAIL.
- [ ] **Step 3:** Implement by porting the mockup's `renderNav`/`renderTop` markup to JSX. Keep class names exactly.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat(shell): sidebar, top bar, hero, mode data ribbon`.

### Task 9: Stok page + Kartu stok

**Files:**
- Create: `web/src/server/stok/daftar.ts`, `web/src/server/stok/kartu.ts`, `web/src/app/api/v1/stok/route.ts`, `web/src/app/api/v1/obat/[id]/kartu-stok/route.ts`, `web/src/app/(app)/stok/page.tsx`, `web/src/components/stok/{TabelStok,KartuStok,Urutkan}.tsx`
- Test: `web/src/server/stok/daftar.test.ts`, `web/src/server/stok/kartu.test.ts`, `web/e2e/stok.spec.ts`

**Interfaces:**
- Consumes: `bacaStokObat` (Task 5), `wajibSesi` (Task 7), `<Hero>` (Task 8), `rp`, `angka`, `habisAtauLama` (Task 4).
- Produces:
  - `daftarStok(klinikId, q: { tab: "semua" | "hampir_habis" | "pakai_dulu" | "ed90"; cari?: string; sort?: "obat" | "sisa" | "harian" | "habis" | "ed" | "status"; dir?: "asc" | "desc" }, sekarang): Promise<StokObat[]>`. Tabs: Hampir habis = status "Hampir habis". Pakai dulu = `nilaiBerisiko > 0`. ED ≤ 90 = `edTerdekatHari <= 90`. Search matches nama/isi case-insensitive, literally.
  - `kartuStok(klinikId, obatId, { batchId?, dari?, sampai? }): Promise<{ baris: { tanggal; keterangan; masuk; keluar; sisa; dokumen: { jenis; id } }[]; batches }>`. The running balance is computed from mutations ordered by time.
  - `GET /api/v1/stok?tab&q&sort&dir` and `GET /api/v1/obat/{id}/kartu-stok`. Permission `stok:lihat`. Errors per §15.1.
  - The page copies the mockup Stok view: hero with title, purpose line, and header action "Lapor rusak / ED". The action is disabled in Rencana 1 with tooltip text from the mockup; `// [ASUMSI] alur lapor rusak di Rencana 7`. Then tabs Semua · Hampir habis · Pakai dulu · ED ≤ 90 hari, search, and a table with columns Obat (+ isi + OOT chip with `<abbr>`) · Sisa · Pakai/hari · Perkiraan habis · ED terdekat (red when ≤ 60) · Status (+ "Rp X berisiko") · Kartu stok. Desktop: clickable headers with the hint "klik judul kolom untuk mengurutkan". Phone: the **"Urutkan"** select (same columns + direction, §13.3 #1); the hint is hidden on phones. The Kartu stok modal follows mockup `bukaKartu`, with a batch filter added (§6.2).
- [ ] **Step 1: Write the failing tests:**
  - `daftarStok` tab `ed90` returns only rows with `edTerdekatHari <= 90`. Sort `ed asc` puts Asam mefenamat (25 d) first.
  - `cari_karakter_khusus`: `cari: "%"` → 0 rows, no error. `cari: "amok"` → Amoksisilin.
  - `kartu_rekonsiliasi` (AC-ST-2): for every medicine, the last `sisa` in `kartuStok` equals `stok` from `bacaStokObat`, and every row's `sisa = prev + masuk − keluar`.
  - e2e `stok.spec.ts` (mockup task t13): Rina → Stok → tab "ED ≤ 90 hari" → click header "ED terdekat" → first row is the smallest ED → "Kartu stok" opens a modal titled "Kartu stok · {nama}". At 390 px, the "Urutkan" control is visible and the hint is hidden.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Sorting is done server-side so both the API and the page share it.
- [ ] **Step 4:** Run `pnpm -C web test && pnpm -C web e2e`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat(stok): stok page and kartu stok`.

### Task 10: Acceptance check and release v0.1.0

**Files:**
- Create: `web/test/tanpa-delete.test.ts`, `docs/superpowers/laporan/r1-acceptance.md`

- [ ] **Step 1: Write the failing test** `tanpa-delete.test.ts` (AC-CA-1): scan `web/src/app/api/**/route.ts`. No file exports `DELETE`, except a future `me/sesi/[id]`.
- [ ] **Step 2:** Run all tests: `pnpm -C web test && pnpm -C web e2e && pnpm -C web build`. Expected: PASS.
- [ ] **Step 3:** Write `r1-acceptance.md` with a line per covered criterion and its proof (test name): AC-ST-1, AC-ST-2, AC-CA-1, AC-SH-1 (Stok only at 390/820/1100/1440 px; extend `stok.spec.ts` with those four widths), plus the five Review Focus items. List what is not yet covered.
- [ ] **Step 4: Commit and tag** `git commit -m "test: r1 acceptance" && git tag v0.1.0`. Pushing to GitHub happens when Fariq gives the remote URL; ask before pushing.
