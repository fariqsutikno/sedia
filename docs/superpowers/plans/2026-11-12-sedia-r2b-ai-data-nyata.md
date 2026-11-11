# SEDIA Rencana 2b — AI on Real Clinic Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make AI-2 work on the real STDI clinic logs: map free-text diagnoses to ICD-10 (AI-0), feed the academic calendar to the model, fix the model for short histories, build a replica dataset calibrated from the real data for demos, and ship a notebook the jury can run.

**Architecture:** Everything stays in the existing worker core (pure pandas in / pandas out). One new pure module `diagnosa.py` owns text → ICD-10. One offline tool `tools/impor/` reads the clinic's Excel log and is the only code that touches patient names (it never writes them anywhere). The synthetic generator gets one new profile, `stdi`, driven by a committed calibration file of aggregates. Model changes are confined to `model.py` and `backtest.py`.

**Tech Stack:** as Rencana 2 (Python 3.12, uv, pandas, numpy, statsmodels, lightgbm, pytest, ruff; web: Drizzle). New dev-only dependency: `openpyxl` (Excel reading in `tools/impor`), `jupyter`/`nbconvert` (notebook check).

**Spec:** `docs/superpowers/specs/2026-11-12-sedia-ai-data-nyata-design.md` (this plan implements its §12 tasks 1–4 and 6), `docs/06-ai-spec.md` §14.2–14.6, §14.9.

**Out of scope:** LLM path and eval set (R4/R5), RAG (AI-9), loading `profil-obat.csv` into `obat` (after pharmacist review), importing medicine usage into `mutasi_stok` (Rencana 8), UI for confirming unmapped diagnoses (Rencana 8; this plan writes the report file only), Pengaturan kalender UI.

## Who does what

Fariq's ruling (12 Nov 2026): the main session (Fable) builds the model and delegates the rest.

| Task | Owner | Why |
|---|---|---|
| 0 Commit pending work | main session | needs Fariq's go-ahead |
| 1 Schema + group rules | sonnet | mechanical |
| 2 `diagnosa.py` | sonnet | fully pinned by tests below |
| 3 Excel log import | sonnet | I/O glue |
| 4 Academic calendar data | sonnet | data entry + one function |
| **5 Model for short histories** | **main session** | the forecasting core |
| **6 Calibration from real data** | **main session** | decides what the replica means |
| 7 Generator profile `stdi` | sonnet | wiring to Task 6's file |
| 8 Demo loader + two-number report | sonnet | glue |
| 9 Jury notebook | opus | explanatory writing around existing code |
| 10 Docs, rulings | sonnet | writing |

Reviewers: sonnet per task; the whole-branch review on opus. Escalate an implementer to opus only if sonnet fails the task.

## Global Constraints

- Everything in Rencana 1 and 2 Global Constraints still holds (Drizzle owns the schema, `kolomJejak()`, ISO weeks from Monday, Asia/Jakarta, determinism via explicit `numpy.random.Generator`, `[ASUMSI] Qnn` markers).
- **Follow `pragmatic-clean-code`** (thinking steps before writing, review checklist before done). Every implementer brief includes its thinking steps; every reviewer brief includes its checklist. `ruff check` and web lint stay green.
- **Privacy.** Patient names, the `Tensi` sheet, and the raw `.xlsx` files never enter the repo, the DB, a log line, a test fixture, or a notebook. `tools/impor` may use the name column in memory only, to tell visits apart. Test fixtures use invented names.
- Real data files live under `worker/data/nyata/` (gitignored). Only aggregates may be committed, and only after Task 10's permission note is recorded.
- Replica rows are `sumber = 'contoh'` and exist only in a clinic with `mode_data = 'contoh'` (§7.8.3). Real imports are `sumber = 'impor'`.
- Two clinics are never pooled: every aggregate, multiplier and model is per `klinik_id`.
- ICD-10 codes follow WHO ICD-10 2019 (Q17). Groups are derived from the code through `kelompok.cocokkan`; nothing maps text straight to a group.
- New open questions: rows **Q57+** in `docs/09-open-questions.md`. Pre-assigned: Q57–Q63 below.

## Evidence this plan rests on

Run on the putri log (47 weeks, real 2025/2026 calendar, worker code as is, 18 origins from week 26, error on the 4-week sum):

| Series | naive | `ma` 4 | `glm` as shipped | `glm` without Fourier |
|---|---|---|---|---|
| Total | 45% | 54% | 683% | **26%** |
| ISPA | 74% | 87% | 39376% | **44%** |
| Nyeri & demam | 44% | 54% | 7198% | **26%** |
| Lambung | 47% | 59% | 177% | **45%** |
| Diare (outbreak) | **48%** | 57% | 448% | 57% |
| Gigi & mulut (4/week) | **63%** | 65% | 102% | 144% |

Three consequences: Fourier terms must be off on short histories; a forecast needs an upper guard; small groups must still be able to lose to `ma`. Task 5 implements exactly these. The numbers are from a scratch script; Task 5 pins them as a regression test on a committed aggregate fixture.

## Review Focus

1. **A diagnosis text that maps to nothing** (new typo, a sentence with no known keyword): the row is not guessed; it lands in the unmapped report with its count, and the visit is left out of every group. → Task 2 `test_teks_tak_dikenal_tidak_ditebak`, Task 3 `test_laporan_belum_terpetakan`.
2. **A non-clinical stock movement** ("stok P3K habis", "minta masker untuk proyek"): not a visit, never counted as a case. → Task 2 `test_bukan_kunjungan`, Task 3 `test_nonklinis_bukan_kunjungan`.
3. **A clinic with under two years of data and a calendar**: `glm` must not explode; no forecast above the guard. → Task 5 `test_glm_riwayat_pendek_tanpa_fourier`, `test_ramalan_dibatasi`.
4. **A clinic too small to forecast per group** (putra, ~4 visits/day): every group falls to factor 1 with the existing "terlalu sedikit" reason; no crash. → Task 5 `test_klinik_kecil_semua_faktor_satu`.
5. **The demo loader run without the private real-data file**: replica only, clearly labelled, no error. → Task 8 `test_isi_contoh_tanpa_log_nyata`.

---

### Task 0: Commit the pending model work (main session, needs Fariq's go-ahead)

The working tree has uncommitted Rencana 2 follow-ups (`hw` model, `faktor = 1` when `ma` is chosen, simulation changes, report). This plan builds on them.

- [ ] Run `cd worker && uv run pytest && uv run ruff check`. Expected: all pass.
- [ ] Show Fariq `git diff --stat`; commit on his yes as `feat(worker): holt-winters candidate, ma keeps factor 1, simulation refinements`.
- [ ] Create branch `r2b-ai-data-nyata` from that commit.

### Task 1: Schema and group rules

**Files:**
- Modify: `web/src/db/schema/ai.ts`, `web/src/db/seed/data.ts`, `worker/sedia_worker/kelompok.py`, `worker/tests/conftest.py`
- Create: generated migration `web/drizzle/0008_*.sql`
- Test: `web/src/db/schema.test.ts`, `worker/tests/test_agregasi.py`

**Interfaces — Produces:**
- Table `diagnosa_sinonim`: `kolomJejak()`, `kunci text not null`, `kode_icd10 text` (NULL = bukan kunjungan), `status` enum `status_sinonim` = `bawaan | dikonfirmasi | usulan`, unique `(klinik_id, kunci)`.
- `riwayat_kunjungan` gains `teks_asli text` and `kategori_pasien text`, both nullable.
- Group rules, identical in `data.ts`, `kelompok.ATURAN_BAWAAN`, and `conftest.py` (three existing copies; keep them equal, order = priority):

```python
ATURAN_BAWAAN = {
    "ispa": ["J00-J06", "J09-J11", "J20-J22", "J30", "J45", "R05"],
    "lambung": ["K21", "K25-K31", "R10", "R11"],
    "diare": ["A00-A09", "K52", "R19.7"],
    "kulit": ["B00-B02", "B35-B37", "B85-B86", "L00-L99"],
    "nyeri": ["R50-R53", "R42", "M25", "M54", "M79", "G43-G44"],
    "anemia_haid": ["D50-D64", "N91-N94"],
    "luka": ["S00-S99", "T00-T14", "T30", "Z48"],
    "gigi": ["K00-K14"],
    "kronis": ["E10-E14", "E78", "E79", "I10-I15", "Z76.0"],
}
```
Display names for the three new groups: "Anemia & haid", "Luka & cedera", "Gigi & mulut". Z codes other than Z48 and Z76.0 match no group (Lainnya, not forecast).

- [ ] **Step 1:** Failing worker tests in `test_agregasi.py`: `cocokkan("J11.1", ATURAN_BAWAAN) == "ispa"`, `"R53" → "nyeri"`, `"N94.6" → "anemia_haid"`, `"T14.1" → "luka"`, `"Z48.0" → "luka"`, `"K02.9" → "gigi"`, `"E79.0" → "kronis"`, `"Z00.0" → None`, and `"K21.9" → "lambung"` still (K21 must not be captured by gigi's K00–K14).
- [ ] **Step 2:** Run `uv run pytest tests/test_agregasi.py -k cocokkan`; expect FAIL.
- [ ] **Step 3:** Update the three rule copies; add the Drizzle table and columns; `npm run db:generate` in `web/`.
- [ ] **Step 4:** Web schema test: `diagnosa_sinonim` exists with the unique key; `riwayat_kunjungan` has the two columns. Run worker and web tests; expect PASS.
- [ ] **Step 5:** Commit `feat(db): diagnosa_sinonim, visit text columns, revised disease groups`.

### Task 2: `diagnosa.py` — text to ICD-10 (AI-0)

**Files:**
- Move: `docs/data/kamus-diagnosa.csv` → `worker/sedia_worker/data/kamus_diagnosa.csv` (the single source; the design doc link is updated in Task 10)
- Create: `worker/sedia_worker/diagnosa.py`
- Test: `worker/tests/test_diagnosa.py`

**Interfaces — Produces:**
```python
AMBANG_FUZZY = 0.8
CaraPeta = Literal["persis", "memuat", "fuzzy", "kosong", "belum"]

@dataclass(frozen=True)
class HasilPeta:
    kode_icd10: str | None   # None when cara is "kosong"/"belum", or the key means "bukan kunjungan"
    cara: CaraPeta
    kunci: str | None        # the dictionary key that matched
    bukan_kunjungan: bool

def kamus_bawaan() -> dict[str, str]            # kunci -> kode_icd10 ("" = bukan kunjungan), read once from the packaged CSV
def normalkan(teks: str) -> str
def petakan(teks: str | None, kamus: dict[str, str]) -> HasilPeta
```
Order inside `petakan` (stop at the first hit): empty → `kosong`; `normalkan(teks)` in kamus → `persis`; a kamus key found as a whole word in the lower-cased full text, longest key first → `memuat`; `difflib.get_close_matches(normalkan(teks), keys, 1, AMBANG_FUZZY)` → `fuzzy`; else `belum`.
`normalkan`: lower-case; dots to spaces; strip a leading `obs`, `observasi`, `susp`, `post`; keep the part before the first `,` `+` `/` `(`; collapse spaces.

- [ ] **Step 1:** Add to the CSV: `nyeri radang,J02.9,Faringitis akut,data` and `radang,J02.9,Faringitis akut,data` (a known fuzzy error: "nyeri radang" otherwise matches "nyeri dada").
- [ ] **Step 2:** Failing tests, each one assertion on `petakan(teks, kamus_bawaan())`:
  - `"Gastritis"` → `("K29.7", "persis")`; `"OBS. FEBRIS"` → `("R50.9", "persis")`; `"faringitis, gastritis"` → `"J02.9"`.
  - `"commmon cold"` → `("J00", "fuzzy")`; `"disminorheae"` → `("N94.6", "fuzzy")`; `"nyeri radang"` → `"J02.9"`.
  - `"pusing ( bagian kepala belakang )"` → `("R51", ...)`; `"darah tinggi ( 152/87 mmhg )"` → `"I10"`.
  - `"minta obat darah tinggi karena stock habis"` → `"Z76.0"` (longest key wins over "darah tinggi" and over "stok habis").
  - `test_bukan_kunjungan`: `"stok p3k habis dan diisi kembali"` → `bukan_kunjungan is True`, `kode_icd10 is None`.
  - `test_teks_tak_dikenal_tidak_ditebak`: `"membersihkan pindahan ruangan klinik"` → `cara == "belum"`, `kode_icd10 is None`.
  - `""`, `None`, `"   "` → `cara == "kosong"`.
  - `test_kamus_utuh`: every non-empty code in the CSV matches `^[A-Z]\d{2}(\.\d)?$`; no duplicate `kunci`.
- [ ] **Step 3:** Run; expect FAIL (module missing). Implement. Run; expect PASS.
- [ ] **Step 4:** `uv run ruff check`; commit `feat(worker): diagnosis text to ICD-10 dictionary mapper (AI-0)`.

### Task 3: Excel log import

**Files:**
- Create: `worker/tools/impor/__init__.py`, `worker/tools/impor/log_pengeluaran.py`
- Modify: `worker/pyproject.toml` (dev group `openpyxl`), `.gitignore` (`worker/data/nyata/`)
- Test: `worker/tests/test_impor_log.py` (builds a tiny workbook in `tmp_path` with invented names)

**Interfaces — Consumes:** `diagnosa.petakan`, `diagnosa.kamus_bawaan`.
**Produces:**
```python
@dataclass
class LogKlinik:
    kunjungan: pd.DataFrame        # tanggal (date), kode_icd10, teks_asli, kategori_pasien — one row per (tanggal, pasien); no name column
    pemakaian: pd.DataFrame        # tanggal, obat (raw name), jumlah, kode_icd10 (of the visit, "" if none)
    belum_terpetakan: pd.DataFrame # teks_asli, jumlah_baris — sorted by jumlah_baris desc
    ringkasan: dict[str, int]      # baris, kunjungan, persis, memuat, fuzzy, kosong, belum, bukan_kunjungan

def baca_log(berkas: Path, kamus: dict[str, str]) -> LogKlinik
```
The sheet is the one whose name contains "engeluaran" or "eluar masuk"; columns by position: tanggal, keterangan, pasien, id, obat, mutasi masuk, mutasi keluar, sisa, diagnosa. Only rows with a date and `mutasi keluar` are read. The visit's diagnosis is the first non-empty diagnosis among its rows. CLI: `uv run python -m tools.impor.log_pengeluaran <xlsx> --out <dir>` writes `kunjungan.csv`, `pemakaian.csv`, `belum_terpetakan.csv`, prints `ringkasan`.

- [ ] **Step 1:** Failing tests on a 9-row fixture: two medicines for one patient on one day = one visit; `test_nonklinis_bukan_kunjungan` (a "kotak p3k" row yields a `pemakaian` row but no `kunjungan` row); `test_laporan_belum_terpetakan` (an unknown text appears with its count and no visit row has a guessed code); `test_tanpa_nama` (`"pasien"` is in neither frame's columns and no cell equals an invented name); rows with stock-in only are skipped; `ringkasan` counts add up to `baris`.
- [ ] **Step 2:** Implement; run tests; PASS.
- [ ] **Step 3 (main session, not a subagent):** run the CLI on both real files into `worker/data/nyata/putri/` and `.../putra/`. Expected `ringkasan`: putri ≥ 96% mapped, putra ≥ 93%. Record the two summaries in the task report.
- [ ] **Step 4:** Commit `feat(worker): import clinic Excel dispensing log`.

### Task 4: Academic calendar data

**Files:**
- Create: `worker/tools/synth/kalender_stdi.py`
- Modify: `worker/tools/synth/generate.py` (`RAMADAN` gains 2027: `((2, 8), (3, 9))`)
- Test: `worker/tests/test_kalender_stdi.py`

**Interfaces — Produces:**
```python
TAHUN_AKADEMIK_NYATA = (2025, 2026)   # 2025/2026 and 2026/2027 typed in from the published calendars
def kalender_stdi(tahun_awal: int, tahun_akhir: int) -> pd.DataFrame   # columns = generate.KOLOM["kalender"]
```
Rows per academic year (`berulang = False`, `tutup = False` throughout):

| nama | kode_jenis | 2025/2026 | 2026/2027 |
|---|---|---|---|
| UAS ganjil | ujian | 29 Des 2025 – 10 Jan 2026 | 28 Des 2026 – 9 Jan 2027 |
| Libur semester ganjil | libur_akademik | 12 – 31 Jan 2026 | 11 – 30 Jan 2027 |
| Awal kuliah genap | lokal | 9 – 28 Feb 2026 | 8 – 27 Feb 2027 |
| Libur Ramadan & Idul Fitri | libur_akademik | 9 – 28 Mar 2026 | 1 – 20 Mar 2027 |
| Pekan Idul Adha | libur_nasional | 25 – 30 Mei 2026 | 14 – 20 Mei 2027 |
| UAS genap | ujian | 29 Jun – 11 Jul 2026 | 28 Jun – 10 Jul 2027 |
| Libur semester genap | libur_akademik | 13 Jul – 29 Agu 2026 | 12 Jul – 28 Agu 2027 |
| PKKMB | orientasi | 25 – 29 Agu 2025; 24 – 28 Agu 2026 | 23 – 27 Agu 2027 |
| Awal kuliah ganjil | lokal | 8 – 27 Sep 2025; 7 – 26 Sep 2026 | — |

Plus `Ramadan` (`ramadan`) from `generate.RAMADAN` and `Musim hujan` (`musim_hujan`, 1 Nov – 31 Mar) per year. UTS is deliberately absent (Q59). For a year outside `TAHUN_AKADEMIK_NYATA`, the 2025/2026 rows are shifted by whole years, except the Ramadan holiday, which is placed from `RAMADAN[year]`: it starts 19 days after the first day of Ramadan and lasts 20 days (the 2026 offset).

- [ ] **Step 1:** Failing tests: the exact 2025/2026 and 2026/2027 dates above; 2024's Ramadan holiday starts 30 Mar 2024; no `ujian` row named UTS; every `kode_jenis` is in `fitur.JENIS_KEJADIAN` or `musim_hujan`.
- [ ] **Step 2:** Implement, run, PASS, commit `feat(synth): STDI academic calendar`.

### Task 5: Model for short histories (main session)

**Files:**
- Modify: `worker/sedia_worker/model.py`, `worker/sedia_worker/backtest.py`, `docs/06-ai-spec.md` §14.4–14.5
- Create: `worker/tests/data/putri_mingguan.csv` (weekly counts per group from Task 3's output: `kelompok,minggu,jumlah,hari_buka` — aggregates only)
- Test: `worker/tests/test_model.py`, `worker/tests/test_backtest.py`

**Interfaces — Produces:**
```python
# model.py
MIN_MINGGU = {"snaive": 56, "ma": 8, "hw": 104, "glm": 26, "gbq": 104}   # glm: was 52
MIN_MINGGU_FOURIER = 104        # one year cannot separate season from holidays
KALI_BATAS_RAMALAN = 3          # forecast capped at 3 × the largest week seen in training
def fitur_glm(n_minggu_ada: int) -> list[str]   # FITUR_GLM without the four fourier_* columns when n_minggu_ada < MIN_MINGGU_FOURIER
# backtest.py
MIN_LATIH_UJI = 26
def indeks_origin(seri: pd.DataFrame) -> np.ndarray   # last N_ORIGIN non-null week indexes that are >= MIN_LATIH_UJI
```
Behaviour:
- `_fit_glm` and `_matriks_glm` use `fitur_glm(number of non-null training weeks)`; `kontribusi_kejadian` follows.
- `ramal` clips every model's output to `[0, KALI_BATAS_RAMALAN × max(training jumlah)]`.
- `uji_ulang` uses `indeks_origin`; returns `None` when it has fewer than `MIN_ORIGIN` entries or the model is not `layak` on the data before the first origin. All candidates of a group are therefore scored on the same origins. With ≥ 52 non-null weeks before the last 26, behaviour is unchanged.
- `HasilModel` gains `wape_4minggu: float` (error of the 4-week sum per origin). It is reported, not used by `pilih`.

- [ ] **Step 1:** Build the fixture from `worker/data/nyata/putri/kunjungan.csv` with `agregasi.mingguan` and `kalender_stdi(2025, 2027)`; commit only the weekly aggregate.
- [ ] **Step 2:** Failing tests:
  - `test_fitur_glm_pendek`: `fitur_glm(47)` has no `fourier_*`; `fitur_glm(104)` equals `FITUR_GLM`.
  - `test_glm_riwayat_pendek_tanpa_fourier`: on the fixture's total series, origins 26…, `glm` 4-week-sum WAPE < 0.35 and below naive's.
  - `test_ramalan_dibatasi`: for every model and every fixture group, no forecast exceeds 3 × the training max.
  - `test_origin_riwayat_pendek`: 47 weeks → origins are indexes 26…46; 20 weeks → `uji_ulang` returns `None`; 156 synthetic weeks → the last 26 indexes (unchanged).
  - `test_kelompok_kecil_kalah_dari_ma`: on fixture group `gigi`, `pilih` returns `ma`.
  - `test_klinik_kecil_semua_faktor_satu`: a series with mean < 2/week still yields factor 1 and the "terlalu sedikit" reason through `faktor.hitung_faktor`.
- [ ] **Step 3:** Run; expect FAIL. Implement. Run the whole worker suite including `-m lambat` (AC-AI-3 and AC-AI-4 must still hold on the 156-week synthetic data).
- [ ] **Step 4:** Update §14.4 (`glm` eligible at ≥ 26 weeks; Fourier from 104 weeks; forecast cap) and §14.5 (origins need 26 training weeks; fewer than 12 origins = no backtest). Commit `feat(worker): calendar-driven glm for short histories, forecast cap, short-history backtest`.

### Task 6: Calibration from real data (main session)

**Files:**
- Create: `worker/tools/synth/kalibrasi.py`, `worker/tools/synth/kalibrasi_stdi.json` (committed output, aggregates only)
- Test: `worker/tests/test_kalibrasi.py`

**Interfaces — Consumes:** `LogKlinik` CSVs (Task 3), `kalender_stdi` (Task 4), `kelompok.cocokkan`.
**Produces:** `kalibrasi_stdi.json`:
```json
{"hari_buka_per_minggu": 7,
 "kelompok": {"ispa": {"base_per_minggu": 0.0, "dispersi_k": 0.0,
                        "pengali": {"libur_akademik": 0.0, "ramadan": 0.0, "ujian": 0.0, "orientasi": 0.0, "lokal": 0.0, "libur_nasional": 0.0}}},
 "diagnosa": {"ispa": [["J11.1", 0.0]]},
 "resep": {"J11.1": [["Sanmol", 0.0, 0.0]]},
 "wabah": {"per_tahun": 1, "faktor": [3.0, 8.0], "kelompok": ["diare", "ispa"]}}
```
- `base_per_minggu`: mean weekly visits of the group over weeks with no calendar event.
- `pengali[kode]`: mean daily visits on days inside that event ÷ mean on plain days, per group; a group/event pair with fewer than 14 event days uses the clinic-wide multiplier.
- `dispersi_k`: method-of-moments NegBin dispersion on plain weeks, floored at 2.
- `diagnosa`: ICD-10 shares inside each group. `resep[kode]`: `[obat, share of visits that get it, mean units when given]`, medicines with share < 0.02 dropped.
- Outbreak weeks (flagged by `agregasi._outlier`) are excluded from base and multipliers and set the `wabah` range.

`def kalibrasi(kunjungan: pd.DataFrame, pemakaian: pd.DataFrame, kalender: pd.DataFrame) -> dict`; CLI writes the JSON from `worker/data/nyata/putri/`.

- [ ] **Step 1:** Failing tests on a synthetic input with planted values: base 40, `libur_akademik` ×0.25, k = 8 → recovered within ±15%; a pair with 5 event days falls back to the clinic-wide multiplier; an outlier week does not move `base_per_minggu`.
- [ ] **Step 2:** Implement, PASS. Run the CLI on the real putri data. Check by eye against design §5.2: clinic-wide `libur_akademik` between 0.05 and 0.25, `lokal` between 1.1 and 1.4. Commit the JSON and `feat(synth): calibrate replica profile from real clinic aggregates`.

### Task 7: Generator profile `stdi`

**Files:**
- Modify: `worker/tools/synth/generate.py`, `worker/tools/synth/resep.py`
- Test: `worker/tests/test_synth.py`

**Interfaces — Consumes:** `kalibrasi_stdi.json`, `kalender_stdi`.
**Produces:** `generate(seed, weeks, mulai=None, profil="stdi")` returning the same `Synth`. In this profile: calendar = `kalender_stdi`; group means = `base × Π pengali` weighted by the share of the week inside each event; 7 open days; diagnoses and prescriptions drawn from the calibration; outbreaks from `wabah`; no `TREN_PER_TAHUN` and no `musim` multiplier (neither is measurable from one year — Q60).
Prices and expiry are invented and say so: `OBAT_STDI: dict[str, tuple[int, str]]` in `resep.py` (harga beli, pemasok) for the calibrated medicines, each price marked `# [ASUMSI] Q61 harga buatan`; ED keeps `ED_BULAN`.

- [ ] **Step 1:** Failing tests: `profil="stdi"`, 156 weeks, seed 42 → mean weekly ISPA visits in plain weeks within ±20% of the calibrated base; weeks inside `Libur semester` average below 0.4 × plain weeks; visits occur on all 7 weekdays; every `pemakaian.obat` is a key of `OBAT_STDI`; same seed twice = identical frames; profiles `kampus` and `umum` unchanged (existing tests still pass).
- [ ] **Step 2:** Implement, PASS, commit `feat(synth): stdi replica profile`.

### Task 8: Demo loader and the two-number report

**Files:**
- Modify: `worker/sedia_worker/cli.py`, `worker/tools/backtest/report.py`
- Test: `worker/tests/test_jobs.py`, `worker/tests/test_report.py`

**Interfaces — Produces:**
- `sedia-worker isi-contoh --klinik <id|auto> [--profil stdi] [--log-nyata <dir>]`. With `--log-nyata` (a Task 3 output folder), replica weeks end where the real data starts and the real visits are appended, still as `sumber = 'contoh'`, with `teks_asli` and `kategori_pasien` filled. Without it: replica only.
- `report.tulis(..., profil="stdi", log_nyata: Path | None = None)` adds a section "Data nyata (47 minggu)" beside the replica table: per group the chosen model, WAPE h1–4, WAPE of the 4-week sum, coverage, and the same for naive and `ma`. Its first line states that replica accuracy is not evidence and that rupiah figures use invented prices.

- [ ] **Step 1:** Failing tests: `test_isi_contoh_tanpa_log_nyata` (runs, rows only before today, all `contoh`); with a tiny log folder the last replica date < the first real date and the row counts add up; the report contains both headings and the disclaimer line; without `log_nyata` the real-data section says "tidak tersedia".
- [ ] **Step 2:** Implement, PASS. Main session regenerates `docs/backtest/backtest-report.md` with the real folder. Commit `feat(worker): stdi demo loader and real-vs-replica backtest report`.

### Task 9: Jury notebook

**Files:**
- Create: `notebooks/sedia_perkiraan.ipynb`, `notebooks/data/putri_mingguan.csv` (copy of Task 5's fixture), `notebooks/README.md`
- Modify: `worker/pyproject.toml` (dev: `nbconvert`, `ipykernel`, `matplotlib`)

The notebook installs the worker from the repo (`pip install "git+…#subdirectory=worker"`; the URL is filled in when the repo is public) and imports `sedia_worker` and `tools.synth` — it re-implements no formula. Sections, each a short Indonesian explanation, the formula, then the code that produces the number: (1) the weekly data, (2) calendar effect table, (3) diagnosis mapping with ten sample texts through `diagnosa.petakan`, (4) the five candidate models, (5) rolling-origin backtest and WAPE, (6) the 80% conformal band, (7) forecast → factor (§14.6.2) via `faktor.hitung_faktor`, (8) factor → order quantity for one medicine via `simulasi.titik_pesan_dan_isi`, (9) old method vs SEDIA on the replica, (10) limits: 47 real weeks, replica is illustration, invented prices.

- [ ] **Step 1:** Write it. **Step 2:** `uv run jupyter nbconvert --to notebook --execute notebooks/sedia_perkiraan.ipynb` exits 0 in under 5 minutes. **Step 3:** Every number quoted in a markdown cell is printed by a code cell directly above or below it (reviewer checks). Commit `docs: runnable forecast notebook for the jury`.

### Task 10: Docs and rulings

- [ ] `docs/09-open-questions.md`: Q57 (influenza J09–J11 added to ISPA; three new groups; pharmacist to review), Q58 (dictionary coverage 97%/94% measured, accuracy not yet reviewed by a clinician), Q59 (UTS left out of the calendar), Q60 (`stdi` replica has no yearly trend or rainy-season multiplier), Q61 (replica prices and expiry dates are invented), Q62 (clinic permission needed before publishing weekly aggregates in the notebook and test fixture — **must be answered before the branch is pushed to a public remote**), Q63 ("awal kuliah" uses `lokal`; own `kode_jenis` if a second local event appears).
- [ ] `docs/06-ai-spec.md` §14.1 (AI-0 row), §14.2 (group table per Task 1, text mapping per Task 2), §14.9 (profile `stdi`).
- [ ] Design doc: dictionary path → `worker/sedia_worker/data/kamus_diagnosa.csv`.
- [ ] `docs/superpowers/plans/2026-11-02-sedia-peta-rencana.md`: add row 2b.
- [ ] Controller: run every acceptance below, write `docs/superpowers/laporan/r2b-acceptance.md`, tag `v0.2.1`.

## Acceptance

- AC-2b-1: `baca_log` on both real files: putri ≥ 96% and putra ≥ 93% of rows mapped; no patient name in any output file (grep for five names taken from the source at check time).
- AC-2b-2: On the committed putri fixture, `glm` beats naive on the 4-week sum for the total and is never chosen for a group where it loses to `ma`.
- AC-2b-3: AC-AI-2, AC-AI-3, AC-AI-4 still pass on the `kampus` profile.
- AC-2b-4: `isi-contoh --profil stdi` fills a demo clinic; the Perkiraan page renders with stage "Perkiraan SEDIA".
- AC-2b-5: The notebook executes top to bottom from a clean environment.
