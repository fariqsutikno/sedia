# SEDIA PRD — AI build spec

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 14. AI build spec

### 14.0 Principles (apply to every component)
1. **SEDIA suggests, people decide.** No AI component writes orders, substitutions, prices, or verdicts on its own.
2. **Formulas first, models on top.** Usulan, risk, and prices are deterministic (§7.3). Models only produce the demand factor and the reason sentence.
3. **Every number on screen comes from code**, never from LLM text.
4. **Explainable output.** Each suggestion stores the inputs needed to show "Cara menghitung" / the calculation drawer.
5. **Honest evaluation.** The model in use must beat a simple baseline in a backtest on the clinic's own data, or SEDIA falls back to the simple method and says so.
6. **Privacy.** No patient identity leaves the clinic's database for AI purposes. Forecasting uses aggregates. The LLM receives only the question, the template catalog, and non-identifying clinic metadata.
7. **Disclaimer on every AI output** (§9.4).

### 14.1 Components overview

| ID | Component | Type | Runs | Output table | Screens | Tag |
|---|---|---|---|---|---|---|
| AI-0 | Diagnosis text → ICD-10 | Dictionary + fuzzy match; an LLM only suggests codes for the unmapped queue | at import | `riwayat_kunjungan.kode_icd10` (`teks_asli` is kept); dictionary table `diagnosa_sinonim` | Import (review screen later) | [L] dictionary, review UI later |
| AI-1 | Weekly aggregation | ETL | nightly 01.00 | `agg_kunjungan_mingguan`, `agg_pemakaian_harian` | (input to all) | [L] |
| AI-2 | Disease-group forecast | Statistical/ML | nightly 01.30; retrain + backtest weekly (Sunday 02.00) | `perkiraan`, `backtest`, `model_registry` | Perkiraan kebutuhan | [L] |
| AI-3 | Usulan builder | Deterministic (uses AI-2 factor) | nightly 03.00 + on demand | `usulan_pesanan`, `usulan_detail` | Usulan, Persetujuan, Hari ini | [L] |
| AI-4 | Expiry risk | Deterministic | nightly 03.10 + on every stock movement | `batch.status`, `risiko_ed` (view) | Stok, Hari ini, Usulan | [L] |
| AI-5 | Substitution suggester | Rules over `obat_ref` attributes (KFA when available) | on request (< 100 ms) | none (live) | Pemeriksaan, Resep & obat | [L] |
| AI-6 | Temuan & Apresiasi engine | Rules + statistical baselines | nightly 04.00 + near-real-time for T-PJ-TTD | `temuan`, `apresiasi` | Catatan aktivitas, Hari ini | [L] 5 rules, [M] all |
| AI-7 | Tanya laporan | LLM intent → whitelisted template | on request (≤ 8 s) | `laporan_log` | Laporan | [L] 4 templates, [P] full |
| AI-8 | Narrative paragraph | LLM rewrite of structured reasons | after AI-3 | `usulan_pesanan.narasi` | Usulan ("KENAPA BULAN INI BERBEDA"), Persetujuan sentence | [L] |

Job order and dependencies: AI-1 → AI-2 → AI-3 → AI-4 → AI-8 → AI-6. Every job is idempotent per `(klinik_id, run_date)` and records itself in `job_run` (start, end, status, rows, error).

### 14.2 Data pipeline (AI-1)

**Disease groups.** Table `kelompok_penyakit` maps a main diagnosis (ICD-10) to one group by prefix. Default mapping (editable in [P]; the pharmacist advisor should review it):

| Group (UI) | ICD-10 prefixes (main diagnosis) |
|---|---|
| Batuk pilek (ISPA) | J00–J06, J09–J11, J20–J22, J30, J45, R05 |
| Lambung | K21, K25–K31, R10, R11 |
| Diare | A00–A09, K52, R19.7 |
| Kulit | B00–B02, B35–B37, B85–B86, L00–L99 |
| Nyeri & demam | R50–R53, R42, M25, M54, M79, G43–G44 |
| Anemia & haid | D50–D64, N91–N94 |
| Luka & cedera | S00–S99, T00–T14, T30, Z48 |
| Gigi & mulut | K00–K14 |
| Penyakit kronis | E10–E14, E78, E79, I10–I15, Z76.0 |
| Lainnya | everything else (not forecast; factor = 1) |

The rule lives in three places that a test keeps equal: worker `kelompok.py`, the web seed, and the worker test fixture (Q57).

Precedence: the first matching prefix in table order wins; diagnoses are matched on the main diagnosis only.

**Weekly visit series** (`agg_kunjungan_mingguan`): one row per `(klinik_id, kelompok_id, minggu)`.
- `minggu` = ISO week starting Monday, in the clinic's time zone.
- `jumlah` = count of visits with status ≠ Batal whose main diagnosis maps to the group.
- `hari_buka` = days the clinic was open that week (from opening hours + `kalender_kejadian` closures). A week with `hari_buka = 0` gets `jumlah = NULL` (not zero) and is excluded from training and scoring.
- Partial weeks at the edges of the data are dropped.
- Outliers: flag values > median + 5·MAD of the trailing 26 weeks as `outlier = true`. They are kept for training (outbreaks are real), but the flag is shown in the backtest report.

**Daily medicine demand** (`agg_pemakaian_harian`): one row per `(obat_id, tanggal)` with `keluar_pelayanan`, `tak_terlayani`, `keluar_sebagai_pengganti`, `pengganti_untuk_ini`, and `kebutuhan_nyata` per §7.3.

**Imported history.** "Impor data Excel lama" accepts visits (date, diagnosis code or text, payer) and medicine usage (date, medicine, quantity). Text diagnoses are mapped by AI-0 (below). Unmapped rows are reported and never guessed. Imported rows carry `sumber = impor` and count towards the data-age stage.

**Text diagnoses (AI-0).** The dictionary is `worker/sedia_worker/data/kamus_diagnosa.csv` (about 210 keys, Q58). The text is first normalised: lower case, tidy spaces and dots, drop a leading `obs`, `observasi`, `susp` or `post`, and keep only the part before a comma, `+`, `/` or `(`. Matching stops at the first step that succeeds:
1. Exact: the normalised text is a dictionary key.
2. Contained: a dictionary key appears as whole words in the text. The key that starts earliest wins; on a tie the longest key wins.
3. Fuzzy: the closest key with similarity ≥ 0.8, only for texts of 5 or more characters.
4. Otherwise the row is unmapped. It is reported and never guessed.

A key can mean "not a visit" (for example a stock movement). Such rows are counted as non-clinical movements and are not visits. The dictionary measures coverage only; no clinician has checked the mappings (Q58).

### 14.3 Features for AI-2

All features are computed per group per week, with no information from the target week or later (no leakage).

| Feature | Definition |
|---|---|
| `lag_1`, `lag_2`, `lag_4`, `lag_52` | `jumlah` 1, 2, 4, 52 weeks earlier (NULL if unavailable) |
| `ma_4`, `ma_8` | Mean of the previous 4 / 8 non-NULL weeks |
| `fourier_s1,c1,s2,c2` | sin/cos of 2πk·week_of_year/52.18 for k = 1, 2 |
| `musim_hujan` | Fraction of the week's days inside a "Musim hujan" event |
| `ev_{kode}` | Fraction of the week's days inside each active calendar event type: `ujian`, `libur_akademik`, `orientasi`, `ramadan`, `libur_nasional`, `vaksinasi`, `lokal` |
| `hari_buka` | Open days in the week (exposure; offset for count models) |
| `tren` | Weeks since the first data week |

Calendar events come from `kalender_kejadian`; each event row has `kode_jenis` (above) and dates. Recurring events (`berulang = true`) project forward for forecasting. Unknown future events are assumed absent.

### 14.4 Candidate models (AI-2)

Per group, fit all eligible candidates; pick one per §14.5.

| Code | Model | Eligible when | Notes |
|---|---|---|---|
| (a) `snaive` | Seasonal naive: forecast = value 52 weeks earlier (scaled by `hari_buka` ratio) | ≥ 56 weeks of data | Also the "Cara lama" baseline on the accuracy card |
| (b) `ma` | Moving average of the last 4 weeks (try 4, 6, 8; choose by backtest) | ≥ 8 weeks | Default fallback |
| (b2) `hw` | Holt-Winters (triple exponential smoothing): additive, damped trend, additive seasonality (52 weeks) on `log1p`; closed weeks filled with 0 | ≥ 104 weeks | No calendar features: seasonality is assumed fixed each year. Kept as a candidate so the backtest shows whether calendar features (`glm`) earn their place |
| (c) `glm` | Negative binomial regression (log link), offset log(`hari_buka`), features: `musim_hujan`, `ev_*`, `lag_1`, `ma_4`, `tren`; Fourier terms and `musim_hujan` only from 104 weeks of data | ≥ 26 weeks **and** mean ≥ 2 visits/week | Use statsmodels; if the dispersion estimate fails, use Poisson. One year cannot separate a yearly season from the holidays, so Fourier and `musim_hujan` stay off until two years exist (on the real clinic the rainy-season term flipped one group's factor): on 47 real weeks the Fourier terms made the 4-week error about 720% before the forecast cap (83% with it), without them 26% (naive 45%) |
| (d) `gbq` | Gradient-boosted quantile model (LightGBM, objective `quantile`, α = 0.1 / 0.5 / 0.9), all features | ≥ 104 weeks **and** total weekly count mean ≥ 10 | Small data overfits easily; keep `num_leaves ≤ 15`, `min_data_in_leaf ≥ 10`, `n_estimators ≤ 300` with early stopping on the last 12 training weeks |

Point forecast = mean (a, b, c) or median (d). Horizon: 1–4 weeks ahead. Negative or fractional outputs are clipped to ≥ 0 and displayed rounded. Every forecast is also capped at 3 × the largest week in the training data, so a diverging fit can never reach an order proposal.

### 14.5 Backtest and model selection

**Rolling origin.**
- Minimum training window before the first evaluation origin: 26 weeks, the same for every model, so all candidates of a group are scored on the same origins. A model also needs its own minimum history (§14.4) before that first origin.
- Evaluation origins: each of the last 26 open weeks that has ≥ 26 open weeks before it (closed weeks are not counted) (fewer if data is short; with fewer than 12 there is no backtest and the group stays on the simple average). A model whose scored weeks are all zero has no defined WAPE and is not scored. At each origin, train on all data before the origin and forecast h = 1…4.
- Metrics per model per group:
  - `WAPE = Σ|y − ŷ| / Σ y` over all origins and h = 1…4 (the primary metric; shown as "Meleset rata-rata ±X%").
  - `cakupan` = share of (origin, h) pairs where y lies in [lower, upper] of the 80% interval (target 0.70–0.90).
  - Pinball loss at 0.1/0.9 (diagnostic only).
  - WAPE of the 4-week sum per origin (reported beside the weekly WAPE; it is the error that decides a monthly order; not used for selection).
- **Selection rule:**
  (Revised 15 Nov 2026, "simplest model wins"; replaces the old coverage filter and ≥10% rule. Code: `backtest.pilih`, `P_DM_MAKS`.)
  1. Coverage does not filter models; it describes the band, not the model (§14.6.1 calibrates the band separately).
  2. Candidates are climbed in order of complexity: naive (`ma` window 1) → `snaive` (if ≥ 56 weeks) → `ma` 4/6/8 → `hw` → `glm` → `gbq`.
  3. Move up one step only if that step beats the current pick on development-period h=1 errors by a one-sided Diebold–Mariano test with small-sample correction, p < 0.10.
  4. Selection uses only weeks before the held-out cutoff (last 8 weeks). The held-out weeks are scored once, never used for selection or tuning; a leakage test guards this.
  5. Mode for the screen: `ma`/`snaive` = "Dasar", `hw`/`glm`/`gbq` = "✦ AI" (`tampilan.mode_perkiraan`, stored in `model_registry.metrics.mode`; Q68).
- **Reported beside WAPE:** held-out WAPE vs naive, Diebold–Mariano p, Winkler interval score, train-vs-validation gap (overfit check). See `docs/backtest/backtest-report.md`.
- Store every result in `backtest` and the chosen model in `model_registry` with `dipilih = true`.

**Screen card "Seberapa tepat perkiraan sebelumnya?"** uses the last 12 origins at h = 1: Meleset rata-rata = WAPE of the chosen model; Cara lama = WAPE of `snaive` (or "belum cukup data" if < 56 weeks); Kejadian di dalam rentang = covered weeks / 12.

**Policy simulation (for the competition report and the owner's ROI).** Replay the last 26 weeks day by day per medicine:
- *Old method:* order monthly = last month's usage (or the clinic's stated rule).
- *SEDIA:* order with §7.3 using the forecast available on each order date.
- Same lead times, starting stock, and batch ED rules (new batches ED = 12 months unless history says otherwise).
- Output per policy: stock-out days (days with unmet demand > 0), unmet units, expired value (Rp), average stock value (Rp), number of orders.

**Required backtest report** (`docs/backtest/backtest-report.md`, generated by a script):

| Group | Model | WAPE h1–4 | Cakupan 80% | vs snaive | Chosen |
|---|---|---|---|---|---|
| … | … | … | … | … | … |

| Policy | Stock-out days | Unmet units | Expired Rp | Avg stock Rp | Orders |
|---|---|---|---|---|---|
| Old method | … | … | … | … | … |
| SEDIA | … | … | … | … | … |

Plus: data range, outlier weeks, and a one-paragraph plain-language summary. Run it first on synthetic data (§14.9), then on UKK data.

### 14.6 Intervals, factor, cold start, substitution

#### 14.6.1 Interval calibration (conformal)
For the chosen model, collect backtest residuals `r = y − ŷ` per horizon h. Lower = ŷ + q₀.₁(r), upper = ŷ + q₀.₉(r), clipped at ≥ 0. Recompute weekly with the backtest. If fewer than 12 residuals exist, use ±50% of ŷ and label the range "perkiraan kasar".

#### 14.6.2 From group forecast to medicine factor (feeds §7.3)
```text
f_next4   = Σ forecast(h=1..4) for the medicine's group
base_12   = mean(jumlah over the last 12 non-NULL weeks) × 4
faktor    = clamp(f_next4 / base_12, 0.5, 1.5)    # 1.0 if group = Lainnya, base_12 = 0, or chosen model = ma (its forecast is only a recent mean; multiplying it onto the 90-day mean counts the trend twice)
alasan    = template by faktor:
  ≥ 1.10 → "Kasus {kelompok} diperkirakan naik {round((faktor−1)×100)}% ({penyebab})"
  ≤ 0.90 → "Kasus {kelompok} diperkirakan turun {round((1−faktor)×100)}% ({penyebab})"
  else   → "Kasus {kelompok} stabil"
penyebab  = the calendar event with the largest positive (or negative) contribution in the next 4 weeks
            (glm: largest |coef × feature|; other models: the overlapping event with the largest historical effect);
            if none, omit the parentheses
```
The band for the medicine's monthly need = `butuh × lower/ŷ` … `butuh × upper/ŷ`, which feeds `cadangan` and the range sentence (§7.3).

#### 14.6.3 Cold start (data-age stages, §7.3)
- < 3 months (counting imports): stage "Stok minimum"; Perkiraan shows the empty state; Usulan uses `stok_minimum`.
- 3–12 months: stage "Rata-rata pemakaian"; factor = 1; groups may show a provisional chart with `ma` only and the label "perkiraan kasar".
- ≥ 12 months: stage "Perkiraan SEDIA" with the selection rule.
- The stage is per clinic; a group with too little data (mean < 2 visits/week) stays at factor 1 with the reason "Kasus {kelompok} terlalu sedikit untuk diperkirakan".

#### 14.6.4 Substitution suggester (AI-5)
Input: the prescribed `obat_id` and the quantity short. Candidates are active medicines with available stock ≥ 1:
- **Sama isinya · boleh langsung**: same `zat_aktif` set, same `kekuatan`, same `bentuk` (from `obat_ref` attributes). Sort by price difference to the patient, then stock.
- **Beda isi · perlu dokter**: same `kelas_terapi` (ATC level 4, stored in `obat_ref`) and different `zat_aktif`. Exclude candidates that conflict with the patient's recorded allergies (match on `zat_aktif` and class). Sort by formulary first, then stock.
- Always add **Serahkan sebagian** when stock > 0.
- Show at most 2 per tier. Price line: `(harga_jual_pengganti − harga_jual_asli) × jumlah` → "+Rp X dibayar pasien", or "Ditanggung {penjamin}" if the substitute is covered.
- OOT/narkotika/psikotropika candidates are never suggested as substitutes for a non-controlled medicine.
- **Pharmacist advisor review required** for the class mapping before [M] (Q5).

### 14.7 Temuan & Apresiasi engine (AI-6)
- Rules are listed in §7.5. Each rule is a SQL/pandas function `rule(klinik_id, as_of) → list[finding]` with a unique `aturan_kode`.
- **Baselines** (percentiles, medians) use the clinic's own trailing 90 days, excluding the evaluation window. Rules needing a baseline are inactive until 30 days of data exist.
- **Dedup:** one open Temuan per `(aturan_kode, subjek, objek)`; a new hit updates the existing row's `apa` and `terakhir_terjadi`.
- **Suppression:** after the owner marks "Wajar", the same `(aturan_kode, subjek)` is suppressed for 30 days unless the magnitude doubles.
- **Explanation:** each rule fills `penjelasan` with the benign context it checked (e.g. "4 resep untuk 4 pasien berbeda, semua dengan NIK. Bisa karena musim batuk."). No LLM.
- T-PJ-TTD runs on visit close (near real time); all others run nightly.
- Every rule ships with a unit test: one seeded positive case and one near-miss negative case (AC-CA-2).

#### 14.7.1 Roadmap: hybrid risk indicators (proposal, not built)
AI-6 today is rules + statistical baselines only (decision K10). Proposed extension, to start only after the conditions below:

`audit data → rule engine (known violations) → anomaly detection (departs from history) → risk prioritization → owner investigation`

- **Rules stay the base.** A clear violation is a rule hit, never a model output.
- **Anomaly stage finds what no rule covers yet.** It only raises the *priority* of a Temuan; it never creates a displayed finding by score alone.
- **Every anomaly carries per-feature reasons** (e.g. "stock corrections by this user 4× their usual, 80% outside working hours"), computed against that user's own baseline. A bare score (isolation forest output) is not shown.
- **Wording:** "risk indicator" (indikator risiko), never "fraud" or a verdict on a person. Owner investigates; the system does not accuse.
- **Labels:** the owner's "Wajar" / "Sudah dicek" / "Perlu ditindak" marks on a Temuan are the label source. Store them with the features at the time of the finding.
- **Stage 1 (next):** rules + per-user median/MAD baselines + the label capture above. **Stage 2:** an ML anomaly model (isolation forest or similar), only when there are enough labelled findings, or pooled multi-clinic data, to show it beats the baselines in a backtest.
- **Before any per-user scoring ships:** one line in the privacy/consent text that staff activity is monitored for audit.

### 14.8 LLM components (AI-7, AI-8)

#### 14.8.1 Provider and settings
- Any OpenAI-compatible endpoint (`SEDIA_LLM_URL`, e.g. 9router routing to free models; revised 27 Nov 2026, was Claude API). Model name in config (`SEDIA_LLM_MODEL`); use a small fast model for AI-7 intent mapping and the same or a mid-size model for AI-8. Pin an exact model version; never "latest".
- Timeout 8 s, 1 retry on 5xx/timeout, then fallback. Temperature 0.
- Calls go out from the server only (cloud or clinic server with internet). When offline, AI-7 shows "Tanya laporan butuh internet. Pilih salah satu contoh laporan di bawah." (the suggestion chips work offline because they map directly to templates), and AI-8 uses the template paragraph.
- Log `laporan_log`: question, chosen template, parameters, latency, tokens, user, success. **No result rows in the log.**
- Budget guard: a per-clinic monthly token cap (config). When it is reached, AI-7 says "Batas Tanya laporan bulan ini sudah tercapai. Laporan contoh tetap bisa dipakai."

#### 14.8.2 Report template catalog (AI-7)
Each template is a parameterized server query that applies the user's permissions and the rupiah visibility rule.

| `template_kode` | Meaning (Dipahami sebagai) | Parameters | Output columns | Chart | Tag |
|---|---|---|---|---|---|
| `obat_terlaris` | Obat paling banyak keluar {periode} {per penjamin?} | periode, penjamin_id?, top_n=10 | Obat, Penjamin, Jumlah, Nilai | bar | [L] |
| `biaya_per_kunjungan` | Biaya rata-rata per kunjungan {penjamin} {periode} | penjamin_id, periode (months) | Bulan, Kunjungan, Biaya, Per kunjungan | bar per month | [L] |
| `top_penyakit` | 10 besar penyakit (ICD-10) {periode} | periode, top_n=10, penjamin_id? | Kode, Diagnosa, Kunjungan, % | — | [L] |
| `risiko_ed` | Obat yang hampir kedaluwarsa dan nilainya | batas_hari=90 | Obat, Batch, ED, Tidak terpakai, Nilai | — | [L] |
| `belanja_pemasok` | Belanja obat per pemasok {periode} | periode | Pemasok, Pesanan, Nilai, Tepat waktu | bar | [P] |
| `stok_kosong` | Obat yang pernah kosong {periode} | periode | Obat, Hari kosong, Permintaan tak terlayani | — | [P] |
| `pemakaian_oot` | Pemakaian OOT & golongan khusus {periode} | periode | Obat, Keluar, Resep, Pasien | — | [P] |
| `piutang_penjamin` | Piutang per penjamin dan umurnya | per_tanggal | Penjamin, Invoice, Nilai, Umur (hari) | — | [P] |
| `kunjungan_harian` | Jumlah kunjungan per hari/minggu {periode} | periode, granularitas | Tanggal, Kunjungan | line | [P] |
| `selisih_kas` | Selisih tutup kasir per petugas {periode} | periode | Tanggal, Petugas, Selisih, Keterangan | — | [P] |

`periode` values: `hari_ini`, `minggu_ini`, `bulan_ini`, `bulan_lalu`, `n_bulan_terakhir:{n}`, `bulan:{YYYY-MM}`, `rentang:{YYYY-MM-DD}..{YYYY-MM-DD}`.

#### 14.8.3 AI-7 request contract
System prompt (Indonesian context, English instructions):
```text
You map an Indonesian clinic owner's question to ONE report template.
Return ONLY JSON matching the schema. Never invent templates or parameters.
If the question cannot be answered by any template, return {"template_kode": null, "alasan": "<short Indonesian reason>"}.
Today is {tanggal_hari_ini}. Clinic payers: {daftar_penjamin_id_dan_nama}. Disease groups: {daftar_kelompok}.
Templates:
{catalog_as_json: kode, meaning, parameters with types and allowed values}
Write "dipahami_sebagai" as one short Indonesian sentence a clinic owner understands, without codes.
```
User message: the raw question (max 300 characters).

Output schema:
```json
{
  "type": "object",
  "required": ["template_kode"],
  "properties": {
    "template_kode": {"type": ["string", "null"], "enum": ["obat_terlaris","biaya_per_kunjungan","top_penyakit","risiko_ed","belanja_pemasok","stok_kosong","pemakaian_oot","piutang_penjamin","kunjungan_harian","selisih_kas", null]},
    "parameter": {"type": "object"},
    "dipahami_sebagai": {"type": "string", "maxLength": 160},
    "alasan": {"type": "string"}
  }
}
```
Server steps: validate the JSON → validate the parameters against the template's types and the user's permissions (e.g. a user without Kasir Lihat cannot run `selisih_kas`) → run the query → build the table, chart, and "Cara menghitung" (static text per template) → return. Invalid output → one retry with the validation error appended → fallback message (§5.15).

#### 14.8.4 AI-8 narrative paragraph
Input (built by code after AI-3):
```json
{"bulan":"November 2026","total":1523900,"bulan_lalu":1120000,
 "alasan_utama":[{"jenis":"kelompok_naik","kelompok":"batuk pilek","persen":25,"penyebab":"musim hujan"},
                 {"jenis":"tak_terlayani","obat":"Amoksisilin","jumlah":14,"satuan":"kapsul"}],
 "ditahan":[{"obat":"Vitamin C"},{"obat":"Deksametason"},{"obat":"Lansoprazol"}]}
```
Prompt rule: "Write 2–3 plain Indonesian sentences for a clinic pharmacist. Use only the facts given. Do not write any number except those in the input, copied exactly. No technical words (forecast, model, AI)." Server check: every number in the output must appear in the input, and the forbidden words (§3 right column) must be absent. Otherwise use the template paragraph:
`"{alasan_utama joined}. {ditahan joined} tidak dipesan karena stok lama akan kedaluwarsa sebelum habis."`

#### 14.8.5 Evaluation set (CI)
- `eval/tanya_laporan.jsonl`: ≥ 40 Indonesian questions, informal and with typos (e.g. "obat apa yg paling laku bulan ini buat santri", "biaya per pasien pondok 3 bln", "penyakit terbanyak oktober", "obat mau ed"), each with the expected `template_kode` and parameters. Include ≥ 8 questions that must return `null`. The 4 suggestion chips in the mockup must be in the set.
- Pass thresholds: template accuracy ≥ 90%, parameter accuracy ≥ 85%, 100% correct `null` on clearly out-of-scope questions.
- AI-8: 20 structured inputs; pass = 100% number check + forbidden-word check, with a human review of tone for 5 samples per release.
- Run on every change to prompts, the catalog, or the model ID.

### 14.9 Synthetic data generator (needed now, before real data)
Script `tools/synth/generate.py --seed 42 --weeks 156 --out data/synth/` produces CSVs matching the import format (§14.2).

**Weekly visits per group:** `y ~ NegBin(mean = base × season × events × trend, dispersion k)`:

| Group | base/week | season (Nov–Mar) | events | k |
|---|---|---|---|---|
| ISPA | 40 | ×1.25 | orientasi ×1.10 | 8 |
| Lambung | 24 | ×1.0 | ujian ×1.15, ramadan ×1.20 | 10 |
| Diare | 10 | ×1.10 | — | 6 |
| Kulit | 7 | ×1.0 | orientasi ×1.40 (skabies) | 5 |
| Nyeri & demam | 30 | ×1.05 | — | 10 |
| Kronis | 15 | ×1.0 | — | 30 |

- All groups: `libur_akademik` ×0.4 (campus/pondok profile) or ×0.9 (general profile); trend +3%/year; 2 random outbreak weeks per year in ISPA or Diare (×1.6–2.0).
- Calendar: academic year with UTS (week 9–10 of the semester), UAS, a holiday (Dec–Jan and Jun–Jul), orientasi (Jul), Ramadan dates per year, and the rainy season Nov–Mar.
- **Daily prescriptions:** spread the weekly visits over open days; each visit gets a main diagnosis from its group's ICD-10 distribution and medicines from a per-diagnosis template (use the mockup's favorites: K30 → Antasida 10 + Omeprazol 7; J06.9 → Parasetamol 10 + Ambroksol 10 + Setirizin 5; …) with ±30% quantity noise.
- **Stock simulation:** initial batches; monthly orders by the "old method"; lead times per supplier (3/5/7 days, 88–96% fill); ED 9–24 months; record stock-outs as `tak_terlayani`.
- Output files: `kunjungan.csv` (tanggal, kode_icd10, kelompok, penjamin), `pemakaian.csv` (tanggal, obat, jumlah, tak_terlayani), `kalender.csv`, `batch_awal.csv`, `pesanan.csv`.
- The generator is also the seed source for the demo (the mockup's 14 months of history).

#### Profile `stdi`
Used only in Mode data contoh. It is calibrated from the aggregates of one real clinic by `tools/synth/kalibrasi.py`, and the result is stored in `tools/synth/kalibrasi_stdi.json`:
- Calendar multipliers come from one joint Poisson fit. A group with fewer than 30 observed cases on an event uses the clinic-wide multiplier.
- Outbreaks are real episodes from the data, kept whole and resampled.
- The academic calendar is the real one from `tools/synth/kalender_stdi.py`.
- The clinic is open 7 days a week.
- Purchase prices, suppliers and expiry dates are invented (Q61).
- There is no yearly trend and no rainy-season multiplier (Q60).
- The calibration holds aggregates of one clinic; see Q62 before sharing.

### 14.10 Model registry, versioning, and failure handling
- `model_registry`: klinik_id, kelompok_id, model_kode, params (JSON), trained_at, data_from, data_to, data_hash, metrics (JSON), artifact_uri (for `gbq`), dipilih, versi.
- Forecast rows carry `model_versi`. The Perkiraan page shows "Dasar: {n} bulan data klinik + kalender kejadian. Model terpilih lewat uji ulang data lama." (never the model name).
- **Failure:** if a nightly forecast fails, keep the last good forecast. If it is older than 7 days, switch the clinic to stage "Rata-rata pemakaian", show "Perkiraan SEDIA sedang tidak tersedia; usulan memakai rata-rata pemakaian." on Usulan, and notify the admin.
- Retraining: weekly, or on demand after an import of ≥ 4 weeks of history.

### 14.11 Monitoring
- Weekly: realized WAPE (h = 1) and coverage over the trailing 8 weeks per group.
- Alert (admin notification + `job_run` warning) when coverage < 0.60 or realized WAPE > 1.5× the backtest WAPE for 4 consecutive weeks → force retrain; if still failing → fall back to `ma` for that group.
- Usage metrics for product decisions: % of usulan lines changed by the pharmacist, % approved unchanged, substitution acceptance by tier, Temuan marked Wajar vs Tindak lanjuti (high Wajar rates mean a rule is too noisy).

### 14.12 AI acceptance criteria
- AC-AI-2: The backtest script runs end to end on synthetic data and writes the report in §14.5 with all six groups.
- AC-AI-3: On synthetic data with a known +25% rainy-season effect for ISPA, the ISPA factor for a November order lies within 1.15–1.35, and the reason text says "naik" with "musim hujan".
- AC-AI-4: Removing all calendar events from a synthetic run makes `snaive`/`ma` win for groups with no seasonality (the selection rule works).
- AC-AI-5: Usulan quantities recompute identically from `rincian_hitung` (the drawer numbers reproduce the line).
- AC-AI-6: Tanya laporan meets the eval thresholds in §14.8.5; no patient name or NIK appears in any LLM request (asserted by a request-capture test).
- AC-AI-7: AI-8 output passes the number check; on a forced LLM failure, the template paragraph appears and the page does not error.
- AC-AI-8: Nightly jobs for 3 years × 6 groups × 300 medicines finish in < 30 minutes on the clinic server (4 cores, 8 GB).

### 14.13 Baca foto nota (✦ Foto nota → isi otomatis) — dibangun
- OCR gratis di worker (RapidOCR, `worker/sedia_worker/ocr.py`, `POST /ocr`) lalu model teks (§14.8.1) menyusun baris nota. Batas ke layanan luar: `web/src/server/layananLuar/ocr.ts`, `modelTeks.ts`, `bacaNota.ts` (direvisi 27 Nov 2026; sebelumnya model visi Claude). Env `SEDIA_WORKER_URL`/`SEDIA_WORKER_TOKEN` dan `SEDIA_LLM_*` dibaca di `web/src/server/konfigurasi.ts`. Tanpa salah satunya: tombol nonaktif dengan alasan "Butuh layanan baca foto (worker OCR) dan model teks yang belum diisi. Isi nota manual." dan alur manual tetap penuh.
- Foto hanya ke worker sendiri; ke model teks hanya teks OCR dan nama obat pengajuan; tidak ada data pasien atau pengguna (dijaga oleh tes yang menangkap isi permintaan).
- Nama obat di nota dicocokkan ke katalog dengan kemiripan tiga huruf + dosis (`web/src/lib/cocokNama.ts`); yang tidak cocok dilaporkan, tidak ditebak. Hasil hanya usulan: kotak hijau, manusia memeriksa sebelum menyimpan. Keluaran mentah disimpan di `nota.hasil_baca`, fotonya di `nota.foto_kunci`.
- Format yang dibaca model: JPEG, PNG, WebP (HEIC tidak, karena API model tidak menerimanya; kamera HP lewat `capture` menghasilkan JPEG).
- Belum ada eval set nota nyata (audit-prototipe-vs-kode.md §10 butir 1).
