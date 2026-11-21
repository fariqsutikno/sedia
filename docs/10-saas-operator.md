# SEDIA PRD — SaaS operation (operator console, tenants, pricing)

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 16. SaaS operation [P]

SEDIA is sold as a multi-clinic cloud service. This section covers the people who run that service (the **operator** team), how clinics are isolated from each other, how clinics are billed, and what changes in the clinic app because of it. Everything here is tagged **[P]** unless marked otherwise.

### 16.0 Decisions (fixed, 18 Nov 2026)

| Topic | Decision |
|---|---|
| Tenant isolation | One Postgres database, `klinik_id` on every row (already true), plus Postgres row-level security (RLS) as the second guard |
| Pricing | Per finished visit, with a monthly minimum (includes a visit allowance) and a monthly cap. No per-user fee |
| AI pricing | **Koin AI** only for on-demand LLM features. Nightly forecasting, Usulan, expiry risk, substitution and Temuan never cost koin |
| Billing | Postpaid monthly invoice for visits; prepaid packs for extra koin; optional yearly prepay |
| Operator access to clinical data | Never by default. Only through a **time-limited support permission** granted by the clinic owner (§16.8), which is the "recorded written permission" required by §9.5 |
| Clinic acquisition | Sales-led. Operators create tenants; there is no self-service sign-up |

### 16.1 Two separate worlds

| | Clinic app | Operator console |
|---|---|---|
| Users | Clinic staff (`pengguna`, has `klinik_id`) | SEDIA team (`operator`, no `klinik_id`) |
| Address | `app.<domain>` | `konsol.<domain>` (separate host, separate session cookie) |
| Sees | Its own clinic's data | Tenant business data: status, tariff, usage counts, invoices, koin, job health |
| Never sees | Other clinics | Patient identity, medical records, prescriptions, rupiah transactions of the clinic — except inside an active support permission (§16.8) |

Rules:
1. An operator account is **never** a row in `pengguna`, and a clinic user never gets operator rights. No `is_superadmin` flag on `pengguna`.
2. Operator console reads tenant data only through aggregate queries (counts, sums, statuses). No console screen lists patients, visits, or medicines of a tenant.
3. Usage counts shown to operators come from the same queries that build invoices (§16.5.1): one source.

### 16.2 Tenant isolation and sign-in

1. **RLS.** Every tenant table gets a policy `klinik_id = current_setting('app.klinik_id')::uuid`. The app sets `app.klinik_id` with `SET LOCAL` at the start of every transaction from the session. The app's database role has no `BYPASSRLS`. Operator console queries run under a separate role that can only read the aggregate views it needs (§16.12).
2. **Kode klinik.** Each tenant has a unique, immutable, lowercase `kode` (3–30 chars, `^[a-z0-9-]+$`), chosen by sales at creation. Sign-in resolves the clinic by `kode` first, then the username within it. This closes Q35.
   - Sign-in screen: field "Kode klinik" above "Nama pengguna". The last used code is remembered on the device.
   - Wrong code, wrong username and wrong password all return the same `MASUK_GAGAL` message (no tenant enumeration).
3. Workers and nightly jobs loop over active tenants and set `app.klinik_id` per tenant; a job never runs a query across tenants.

### 16.3 Operator accounts and roles

`operator`: nama, email (unique), password hash, TOTP secret (required), peran, aktif, gagal_masuk, terkunci_sampai. Sign-in = email + password + TOTP code. Session lifetime 8 hours, idle timeout 30 minutes. Operators are deactivated, never deleted (§11.1).

| Action | Super Admin | Sales & Onboarding | Penagihan | Dukungan |
|---|:-:|:-:|:-:|:-:|
| See tenant list, status, usage | ✓ | ✓ | ✓ | ✓ |
| Create tenant (trial), invite first owner | ✓ | ✓ | | |
| Trial → Aktif, extend trial | ✓ | ✓ | | |
| Run data import for a tenant | ✓ | ✓ | | ✓ |
| Set tenant tariff version, onboarding fee, yearly prepay | ✓ | | ✓ | |
| Issue/correct invoices, mark paid, sell koin packs | ✓ | | ✓ | |
| Ditangguhkan / reactivate for non-payment | ✓ | | ✓ | |
| Unlock clinic user, resend owner invitation | ✓ | | | ✓ |
| Use a support permission (§16.8) | ✓ | | | ✓ |
| Job health, error log per tenant | ✓ | | | ✓ |
| Edit global master data (§16.9), announcements | ✓ | | | |
| Manage operators, archive tenant | ✓ | | | |

- No operator approves their own action where a second person is required: archiving a tenant and writing off an invoice need a second Super Admin.
- At least two Super Admins exist at all times; the last active Super Admin cannot be deactivated.

### 16.4 Tenant lifecycle

`klinik.status_langganan`:

```
trial ──► aktif ──► menunggak ──► ditangguhkan ──► diarsipkan
  │         ▲           │               │
  │         └───────────┴───────────────┘  (paid / reactivated)
  └──► diarsipkan (trial not continued)
```

| Status | Set by | Clinic app behavior |
|---|---|---|
| `trial` | Sales, at creation (default 30 days, adjustable per tenant) | Full app. Banner for owners from 7 days before the end: "Masa coba berakhir {tanggal}. Hubungi tim SEDIA untuk melanjutkan." Visits are not billed |
| `aktif` | Sales | Full app |
| `menunggak` | Automatic, invoice unpaid 14 days after due date | Full app. Owner-only banner: "Tagihan {bulan} belum dibayar. Layanan tetap berjalan sampai {tanggal}." |
| `ditangguhkan` | Penagihan (manual, never automatic) | **Clinical work never stops.** Pemeriksaan, Resep & obat, Kasir, stock in/out keep working. Off: Tanya laporan and other koin features, new imports, WhatsApp/SATUSEHAT sending, scheduled reports. Export stays available |
| `diarsipkan` | Super Admin + second Super Admin | Sign-in closed. Data kept read-only for retention (§16.13); the owner can still request a full export |

A trial that ends without action moves to `ditangguhkan`, not `diarsipkan`, so a late "yes" loses nothing. Every status change is written to the operator audit log with a reason.

**Ruang latihan** (§7.8.3): created by Sales as a child tenant of a live clinic (`induk_klinik_id`), `mode_data = contoh`, never billed, never counted in usage, sign-in with the code `<kode>-latihan`.

### 16.5 Pricing

#### 16.5.1 Billable unit
One **kunjungan selesai** = a `kunjungan` row with `status = selesai`, in a tenant with `mode_data = asli`, whose `selesai` timestamp falls in the billing month in the clinic's `zona_waktu`.
- Not billed: `batal` visits, visits in `contoh` mode or Ruang latihan, visits while the tenant is `trial`.
- Not billed, ever: stock movements, prescriptions, opname, imports, users. Charging for recording would push clinics to record less, and recorded data is what the forecast needs.
- The count is a query over `kunjungan`; there is no separate counter to drift.

#### 16.5.2 Tariff
A tariff is versioned like `pengaturan_versi`: a new version applies from a date and old invoices keep the version they used.

| Field | Meaning | Example value **[ASUMSI]** (Q69) |
|---|---|---|
| `minimum_bulanan` | Charged every month, even with few visits | Rp 150.000 |
| `kunjungan_termasuk` | Visits covered by the minimum | 150 |
| `tarif_per_kunjungan` | Per visit above the allowance | Rp 1.000 |
| `plafon_bulanan` | Maximum visit charge per month; visits above it are free | Rp 750.000 |
| `jatah_koin_bulanan` | Koin AI included every month (§16.6) | 100 |
| `biaya_onboarding` | One-time setup + data import | Rp 1.000.000 |
| `diskon_tahunan_bulan` | Months free when paying 12 months ahead | 2 |

```
biaya_kunjungan(bulan) = min(plafon_bulanan,
                             minimum_bulanan + max(0, kunjungan_selesai − kunjungan_termasuk) × tarif_per_kunjungan)
```

- One global default tariff. Sales may assign a tenant a negotiated tariff (a separate tariff row); the invoice shows which one applied.
- `lembaga` model (§7.8): the invoice is addressed to the lembaga, same formula.
- Yearly prepay: the tenant pays `12 − diskon_tahunan_bulan` months of `minimum_bulanan` ahead; the onboarding fee is waived. Visit charges above the allowance are still invoiced monthly.
- Pricing rule for setting the real numbers: `minimum_bulanan ≥ 3 × biaya tetap per tenant` (hosting share + worker + expected support hours).

#### 16.5.3 Add-ons (when the feature exists)
WhatsApp notifications and SATUSEHAT sending are billed as third-party cost plus margin, per message / per bundle sent, on the same monthly invoice. Not built until the features themselves ship.

### 16.6 Koin AI

**Which features cost koin.** Only features that call a paid LLM on demand:

| Feature (§14.1) | Koin per use **[ASUMSI]** (Q70) |
|---|---|
| AI-7 Tanya laporan, one question answered | 1 |
| AI-0 ICD-10 suggestion for the unmapped queue, per batch of 50 texts | 1 |

AI-8 (narrative paragraph) runs once per Usulan and is included free. Every other AI component is free.

**Ledger.** `mutasi_koin` is append-only (trigger `tolak_ubah_hapus`). Balance = sum of rows. Kinds:
| `jenis` | Sign | Expires |
|---|---|---|
| `jatah_bulanan` | + | End of the same month |
| `beli` (pack bought) | + | 12 months after purchase |
| `bonus` (sales/support grant, needs reason) | + | 12 months |
| `pakai` | − | — |
| `hangus` | − | — (written by the monthly job) |

Use order: monthly allowance first, then the pack that expires first.

**Price.** `harga_koin ≥ 3 × average LLM cost per use`. Packs (e.g. 100 / 500 / 2.000 koin) are prepaid: invoiced on purchase, credited when marked paid.

**When koin runs out**, only the koin feature stops: "Koin AI habis. Minta pemilik menambah koin di Pengaturan › Langganan." Nothing clinical depends on koin.

### 16.7 Invoices

- Generated automatically on the 1st of each month for every `aktif`/`menunggak`/`ditangguhkan` tenant: visit charge (§16.5.2) + add-ons. Koin packs and onboarding fees are separate invoices.
- Number `INV-SEDIA-{YYYY}{MM}-{seq}`, sequential, never reused (§7.7 rules apply).
- Status: `terbit` → `lunas`, or `terbit` → `dikoreksi` (replaced by a correction invoice that points to it). Issued invoices never change (§11.11).
- Due 14 days after issue. Payment is by bank transfer at first; Penagihan marks `lunas` with date, amount and proof upload. A payment gateway is added only when manual marking becomes the bottleneck.
- Invoice shows: tariff version used, visit count, allowance, charge, cap applied (yes/no), the clinic's NPWP if set.

### 16.8 Support access (time-limited permission)

Default: "Akses vendor ke rekam medis" = "Tidak diizinkan" (§6, Pengaturan › Kepatuhan).

1. A clinic user with owner-level permission (`persetujuan_pesanan:setujui`) opens Pengaturan › Kepatuhan › "Izinkan akses tim SEDIA", picks a duration (2 jam / 24 jam / 3 hari), writes a reason, and confirms with PIN.
2. This writes `izin_dukungan` (klinik, diberi_oleh, alasan, mulai, berakhir, dicabut_pada). The owner can revoke at any time ("Cabut akses").
3. While a permission is active, a Dukungan or Super Admin operator can open the tenant **read-only** from the console. Every write endpoint refuses operator sessions.
4. The clinic app shows a persistent banner to all users: "Tim SEDIA sedang membantu klinik ini sampai {waktu}." 
5. Every page an operator opens is logged in `akses_rekam_medis` / `catatan_aktivitas` with the operator's name, visible to the owner.
6. Outside an active permission the console has no route into tenant screens at all.

Support actions that need **no** permission because they touch no clinical data: unlocking a clinic user, resending the owner invitation, reading job status and error logs (errors must not contain patient data).

### 16.9 Global master data

Data that is the same for every clinic moves from per-tenant seed to operator-managed global tables, read by all tenants:
- ICD-10 list and `diagnosa_sinonim` with `status = bawaan`
- Default permission packages (`paket.jenis = bawaan`)
- Medicine reference catalog (`obat_ref`, KFA when available)
- Letter templates

Clinic-owned rows (`dikonfirmasi`, clinic packages, clinic medicines) stay per tenant and override the global ones. A global change is versioned and announced; it never rewrites a tenant's own rows.

### 16.10 Operator console pages

| Page | Contents |
|---|---|
| Beranda | Active tenants, trials ending in 7 days, unpaid invoices, failed jobs last 24 h, MRR this month |
| Klinik | Tenant list (filter by status, profile, sales owner) → detail: profile, `kode`, status + history, owner contact, tariff, usage per month (visits, koin used, active users, storage), invoices, koin balance, job health, active support permission |
| Tagihan | Invoices across tenants, mark paid, correction, koin pack sales |
| Tarif | Tariff versions, negotiated tariffs |
| Data master | §16.9 |
| Pengumuman | Maintenance banners and release notes shown to clinic owners |
| Operator | Operator accounts and roles (Super Admin) |
| Catatan operator | Audit log of every operator action, filter by operator / tenant |

Same design system and Bahasa Indonesia UI rules (§11.2) as the clinic app.

### 16.11 Clinic app changes

1. Sign-in with "Kode klinik" (§16.2).
2. **Pengaturan › Langganan** (owner-level only): status, current month visits so far and estimated charge, invoice list with download, koin balance and history, "Tambah koin" (creates a pack invoice; credited when paid).
3. Pengaturan › Kepatuhan: support permission control (§16.8).
4. Status banners (§16.4) and the support banner (§16.8).
5. `ditangguhkan` behavior (§16.4): server-side checks on the affected endpoints, error `LANGGANAN_DITANGGUHKAN` with copy "Fitur ini berhenti sementara karena langganan ditangguhkan. Pelayanan pasien tetap berjalan."
6. `KOIN_HABIS` error for koin features (§16.6).

### 16.12 Data model (new)

| Table | Key fields | Notes |
|---|---|---|
| `operator` | nama, email, password_hash, totp_secret (encrypted), peran, aktif | No `klinik_id`; outside RLS |
| `catatan_operator` | operator_id, klinik_id (nullable), aksi, alasan, isi (jsonb), waktu | Append-only |
| `klinik` (+ columns) | `kode` (unique), `status_langganan`, `trial_sampai`, `tarif_id`, `induk_klinik_id`, `sales_operator_id`, `bayar_tahunan_sampai` | |
| `status_langganan_riwayat` | klinik_id, dari, ke, alasan, oleh_operator_id, waktu | Append-only |
| `tarif`, `tarif_versi` | fields of §16.5.2, berlaku_mulai | Same pattern as `pengaturan_versi` |
| `invoice` | nomor, klinik_id, jenis (`bulanan`/`koin`/`onboarding`/`tahunan`), periode, tarif_versi_id, jumlah_kunjungan, rincian (jsonb), total (bigint), status, jatuh_tempo, koreksi_dari_id | Locked once issued |
| `pembayaran` | invoice_id, tanggal, jumlah, bukti_berkas_id, oleh_operator_id | |
| `mutasi_koin` | klinik_id, jenis, jumlah, berlaku_sampai, fitur, invoice_id | Append-only; inside RLS so the clinic can read its own |
| `izin_dukungan` | klinik_id, diberi_oleh, alasan, mulai, berakhir, dicabut_pada, dicabut_oleh | Inside RLS |
| `pengumuman` | judul, isi, tampil_mulai, tampil_sampai, sasaran (all / profile) | |

The console's database role reads tenants through views that expose counts only (e.g. `v_pemakaian_bulanan`: klinik_id, bulan, kunjungan_selesai, koin_terpakai, pengguna_aktif).

### 16.13 Audit, export, retention

- Every operator action → `catatan_operator`. Sign-ins of operators are logged with IP.
- **Full tenant export** (owner request or on archive): all tenant tables as CSV + attachments, delivered by signed URL. Requested by the owner in Pengaturan › Langganan or by Super Admin on archive.
- **Retention.** An archived tenant's data is kept read-only for the medical-record retention period required by regulation (Q9 / Q71) before any erasure. Erasure is a documented Super Admin procedure with a second Super Admin, not a button in the console (§11.1).

### 16.14 Build order

1. RLS on all tenant tables + `kode` sign-in + `operator` with TOTP + `catatan_operator`.
2. Tenant list/detail, create tenant + owner invitation, lifecycle statuses and banners.
3. Support permission (§16.8).
4. Tariff, monthly invoice generation, manual mark-paid, Pengaturan › Langganan.
5. Koin ledger, allowance job, packs, `KOIN_HABIS`.
6. Global master data, announcements, Beranda metrics.
7. Payment gateway and add-ons, only when needed.

### 16.15 Acceptance criteria

- **AC-SAAS-1** With `app.klinik_id` set to clinic A, a query on any tenant table returns zero rows of clinic B, including when the query has no `klinik_id` filter.
- **AC-SAAS-2** Sign-in with a valid username under the wrong `kode` returns `MASUK_GAGAL`, same as a wrong password.
- **AC-SAAS-3** An operator without TOTP cannot sign in; an operator session cookie is rejected by the clinic app.
- **AC-SAAS-4** Without an active `izin_dukungan`, no console route returns patient, visit, prescription or medicine rows of a tenant. With one, the operator can read but every write returns an error, and each page opened appears in the owner's activity log.
- **AC-SAAS-5** Invoice for a month with 0 / 150 / 151 / 1.000 finished visits under the example tariff totals Rp 150.000 / 150.000 / 151.000 / 750.000. `batal` visits and `contoh`-mode visits are not counted.
- **AC-SAAS-6** A tariff change dated next month does not change any issued invoice.
- **AC-SAAS-7** In `ditangguhkan`, creating a visit, serving a prescription and receiving payment still succeed; Tanya laporan returns `LANGGANAN_DITANGGUHKAN`.
- **AC-SAAS-8** Koin balance equals the sum of `mutasi_koin`; at month end unused allowance is written off by a `hangus` row; with zero balance Tanya laporan returns `KOIN_HABIS` and nothing else is affected.
- **AC-SAAS-9** Archiving a tenant and writing off an invoice each require a second Super Admin; the last active Super Admin cannot be deactivated.
- **AC-SAAS-10** The operator usage numbers for a tenant-month equal the counts on that month's invoice.
