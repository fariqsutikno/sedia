# SEDIA — Spec set for AI build agents (start here)

| | |
|---|---|
| Product | **SEDIA** — kendali obat & uang klinik pratama (AI-assisted clinic management) |
| Version | Spec set v1.2 · 2 November 2026 (v1.1 + facility profiles, data mode, answered open questions) |
| Owner | Tim "ammar jangan kebanyakan nyawit" (Fariq — lead developer) |
| Pilot | UKK STDI Imam Syafii Jember (registered as *klinik pratama*) |
| Target users | Klinik pratama, UKK of schools / pondok pesantren / campuses (including UKK run by **one nurse only**), and later clinics serving the general public. One codebase; behavior is driven by the **facility profile** (§7.8). |
| Visual & behavioral reference | Mockup v15: https://claude.ai/artifact/L61AsAhdjYRciX3Qe1wPKq (also commit the file as `docs/mockup/sedia-mockup.html`) |
| Design system | v2, copied in `design-system/` (README.md brand book, komponen.md components, pola-layar.md screen patterns, tokens.json). Online: https://claude.ai/artifact/JDQ28qVPDwQLevGzwSimU1. Tokens also in §9.6. |
| Language rule | Technical sections in English. Every UI string, status name, and user quote is in **Bahasa Indonesia** and must be copied as written. |

---

## 0. How to use this spec set

You are an agent building SEDIA. Read this section before anything else.

### 0.1 Source of truth (in this order)
1. **These documents' rules**: §7 data, formulas, and statuses; §8 settings; §11 Do not. If the mockup contradicts these, the PRD wins.
2. **The mockup** for everything visible: layout, component shape, copy, menu order, which buttons exist, what each button does, empty and error states, and responsive behavior. **Build the screens to match the mockup.** That covers screens, text, order, and interactions. Do not redesign, rename, reorder, or "improve" anything that §13.3 does not list.
3. **Design system** (`design-system/`) and tokens (§9.6) for color, type, radius, spacing, component rules, and screen patterns. Where it differs from the mockup, the mockup wins for looks.

### 0.2 Mockup parity rule
- Every page, tab, dialog, drawer, filter, toast, and empty state in the mockup must exist in the app with the same copy and behavior. The only exceptions are the items in §13.1 (test-only, remove) and §13.2 (simulated, replace with a real implementation).
- Every number in the mockup is **example data**. Never hard-code it. Every figure on every screen is derived from stored data with the formulas in §7.3.
- Where the mockup shows a toast saying "Mockup: …", the PRD defines the real behavior (§13.2).

### 0.3 Phase tags
Every feature carries a tag. Build in tag order and never let a later phase block an earlier one.

| Tag | Name in UI (internal only) | Meaning |
|---|---|---|
| **[L]** | Demo lomba | Medicine flow end to end + AI + 2–3 anti-fraud guards. Required for the competition demo. |
| **[M]** | MVP pilot | Everything needed to run the pilot clinic daily: registration, queue, cashier, payers, settings. |
| **[P]** | Produk | Sellable product: multi-clinic, live SATUSEHAT, full reports, real exports, vendor operations. |

The small "Demo lomba / MVP pilot / Produk" label next to page titles in the mockup is for the team only. **Do not ship it** (§13.1).

### 0.4 Conventions in this document
- `code` = identifiers, table and field names.
- "Quoted text" = exact UI copy. Copy it character for character.
- **[SPEK]** = follows the *Spesifikasi SIMRS Sederhana* (business-rule reference, principles P1–P6).
- **[PERLU SETUJU]** = deviates from that spec and needs sign-off before the [P] build (§12).
- **[ASUMSI]** = not yet validated with real users (§12).

### 0.5 Document map

| File | Sections | Read when you are building… |
|---|---|---|
| **00-README.md** (this file) | §0 How to use, §11 Do not | Always, first |
| 01-product.md | §1 Summary · §2 Users · §3 Vocabulary · §4 JTBD → feature → menu | Anything (vocabulary is mandatory for all UI text) |
| 02-flows.md | §5 Per-task flows (22 flows incl. partial, cancel, wrong input, one-nurse service §5.22) | A feature end to end |
| 03-ui-pages.md | §6 App shell, page specs, states · §13 Mockup reference, parity exceptions, polish backlog, build order, seed and e2e list | Any screen |
| 04-data-rules.md | §7 Data model, formulas, statuses, Temuan rules, numbering, facility profiles & data mode (§7.8) · §8 Settings and defaults | Database, business logic, any number on screen |
| 05-tech.md | §9 Constraints, stack, deployment/offline, AI summary, security, design tokens, performance, FHIR | Infrastructure, auth, styling |
| 06-ai-spec.md | §14 AI build spec: data pipeline, features, models, backtest, synthetic data, versioning, monitoring, substitution and Temuan engines, LLM templates, prompts and evaluation | Forecasting, Usulan, Temuan, Tanya laporan |
| 07-api-spec.md | §15 API spec: conventions, endpoint catalog with permissions, examples, error codes, realtime, external integrations, clinic↔cloud sync | Backend, frontend data calls, integrations |
| 08-acceptance.md | §10 Acceptance criteria | Testing and done-checks |
| 09-open-questions.md | §12 Assumptions and open questions | Before deciding anything not covered |
| 10-saas-operator.md | §16 SaaS operation: tenant isolation (RLS, kode klinik), operator roles, tenant lifecycle, pricing per visit, Koin AI, invoices, time-limited support access [P] | Multi-clinic, operator console, billing |
| design-system/ | Design system v2: brand book, components, screen patterns, tokens | Any component or layout |
| referensi/analisis-ux.md | UX analysis (why decisions were made), Indonesian | Background only; not a build rule |
| PROMPT-SERAH-TERIMA.md | Ready-to-paste handoff prompt for a build agent (Indonesian) | Starting a new agent |

**Reading order for a feature task:** README → 01 §3 (vocabulary) → the flow in 02 → the page in 03 → the rules in 04 → the endpoints in 07 → the acceptance criteria in 08. Add 06 for anything AI.

**Cross-references:** "§7.3" means section 7.3 in whichever file holds §7 (see the map). Section numbers never change between versions; new sections get new numbers.

**Mockup file:** keep `docs/mockup/sedia-mockup.html` next to these files.

## 11. Do not

1. **No "Hapus" anywhere** for transaction or master data, for any role including admin and superadmin. Use Batalkan (reason), Koreksi (new version), Nonaktifkan.
2. **No technical terms in the UI** (see the right column of §3): no "inventory", "forecast", "dispense", "approve", "SKU", "RBAC", "sync error", stack traces, or HTTP codes.
3. **No feature without a JTBD** in §4.
4. **No unexplained numbers.** Every suggestion shows its reason and its basis ("Dasar hitung"), and a way to see the calculation.
5. **No numbers copied between pages or hard-coded.** Every figure is computed from stored data with §7.3 (one source).
6. **No secret data without permission.** Rupiah is hidden in `lembaga` mode for staff without `lihat_rupiah`, and the API must not return it. Clinical content is for clinical roles only. No patient identity is sent to the LLM.
7. **No self-approval** (pengaju ≠ penyetuju), and no admin editing their own permissions.
8. **No free stock decrease.** Stock leaves only via dispensing, ruang periksa issue, supplier return, quarantine/disposal, or approved count adjustment.
9. **No AI output without the disclaimer**, and no AI acting on its own: SEDIA suggests, people decide. No auto-ordering and no auto-substitution.
10. **No LLM-generated SQL** against production data and no numbers written by the LLM into reports.
11. **No editing of locked records** (issued invoice, closed shift, locked count, past transactions). Use correction documents.
12. **No client-side clock** for transaction timestamps.
13. **No native browser dialogs** (`alert`, `confirm`, `prompt`). Use in-page dialogs.
14. **No emoji** in the UI; use the icon set.
15. **No star icon for pins**: the pin icon only ("Sematkan").
16. **No visual redesign** beyond the mockup and §13.3. Do not change copy, colors, radii, order, or grouping on your own initiative.
17. **No shipping of test tooling** (§13.1).
18. **No word "kecurangan" as a verdict.** Only "Ada kemungkinan kecurangan." with "Belum tentu kecurangan".
