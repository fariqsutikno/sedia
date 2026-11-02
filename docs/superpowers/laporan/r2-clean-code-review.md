# Rencana 2 — pragmatic-clean-code review (read-only)

Scope: `git diff a7c0942..HEAD`, worker + web perkiraan files. Tests held to the lighter bar.

| # | Severity | File:line | Checklist item | Finding | Smallest fix |
|---|---|---|---|---|---|
| 1 | Important | worker/sedia_worker/jobs.py:49-285 (about 14 `text()` calls), cli.py:306-322 (4 more, one f-string table name) | Boundary: SQL outside one DB-owning module | Raw SQL for kelompok, kalender, kunjungan, mutasi, backtest, model_registry, perkiraan, job_run, notifikasi, klinik is scattered through the job code and the CLI. A schema rename touches jobs.py and cli.py. `Connection` and `text` leak into orchestration. Suspicion confirmed. | Move every `text()` into named functions in `db.py` (or a sibling `baca_tulis.py`) returning domain values (`kelompok_aktif(c, klinik_id)`, `catat_mulai`, `catat_selesai`, `hapus_perkiraan_usang`, `kirim_notifikasi_tidak_tersedia`, `klinik_contoh`...). jobs.py and cli.py then import no `text`. No interface, no classes. |
| 2 | Important | jobs.py (whole file, 285 lines) | Responsibility: one reason to change | jobs.py changes for four reasons: job_run bookkeeping (`jalankan`, `_catat_mulai`, `terakhir`, `jalankan_semua`), DB IO (item 1), forecasting orchestration (`job_agregasi/uji_ulang/perkiraan`), fallback and notification policy (`_turun_ke_rata_rata`), plus the HTTP call in `job_sapu_batch`. Suspicion confirmed. | Split by reason, no new layers: `jadwal_job.py` (`jalankan`, `jalankan_semua`, `malam`, `terakhir`, `_BADAN`) and keep the three forecasting jobs in `jobs.py`. Fallback and notification SQL go with item 1. Do the SQL move first; this split is then about 20 lines of movement. |
| 3 | Important | jobs.py:24,151,152,155,156,172,190; faktor.py:18-21; baca.ts:7,54; e2e/dataPerkiraan.ts:46 | Knowledge: one source per rule | The three tahap strings ("Stok minimum", "Rata-rata pemakaian", "Perkiraan SEDIA") are written as literals in faktor.py (return values), about 7 times in jobs.py (comparisons plus one constant `TAHAP_RATA_RATA`), and again in baca.ts. The worker half is the only one that can be fixed by a constant. | worker: `TAHAP_STOK_MINIMUM`, `TAHAP_RATA_RATA`, `TAHAP_PERKIRAAN` constants in faktor.py (they own `tahap()`), imported by jobs.py. web already has the `Tahap` type (that is the web source). The cross-language copy stays, flagged by a comment pointing at `faktor.tahap` and the DB column `faktor_kelompok.tahap`. |
| 4 | Important | baca.ts:54 vs faktor.py:18-21 | Knowledge: business rule duplicated | web re-derives the tahap when `faktor_kelompok` has no row (`agg.length===0 ? "Stok minimum" : hasil.length>0 ? ...`), a second, different tahap rule from `faktor.tahap(bulan)`. Also `bulanDariRentang` (baca.ts:30) uses `Math.floor` and constant `HARI_PER_BULAN=30.44` (baca.ts:23) while the worker keeps a float month (faktor.py:14,24-25). The page text "3 bulan / 12 bulan" is a third copy (page.tsx:34 area, 3 and 12 thresholds, vs `BULAN_RATA_RATA`, `BULAN_PERKIRAAN`). | Make the worker always write a `faktor_kelompok` row (it already does for every kelompok) and drop the fallback in baca.ts to `"Stok minimum"` only. Add a comment on baca.ts:23 and page.tsx:34 ("mirror of faktor.py BULAN_*"). Do not invent a shared package. |
| 5 | Important | model.py:127 `_kol` | Names: banned or vague at function scope | `_kol(kode)` is abbreviated and does not predict what it returns. | Rename to say what it returns (e.g. `_kolom_fitur_glm` or `_kolom_model`; check its body). |
| 6 | Minor | jobs.py:131,137 `_dari_registry`, `_tanpa_residu` | Names | Both return `HasilModel`; the names say where from, not that they build a `HasilModel`. Acceptable, but `r` and `m` are used as parameters/locals. | Optional: `r` -> `baris_registry`. |
| 7 | Minor | jobs.py:141 `_faktor_baris(klinik_id, kelompok_id, faktor_, alasan, tahap_)` | Names | Trailing-underscore names (`faktor_`, `tahap_`) to dodge shadowing of the module `faktor` and the local `tahap`. Misleading and a smell for a naming collision. | Rename the args `nilai_faktor`, `nama_tahap`. |
| 8 | Minor | jobs.py:35-44,78-90,145-174 short names: `c`, `t`, `ins`, `d`, `r`, `n`, `k`, `h`, `f`, `m`, `kal`, `faktor_rows` (mixed language), `tahap_k` | Names: length grows with scope | `c` for a connection is project-wide and fine (also used in web code as `conn`). Single letters `d`, `m`, `f`, `r`, `k` live across 25+ lines in `_perkiraan`/`job_uji_ulang`; `faktor_rows` mixes English and Indonesian; `tahap_k` is cryptic. | `d`->`seri_kelompok`, `f`->`faktor_baru`, `faktor_rows`->`baris_faktor`, `tahap_k`->`tahap_kelompok`. `hasil` as a local list of `HasilModel` is not a banned whole name here (it is the domain word and typed), but see item 9. |
| 9 | Minor | jobs.py:106,157,259,270 `hasil` | Names (banned `result` concept) | `hasil` is used three ways: list of backtest results (106), one `HasilModel` (157), list of run summaries (259). Vague when the scope is long. | 106 -> `uji_per_model`, 157 -> `model_terpilih`, 259 -> `ringkasan_run`. `HasilModel` as a type name is fine. |
| 10 | Minor | cli.py:318,324,325 `s`, `d`, `k` ; backtest.py:192-229 `d`, `e`, `h1`, `kena`, `n`, `p10` ; web GrafikPerkiraan.tsx:219-228 `W`,`H`,`P`,`f`,`x`,`y`,`mx` | Names | Single letters in 10-30-line scopes. For the chart, W/H/P/x/y are normal SVG vocabulary; `f` (format number) and `mx` are not. | cli: `s`->`sintetis`, `d`->`tabel`. Chart: `f`->`satuDesimal`, `mx`->`puncakY`. Leave the rest. |
| 11 | Minor | GrafikPerkiraan.tsx:219-220,257 | Unexplained literals | 480 (breakpoint), 190/200, 30/36 and 2.5/3 are inline. | Constants `LEBAR_SEMPIT = 480`, tuples for the two sizes, or leave as presentational. |
| 12 | Important | baca.ts:19,22,66; KartuAkurasi.tsx:6; backtest.py:159 (`N_ORIGIN_KARTU = 12`); ai.ts:80 | Knowledge: 12-week card constant | "12" appears as the card window in the worker (`N_ORIGIN_KARTU`), as the TS literal type `dari: 12`, hard-coded `dari: 12` in the value, in the card copy ("12 minggu terakhir"), and in the schema comment. `MINGGU_NYATA = 12` (chart weeks) is an unrelated 12 that looks the same. | One web constant `MINGGU_KARTU_AKURASI = 12` in baca.ts, `dari: MINGGU_KARTU_AKURASI`, card copy interpolates `akurasi.dari`. Keep the worker constant, with a comment pointing at the web one. |
| 13 | Minor | web/src/server/perkiraan/wire.ts:3 vs web/src/styles/sedia.css:90 | Knowledge: duplicated text | Disclaimer sentence exists in wire.ts (API) and in the `.ai::after` CSS content (UI, from Rencana 1). Two copies, same words. | Comment on both pointing at each other, or have the page render it from `AI_DISCLAIMER`. |
| 14 | Important | jobs.py:25-28,141-172 vs web | Knowledge: user-facing alasan text | The PESAN_* constants in jobs.py include numbers in prose ("kurang dari 12 bulan", "kurang dari 3 bulan") duplicating `BULAN_PERKIRAAN`/`BULAN_RATA_RATA` (faktor.py:15). | Build the sentence from the constants: `f"... kurang dari {BULAN_PERKIRAAN} bulan ..."`. |
| 15 | Minor | agregasi.py:6 `ZONA`, app.py:90 `ZONA`, jobs.py:49 SQL `'Asia/Jakarta'` | Knowledge: duplicated value | The same timezone is defined in three places. | One `ZONA` in config.py (or db.py); the SQL takes it as a parameter. |
| 16 | Minor | jobs.py:17-32 | Knowledge: constants dump | 15 unrelated constants at the top (job names, message strings, limits, timeouts, permissions). Each is named with a unit/meaning, but many belong to one function (`IZIN_LIHAT_KE_ATAS`, `JENIS_NOTIFIKASI`, `PESAN_TIDAK_TERSEDIA` belong to `_turun_ke_rata_rata`). | Move with the item-2 split; no action alone. |
| 17 | Minor | jobs.py:23,216-224 | Boundary: HTTP call and env in a job | `job_sapu_batch` calls `httpx` directly (an external dependency, the web). Config is read via `config.muat()` in one place (good), but the HTTP client is not behind a module. One caller, so a one-function seam is enough. | Put `panggil_sapu_batch(cfg)` in a `web_klien.py` (about 8 lines). Only if the web API gets a second endpoint; otherwise leave. |
| 18 | Minor | jobs.py:227 `_BADAN = {n: globals()[f"job_{n}"] ...}` | Readability / change cost | `globals()` lookup by string hides the link between `JOB` and the function names. Adding a job requires editing `JOB` and naming a function correctly. | Replace with a literal dict `{"agregasi": job_agregasi, ...}` and derive `JOB = tuple(_BADAN)`. |
| 19 | Minor | jobs.py:78-80, 88 | Over-engineering / readability | A 4-line dict comprehension builds upsert rows inline inside the orchestrator. | Extract `_baris_agregasi(klinik_id, seri)` if touched; not required. |
| 20 | Minor | jobs.py:134,138 | Unexplained literals | `HasilModel(kode, {}, 0, 0, 0, 0, 0, 0, 0, ...)` passes seven positional zeros. | Use keyword arguments or give `HasilModel` defaults for the unused fields. |
| 21 | Minor | model.py:14, backtest.py:157-168 | Constants | Named, and `[ASUMSI] Qxx` comments are present. | None. |
| 22 | Minor | baca.ts:43 | Types | `milik` helper casts `as never` twice. | Replace by two small `where` calls, or add a comment; acceptable. |

## Checked and clean, per checklist section

**Names**
- Indonesian domain names are consistent with Rencana 1 (kelompok, minggu, klinik, tahap, alasan).
- No banned whole name at module scope in worker/web. `HasilModel` is a typed domain name; `hasil` locals are listed in item 9. No `data`, `info`, `tmp`, `val`, `util`, `helper`, `manager` found.
- Comments in the new code mostly say why (spec section refs, `[ASUMSI]` markers, token-header warning in jobs.py:223).

**Change cost**
- `os.environ` is read only in `config.py` (worker) and `server/internal.ts` (web token, mirrors Rencana 1 convention).
- Engine creation is in `db.py` (`mesin`, `tabel`) and the schema is reflected, never DDL.
- `baca.ts` is the only web module that queries the perkiraan tables and returns domain types (`Perkiraan`); the route and the page both consume it.
- Time is injectable: `run_date` parameter on every job; `hari_ini(engine)` is the single clock call.

**Knowledge**
- Model codes (`snaive`, `ma`, `glm`, `gbq`) live in `model.MODEL`; the web string `"snaive"` in baca.ts:65 is a known cross-language copy, commented as the "cara lama" baseline.
- Worker constants carry units and `[ASUMSI]` tags (`HARI_PER_BULAN`, `LEBAR_KASAR`, `CAKUPAN_MIN`...).
- Config vs constant split is right: only `database_url`, `worker_token`, `web_url` are config.

**Responsibility**
- Pure modules (`agregasi`, `fitur`, `model`, `backtest`, `faktor`, `kelompok`, `simulasi`) import no SQL, framework or HTTP code.
- `app.py` is a thin FastAPI wiring layer: scheduler plus token guard.
- web `server/perkiraan/wire.ts` only maps shapes; the route handler contains no query.

**Over-engineering**
- No repository interfaces, factories or generic wrappers; seams are plain functions.
- Tests are straightforward and repeat themselves for clarity; allowed by the lighter bar.

## Counts
Important: 7 (items 1, 2, 3, 4, 5, 12, 14). Minor: 15.

## Perbaikan

Rulings: SQL in one module (`worker/sedia_worker/simpan.py`, plain functions, domain values), job_run bookkeeping in `jadwal_job.py`, job bodies in `jobs.py`. Lint enforced (ruff in worker, `id-denylist` + `no-magic-numbers` in web).

| # | Status | Catatan |
|---|---|---|
| 1 | Fixed | Every `text()`/table access now in `simpan.py` (no f-string table names; `ada_riwayat`/`tambah_riwayat` use reflected tables). jobs.py and cli.py import no `text`. Timezone passed as a parameter. |
| 2 | Fixed | `jadwal_job.py` (`jalankan`, `jalankan_semua`, `JOB`, `JOB_BADAN`) split from `jobs.py`; unused `malam` removed, `terakhir` forwarder replaced by `simpan.job_terakhir_per_klinik`. Callers and tests updated. |
| 3 | Fixed | DB enum `tahap_perkiraan` (migration 0007, USING cast); TS `Tahap` derived from it; worker `TAHAP_*` constants in faktor.py used everywhere. |
| 4 | Fixed | baca.ts fallback is now `"Stok minimum"` when no faktor row. `HARI_PER_BULAN` and the 3/12 month copy in page.tsx carry "mirrors worker" comments. `Math.floor` vs float month left (display rounding only). |
| 5 | Fixed | `_kol` -> `_kolom_fitur_kejadian`. |
| 6, 7, 8, 9 | Fixed | Renamed: `baris_registry`/`registry`, `nilai_faktor`/`nama_tahap` (`_baris_faktor`), `seri`, `baris_faktor`, `tahap_kelompok`, `uji_per_model`, `model_terpilih`, `ringkasan_run`. |
| 10 | Fixed | cli `sintetis`/`salinan`; chart `f` -> `satuDesimal`, `mx` -> `puncakY`. backtest.py `d,e,h1,...` left (short, numeric-formula scope). |
| 11 | Fixed | `LEBAR_SEMPIT`, `UKURAN_SEMPIT/LEBAR`. Remaining SVG pixel offsets stay, file listed as magic-number debt in eslint config. |
| 12 | Fixed | web `MINGGU_KARTU_AKURASI` in baca.ts; card copy uses `akurasi.dari`; worker `N_ORIGIN_KARTU` comment points at it. |
| 13 | Accepted | Disclaimer in sedia.css is the frozen mockup CSS; `wire.ts` copy is needed by the API. |
| 14 | Fixed | PESAN_DATA_BARU / PESAN_STOK_MINIMUM built from `BULAN_PERKIRAAN` / `BULAN_RATA_RATA`. |
| 15 | Fixed | One `ZONA_JAKARTA` in config.py used by agregasi, app scheduler, and the SQL (`hari_ini` parameter). |
| 16 | Fixed | Notification constants moved to simpan.py; job constants split with the files. |
| 17 | Accepted | One caller, one endpoint: `job_sapu_batch` stays in jobs.py. |
| 18 | Fixed | `globals()` lookup replaced by a literal `JOB_BADAN` dict; `JOB = tuple(JOB_BADAN)`. |
| 19 | Fixed | `_baris_agregasi`, `_baris_backtest` extracted. |
| 20 | Fixed | `HasilModel` unused fields default to 0; keyword args. |
| 21 | n/a | None needed. |
| 22 | Accepted | `milik` casts left; R2 file, working, commented types. |

Lint debt (web eslint.config.mjs): R1 files exempt from `no-magic-numbers` (auth route, MenuAkun, TabelStok, seed, rumus/stok, auth/sesi, http.ts, server/stok) and from `id-denylist` (stok route, Sidebar, http.ts, redaksi.ts); GrafikPerkiraan.tsx exempt for SVG pixel geometry. Worker ruff: B905 ignored (zip strict noise), N803/N806 ignored in simulasi.py (spec symbols D, A), line length 160.
