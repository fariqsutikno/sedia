# SEDIA PRD — Assumptions and open questions

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 12. Assumptions and open questions

| # | Item | Type | Owner / how to resolve |
|---|---|---|---|
| Q1 | All personas and routines | [ASUMSI] | 5 test sessions × 45 min (2 apoteker, 1 dokter, 1 kasir/perawat, 1 pemilik), think-aloud with the help tasks; record times and words used |
| Q2 | Does the apoteker order per PBF or per need? | [ASUMSI] | Test session |
| Q3 | Will owners approve in the app instead of WhatsApp? | [ASUMSI] | Test session |
| Q4 | Is the blind stock count acceptable for small clinics (speed)? | [ASUMSI] | Test session + pilot |
| Q5  | The responsible pharmacist approving "Beda isi" when the doctor does not answer | **Decided** | Allowed after N minutes (default 15, adjustable) with a written reason; doctor notified (§8). Pharmacist advisor to confirm the wording |
| Q6  | "Bayar dulu" payment order | **Decided** | Mockup flow wins; both orders supported as a setting (§8) |
| Q7  | Payer/portion billing model | **Decided** | Mockup model wins; payer rules adjustable in Penjamin & cara bayar (§8) |
| Q8  | Urgent order limit Rp 500.000; OOT per-prescription limits | **Decided** (defaults) | Rp 500.000 default, adjustable; OOT limits per medicine set by the pharmacist advisor |
| Q9  | Medical-record retention period and RME vendor obligations | Verify (team) | Team checks the current regulation before [P] sales |
| Q10 | Backtest results (WAPE, coverage, simulated expired-stock Rp, stock-out weeks, stock value vs the old method) | Missing evidence | **Highest priority before Seleksi Tahap 2**; run on synthetic data now and on UKK Excel data when available |
| Q11 | Outcome targets (stock-out days, expired value) | Open | Set after the baseline from pilot data |
| Q12 | MoU and relationship with the spec author | **Closed** | Settled by the team |
| Q13 | Pricing model | **Decided** | Subscription **per unique patient with ≥ 1 visit in the month**, billed monthly. Price points and minimum fee still open. Usage meter: count distinct `pasien_id` in `kunjungan` per month, excluding Mode data contoh |
| Q14 | Mockup number inconsistencies | **Decided** | Ignore mockup numbers; use §7.3. Sample data lives only in Mode data contoh (§7.8.3) |
| Q15 | RM number format | **Decided** | Configurable; default `RM-{YY}-{NNNN}`; import of existing numbers (§7.7) |
| Q16 | KFA / SATUSEHAT access | **Deferred to [P]** | Not needed while patients are members only; local `obat_ref` in [M]; enabled per facility serving the general public (§15.8.2) |
| Q17 | ICD-10 edition | **Decided** | WHO ICD-10 2019 |
| Q18 | ICD-9-CM source and license | **Mostly resolved** | CMS final release v32 (US-government work, generally public domain); confirm national edition need for [P] (§15.8.3) |
| Q19 | Region dataset vs latest Kepmendagri | **Accepted** | Use the maintained open dataset; re-check yearly (§15.8.4) |
| Q20 | LLM cost per clinic per month and the budget cap | Open | Measure during [L]; set `SEDIA_LLM_MODEL` and the cap (§14.8.1) |
| Q21 | WhatsApp Business Platform cost and template approval for automatic notifications | Open, [P] | Decide before [P] (§15.8.5) |
| Q22 | Default ICD-10 → disease-group mapping | **Accepted** as default | Adjustable per clinic (§14.2) |
| Q23 | Substitution class mapping (ATC level 4) and allergy exclusion | **Accepted** as default | Adjustable per clinic (§14.6.4) |
| Q24 | Nurse authority to give obat keras under delegation; form of the standing order | [PERLU SETUJU] regulation | Pharmacist advisor / current regulation before [M] (§7.8.2) |
| Q25 | Subscription price points, minimum monthly fee, and free tier for very small UKK | Open | Team + supervisor (Q13) |
| Q26 | Is the LLM call (Tanya laporan, narrative paragraph) an "outbound send" blocked in Mode data contoh (§7.8.3)? | **Decided** (Fariq, 2 Nov 2026) | Allowed: only the question, template catalog, and non-identifying clinic metadata are sent (§14.0 P6). WhatsApp, email, SATUSEHAT stay blocked |
| Q27 | LLM provider fixed to Claude (§9.2, §14.8.1)? | **Decided** (Fariq, 2 Nov 2026) | Switchable by env: `SEDIA_LLM_PROVIDER` = `anthropic` (default) or `openai_compat`, plus model/base URL/key. Same guards and eval set (§14.8.5) for every provider |
| Q28 | How is offline shown at the final without the test-only internet toggle (§13.1)? | **Decided** (Fariq, 2 Nov 2026) | Run the [M] clinic-server Compose on a laptop and disconnect Wi-Fi for real; real connectivity detection + outbox built from [L] |
| Q29 | Which purchase price values stock (`nilai_berisiko`, `nilai_stok`): `batch.harga_beli` per batch (§7.3 says per batch); `obat.harga_beli_acuan` only as fallback when a batch has none | [ASUMSI] | team |
| Q31 | The mockup has no sign-in screen | [ASUMSI] | Mockup has no sign-in screen; built minimal from design-system classes (`.card`, `.field`, `.btn.pri`, `.note.n-bad`), designer to confirm. After sign-in go to `/stok` until Hari ini exists (Rencana 3) |
| Q32 | Catatan aktivitas `jenis` for stock movements §7.6 does not list (`pemusnahan`, `keluar_ruang`) | [ASUMSI] | Add two jenis: "Pemusnahan" and "Keluar ruang periksa"; all other mutations map to existing §7.6 jenis |
| Q33 | §7.6 has no jenis for automatic batch status changes (Kedaluwarsa at ED, Perlu dipakai dulu) | [ASUMSI] | Add jenis "Status batch", written by Sistem (pengguna null), one row per batch whose status actually changes |
| Q34 | Catatan aktivitas `jenis` for loading Mode data contoh (backdated history bypasses per-mutation audit) | [ASUMSI] | Add jenis "Data contoh"; one row "Data contoh dimuat" per seed, pengguna null |
| Q35 | Sign-in resolves the clinic by username, but usernames are unique per clinic only | [ASUMSI] | Single clinic for now: sign-in needs exactly one active account with that username across clinics, else the generic MASUK_GAGAL. Multi-clinic sign-in (clinic code or subdomain) in [P] |
| Q36 | Client IP for the sign-in limit (20 failures / 15 min) | [ASUMSI] | With `SEDIA_TRUST_PROXY=1`: `x-real-ip`, else the rightmost `x-forwarded-for` entry. Next route handlers expose no remote address, so otherwise "unknown": no per-IP limit, a global cap of 300 failures / 15 min instead. Deploy behind the TLS proxy with the variable set |
| Q37 | Rate-limited sign-in attempts (429) and attempts during an active account lock are not individually audited | [ASUMSI] | Prevents log flooding. The lock itself writes one catatan row at lock time; attempts that fail validation write a `percobaan_masuk` row only; 429 writes nothing |
| Q38 | "Lapor rusak / ED" (§5.12) arrives in Rencana 7; the Stok hero action exists earlier | [ASUMSI] | Button shown but disabled with tooltip "Segera tersedia" (mockup has no disabled text) |
| Q39 | §15.6 has no code for an unknown id (e.g. Kartu stok of a missing obat) | [ASUMSI] | Add `TIDAK_DITEMUKAN` (404, "Data tidak ditemukan.") |
| Q40 | Stok page "Pakai dulu" note when the user may not see rupiah (lembaga clinic without `lihat_rupiah`, §11.6) | [ASUMSI] | The total is removed from the sentence: "Obat ini akan kedaluwarsa sebelum terpakai jika pemakaian seperti biasa. Pesanan obat yang sama ditahan otomatis." Status "Perlu dipakai dulu" stays. Copy to confirm with the designer |
| Q41 | Where does visit history come from before `kunjungan` exists? | [ASUMSI] | From `riwayat_kunjungan` (import format §14.2) until `kunjungan` exists in Rencana 3; AI-1 will then union both |
| Q42 | How is `agg_pemakaian_harian` filled before Rencana 3? | [ASUMSI] | `keluar_pelayanan` from `mutasi_stok` `keluar_resep`+`keluar_ruang`; the substitution / unmet columns stay 0 until Rencana 3 |
| Q43 | What interval is used when too few backtest residuals exist? | [ASUMSI] | Up to 12 unscored warm-up origins before the scored ones seed the conformal quantiles (no leakage); only if fewer than 12 residuals exist even then, ±15% of ŷ, labelled "perkiraan kasar" |
| Q44 | `hari_buka` without per-day opening hours | [ASUMSI] | Mon–Sat minus `kalender_kejadian.tutup` days |
| Q45 | No model inside the 0.70–0.90 coverage band | [ASUMSI] | Skip rule 1, apply rules 2–5 to all eligible |
| Q46 | Who owns the batch sweep | [ASUMSI] | Worker schedules it (03:10, hourly, at start-up); web endpoint runs the single TS §7.3 implementation; `job_run` owner = first klinik |
| Q47 | Policy simulation parameters not in §14.5 | [ASUMSI] | Orders on day 1 monthly; pack multiple 10; cadangan 0.6 × lead time |
| Q48 | Perkiraan page "Dasar" line and its empty-state sentence need the months of data | [ASUMSI] | `bulanData` = whole months from the first aggregated week to the end of the last (§14.10 wording: "Dasar: {n} bulan data klinik + kalender kejadian. Model terpilih lewat uji ulang data lama."); the mockup's "(musim hujan mulai Nov)" and "Angka contoh" lines are dropped. The "Impor data Excel lama" button is disabled until Rencana 8 |
| Q49 | Which baseline must a model beat by ≥ 10% (§14.5 rule 3)? | [ASUMSI] | The better simple baseline, min(WAPE snaive, WAPE ma); if snaive is ineligible, ma (rule 4) |
| Q50 | How is AC-AI-4 measured? | [ASUMSI] | AC-AI-4 measured over seeds 42–46 (≥80% simple picks, majority per seed) because one 26-origin backtest on stationary data picks glm/gbq for ~1 group in 6 by noise; team to confirm the AC reading |
| Q51 | Does the policy simulation include urgent orders? | [ASUMSI] | Policy simulation: SEDIA replay includes urgent (mendesak) orders when a line would be HARUS between monthly orders; old method orders monthly only, as the clinic's stated rule |
| Q52 | What supplier fill rate does the policy simulation assume? | [ASUMSI] | 92% of the ordered quantity arrives, for both policies: the mean of the synthetic generator's 88–96% fill range |
| Q53 | Hijri events (Ramadan, Idul Fitri, Idul Adha) move ~11 days a year; a row with `berulang = true` is shifted by Gregorian years (§14.3 `kalender_diperluas`), and next year's dates depend on someone typing them | Open | Proposal: the platform fills the yearly dates (SKB libur nasional / Kemenag) and `berulang` is refused for Hijri kinds. Pondok academic holidays often follow the Hijri calendar too |
| Q54 | Idul Fitri and Idul Adha have no event kind of their own (they fall under `libur_nasional`), but mudik moves visits in opposite directions for city and home-town facilities | Open | Decide after real data shows the effect; until then `libur_nasional` |
| Q55 | Can patterns learned across facilities (e.g. "Ramadan ×1.2 for Lambung") seed a new facility before it has 12 months of data (§14.6.3)? | Open, research | Needs weekly usage per group from ≥ 5–10 facilities first to check whether the effects really agree. Only with opt-in consent, aggregates only (no patient data), a minimum number of facilities per shared pattern, and no facility able to see another's volumes (UU PDP 27/2022) |
| Q56 | Importing old usage (LPLPO, register books, Excel/SIMRS exports) shortens the 12-month wait the most; import is planned for Rencana 8 | Open | Team: consider moving the usage-history import earlier |
