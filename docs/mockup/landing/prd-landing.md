# SEDIA PRD — Landing page and tracker (Pelacak)

> Companion to the SEDIA spec set (`docs/00-README.md`). Builds on §16 (`docs/10-saas-operator.md`). Research and audit: `riset-landing.md` (same folder). Visual and behavioral reference: `landing.html` (same folder).
> Technical sections in English. All UI copy, vocabulary, and status names are in Bahasa Indonesia and must be copied as written. Tag: **[P]**.

## 1. Summary

**Problem.** SEDIA is sold sales-led (§16.0). At exhibitions and competitions, visitors include real buyers (clinic owners, foundation admins, nurses) and non-buyers (judges, students). The team needs non-buyers to try SEDIA without friction, and buyers to leave a contact the team can follow up.

**Primary user.** Clinic owner or foundation admin who decides the purchase, first meeting SEDIA on a phone after scanning a booth QR. **Secondary:** nurse/pharmacist who forwards the link; competition judge; SEDIA sales team (tracker user).

**Positioning (revised 18 Nov 2026).** Headline: "SIM klinik lengkap, dibantu AI." SEDIA is first a complete SIM klinik; AI is the hook, explained after the hero in plain, non-anthropomorphic language (no "ikut berpikir", "rekan kerja AI"). Medicine is one topic among many, not the lead. Partner pharmacy sync ("Apotek mitra") is shown as *Segera hadir*. Every AI claim must match behavior in §14 and the honest-evaluation rule (§14.0.5).

**Expected outcome.**
- 4 of 5 test visitors describe SEDIA in their own words within 10 seconds of the hero.
- Visitor reaches the sample clinic in ≤ 2 taps with no form.
- A buyer submits the demo request in ≤ 1 minute.
- Sales sees every request in the tracker within 1 minute, with source and status.

## 2. User profile

See `riset-landing.md` Tahap 1. All profiles are **[ASUMSI]** until tested with the "Cara mencoba" guide in the mockup.

## 3. User vocabulary

**All UI text MUST use the left column. Do not translate.** The app vocabulary in §3 (`docs/01-product.md`) also applies.

| Use (UI) | Never use |
|---|---|
| SIM klinik | SIMRS, ERP, platform kesehatan |
| Dibantu AI, SEDIA ikut menghitung | AI-powered, machine learning, model prediksi |
| Coba sekarang | Live demo, sandbox, free trial |
| Klinik contoh, Mode data contoh | Dummy, demo tenant |
| Ajukan demo untuk klinik Anda | Request demo, sign up, daftar |
| Konsultasikan harga | Contact sales |
| Gabung daftar tunggu | Join waitlist, pre-order |
| Apotek mitra, Segera hadir | Marketplace, coming soon |
| Pay as you go, bayar sesuai kunjungan pasien | per transaksi |
| Pelacak, Kunjungan landing, Mencoba klinik contoh, Pengajuan demo | Analytics, traffic, leads, funnel, conversion rate |
| Sumber | UTM, channel, referrer |
| Baru · Dihubungi · Demo dijadwalkan · Masa coba · Berlangganan · Tidak lanjut | New, contacted, qualified, won, lost |

## 4. JTBD → feature → section

| Job | Feature | Section / page | Success measure |
|---|---|---|---|
| L1 understand in 10 s | AI-first headline + subline naming facility types + app screenshot | Hero | 4/5 testers explain correctly |
| L2 try without a form | "Coba sekarang" → role picker → sample clinic | Hero, nav, form, final CTA | ≤ 2 taps |
| L3 trust control of medicine and money | Bento "Kenapa SEDIA" with real rules (no delete, maker ≠ checker) | Kenapa SEDIA | Tester names one mechanism |
| L4 fits a small facility | Facility strip + "Untuk siapa" cards | Untuk siapa | UKK tester finds it ≤ 20 s |
| L5 price model | "Gratis 1 bulan untuk semua fasilitas" as the lead, then two schemes: klinik = Pay as you go (per transaksi pasien), lembaga = Langganan; "Harga diumumkan saat peluncuran"; 4 steps (daftar tunggu → dikabari → uji coba 1 bulan → pilih lanjut atau tidak) | Cara bayar | Tester explains model and what happens after the trial |
| L10 pharmacy partner interest | "Apotek mitra — Segera hadir" diagram + "Daftarkan apotek Anda" | Apotek mitra | — |
| L6 data safety | Four rules from §16.2, §16.8, §9.5, §14.0.6 | Keamanan data | Found ≤ 30 s |
| L7 request demo | 5 fields + consent, success screen | Ajukan demo | ≤ 1 min |
| L8 forward to boss | "Bagikan ke WhatsApp" | Footer | — |
| L9 judge sees innovation | "SEDIA ikut menghitung" section second, honest-evaluation sentence | Dibantu AI | Judge names one differentiator in 2 min |
| T1 channel performance | KPIs, funnel, per-source table, daily chart | Pelacak | Read without help |
| T2 follow up | Recent requests with status and WhatsApp button | Pelacak | Request visible ≤ 1 min |

## 5. Flows

### 5.1 Visitor from booth QR
1. QR encodes `https://<domain>/?sumber=pameran-<acara>`. Landing loads; one **kunjungan** event is recorded for this visitor-day (§7.2).
2. Because `sumber` starts with `pameran-`, the yellow offer strip shows: "Khusus pengunjung pameran: bulan pertama bebas dipakai tanpa biaya set up bila mengajukan demo sampai {tanggal}." Offer text and end date come from settings (§8).
3. Visitor reads the hero, scrolls, or presses **"Coba sekarang"**.

### 5.2 Coba sekarang
1. Dialog "Masuk ke klinik contoh sebagai": Bu Sari (Pemilik klinik pratama) · Rina (Apoteker + Kasir) · Ns. Laila (Perawat tunggal UKK pondok) · dr. Andi (Dokter).
2. Choose → one **coba** event (first per visitor) → the real app opens in the shared sample tenant (`mode_data = contoh`, §7.8.3), signed in as that fixture person, read-only for destructive actions (see 5.2a).
3. The yellow ribbon under the top bar reads "Mode data contoh · data ini tidak nyata" plus the link **"Mau lihat dengan data klinik Anda? Ajukan demo"**. The link returns to the landing form and marks the request `jalur = pita`.
- **5.2a Shared tenant safety.** The sample tenant is reset nightly from seed. Actions that would ruin the demo for others (cancel all queue, change packages/settings, imports) return "Di klinik contoh, bagian ini hanya bisa dilihat." If sample data is still found damaged during the day, switch to one sample tenant per visitor (copy of seed, expires after 24 h) — not before.
- Nothing is sent outside in `contoh` mode (WhatsApp, email, SATUSEHAT disabled, §7.8.3).

### 5.3 Ajukan demo
1. Fields: "Nama Anda", "Nomor WhatsApp", "Nama klinik atau lembaga", "Jenis fasilitas" (Klinik pratama / UKK sekolah, pesantren, atau kampus / Pos kesehatan perawat / Apotek / Lainnya), "Kunjungan pasien per bulan" (Kurang dari 100 / 100–300 / 300–1.000 / Lebih dari 1.000 / Belum tahu), consent checkbox "Saya bersedia dihubungi tim SEDIA lewat WhatsApp tentang demo dan penawaran. Data saya tidak dibagikan ke pihak lain."
2. **"Ajukan demo"** → server validates → creates or updates a `prospek` row (§7.1) → success screen: "Terima kasih, {nama}." + "Pengajuan untuk {fasilitas} sudah kami terima. Tim SEDIA akan menghubungi {nomor} lewat WhatsApp dalam 1 hari kerja." + "Coba klinik contoh sambil menunggu" / "Ajukan untuk fasilitas lain".
3. Sales gets a notification in the operator console (and optionally a WhatsApp/email to the sales group).

**Wrong input / edge cases**
- WhatsApp number: digits only after stripping spaces, `-`, `+`; `62…` normalized to `0…`; must match `^08\d{8,11}$`. Error: "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890."
- Empty required field → inline error under that field, focus moves to the first wrong field. No native browser dialogs (§11.13).
- Consent unchecked → not sent; message "Centang persetujuan dihubungi agar tim SEDIA boleh menghubungi Anda."
- Same number within 30 days → no new prospect; the existing one gets `jumlah_pengajuan + 1`, `terakhir_mengajukan_pada` updated, and its status goes back to "Baru" if it was "Tidak lanjut". The tracker shows "Mengajukan 2 kali".
- Spam: honeypot field + rate limit 5 requests per IP per hour; silently accepted but not stored when the honeypot is filled.

### 5.4 Booth tablet (`?sumber=pameran-<acara>&stan=1`)
- No kunjungan events (one tablet = many people; it would distort counts).
- Each "Coba sekarang" press counts as a new coba.
- The form shows "Mode tablet stan: diisi oleh penjaga stan bersama pengunjung…", records `jalur = stan`, and resets after each submit with a toast instead of the success screen.

### 5.5 Sales reads the tracker
1. Operator console › **Prospek** (Sales & Onboarding, Super Admin; §16.3). Period: Hari ini · 7 hari · 30 hari · Semua. Source filter.
2. Reads the four numbers and the sentence "Dari 100 kunjungan, X mencoba klinik contoh dan Y mengajukan demo."
3. Opens the newest "Baru" request → **"Hubungi"** opens WhatsApp with a prepared opening message → sets status "Dihubungi". Every status change is logged in `catatan_operator` (§16.13).
4. When a prospect becomes a tenant (§16.4 "Buat tenant"), the prospect is linked (`prospek.klinik_id`) and its status set to "Masa coba".

## 6. Page specs

### 6.1 Landing (`/`)
Order (revised 28 Nov 2026, waitlist focus — one ask: "Gabung daftar tunggu"): floating nav · slim exhibition strip (conditional) · hero "SIM klinik lengkap, dibantu AI." + note "SEDIA belum diluncurkan penuh. Pendaftar daftar tunggu mendapat kabar paling awal." · **Yang dihitung SEDIA** (4 concrete abilities as tabs: Stok obat, Antrean, Kas, Laporan; no day/time storytelling) · dark full-width band "Diuji dengan data nyata" (47 / 8 / 3) · **Dari pasien datang sampai laporan bulanan** (tabs + one large app screen) · Untuk siapa (3 open columns, each with "Gabung sebagai …" that prefills Jenis fasilitas) · Data pasien tetap milik klinik (5 rules) · Cara bayar (lead "Gratis 1 bulan untuk semua fasilitas" + "Sudah termasuk" list; then "Setelah uji coba": Pay as you go for klinik, Langganan for lembaga; note "Harga diumumkan saat peluncuran. Pendaftar daftar tunggu tahu lebih dulu."; then 4 numbered steps) · waitlist form · Tanya jawab · footer. "Kenapa SEDIA" and the closing CTA section were removed (repeated the same message). No section labels above headings.

**CTA mode (setting `mode_cta`, one source for every label):**
| | `daftar_tunggu` | `coba_demo` |
|---|---|---|
| Primary (nav, hero, closing) | Gabung daftar tunggu | Coba sekarang |
| Secondary link | Coba sekarang | Ajukan demo untuk klinik Anda |
| Form | In this order: "Nama Anda", "Nama klinik", "Jenis klinik" (Klinik pratama / UKK sekolah, pesantren, atau kampus / Pos kesehatan perawat / Lainnya), "Nomor WhatsApp", "Kota"; all required; consent. Reason to join: "kabar paling awal saat SEDIA diluncurkan penuh". No setup-fee incentive (setup is free for everyone). | 5-field demo form (§5.3) |
| Success | "Terima kasih, {nama}. Anda sudah masuk daftar tunggu." + who contacts and when | §5.3 success |
Waitlist entries are `prospek` rows with `jalur = daftar_tunggu` and count as Pengajuan.
- Motion: only glanceable content auto-moves (hero notification, AI carousel); pause on hover/focus/touch; `prefers-reduced-motion` → static. Body text 18 px (17 px phone), no landing text < 14 px.
- Every AI output example carries the §9.4 disclaimer: "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan."
- The app screenshot and module screens are built from real components or real screenshots of the sample tenant. Numbers in them are sample data and must look like it (ribbon "Mode data contoh").
- No partner logos, testimonials, or the pilot clinic's name until written permission exists (Q-L3).
- Style: SEDIA palette (primary blue, teal only for what SEDIA computes, status colors), Manrope + IBM Plex Mono, soft atmospheric gradient background, glass cards, floating nav. No emoji. Contrast ≥ 4.5:1 for all text (white text never on the light gradient end).
- Responsive: no horizontal scroll at 390 px; floating cards hidden below 900 px; the app sidebar hidden below 900 px.

### 6.2 Pelacak (operator console › Prospek)
- KPI cards: **Kunjungan landing** (unique visitor-days), **Mencoba klinik contoh** (+ % of visits), **Pengajuan demo** (+ % of visits), **Pengajuan dari pameran** (+ % of requests).
- Funnel bars + sentence. Daily visits for the last 14 days, split pameran / sumber lain. Per-source table (Kunjungan, Mencoba, Pengajuan, Per 100 kunjungan). Recent requests (25 per page, newest first): Waktu, Nama + nomor, Fasilitas + jenis, Kunjungan/bulan, Sumber + jalur (Landing page / Pita klinik contoh / Penjaga stan), Status (select), "Hubungi".
- States: empty period → "Belum ada data pada periode ini."; no requests → "Belum ada pengajuan pada periode ini. Pengajuan dari formulir landing page akan muncul di sini."
- Phone: tables become cards (label left, value right).
- Phone numbers are visible only to operator roles; never on any public page or export without Super Admin.

### 6.3 Mockup-only parts (remove in the real build)
The dark top bar (page switcher, "Simulasikan pengunjung baru dari", "Kosongkan simulasi peramban ini"), the "Cara mencoba" page, task banners, sample data generator, and `localStorage` storage. In the mockup, Pelacak numbers = deterministic sample data (30 days, fixed seed) + actions in this browser, labelled **"Simulasi"**.

## 7. Data model, formulas, statuses

### 7.1 Tables (operator side, outside tenant RLS — §16.12)

| Table | Fields | Notes |
|---|---|---|
| `kejadian_landing` | id, waktu (server clock), jenis (`kunjungan` / `coba` / `ajukan`), sumber (text, lowercase, default `langsung`), pengunjung_id (random, first-party cookie, 1 year), stan (bool), peran (for `coba`), prospek_id (for `ajukan`) | Append-only. No IP stored after rate limiting; no third-party analytics |
| `prospek` | id, nama, wa (normalized), fasilitas, jenis_fasilitas, kunjungan_per_bulan, sumber, jalur (`landing`/`pita`/`stan`), izin_dihubungi_pada, status, jumlah_pengajuan, pertama_mengajukan_pada, terakhir_mengajukan_pada, ditangani_operator_id, klinik_id (nullable) | Unique active row per `wa` within 30 days |
| `prospek_status_riwayat` | prospek_id, dari, ke, oleh_operator_id, waktu, catatan | Append-only |

### 7.2 Formulas (one source; every number in Pelacak uses these)
```
kunjungan(periode, sumber) = count distinct (pengunjung_id, tanggal lokal) of kejadian jenis=kunjungan, stan=false
mencoba(periode, sumber)   = count distinct pengunjung_id of jenis=coba  (stan: every press counts)
pengajuan(periode, sumber) = count of prospek with terakhir_mengajukan_pada in periode (duplicates already merged)
per_100_kunjungan          = round(pengajuan × 100 / kunjungan); "–" when kunjungan = 0
sumber of a visitor-day    = the sumber of its first kunjungan event that day
```
Dates use the operator time zone (Asia/Jakarta).

### 7.3 Prospect statuses
`Baru → Dihubungi → Demo dijadwalkan → Masa coba → Berlangganan`, and any status → `Tidak lanjut`. A repeat request on `Tidak lanjut` returns to `Baru`. `Masa coba` is set automatically when a tenant is created from the prospect; `Berlangganan` when that tenant becomes `aktif` (§16.4).

### 7.4 Retention
Prospects that never became tenants and were not contacted in 12 months are anonymized (name, number, facility cleared; counts kept). The consent text promises no sharing with third parties.

## 8. Settings (operator console, Super Admin)

| Setting | Default |
|---|---|
| `mode_cta` (daftar_tunggu / coba_demo) | daftar_tunggu |
| Exhibition offer text and end date | "bulan pertama bebas dipakai tanpa biaya set up", 30 November 2026 **[ASUMSI]** |
| Promised response time in success copy | 1 hari kerja |
| Duplicate window | 30 days |
| Sample tenant reset time | 02.00 |
| Fixture people offered in "Coba sekarang" | Bu Sari, Rina, Ns. Laila, dr. Andi |

## 9. Technical constraints

- Landing is a public static-first page (no login), fast on 4G: LCP ≤ 2.5 s, no client framework needed beyond the form and event calls.
- Event endpoint `POST /landing/kejadian` and form endpoint `POST /landing/prospek` are public, rate-limited, CSRF-safe (same-origin), and never return other prospects' data.
- First-party cookie only; no third-party trackers, so no cookie banner is needed beyond a short notice in the footer **[ASUMSI — confirm with UU PDP review]**.
- Pelacak lives in the operator console (§16.10) behind operator auth with TOTP.

## 10. Acceptance criteria

- **AC-LP-1** Opening `/?sumber=pameran-x` twice on the same day from the same browser adds 1 to Kunjungan, under source "Pameran: x".
- **AC-LP-2** `&stan=1` adds no Kunjungan; a request submitted there shows jalur "Penjaga stan".
- **AC-LP-3** From the hero, a visitor reaches the sample clinic in 2 taps with no form; Mencoba increases by 1 (once per visitor).
- **AC-LP-4** Submitting with "12345" as the number shows the number error and stores nothing; "+62 812-3456-7890" is stored as `081234567890`.
- **AC-LP-5** Without consent, nothing is stored.
- **AC-LP-6** The same number twice within 30 days yields one prospect with "Mengajukan 2 kali", and Pengajuan counts 1.
- **AC-LP-7** A request appears in Pelacak within 1 minute with status "Baru"; changing status writes `prospek_status_riwayat` and `catatan_operator`.
- **AC-LP-8** All KPI, funnel, chart and table numbers for the same period and source agree (one formula set, §7.2).
- **AC-LP-9** No horizontal scroll at 390 px on Landing and Pelacak; all text ≥ 4.5:1 contrast.
- **AC-LP-10** Every AI example on the landing shows the §9.4 disclaimer; no landing copy claims automatic ordering or substitution.

## 11. Do not

- No form in front of "Coba sekarang".
- No technical terms in UI (analytics, leads, funnel, conversion, AI-powered).
- No rupiah price on the landing until launch (Q69). Say "Harga diumumkan saat peluncuran". Pricing facts (decided 28 Nov 2026): every facility gets a free 1-month trial, adjusted on site; after it the customer freely chooses to continue or not (no auto-renew); klinik pays per transaksi pasien (pay as you go); pesantren, sekolah, kampus pay by subscription; billing schedule is adjustable; no setup fee; no per-user fee; all features included. No monthly cap (plafon) and no AI coin; do not mention either.
- No pilot clinic name, partner logos, or testimonials without written permission.
- No third-party analytics or ad pixels.
- No phone numbers outside the operator console.
- No AI claims beyond §14 behavior; no "kecurangan" as a verdict (§11.18).

## 12. Assumptions and open questions

| # | Item | Type |
|---|---|---|
| Q-L1 | Exhibition offer (60-day trial, free setup, end date) | [ASUMSI] — sales decides |
| Q-L2 | Response promise "1 hari kerja" is achievable for the sales team during and after the event | [ASUMSI] |
| Q-L3 | Permission to name the pilot UKK and quote a testimonial | Open — ask the pilot clinic |
| Q-L4 | Shared sample tenant stays usable for a full exhibition day | [ASUMSI] — watch on day 1; fall back to per-visitor tenant (§5.2a) |
| Q-L5 | AI-first headline is understood by owners, not only judges | [ASUMSI] — test task 1 in "Cara mencoba" |
| Q-L6 | Cookie notice wording satisfies UU PDP for a first-party visitor id | Verify (team) |
| — | All items in "Apakah dugaan kami benar?" on the mockup's Cara mencoba page | [ASUMSI] |

## 13. Mockup

`docs/mockup/landing/landing.html` — open via a static server (e.g. `python3 -m http.server -d docs/mockup/landing`) so `localStorage` works. Pages: Landing page, Pelacak (tim SEDIA), Cara mencoba.
