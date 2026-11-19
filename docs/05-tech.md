# SEDIA PRD — Technical constraints, stack, security, tokens

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 9. Technical constraints and proposed stack

### 9.1 Hard constraints
- **Primary devices**: laptop/desktop at the counter; tablet in the exam room; **owner on phone**. Support the latest 2 versions of Chrome, Edge, Safari, Firefox; Android Chrome ≥ 2 years old.
- **Service never stops on internet loss** (J17).
- **Indonesian only** for v1 UI (keep strings in a resource file for later).
- **Regulatory**: UU PDP (personal data protection); medical-record rules (RME; retention period to be verified, likely ≥ 25 years) **[ASUMSI]**; pharmacy rules for SP types and OOT/narkotika/psikotropika/prekursor; SATUSEHAT credentials are issued per registered facility, so live sending is [P] and only for facilities with "Layanan untuk pasien umum" on (§8). UKK serving only students/santri/members run without SATUSEHAT.
- **Reference data**: local medicine dictionary `obat_ref` (KFA codes added in [P]), ICD-10 (**WHO 2019**, the last ICD-10 release), ICD-9-CM (procedures, CMS final release, §15.8.3), Kepmendagri region codes.
- **No distributor API exists**: orders go out via a WhatsApp deep link + PDF; distributor APIs are roadmap.

### 9.2 Proposed stack (proposal; the team may replace it without changing behavior)
| Layer | Proposal | Why |
|---|---|---|
| Web app | Next.js (App Router) + TypeScript; server actions/route handlers; CSS variables from §9.6 (Tailwind allowed if mapped to tokens) | One codebase for UI + API, easy for AI agents |
| Database | PostgreSQL 16 + Drizzle ORM (or Prisma) with migrations | Relational integrity, row-level security for multi-clinic |
| Worker | Python 3.12 service (FastAPI + APScheduler): nightly forecast, backtest, Temuan rules, outbox sender | statsmodels / LightGBM ecosystem |
| Files | S3-compatible storage (MinIO on the clinic server, cloud bucket in the cloud) | Invoice photos, signatures, PDFs. **Dibangun (foto nota):** driver sistem berkas di folder `SEDIA_DATA_DIR` (bawaan `./data`, di-.gitignore), satu modul `web/src/server/penyimpanan/berkas.ts` (`simpanBerkas`/`bacaBerkas`); pindah ke S3/MinIO = mengganti isi dua fungsi itu. Foto dibaca lewat rute berhak akses, bukan URL publik. |
| PDF / Excel | Server-side HTML→PDF (Playwright) / exceljs | Letterhead SP, invoices, reports |
| Auth | Session cookies; argon2id for passwords and PIN; per-clinic encryption keys | |
| LLM | Claude API, only for Tanya laporan intent mapping and the "Kenapa bulan ini berbeda" paragraph composed from structured reasons | Grounded, low-risk use |
| Tests | Vitest (formulas, with the mockup fixtures) + Playwright e2e (the 22 tasks in §13.5) | |

### 9.3 Deployment and offline topology
- **[L] demo**: one cloud deployment; offline is simulated with a toggle (as in the mockup) plus the outbox queue really working.
- **[M] pilot**: a **clinic server** (mini PC on the LAN, Docker Compose: app + Postgres + worker + MinIO) is the source of truth for that clinic. Devices reach it over the LAN, so internet loss does not affect service. Outbound sends (SATUSEHAT, WhatsApp, email, cloud backup) use the `antrean_keluar` outbox and retry with backoff.
- **Cloud mirror**: an encrypted replica for owner remote access (read + approvals; approvals are queued back to the clinic server), off-site backup, and heavy compute. Conflict rule: the clinic server wins for transactions; approvals are commands applied in order.
- **Mode catat darurat**: a PWA with IndexedDB when the clinic server itself is down (§5.19).
- **[P] multi-clinic**: cloud multi-tenant with `klinik_id` + Postgres RLS. A clinic may choose cloud-only (no local server) and accept the internet dependency, with mode catat darurat as the fallback.

### 9.4 AI components and guardrails
Summary only. The full build spec (data pipeline, features, backtest, synthetic data, versioning, LLM prompts and evaluation) is in **06-ai-spec.md (§14)**. Endpoints and external integrations are in **07-api-spec.md (§15)**.

| Component | Method | Guardrail |
|---|---|---|
| Perkiraan kebutuhan | Per disease group, candidates: (a) seasonal naive, (b) moving average 4–8 weeks, (c) Poisson / negative binomial regression with calendar events + season, (d) gradient-boosting quantile. Pick by rolling-origin backtest WAPE with interval coverage 70–90%; if none beats (a) meaningfully, use (b). Recalibrate intervals with simple conformal. Runs **nightly**; screens read stored results (no inference latency on screen). | Group forecast is shown only as a reason. Correction factor clamped to ±50%. Accuracy card shows real backtest numbers. |
| Usulan pesanan | Deterministic formulas §7.3 using the forecast factor | Every line has a reason + a calculation drawer the pharmacist can check by hand |
| Obat pengganti | Rules over medicine attributes in `obat_ref` (KFA when available): same `zat_aktif + kekuatan + bentuk` → Sama isinya; same `kelas_terapi` → Beda isi | Never auto-substitute; Beda isi always needs approval |
| Temuan / Apresiasi | Rules + statistical baselines (§7.5) | Wording "Belum tentu kecurangan"; owner-only; marking logged |
| Tanya laporan | LLM classifies the question → `{template_kode, parameter}` from a whitelist (e.g. obat_terlaris_per_penjamin, biaya_per_kunjungan_penjamin, top_penyakit, risiko_ed). Server executes the template with the user's permissions. LLM output also gives the "Dipahami sebagai" sentence. | No free SQL; no patient identities to the LLM; permissions applied server-side; unknown → polite fallback |
| Narrative paragraph | LLM rewrites structured reasons into 2–3 sentences | Numbers inserted by code, not by the LLM; fallback template if the LLM fails |

**Every AI output on screen carries the disclaimer** (accent-colored, below the content, separated by a dashed line): "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada {tenaga kesehatan | pemilik klinik | apoteker}."

### 9.5 Security and privacy
- TLS everywhere (LAN too, via a local CA on the clinic server). Encryption at rest for sensitive columns (§7.1) and backups.
- PIN re-entry for: approvals, OOT dispensing, drawer close, price/tarif/account changes, data export.
- Read audit of medical records (`akses_rekam_medis`). Clinical content is visible only to clinical permissions (Pemeriksaan Kerjakan).
- Vendor/superadmin has **no** access to medical records without a recorded written permission from the clinic (UU PDP).
- Patient data export requires a special permission + PIN + a log entry.
- Rate-limit login; lock after 5 failed PIN attempts for 5 minutes; notify the owner.

### 9.6 Design tokens (from the mockup `:root`)
```css
--surface-100:#EDF4FF; --surface-0:#FFFFFF; --surface-200:#EEF3FA; --line:#E1E8F2; --line-strong:#8A9AB0;
--ink:#14233A; --ink-muted:#516178;
--primary:#1F6FEB; --primary-hover:#1858C4; --primary-ink:#1553B8; --primary-2:#2FA8F5; --on-primary:#FFFFFF; --primary-tint:#E6F0FF;
--hero-a:#1F6FEB; --hero-b:#2FA8F5;
--accent:#0E7369; --accent-tint:#E2F3F1;          /* ONLY for SEDIA suggestions / AI */
--success:#1A7239; --success-tint:#E3F3E8; --warning:#8A5300; --warning-tint:#FFF2D9;
--danger:#B3261E; --danger-tint:#FCE8E6; --neutral-status:#5B6875; --neutral-tint:#ECEFF2;
--radius-sm:6px; --radius-md:12px; --radius-lg:18px; --radius-xl:22px;   /* pill radius only for chips/badges */
--shadow-card:0 1px 2px rgba(20,50,100,.04),0 4px 16px rgba(20,50,100,.06);
--shadow-overlay:0 12px 32px rgba(20,50,100,.16);
--sans:"Manrope","Segoe UI",system-ui,sans-serif;   /* weights 400–800 */
--mono:"IBM Plex Mono",ui-monospace,Menlo,monospace; /* codes, numbers in tables */
body: 14px/22px
```
Rules: buttons radius 12 px, no wrap, height ≥ 40 px; card headers tinted; status colors always paired with text; icons are line icons 1.7 stroke. The dark theme exists in the design system tokens but is **not** in v1 scope (§13.3). Icons and illustrations: use the slot names below so the designer's assets drop in without code changes.
- Icon slots (18): `ikon/hariini`, `ikon/pasien`, `ikon/antrean`, `ikon/periksa`, `ikon/resep`, `ikon/kasir`, `ikon/tagihan`, `ikon/perkiraan`, `ikon/usulan`, `ikon/persetujuan`, `ikon/pesanan`, `ikon/terima`, `ikon/stok`, `ikon/opname`, `ikon/laporan`, `ikon/catatan`, `ikon/pengaturan`, `ikon/cara` (→ rename to `ikon/bantuan`). Utility icons: search, filter, x, pin, laci, chev, alert, cek. Format: 24×24 SVG, `currentColor` stroke.
- Illustration slots (4): `sapaan` (132×92), `pesanan_kosong` (120×84), `perkiraan_belum` (120×84), `pasang` (132×92).

### 9.7 Performance
- Page interactive < 2 s on a clinic laptop over the LAN; search results < 300 ms for 50.000 patients / 2.000 medicines.
- Nightly jobs finish before 05.00 for 3 years of data.
- Forecast and usulan screens read precomputed tables only.

### 9.8 Interop payloads (FHIR R4, SATUSEHAT profile) [M store, P send]
Store data ready to map: Patient (NIK identifier), Encounter (kunjungan), Condition (ICD-10), Procedure (ICD-9-CM), MedicationRequest / MedicationDispense (KFA code), Organization/Location. Keep a `kirim_satusehat.payload` snapshot per send. Example skeleton:
```json
{ "resourceType": "Condition",
  "clinicalStatus": {"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},
  "code": {"coding":[{"system":"http://hl7.org/fhir/sid/icd-10","code":"K30","display":"Dyspepsia"}]},
  "subject": {"reference":"Patient/{ihs_number}"},
  "encounter": {"reference":"Encounter/{encounter_id}"} }
```

