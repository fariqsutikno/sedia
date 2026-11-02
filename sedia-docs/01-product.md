# SEDIA PRD — Product: summary, users, vocabulary, JTBD

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 1. Summary

**Problem.** Small primary clinics (*klinik pratama*) run medicines on Excel, paper stock cards, and WhatsApp. Medicines run out when patients surge, other stock expires unused in the store room, and the owner cannot tell why the medicine budget is what it is. Cash, stock, and institutional billing (pondok, campus, company) leave room for fraud that nobody can trace.

**Primary user.** The clinic pharmacist (*apoteker*), often a single person who also works as cashier. **Buyer and approver:** the clinic owner (*pemilik*).

**What SEDIA does.**
1. Forecasts medicine demand per disease group and proposes a monthly order with a reason for every line (**Usulan pesanan**).
2. Suggests substitute medicines when stock is short, split into "Sama isinya" (same content) and "Beda isi · perlu dokter" (different content, needs the doctor).
3. Warns early about expiring stock, enforces FEFO, and holds back orders for medicines that would expire unused.
4. Lets the owner approve an order with confidence in under a minute (**Persetujuan**).
5. Runs the daily clinic flow (registration → queue → examination → prescription → dispensing → cashier) with built-in anti-fraud: no delete, maker ≠ checker, blind counts, and a per-person audit trail.
6. Bills payers (pondok/campus/company/insurance) with locked invoices and correction notes.

**Expected outcomes (to be measured in the pilot).**
- Fewer stock-out days and less expired-stock value than the clinic's old method (backtest + pilot; targets set after the baseline, §12).
- The owner approves a monthly order in **≤ 1 minute** with no questions back to the pharmacist.
- A doctor writes a common prescription (dyspepsia) in **≤ 1 minute**.
- Zero transaction data can be deleted, and every cancellation or correction is traceable to a person.

**Positioning.** "Kendali obat & uang klinik", not "another SIMRS". Differentiators: (a) medicines that neither run out nor expire, with reasons the owner can read; (b) built-in anti-fraud; (c) institutional payers.

## 2. User profile

All profiles are **[ASUMSI]** until the five planned test sessions are done (§12). The mockup uses the fixture people below. Use the same names in seed and demo data.

| Fixture person | Role (permission package) | Routine | Current tools | Tech literacy |
|---|---|---|---|---|
| **Rina Wulandari** | Apoteker + Kasir ("Paket Apoteker + Kasir") | Morning: check stock and expiry → midday: serve prescriptions in queue order, take payments → afternoon: receive deliveries → month end: stock count, build order | Excel, paper stock card, WhatsApp to distributor sales | Medium. Comfortable with tables; no time for complex charts. Scans rather than reads at the counter. |
| **dr. Andi Pratama** | Dokter ("Paket Dokter") | Examines patients, writes diagnosis and prescription, answers substitution requests | Paper medical record, memory of the formulary | Medium–high. Types fast, uses abbreviations ("mag", "dbd"). |
| **Dewi Lestari** | Perawat + Pendaftaran ("Paket Perawat + Pendaftaran") | Registers patients, manages the queue, records vital signs | Register book, queue tickets | Medium. |
| **Bu Sari Hartono** | Pemilik ("Paket Pemilik") | Opens the app briefly, often **on a phone from a notification**; approves orders; watches money and risk | WhatsApp reports from staff | Low–medium. Thinks in rupiah. |
| **Yoga Saputra** | Admin klinik ("Paket Admin klinik") | Sets up the clinic, users, packages, master data | Excel | Medium–high. |
| **Fajar Nugroho** | New employee with no package yet | Used in the "assign access" flow | — | — |

**Context that shapes the design**
- Staff often hold several roles. One person sees the union of their menus (§6.1).
- The owner is frequently on a phone. Approval, findings, and the daily summary must work at 390 px.
- Some clinics are **free for patients** (pondok/campus pays). Staff should not see rupiah values there, to avoid resentment over salary differences (§8, `model_layanan = lembaga`).
- Internet is unreliable. Service must never stop because of it (§5.19, §9.3).
- **Facility size varies.** Besides klinik pratama with doctor + apoteker, SEDIA must run in small UKK at schools and pondok pesantren where **the only health worker is a nurse** (one person registers, examines, gives medicine, and keeps stock). Later, clinics that serve the general public. The facility profile (§7.8) sets roles, menus, and medicine limits; it never forks the code.

**Extra fixture person (profile "Pos kesehatan perawat")**
| Fixture person | Role | Routine | Current tools | Tech literacy |
|---|---|---|---|---|
| **Ns. Laila Rahmawati** | Perawat tunggal, UKK pondok ("Paket Perawat tunggal") | Serves students one by one: record complaint and vitals → give over-the-counter medicine → note stock; refers to the puskesmas or a doctor when needed; monthly: stock count and order list for the pondok admin | Register book, medicine box, WhatsApp to the pondok admin | Medium. Uses a phone more than a laptop. |

## 3. User vocabulary

**All UI text MUST use the left column. Do not translate. Do not use the right column anywhere in the UI**, including tooltips, errors, empty states, emails, PDFs, or WhatsApp messages.

| Use (UI) | Never use | Note |
|---|---|---|
| Stok, Sisa stok | Inventory, Inventori | |
| ED, Kedaluwarsa | Expiry date, kadaluarsa, expired | Spelling: **kedaluwarsa** |
| Pesanan obat, Surat pesanan | Procurement, PO request, purchase order | Number prefix `PO-` is fine |
| Usulan pesanan | Recommendation, draft PO | |
| Perkiraan kebutuhan | Forecast, prediksi model | |
| Perkiraan SEDIA | AI forecast, model ML | |
| Obat pengganti | Substitusi, alternatif SKU | |
| Sama isinya · boleh langsung | Generic equivalent, T1 | |
| Beda isi · perlu dokter | Therapeutic substitute, T2 | |
| Serahkan obat, Diserahkan | Dispense, dispensed | |
| Serahkan sebagian | Partial dispense | |
| Setujui, Setuju | Approve | |
| Tolak | Reject | |
| Ajukan ke pemilik | Submit | |
| Stok opname | Stock adjustment, cycle count | |
| Hitung selisih | Reconcile | |
| Laci kasir, Tutup kasir | Cash drawer, end of day close | |
| Penjamin | Payer, guarantor | |
| Ditanggung penjamin / Dibayar pasien | Payer portion / patient portion, porsi | |
| Tagihan penjamin, Invoice | Claim, receivable batch | "Invoice" is accepted by users |
| Nota koreksi | Credit note | |
| Pemasok | Supplier, vendor | PBF / Apotek rekanan are types of pemasok |
| Catatan aktivitas | Audit log, log perubahan | |
| Temuan | Anomaly, fraud alert | Never say "kecurangan" as a verdict. Say "Ada kemungkinan kecurangan." |
| Apresiasi | Positive anomaly | |
| Paket hak akses | Role, RBAC role | |
| Lihat · Kerjakan · Setujui | Read · Write · Approve | |
| Batalkan (dengan alasan) | Delete, Hapus | There is no "Hapus" for data (§11) |
| Nonaktifkan | Delete, archive | For master data |
| Koreksi | Edit (for locked records) | |
| Karantina | Quarantine, hold bin | |
| Ditahan / Tahan dulu | On hold | Goods received with incomplete data |
| Perlu dipakai dulu | Near-expiry, slow mover | Stock that will not be used before ED |
| Hampir habis | Low stock, reorder point | |
| Harus dipesan / Disarankan / Tahan dulu | Critical / Recommended / Hold | Usulan groups |
| Dasar hitung | Method, model | |
| Set up klinik | Onboarding wizard, pemasangan | |
| Selesaikan layanan | Checkout | Cashier label in `lembaga` mode |
| Sering dipakai | Favorites | Pinned menu group |
| Sematkan / Lepas sematan | Pin / unpin | Pin icon, **not** a star |
| Masuk, Keluar | Login, logout | |

**Abbreviations** shown to users must carry a tooltip (`<abbr>`) on first use per page:
- OOT: "Obat-obat tertentu: diawasi ketat, wajib resep dan identitas pasien"
- PBF: "Pedagang Besar Farmasi (distributor obat)"
- FEFO: "Obat dengan ED paling dekat dikeluarkan lebih dulu"
- KFA, ICD-10, ICD-9-CM: show the code itself; never explain it in prose on working screens.

**Sentence style.** Plain sentences a clerk would say: "habis hari ini", "habis besok", "habis dalam 9 hari". Never use decimal days ("0,3 hari"). Rupiah is always formatted `Rp 1.523.900` (dot thousands, no decimals). Large owner figures may use `Rp 1,12 jt`.

## 4. JTBD → feature → menu

| # | Job (who, when, want, so that) | Feature | Menu | Success measure | Tag |
|---|---|---|---|---|---|
| J1 | Apoteker, building the monthly order: know which medicines and how many, so that nothing runs out and nothing expires | Usulan pesanan grouped Harus/Disarankan/Tahan dulu, a reason per line, a calculation drawer, Aksi per line | Usulan pesanan | Usulan ready by day 1 of the month; apoteker changes < 20% of lines; stock-out days ↓ vs baseline | [L] |
| J2 | Apoteker, when the prescribed stock is short: know which substitute is allowed, so that the patient does not leave without medicine | Substitution panel (Sama isinya / Beda isi · perlu dokter / Serahkan sebagian) + price difference | Resep & obat | Patient served in the same visit ≥ 95% of short-stock cases | [L] |
| J3 | Apoteker, when stock nears ED: be warned early, so that it is used first | 90/60/30-day warnings, FEFO auto-batch, "Perlu dipakai dulu" value, order hold | Hari ini, Stok, Usulan | Expired value ↓ vs baseline | [L] |
| J4 | Pemilik, when an order is submitted: understand value and reason, so that I approve confidently | Persetujuan: one total, one sentence, comparisons, per-line Setuju/Ubah/Tolak, phone-friendly | Persetujuan | Approval ≤ 1 minute; no WhatsApp back-and-forth | [L] |
| J5 | Pemilik: know where money and risk are without reading logs | Hari ini cards, Temuan (Tinggi/Sedang/Rendah) + Apresiasi, Laporan + Tanya laporan (AI) | Hari ini, Catatan aktivitas, Laporan | Owner opens a Temuan within 1 day; every Temuan marked Wajar or Tindak lanjuti | [L] |
| J6 | Dokter, while examining: record diagnosis and prescription faster than paper | Diagnosis by everyday words → ICD-10, favorite prescriptions per diagnosis, stock-aware medicine search | Pemeriksaan | Dyspepsia prescription ≤ 1 minute | [L] |
| J7 | Pendaftaran: find or register a patient and create a visit fast | Search by RM/NIK/name/birth date, payer membership check, duplicate-NIK warning | Pasien | Returning patient found in ≤ 10 s | [M] |
| J8 | Perawat/pendaftaran: run the queue fairly | Queue per room, Panggil/Lewati/Batalkan (with reason), numbers never go back | Antrean | No silent cancellations | [M] |
| J9 | Kasir: charge the right amount and close the shift honestly | Bill generated from services (no retyping), payer/patient split, payment methods + split, signature, blind drawer close | Kasir | Shift difference explained 100% | [M] |
| J10 | Admin keuangan: bill pondok/campus/insurance | Tagihan penjamin, invoice locked on issue, nota koreksi, payment allocation, receivable age | Tagihan penjamin | Invoice prepared ≤ 10 min per payer per month | [M] |
| J11 | Apoteker: receive deliveries accurately | Receive per batch with ED, bonus, invoice photo, "Tahan dulu", price difference → owner review | Terima barang | 0 batches without ED in available stock | [M] |
| J12 | Apoteker + pemilik: count stock honestly | Blind stock count per shelf, lock, difference, owner approves with reason | Stok opname | Count difference approved with reason 100% | [M] |
| J13 | Apoteker: buy urgently when stock is empty | Pesanan mendesak + value limit + WhatsApp | Pesanan obat | Urgent order sent ≤ 2 min | [M] |
| J14 | Admin: set up a new clinic in a day without the vendor | Set up klinik (choose facility profile first, then 6 required + 1 optional step), import medicines matched to the local medicine dictionary (KFA codes when available) | Pengaturan | New clinic ready ≤ 1 day | [M] |
| J15 | Admin: give each person exactly the access they need | Paket hak akses (8 defaults + custom), per-menu Lihat/Kerjakan/Setujui, risky-combination warning | Pengaturan | New employee working ≤ 5 min after being added | [M] |
| J16 | Admin/pemilik: set selling prices that never lose money | Price basis (Harga beli tertinggi default / Rata-rata stok / Harga beli terakhir), margins per class, custom price with owner approval, new invoice prices | Pengaturan › Daftar obat & harga | 0 medicines sold below the minimum margin | [M] |
| J17 | Everyone: keep serving when the internet is down | Local server + queue for outbound sends + emergency mode | All | 0 minutes of service stoppage from internet loss | [L] demo, [M] real |
| J18 | Pemilik: comply (ICD-10, KFA, SATUSEHAT, UU PDP) without extra work | Auto coding, SATUSEHAT send queue, access audit, encryption | Pengaturan › Kepatuhan | 100% coded diagnoses | [M] codes, [P] SATUSEHAT live |
| J19 | Everyone: reach my frequent menus fast | Pin menus per user ("Sering dipakai"), collapsible sidebar | Sidebar | — | [M] |

A feature without a JTBD in this table must not be built (§11).

