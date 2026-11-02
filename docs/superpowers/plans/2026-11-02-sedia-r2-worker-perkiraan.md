# SEDIA Rencana 2 — Worker AI + Perkiraan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Python worker that aggregates clinic history (AI-1), forecasts weekly visits per disease group with a real backtest and model selection (AI-2), writes `docs/backtest/backtest-report.md` (Q10), owns the nightly schedule (including the batch status sweep), and a Perkiraan kebutuhan page that shows its output exactly like the mockup.

**Architecture:** `worker/` is a uv-managed Python 3.12 package `sedia_worker`. The forecasting core (`agregasi`, `fitur`, `model`, `backtest`, `faktor`, `simulasi`) is pure pandas-in / pandas-out with no DB, so the backtest report and AC-AI-2/3/4 run on synthetic data alone. A thin `db.py` (SQLAlchemy Core, tables reflected from the DB, never declared) loads and stores; `jobs.py` wires core to DB and records `job_run`; `app.py` is FastAPI + APScheduler. Drizzle in `web/` remains the only schema owner. The web app reads results from tables only.

**Tech Stack:** Python 3.12, uv, FastAPI, uvicorn, APScheduler 3.x, SQLAlchemy 2 Core + psycopg 3, pandas, numpy, statsmodels, lightgbm, httpx, pytest. Web side as Rencana 1 (Next.js 16, Drizzle, Vitest, Playwright).

**Spec:** `docs/superpowers/specs/2026-11-02-sedia-mvp-design.md` (design), `docs/06-ai-spec.md` §14.0–14.6, §14.9–14.10, §14.12; `docs/04-data-rules.md` §7.2–7.3; `docs/03-ui-pages.md` (Perkiraan kebutuhan); `docs/07-api-spec.md` (`GET /perkiraan`); `docs/05-tech.md` (AI disclaimer); mockup `docs/mockup/sedia-mockup.html` lines 1104–1128 (`VIEWS.perkiraan`) and 421–426 (`KELOMPOK`). Rulings so far: `docs/superpowers/laporan/r1-keputusan.md`.

## Global Constraints

- Everything in Rencana 1's Global Constraints still holds (copy, §11, trace columns, `now()` timestamps, Asia/Jakarta, `[ASUMSI] Qnn` markers).
- **Drizzle owns the schema.** Every new table is a Drizzle table + generated migration in `web/`. The worker reflects tables (`Table(name, md, autoload_with=engine)`); it never runs DDL.
- New tables use `kolomJejak()`. Derived/AI tables are rewritten by upsert on their natural unique key, never by DELETE of business data.
- Weeks are ISO weeks starting Monday, Asia/Jakarta (`minggu` = the Monday's date).
- Model codes exactly `snaive`, `ma`, `glm`, `gbq`; simplicity order `snaive < ma < glm < gbq` (§14.5 rule 5).
- Every number on the Perkiraan page comes from worker tables; no literal from the mockup (`±11%`, `14 bulan`, `10 dari 12`) survives in code. The mockup's "Angka contoh. Akan diganti hasil uji ulang data nyata." line is removed.
- The page never shows a model name (§14.10). Group demand is shown only as a reason, never as an order quantity.
- Every AI block uses the mockup class `.ai`, whose `::after` carries the disclaimer "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan." (AC-AI-1).
- Determinism: every random draw takes an explicit `numpy.random.Generator` from `--seed`; LightGBM gets `seed`, `deterministic=True`, `num_threads=1`.
- Worker env (read only in `sedia_worker/config.py`): `DATABASE_URL`, `SEDIA_WORKER_TOKEN`, `SEDIA_WEB_URL` (default `http://localhost:3000`), `TZ=Asia/Jakarta`.
- Implementers working in `web/` read `web/AGENTS.md` first (Next 16 differs from training data).
- New open questions: rows **Q41+** in `docs/09-open-questions.md`. Pre-assigned: Q41–Q48 below.

## Review Focus

1. **A group whose weeks are all closed or empty** (`hari_buka = 0` → `jumlah NULL`, or a group with mean < 2/week): no crash, no NaN on screen; factor 1 with "Kasus {kelompok} terlalu sedikit untuk diperkirakan". → Task 7 `test_kelompok_sedikit`, Task 4 `test_minggu_tutup_null`.
2. **A clinic with < 3 months of data** (new clinic or fresh `asli` mode): Perkiraan shows the empty state with the real month count, not a chart of nothing. → Task 11 `perkiraan_klinik_baru`.
3. **The nightly forecast fails** (bad data, model exception): the last good `perkiraan` rows stay, `job_run` records `gagal` with the message, the next job still runs; older than 7 days → stage "Rata-rata pemakaian". → Task 8 `test_gagal_menyimpan_perkiraan_lama`.
4. **The worker runs twice for the same day** (restart, manual "jalankan"): same rows, no duplicates (idempotent per `(klinik_id, run_date)`). → Task 8 `test_idempoten`.
5. **The web app is down when the sweep fires**: the sweep job records `gagal` and retries at the next tick; the web token is never logged. → Task 9 `test_sapu_web_mati`.

---

### Task 1: Schema for AI tables

**Files:**
- Create: `web/src/db/schema/ai.ts`
- Modify: `web/src/db/schema/index.ts` (export), `docs/09-open-questions.md` (Q41, Q42)
- Generate: `web/drizzle/0005_*.sql`
- Test: `web/src/db/schema.test.ts` (existing trace-column test covers new tables), new `web/src/db/ai.test.ts`

**Interfaces:**
- Produces (SQL names; TS camelCase):
  - enum `kode_kejadian`: `musim_hujan`, `ujian`, `libur_akademik`, `orientasi`, `ramadan`, `libur_nasional`, `vaksinasi`, `lokal`
  - enum `sumber_riwayat`: `impor`, `contoh`
  - `riwayat_kunjungan` (tanggal date, kode_icd10 text, penjamin text null, sumber) — `[ASUMSI] Q41`
  - `kalender_kejadian` (nama, kode_jenis kode_kejadian, mulai date, selesai date, berulang bool, tutup bool default false, pengaruh jsonb null)
  - `agg_kunjungan_mingguan` (kelompok_id → kelompok_penyakit, minggu date, jumlah int **null**, hari_buka int, outlier bool); unique (klinik_id, kelompok_id, minggu)
  - `agg_pemakaian_harian` (obat_id, tanggal, keluar_pelayanan, tak_terlayani, keluar_sebagai_pengganti, pengganti_untuk_ini, kebutuhan_nyata — all numeric(12,2)); unique (klinik_id, obat_id, tanggal) — `[ASUMSI] Q42`
  - `perkiraan` (kelompok_id, minggu, h int 1–4, angka numeric(12,2), batas_bawah, batas_atas, model text, model_versi int, kasar bool); unique (klinik_id, kelompok_id, minggu)
  - `backtest` (kelompok_id, model, wape, cakupan_rentang, pinball_10, pinball_90, wape_h1_12, cakupan_h1_12 int /* weeks of 12 */, n_origin int, periode text, dipilih bool, run_date date); unique (klinik_id, kelompok_id, model, run_date)
  - `model_registry` per §14.10 (kelompok_id, model_kode, params jsonb, trained_at, data_from, data_to, data_hash, metrics jsonb, artifact_uri null, dipilih, versi int)
  - `faktor_kelompok` (kelompok_id, faktor numeric(6,3), alasan text, tahap text, dihitung_pada timestamptz); unique (klinik_id, kelompok_id)
  - `job_run` (job text, run_date date, status `berjalan`|`berhasil`|`gagal`, mulai, selesai, baris int, galat text null); unique (klinik_id, job, run_date)

- [ ] **Step 1: Write the failing test** `ai.test.ts`: the nine tables exist; `agg_kunjungan_mingguan.jumlah` is nullable; inserting two `perkiraan` rows with the same (klinik, kelompok, minggu) violates a unique constraint; `job_run` has unique (klinik_id, job, run_date).
- [ ] **Step 2:** Run `pnpm -C web test src/db`. Expected: FAIL.
- [ ] **Step 3:** Write `ai.ts`, run `pnpm -C web exec drizzle-kit generate`. These tables are derived; do **not** add them to the append-only trigger from `0004`.
- [ ] **Step 4:** Run `pnpm -C web test src/db`. Expected: PASS (including the existing trace-column test).
- [ ] **Step 5:** Add Q41 (*history visits come from `riwayat_kunjungan` (import format §14.2) until `kunjungan` exists in Rencana 3; AI-1 will then union both*) and Q42 (*`agg_pemakaian_harian` fills `keluar_pelayanan` from `mutasi_stok` `keluar_resep`+`keluar_ruang`; the substitution / unmet columns stay 0 until Rencana 3*).
- [ ] **Step 6: Commit** `feat(db): AI tables for worker (agg, perkiraan, backtest, registry, job_run)`.

### Task 2: Worker scaffold, DB access, Compose service

**Files:**
- Create: `worker/pyproject.toml`, `worker/uv.lock`, `worker/sedia_worker/{__init__,config,db,app}.py`, `worker/tests/conftest.py`, `worker/tests/test_db.py`, `worker/Dockerfile`, `worker/.python-version` (`3.12`)
- Modify: `docker-compose.yml`, `.env.example`, `README.md`

**Interfaces:**
- Produces:
  - `config.muat() -> Config` (frozen dataclass: `database_url`, `worker_token`, `web_url`).
  - `db.mesin(url: str) -> Engine`; `db.tabel(engine, nama: str) -> Table` (cached reflection).
  - `app.app` (FastAPI): `GET /sehat` → `{"status":"ok"}`. Token check helper `wajib_token(request)` → 401 `{"kode":"TIDAK_BERWENANG"}` when header `X-Sedia-Token` ≠ config (constant-time compare).
  - pytest fixture `engine` on `DATABASE_URL_TEST`; the conftest runs `pnpm -C ../web exec drizzle-kit migrate` with `DATABASE_URL=$DATABASE_URL_TEST` once per session, then yields. Fixture `klinik_id` inserts a klinik + the seven `kelompok_penyakit` rows from `web/src/db/seed/data.ts` names/prefixes and returns the id.
  - Console script `sedia-worker` = `sedia_worker.cli:main` (subcommands added by later tasks).

- [ ] **Step 1: Write the failing test** `test_db.py`: `test_refleksi_tabel` (`tabel(engine,"perkiraan").c` contains `angka`, `batas_bawah`); `test_sehat` (TestClient `GET /sehat` 200); `test_token_salah_401`.
- [ ] **Step 2:** `uv init --package` style project; deps: fastapi, uvicorn, apscheduler<4, sqlalchemy>=2, psycopg[binary], pandas, numpy, statsmodels, lightgbm, httpx; dev: pytest. Run `uv run -C worker pytest` → FAIL.
- [ ] **Step 3:** Implement. Dockerfile: `python:3.12-slim`, `libgomp1` (LightGBM), copy uv from `ghcr.io/astral-sh/uv`, `uv sync --frozen --no-dev`, `CMD ["uv","run","uvicorn","sedia_worker.app:app","--host","0.0.0.0","--port","8000"]`. Compose service `worker`: build `./worker`, env `DATABASE_URL=postgres://sedia:sedia@db:5432/sedia`, `SEDIA_WORKER_TOKEN`, `SEDIA_WEB_URL=http://host.docker.internal:3000`, `TZ=Asia/Jakarta`, `extra_hosts: ["host.docker.internal:host-gateway"]`, `depends_on: db`, port `8001:8000`. SQLAlchemy URL: rewrite `postgres://` → `postgresql+psycopg://` inside `db.mesin`.
- [ ] **Step 4:** Run `cd worker && uv run pytest` → PASS; `docker compose build worker` succeeds.
- [ ] **Step 5: Commit** `feat(worker): uv project, reflected DB access, FastAPI health, compose service`.

### Task 3: Synthetic data generator §14.9

**Files:**
- Create: `worker/tools/__init__.py`, `worker/tools/synth/__init__.py`, `worker/tools/synth/generate.py`, `worker/tools/synth/resep.py` (per-diagnosis templates + medicine list)
- Test: `worker/tests/test_synth.py`

**Interfaces:**
- Produces:
  - `generate(seed: int, weeks: int, mulai: date | None = None, profil: Literal["kampus","umum"] = "kampus", tanpa_kejadian: bool = False) -> Synth` where `Synth` is a dataclass of DataFrames: `kunjungan` (tanggal, kode_icd10, kelompok, penjamin), `pemakaian` (tanggal, obat, jumlah, tak_terlayani), `kalender` (nama, kode_jenis, mulai, selesai, berulang, tutup), `batch_awal` (obat, no_batch, ed, jumlah, harga_beli), `pesanan` (tanggal, obat, jumlah, pemasok, datang).
  - Default `mulai` = the Monday `weeks` weeks before the Monday of 2026-11-02, so the data ends the Sunday before 2026-11-02.
  - CLI: `python -m tools.synth.generate --seed 42 --weeks 156 --out data/synth/ [--profil umum] [--tanpa-kejadian]` writes the five CSVs (spec filenames).
  - Group keys (used everywhere in the worker): `ispa`, `lambung`, `diare`, `kulit`, `nyeri`, `kronis` with the parameter table of §14.9 copied verbatim into a `GRUP` dict (base, season Nov–Mar multiplier, events, k). Map key → `kelompok_penyakit.nama` via the mockup names (`Batuk pilek (ISPA)`, `Lambung`, `Diare`, `Kulit`, `Nyeri & demam`, `Penyakit kronis`).

- [ ] **Step 1: Write the failing tests:**
  - `test_deterministik`: `generate(42,156)` twice → identical `kunjungan` frames.
  - `test_enam_kelompok_dan_rentang`: 6 groups present; min date = `mulai`; max date < 2026-11-02.
  - `test_musim_hujan_ispa`: over `generate(42, 156, profil="umum")`, mean weekly ISPA visits Nov–Mar ÷ Apr–Oct (excluding libur and outbreak weeks) in [1.15, 1.35].
  - `test_tanpa_kejadian`: with `tanpa_kejadian=True`, `kalender` is empty and the same ratio is in [0.9, 1.1].
  - `test_icd_sesuai_kelompok`: every `kode_icd10` maps (by §14.2 prefix order) to its `kelompok` row.
  - `test_csv_cli` (tmp_path): CLI writes exactly the five files with the headers above.
- [ ] **Step 2:** Run `uv run pytest tests/test_synth.py` → FAIL.
- [ ] **Step 3:** Implement. Weekly `y ~ NegBin(mean=μ, k)` via `rng.negative_binomial(k, k/(k+μ))`. μ = base × season × Π events (event multiplier weighted by fraction of the week's days inside the event) × libur (×0.4 kampus / ×0.9 umum) × (1.03)^(t/52) × outbreak. `tanpa_kejadian=True` sets season = 1, no events, no libur, no outbreaks, empty calendar. Calendar per year: musim hujan 1 Nov–31 Mar; libur akademik 15 Dec–10 Jan and 15 Jun–31 Jul; orientasi first 2 weeks of Aug; UTS week 9–10 and UAS week 17–18 of each semester (semesters start 1 Feb and 1 Aug); Ramadan dates `{2023:(03-23,04-21),2024:(03-11,04-09),2025:(03-01,03-30),2026:(02-18,03-19)}`; libur_nasional 17 Aug (tutup). Open days Mon–Sat minus `tutup`. Daily visits: multinomial split of the week over open days; diagnosis from a per-group ICD list; medicines from templates (mockup favorites: K30 → Antasida 10 + Omeprazol 7; J06.9 → Parasetamol 10 + Ambroksol 10 + Setirizin 5; add one template per other group) × uniform(0.7,1.3), rounded. Stock: simulate per medicine day by day with old-method monthly orders, lead time per supplier {3,5,7}, fill uniform(0.88,0.96), ED uniform(9,24) months; unmet → `tak_terlayani`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(worker): synthetic clinic generator §14.9`.

### Task 4: AI-1 aggregation

**Files:**
- Create: `worker/sedia_worker/agregasi.py`, `worker/sedia_worker/kelompok.py`
- Test: `worker/tests/test_agregasi.py`

**Interfaces:**
- Consumes: `Synth` frames (Task 3) or the same columns loaded from `riwayat_kunjungan` / `kalender_kejadian`.
- Produces:
  - `kelompok.cocokkan(kode_icd10: str, aturan: list[tuple[str, list[str]]]) -> str | None` — first group (table order) whose prefix list matches; prefixes may be ranges `"J00-J06"` or exact `"R10.1"`; `None` = Lainnya.
  - `agregasi.minggu_iso(tanggal: pd.Series) -> pd.Series` (Monday date).
  - `agregasi.hari_buka(kalender: pd.DataFrame, minggu: pd.Series) -> pd.Series` — Mon–Sat minus `tutup` days `[ASUMSI] Q44`.
  - `agregasi.mingguan(kunjungan: pd.DataFrame, kalender: pd.DataFrame) -> pd.DataFrame` columns `kelompok, minggu, jumlah (Int64, NA when hari_buka=0), hari_buka, outlier`. Drops partial edge weeks (first/last week not fully covered by the data range). Outlier = `jumlah > median + 5·MAD` of the trailing 26 weeks (needs ≥ 8 trailing values).
  - `agregasi.pemakaian_harian(mutasi: pd.DataFrame) -> pd.DataFrame` (obat_id, tanggal, keluar_pelayanan, …, kebutuhan_nyata) per Q42.

- [ ] **Step 1: Write the failing tests:** `test_prefiks_rentang_dan_urutan` (`J06.9`→ispa, `R10.1`→lambung, `R51`→nyeri, `Z00`→None, `K52.9`→diare); `test_minggu_senin_jakarta`; `test_minggu_tutup_null` (a week fully `tutup` → `jumlah` NA, kept as a row); `test_minggu_tepi_dibuang`; `test_outlier_ditandai` (a ×3 spike in a flat series is flagged, kept); `test_jumlah_sama_dengan_synth` (sum over `mingguan(generate(42,60))` equals the synth visit count minus edge weeks).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(worker): AI-1 weekly and daily aggregation`.

### Task 5: Features and the four candidate models

**Files:**
- Create: `worker/sedia_worker/fitur.py`, `worker/sedia_worker/model.py`
- Test: `worker/tests/test_fitur.py`, `worker/tests/test_model.py`

**Interfaces:**
- Consumes: `mingguan()` frame for one group (sorted by `minggu`), calendar frame.
- Produces:
  - `fitur.bangun(seri: pd.DataFrame, kalender: pd.DataFrame, minggu_depan: int = 0) -> pd.DataFrame` — §14.3 features for every row of `seri` plus `minggu_depan` future weeks (future `jumlah` NA, future lags only from known weeks; recurring events projected forward by month-day). Columns exactly: `lag_1 lag_2 lag_4 lag_52 ma_4 ma_8 fourier_s1 fourier_c1 fourier_s2 fourier_c2 musim_hujan ev_ujian ev_libur_akademik ev_orientasi ev_ramadan ev_libur_nasional ev_vaksinasi ev_lokal hari_buka tren`.
  - `model.MODEL = ("snaive","ma","glm","gbq")`.
  - `model.layak(kode: str, seri: pd.DataFrame) -> bool` — §14.4 eligibility (non-NA weeks: snaive ≥ 56, ma ≥ 8, glm ≥ 52, gbq ≥ 104 and mean ≥ 10).
  - `model.ramal(kode: str, latih: pd.DataFrame, kalender: pd.DataFrame, h: int = 4, params: dict | None = None, rng_seed: int = 42) -> np.ndarray` — point forecasts for the `h` weeks after `latih`'s last week, clipped ≥ 0. `ma` takes `params={"jendela": 4|6|8}`. `glm`: statsmodels `NegativeBinomial` (discrete, log link) with `offset=log(hari_buka)` and features Fourier, `musim_hujan`, `ev_*`, `lag_1`, `ma_4`, `tren`; fall back to `GLM(Poisson)` if fitting raises or the dispersion α is non-finite; recursive multi-step (feed each forecast back as `lag_1`/`ma_4`). `gbq`: LightGBM `objective="quantile", alpha=0.5`, `num_leaves=15, min_data_in_leaf=10, n_estimators=300`, early stopping on the last 12 training weeks, all features, recursive multi-step.
  - `model.kontribusi_kejadian(kode, latih, kalender, h=4) -> dict[str, float]` — per event code, signed contribution to the next-4-week forecast: glm = Σ coef × feature over the horizon; others = mean(jumlah in weeks overlapping the event) / mean(other weeks) − 1, weighted by overlap with the horizon.

- [ ] **Step 1: Write the failing tests:** `test_tanpa_kebocoran` (changing `jumlah` of week t leaves every feature of week t and earlier unchanged); `test_fourier_dan_kejadian` (a week fully inside musim hujan has `musim_hujan == 1.0`); `test_kelayakan` (55 weeks → snaive not eligible; 104 weeks mean 9 → gbq not eligible); `test_snaive_skala_hari_buka` (value 52 weeks earlier × hari_buka ratio); `test_ma_jendela`; `test_glm_menangkap_musim` (on `generate(42,156,profil="umum")` ISPA, the glm forecast from an origin of 2026-10-26 averaged over h=1..4 ÷ mean of Aug–Oct 2026 ≥ 1.1); `test_gbq_deterministik` (two runs equal); `test_tidak_negatif`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(worker): AI-2 features and candidate models`.

### Task 6: Rolling-origin backtest, conformal intervals, selection rule

**Files:**
- Create: `worker/sedia_worker/backtest.py`
- Test: `worker/tests/test_backtest.py`

**Interfaces:**
- Consumes: `model.layak`, `model.ramal`.
- Produces:
  - `@dataclass HasilModel: model: str; params: dict; wape: float; cakupan: float; pinball_10: float; pinball_90: float; wape_h1_12: float; cakupan_h1_12: int; n_origin: int; residu: dict[int, list[float]]` (residuals per h).
  - `uji_ulang(seri, kalender, kode: str) -> HasilModel | None` — origins = each of the last 26 non-NA weeks (minimum 12; `None` if fewer, or model ineligible at the earliest origin). At each origin train on all earlier weeks (minimum window 52; `ma` 8) and forecast h=1..4. For `ma`, run jendela 4/6/8 and keep the lowest WAPE. Interval at origin t, horizon h = ŷ + q₀.₁/q₀.₉ of residuals **from origins before t** at that h; with < 12 such residuals use ŷ ± 15% `[ASUMSI] Q43`. Weeks with NA actual are skipped in every metric. `wape_h1_12` / `cakupan_h1_12` use only the last 12 origins at h=1 (accuracy card, §14.5).
  - `pilih(hasil: list[HasilModel]) -> str` — §14.5 rules 1–5 verbatim. If no model has `cakupan` in [0.70, 0.90], rule 1 is skipped (all eligible stay) `[ASUMSI] Q45`.
  - `interval(hasil: HasilModel, yhat: np.ndarray) -> tuple[np.ndarray, np.ndarray, bool]` — final conformal band from all residuals; bool = `kasar` (< 12 residuals).

- [ ] **Step 1: Write the failing tests:**
  - `test_wape_manual`: a tiny hand series with a stub model → WAPE equals the hand sum.
  - `test_pilih_aturan` (pure, synthetic `HasilModel`s): coverage filter; winner not ≥10% better than snaive → `ma`; snaive missing → compare vs ma; tie within 2% → simpler.
  - `test_residu_tanpa_masa_depan`: the interval at origin k uses exactly the residuals of origins < k.
  - **AC-AI-4** `test_tanpa_kejadian_menang_sederhana`: on `generate(42,156,tanpa_kejadian=True)`, for each of the six groups, `pilih(...)` ∈ {`snaive`, `ma`}.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS (mark the AC test `@pytest.mark.lambat`; it still runs by default).
- [ ] **Step 5: Commit** `feat(worker): rolling-origin backtest, conformal band, selection rule`.

### Task 7: Group factor, reason sentence, data stage

**Files:**
- Create: `worker/sedia_worker/faktor.py`
- Test: `worker/tests/test_faktor.py`

**Interfaces:**
- Produces:
  - `LABEL_KEJADIAN = {"musim_hujan":"musim hujan","ujian":"ujian","libur_akademik":"libur akademik","orientasi":"orientasi","ramadan":"Ramadan","libur_nasional":"libur nasional","vaksinasi":"vaksinasi","lokal":"kejadian lokal"}`.
  - `tahap(bulan_data: float) -> Literal["Stok minimum","Rata-rata pemakaian","Perkiraan SEDIA"]` (< 3, 3–12, ≥ 12).
  - `bulan_data(seri_semua: pd.DataFrame) -> float` = (last week − first week + 7 days) / 30.44 across all groups.
  - `hitung_faktor(nama_kelompok: str, seri: pd.DataFrame, ramalan4: np.ndarray, kontribusi: dict[str, float]) -> tuple[float, str]` — §14.6.2 exactly: `base_12` = mean of last 12 non-NA weeks × 4; `faktor = clamp(Σramalan4 / base_12, 0.5, 1.5)`; 1.0 when base_12 = 0. Mean < 2/week over the last 12 non-NA weeks → `(1.0, "Kasus {kelompok} terlalu sedikit untuk diperkirakan")`. Sentence templates verbatim from §14.6.2; `{kelompok}` = group name in lower case without the parenthetical (`Batuk pilek (ISPA)` → `batuk pilek`); `penyebab` = `LABEL_KEJADIAN` of the largest positive contribution when naik, largest negative when turun; omitted when none.

- [ ] **Step 1: Write the failing tests:**
  - `test_templat`: (1.25, kontribusi {musim_hujan: .2}) → `"Kasus batuk pilek diperkirakan naik 25% (musim hujan)"`; 0.8 → `"… turun 20% …"`; 1.03 → `"Kasus batuk pilek stabil"`; clamp 2.0 → 1.5.
  - `test_kelompok_sedikit`.
  - `test_tahap_batas` (2.9→Stok minimum, 3→Rata-rata pemakaian, 12→Perkiraan SEDIA).
  - **AC-AI-3** `test_ispa_november`: pipeline on `generate(42,156)` (default kampus profile), origin = the last week before 2026-11-02, chosen model via Task 6, forecast 4 weeks, `hitung_faktor` → ISPA faktor in [1.15, 1.35] and the sentence contains `"naik"` and `"musim hujan"`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(worker): group factor, reason sentence, data stage (AC-AI-3)`.

### Task 8: Jobs, registry, scheduler, run-now, demo data loader

**Files:**
- Create: `worker/sedia_worker/jobs.py`, `worker/sedia_worker/cli.py`
- Modify: `worker/sedia_worker/app.py`, `README.md`
- Test: `worker/tests/test_jobs.py`

**Interfaces:**
- Consumes: Tasks 4–7, `db.tabel`.
- Produces:
  - `JOB = ("agregasi","perkiraan","uji_ulang","sapu_batch")` (sapu_batch body in Task 9).
  - `jalankan(engine, job: str, klinik_id: UUID, run_date: date) -> int` — wraps the job: upsert `job_run` `berjalan` → `berhasil` (with row count) or `gagal` (exception message, truncated to 500 chars), never re-raises. Idempotent: outputs are upserts on the Task 1 unique keys.
  - `agregasi` → `agg_kunjungan_mingguan`, `agg_pemakaian_harian` from `riwayat_kunjungan`, `kalender_kejadian`, `mutasi_stok`.
  - `uji_ulang` (weekly) → for each group except Lainnya: `uji_ulang` per eligible model, `backtest` rows (run_date), `pilih`, new `model_registry` row (`versi` = previous + 1, `dipilih` true; previous rows of that group `dipilih` false; `metrics` holds `residu` per h, wape, cakupan; `data_hash` = sha256 of the series).
  - `perkiraan` (nightly) → for each group: chosen model from `model_registry` (if none yet, run `uji_ulang` first), fit on all weeks, `ramal` h=1..4, `interval`, upsert `perkiraan` (minggu = following Mondays, `model_versi`); then `faktor_kelompok` with `hitung_faktor` and `tahap`. Stage < 3 months → no `perkiraan` rows, faktor 1, tahap "Stok minimum". 3–12 months → model `ma` only, `kasar` true, faktor 1.
  - Failure of `perkiraan` leaves earlier `perkiraan` rows untouched; if the newest successful `perkiraan` run is older than 7 days, `faktor_kelompok.tahap` = "Rata-rata pemakaian", faktor 1, and one `notifikasi` row for each user whose paket has `pengaturan` ≥ lihat: judul "Perkiraan SEDIA sedang tidak tersedia; usulan memakai rata-rata pemakaian." (§14.10).
  - `malam(engine, run_date)` runs `agregasi → perkiraan` for every klinik with `mode_data` rows (all klinik). Each job of each klinik is isolated: one failure does not stop the rest.
  - Scheduler in `app.py` lifespan (APScheduler `BackgroundScheduler(timezone="Asia/Jakarta")`): `agregasi` 01:00, `perkiraan` 01:30 daily; `uji_ulang` Sunday 02:00; `sapu_batch` 03:10 daily and once at start-up. `coalesce=True, max_instances=1`.
  - `POST /jobs/{job}/jalankan` (token) → runs for all klinik now, returns `{"job", "hasil": [{klinik_id, status, baris}]}`; unknown job → 404 `{"kode":"TIDAK_DITEMUKAN"}`. `GET /jobs` (token) → last `job_run` per (klinik, job).
  - CLI `sedia-worker isi-contoh --klinik <uuid|auto>`: refuses unless `klinik.mode_data = 'contoh'`; generates `generate(42, 61)` (≈ 14 months, mockup); inserts `riwayat_kunjungan` (`sumber='contoh'`) and `kalender_kejadian` only if the klinik has none; then runs `agregasi`, `uji_ulang`, `perkiraan`. `--klinik auto` = the only klinik. `sedia-worker jalankan <job>` runs one job for all klinik.

- [ ] **Step 1: Write the failing tests** (real `sedia_test` DB via fixtures):
  - `test_idempoten`: `isi-contoh` path then `jalankan(perkiraan)` twice on the same date → same `perkiraan` row count, one `job_run` row per job.
  - `test_isi_contoh_hanya_mode_contoh`: klinik with `mode_data='asli'` → exits non-zero, no rows.
  - `test_perkiraan_empat_minggu_per_kelompok`: 6 groups × 4 rows, `batas_bawah ≤ angka ≤ batas_atas`, all ≥ 0.
  - `test_gagal_menyimpan_perkiraan_lama`: monkeypatch `model.ramal` to raise → `job_run.status='gagal'`, galat non-empty, the previous `perkiraan` rows unchanged; with the last success backdated 8 days → tahap "Rata-rata pemakaian" + notifikasi.
  - `test_klinik_baru_tanpa_perkiraan`: 8 weeks of history → no `perkiraan` rows, tahap "Stok minimum".
  - `test_api_jalankan`: TestClient `POST /jobs/agregasi/jalankan` without token 401, with token 200; `/jobs/xyz/jalankan` 404.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** README: after `pnpm -C web seed`, run `cd worker && uv run sedia-worker isi-contoh --klinik auto`.
- [ ] **Step 6: Commit** `feat(worker): nightly jobs, model registry, scheduler, run-now API, demo loader`.

### Task 9: Worker takes over the batch status sweep

The §7.3 risk formula stays single-sourced in TypeScript (`perbaruiStatusBatch`, also used on every stock movement). The worker owns **when** it runs; the web owns **what** it does. `[ASUMSI] Q46`

**Files:**
- Create: `web/src/app/api/internal/sapu-batch/route.ts`, `web/src/server/internal.ts`
- Modify: `web/src/instrumentation.ts` (remove `mulaiSapuHarian`), `web/src/server/stok/sapu.ts` (delete `sapuBilaHariBerganti`, `mulaiSapuHarian`, the module state; keep `sapuSemuaKlinik`), `web/src/server/stok/sapu.test.ts`, `worker/sedia_worker/jobs.py`, `.env.example` (`SEDIA_WORKER_TOKEN` for web too)
- Test: `web/src/server/internal.test.ts`, `worker/tests/test_sapu.py`

**Interfaces:**
- Produces:
  - `internal.wajibTokenWorker(req: Request): void` — throws `GalatSedia("TIDAK_BERWENANG")` (401) when `X-Sedia-Token` is missing or differs (constant-time, `crypto.timingSafeEqual` on equal-length buffers); also when `SEDIA_WORKER_TOKEN` is unset (never open by default).
  - `POST /api/internal/sapu-batch` → `sapuSemuaKlinik(new Date())`, returns `{ "ok": true }`. Not under `/api/v1`, not session-wrapped, not in the menu. The R1 route scan test (`setiap_rute_dibungkus_dan_tanpa_delete`) must allow this one path explicitly with a comment.
  - Worker job `sapu_batch`: `httpx.post(f"{web_url}/api/internal/sapu-batch", headers={"X-Sedia-Token": token}, timeout=60)`; non-2xx or connection error → raise (recorded `gagal` by `jalankan`); the exception message never contains the token. `job_run` uses the first klinik id as the run owner `[ASUMSI] Q46`.

- [ ] **Step 1: Write the failing tests:** web `internal.test.ts`: no token 401, wrong token 401, unset env 401, right token → `sapuSemuaKlinik` called (spy). Existing sweep behaviour tests in `sapu.test.ts` that target `sapuSemuaKlinik` stay; those for the removed timer are deleted. Worker `test_sapu.py` with `httpx.MockTransport`: 200 → `berhasil`; **`test_sapu_web_mati`** (connection refused) → `gagal`, galat does not contain the token string.
- [ ] **Step 2:** Run both suites → FAIL. **Step 3:** Implement. **Step 4:** `pnpm -C web test && pnpm -C web lint && (cd worker && uv run pytest)` → PASS.
- [ ] **Step 5: Commit** `feat: worker schedules the batch sweep through an internal endpoint`.

### Task 10: Policy simulation and the backtest report (Q10)

**Files:**
- Create: `worker/sedia_worker/simulasi.py`, `worker/tools/backtest/__init__.py`, `worker/tools/backtest/report.py`, `docs/backtest/backtest-report.md` (generated, committed)
- Test: `worker/tests/test_simulasi.py`, `worker/tests/test_report.py`

**Interfaces:**
- Consumes: `generate`, `mingguan`, `uji_ulang`, `pilih`, `ramal`, `hitung_faktor`.
- Produces:
  - `@dataclass HasilKebijakan: nama: str; hari_kosong: int; unit_tak_terlayani: float; nilai_kedaluwarsa: int; rata_nilai_stok: int; jumlah_pesanan: int`.
  - `simulasi.jalankan(synth: Synth, faktor_per_minggu: dict[str, dict[date, float]], minggu: int = 26) -> tuple[HasilKebijakan, HasilKebijakan]` (old, SEDIA). Replays the last `minggu` weeks day by day per medicine from the same starting stock (stock on the first replay day reconstructed from `batch_awal` + `pesanan` − `pemakaian` before it). Demand = synth `pemakaian.jumlah + tak_terlayani`. Orders on the 1st of each month. Old: quantity = last 30 days' dispensed. SEDIA: §7.3 monthly order line with `harian` = 90-day `kebutuhan_nyata` × faktor of the medicine's group as of the order date, `lama_kirim` per supplier, `cadangan = harian × lama_kirim × 0.6`, `kelipatan_kemasan` = 10 `[ASUMSI] Q47`. Same lead time and fill for both. New batches ED = order date + 12 months; FEFO consumption; expired stock valued at `harga_beli`.
  - `report.tulis(seed: int, weeks: int, out: Path, profil: str = "kampus") -> None` writes the §14.5 report: data range, both tables (all six groups, every eligible model, `vs snaive` = relative WAPE change in %, `Chosen` ✓), outlier weeks per group, a plain-language Indonesian summary paragraph built only from computed numbers, and a footer "Dibuat oleh `tools/backtest/report.py --seed {seed} --weeks {weeks}` pada {tanggal}".
  - CLI: `uv run python -m tools.backtest.report --seed 42 --weeks 156 --out ../docs/backtest/backtest-report.md`.

- [ ] **Step 1: Write the failing tests:** `test_simulasi_konservasi` (per policy: dispensed + unmet == total demand; stock never negative); `test_simulasi_sama_awal` (both policies start from equal stock value); **AC-AI-2** `test_report_enam_kelompok` (tmp_path): the file has both table headers verbatim from §14.5, six group names, exactly one `✓` per group, and no `nan`/`inf`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Generate the real report with the CLI above; read it; check numbers are plausible (SEDIA stock-out days ≤ old method is expected but **not** forced — report what comes out). If SEDIA loses, write that honestly in the summary (§14.0 rule 5) and tell the controller.
- [ ] **Step 6: Commit** `feat(worker): policy simulation and generated backtest report (Q10)`.

### Task 11: Perkiraan read service and `GET /api/v1/perkiraan`

**Files:**
- Create: `web/src/server/perkiraan/baca.ts`, `web/src/app/api/v1/perkiraan/route.ts`
- Test: `web/src/server/perkiraan/baca.test.ts`

**Interfaces:**
- Consumes: Task 1 tables (filled in tests by direct inserts — no Python needed).
- Produces:
  - `type Perkiraan = { kelompok: {id,nama}[]; dipilih: string; tahap: "Stok minimum"|"Rata-rata pemakaian"|"Perkiraan SEDIA"; bulanData: number; nyata: {minggu: string; jumlah: number|null}[] /* last 12 */; ramalan: {minggu, angka, bawah, atas}[] /* 4 */; kasar: boolean; faktor: number; alasan: string; kalimatRentang: string; akurasi: {meleset: number; caraLama: number|null; diDalam: number; dari: 12} | null }`.
  - `bacaPerkiraan(klinikId: string, kelompokId: string | undefined, conn = db): Promise<Perkiraan>` — tabs = active `kelompok_penyakit` except "Lainnya", table order; default = first. `kalimatRentang` = `"Minggu depan biasanya {round(bawah₁)}–{round(atas₁)} pasien."`. `akurasi` from the chosen model's latest `backtest` row (`wape_h1_12`, `cakupan_h1_12`) and that run's `snaive` row (`caraLama` null when absent). `bulanData` from `agg_kunjungan_mingguan` range (rounded down).
  - GET `/api/v1/perkiraan?kelompok_id=` → `stok:lihat`; wire format snake_case like `stok/wire.ts`; plus `"ai_disclaimer": "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan."`. Unknown `kelompok_id` → 404 `TIDAK_DITEMUKAN`.

- [ ] **Step 1: Write the failing tests:** `perkiraan_dari_tabel` (inserted rows → exact sentence, akurasi `{meleset: 11, caraLama: 23, diDalam: 10}` from inserted wape .11/.23 and cakupan 10); `perkiraan_klinik_baru` (no agg rows → tahap "Stok minimum", `ramalan` empty, no throw); `cara_lama_belum_cukup` (no snaive row → `caraLama` null); `kelompok_tak_dikenal_404`; `tanpa_izin_403` (yoga).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(perkiraan): read service and GET /api/v1/perkiraan`.

### Task 12: Perkiraan kebutuhan page

**Files:**
- Create: `web/src/app/(app)/perkiraan/page.tsx`, `web/src/components/perkiraan/GrafikPerkiraan.tsx` (client), `web/src/components/perkiraan/KartuAkurasi.tsx`, `web/e2e/perkiraan.spec.ts`
- Modify: `web/e2e/bantu.ts` if a helper is needed; `docs/09-open-questions.md` (Q48)

**Interfaces:**
- Consumes: `bacaPerkiraan` (Task 11), `Hero`, `wajibSesi`, `levelCukup` (R1).

Copy is character-exact from mockup lines 1104–1128 with the data substituted:
- Hero: title "Perkiraan kebutuhan", sentence "Jumlah pasien per minggu menurut kelompok penyakit. Dihitung setiap malam dari catatan klinik." No "Lihat sebagai klinik baru" button (mockup-only, §13.1).
- Tabs: `.tabs` of `<Link>` to `?kelompok=<id>`, `.on` on the selected one.
- AI card `.ai`: `.lbl` "PERKIRAAN SEDIA · 4 MINGGU KE DEPAN"; sentence = `faktor > 1 ? <b>{alasan}.</b> : {alasan}.` + " " + `kalimatRentang`; when `kasar`, append " (perkiraan kasar)". Dasar line: "Dasar: {bulanData} bulan data klinik + kalender kejadian. Model terpilih lewat uji ulang data lama." (§14.10 wording) `[ASUMSI] Q48`.
- Chart: port the mockup SVG math exactly (W from `#main` width via `ResizeObserver`, `W=max(300,min(640,mw-80))`, `H = W<480?190:200`, `P = W<480?30:36`, `mx = max*1.25`, 5 grid lines with IBM Plex Mono labels, band path from the last actual point through `bawah`/`atas`, solid primary actual line, dashed accent forecast line from the last actual, dots, "Hari ini" divider, month labels = Indonesian short month (`Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des`) at the first week of each month). NULL actual weeks break the line (gap), no dot. Legend row verbatim.
- Accuracy card: "Seberapa tepat perkiraan sebelumnya?" / "Uji ulang 12 minggu terakhir pada data klinik sendiri." / "Meleset rata-rata" `±{meleset}%` / "Cara lama (minggu sama tahun lalu)" `±{caraLama}%` or "belum cukup data" / "Kejadian di dalam rentang" `{diDalam} dari 12 minggu`. No "Angka contoh" line. Card hidden when `akurasi` is null.
- Empty state (tahap "Stok minimum"): mockup's card with `illus('perkiraan_belum')` equivalent, "Perkiraan SEDIA belum aktif", sentence with "{bulanData} bulan", button "Impor data Excel lama" disabled with `title="Segera tersedia"` (import arrives Rencana 8, like Q38). No "Kembali ke contoh klinik lama".
- No `stok:lihat` → Hero with `KATALOG_GALAT.TIDAK_ADA_IZIN.pesan` (same as Stok page).

- [ ] **Step 1: Write the failing e2e** `perkiraan.spec.ts` (DB prepared by `pnpm seed` + `sedia-worker isi-contoh` in the e2e global setup, or a fixture insert helper mirroring Task 11's test rows if the worker is unavailable in CI — pick the insert helper):
  - "Perkiraan: kartu AI, grafik, akurasi dari data" — Sari: six tabs; `.ai .lbl` text; the sentence matches `/Minggu depan biasanya \d+–\d+ pasien\./`; **AC-AI-1**: `getComputedStyle(.ai, '::after').content` contains "Hasil AI SEDIA. Bisa keliru"; svg has 3 `path` + legend texts; accuracy numbers equal the inserted rows; page text contains neither "Angka contoh" nor "glm"/"snaive"/"LightGBM".
  - "Perkiraan: ganti tab mengganti kalimat" (URL `?kelompok=` changes, sentence changes).
  - "Perkiraan: klinik baru" — with agg rows removed → "Perkiraan SEDIA belum aktif", import button disabled.
  - "AC-SH-1: Perkiraan tanpa scroll mendatar di 390, 820, 1100, 1440 px".
  - "yoga tanpa izin: pesan izin".
- [ ] **Step 2:** Run `pnpm -C web e2e perkiraan` → FAIL.
- [ ] **Step 3:** Implement. Add Q48.
- [ ] **Step 4:** `pnpm -C web test && pnpm -C web lint && pnpm -C web build && pnpm -C web e2e` → PASS. Screenshot `/perkiraan` at 1440 and 390 next to the mockup view and compare by eye; fix drift.
- [ ] **Step 5: Commit** `feat(perkiraan): Perkiraan kebutuhan page from worker output`.

### Task 13: Acceptance, rulings, tag (controller)

- [ ] **Step 1:** Fresh run: `docker compose up -d db`, reset `sedia` DB, `pnpm -C web seed`, `cd worker && uv run sedia-worker isi-contoh --klinik auto`, open `/perkiraan` as Sari; worker in compose: `docker compose up -d worker`, `curl -H "X-Sedia-Token: …" -X POST localhost:8001/jobs/sapu_batch/jalankan` → `berhasil` while web dev runs.
- [ ] **Step 2:** `cd worker && uv run pytest`, `pnpm -C web test && lint && build && e2e`; regenerate the report and confirm `git diff docs/backtest` is empty (determinism).
- [ ] **Step 3:** Write `docs/superpowers/laporan/r2-acceptance.md` (same table format as r1: AC-AI-1 (Perkiraan), AC-AI-2, AC-AI-3, AC-AI-4, AC-SH-1 (Perkiraan), Review Focus 1–5, what remains for later plans incl. AC-AI-8 timing) and `r2-keputusan.md` (ledger).
- [ ] **Step 4:** Update the peta rencana row 2 status; `git tag v0.2.0` (local, no push).

## Pre-assigned open questions (add in the task that first needs them)

| Q | Topic | Assumption |
|---|---|---|
| Q41 | Visit history source before `kunjungan` exists | `riwayat_kunjungan` in import format; AI-1 unions `kunjungan` from Rencana 3 |
| Q42 | `agg_pemakaian_harian` columns without resep/pengganti tables | `keluar_pelayanan` from mutasi; others 0 until Rencana 3 |
| Q43 | Conformal residual source during the backtest | Only origins before the current one (no leakage); < 12 → ±15% |
| Q44 | `hari_buka` without per-day opening hours | Mon–Sat minus `kalender_kejadian.tutup` days |
| Q45 | No model inside the 0.70–0.90 coverage band | Skip rule 1, apply rules 2–5 to all eligible |
| Q46 | Who owns the batch sweep | Worker schedules it; web endpoint runs the single TS §7.3 implementation; `job_run` owner = first klinik |
| Q47 | Policy simulation parameters not in §14.5 | Orders on day 1 monthly; pack multiple 10; cadangan 0.6 × lead time |
| Q48 | Dasar line wording (mockup adds "(musim hujan mulai Nov)") | §14.10 wording; no hand-written parenthetical |
