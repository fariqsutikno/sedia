# SEDIA PRD — Acceptance criteria

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 10. Acceptance criteria (testable)

Use the seed data in §13.5. "Without help" = a first-time user with only the on-screen copy.

**Hari ini**
- AC-HI-1: For each role, cards match §6.2, sorted Mendesak → Perhatian → Saran SEDIA → Info. Every figure equals the value computed from the database (assert against §7.3).
- AC-HI-2: A user with two packages sees the union of cards with no duplicates.

**Pemeriksaan**
- AC-PM-1: Typing "mag", "maag", or "lambung" returns K30 Dispepsia in the top 3 results within 300 ms.
- AC-PM-2: A doctor completes a dyspepsia visit (vitals pre-filled, diagnosis, favorite prescription, save) in ≤ 60 s.
- AC-PM-3: A non-doctor cannot edit Diagnosa; the field shows "Diisi dokter".
- AC-PM-4: Saving an OOT line for a patient without NIK is blocked with "Obat OOT wajib NIK pasien."

**Resep & obat**
- AC-RO-1: Batches are pre-selected in ascending ED order (FEFO). Choosing another batch requires a reason and creates a Catatan aktivitas row.
- AC-RO-2: With Amoksisilin stock 10 and request 15, the panel shows Amoxsan (Sama isinya, "Pakai"), Sefadroksil (Beda isi, "Tanya dokter"), and Serahkan sebagian, each with the price line. Choosing any option writes `permintaan_tak_terlayani` (diminta 15, diberikan 10).
- AC-RO-3: "Tanya dokter" creates a doctor Hari ini card. Approval changes the line to the substitute with the approver's name.
- AC-RO-4: OOT dispensing requires a correct PIN; 5 wrong attempts lock for 5 minutes.
- AC-RO-5: Retur creates a new row; the original dispensing row is unchanged and visible.

**Kasir**
- AC-KS-1: Bill lines equal dispensed items × harga_jual + services × tarif; no amount field is typeable.
- AC-KS-2: For pondok (plafon Rp 150.000, vitamins excluded), Vitamin C goes to the patient portion with the reason text; the payer portion + patient portion = total.
- AC-KS-3: A split payment is accepted only when the two amounts sum to the patient portion.
- AC-KS-4: Blind close: the system total is not in the DOM/API response until "Hitung selisih" is pressed; afterwards the entered counts cannot change.
- AC-KS-5: In `lembaga` mode, staff without `lihat_rupiah` never receive rupiah values from the API (check network responses), and the menu label is "Selesaikan layanan".
- AC-KS-6: Cancelling a paid bill is impossible without owner approval and a refund record.

**Usulan / Persetujuan / Pesanan**
- AC-UP-1: With the seed data, groups and quantities equal the formula outputs (Harus 2, Disarankan 8, Tahan dulu 3; total = Σ lines).
- AC-UP-2: Changing a quantity by > 20% cannot be saved without a reason; the reason appears on the owner's row.
- AC-UP-3: Aksi (Ganti pemasok, Tunda, Keluarkan, Sudah dipesan mendesak) updates the per-supplier subtotals and the total instantly and logs the action.
- AC-PJ-1: The submitter cannot approve their own usulan even with Setujui permission (UI + API return 403 with the Indonesian message).
- AC-PJ-2: The owner approves a 10-line order on a 390 px phone without horizontal scrolling in ≤ 60 s.
- AC-PJ-3: Approval creates exactly one SP per supplier, plus separate SPs for OOT/special classes.
- AC-PO-1: An urgent order ≤ the limit is sent without approval and notifies the owner; > the limit requires approval.

**Terima barang / Stok / Opname**
- AC-TB-1: A line without batch or ED cannot enter available stock; "Tahan dulu" puts it in Barang ditahan and on the pharmacist's Hari ini.
- AC-TB-2: Invoice price ≠ order price creates an owner review item and a `harga_baru_faktur` row.
- AC-ST-1: The Stok table sorts by every column (desktop headers; phone "Urutkan" control). Tabs filter correctly.
- AC-ST-2: Kartu stok balances reconcile to `stok(obat)` for every date.
- AC-SO-1: The system quantity is hidden (not in the API response) until "Kunci hitungan".
- AC-SO-2: An adjustment posts only after approval by someone other than the counter.

**Penjamin / Invoice**
- AC-TP-1: An issued invoice cannot be edited through any endpoint; corrections create a Nota koreksi linked to it.
- AC-TP-2: The invoice PDF shows service groups, not diagnoses, unless the payer setting allows it.

**Catatan aktivitas / Temuan**
- AC-CA-1: There is no delete endpoint for any transaction or master table (an automated test scans routes).
- AC-CA-2: Each rule in §7.5 fires on its seeded scenario and on no other seed rows.
- AC-CA-3: Marking a Temuan Wajar/Tindak lanjuti records the owner and the note; the red banner disappears when no Tinggi remains unreviewed.

**Laporan**
- AC-LP-1: The four suggestion chips produce the mapped template with "Dipahami sebagai" and "Cara menghitung".
- AC-LP-2: CSV, Excel, and PDF downloads open correctly and contain the same rows as the on-screen table.
- AC-LP-3: A question outside the whitelist returns the fallback message, never raw SQL or data the user cannot see.

**Pengaturan**
- AC-PG-1: A new admin completes Set up klinik (with a 23-medicine Excel) in one sitting; unmatched items are listed with candidates from `obat_ref`.
- AC-PG-6: Choosing "Pos kesehatan perawat" in step 0 hides Antrean, Kasir, and Tagihan penjamin, creates the packages Perawat tunggal and Admin lembaga, and the nurse cannot approve her own order.
- AC-PG-7: In Pos kesehatan perawat without a dokter pendelegasi, an obat keras is locked in search; saving it via API returns `OBAT_PERLU_DOKTER`; "Tindakan darurat" with a reason saves it and creates a Temuan. Narkotika/psikotropika/prekursor can never be saved.
- AC-PG-8: In Mode data contoh the yellow ribbon shows on every page and nothing is sent outside; switching to Data asli (owner + PIN) archives sample data and it disappears from every report and forecast.
- AC-PG-9: Changing the RM format affects only patients registered afterward; "Pakai nomor lama" continues after the highest imported number.
- AC-PG-2: Price basis "Harga beli tertinggi" yields harga_jual = ceil(max supplier price × 1.25 / 5) × 5 for a generic medicine.
- AC-PG-3: An admin cannot change their own permissions (UI disabled + API 403).
- AC-PG-4: Saving a risky combination shows the warning and notifies the owner.
- AC-PG-5: "+ Paket baru" and "Salin" create a clinic package; "Kembalikan ke bawaan SEDIA" restores a default package and applies it to its users.

**Shell / responsive / offline**
- AC-SH-1: At 390, 820, 1100, and 1440 px no page scrolls horizontally; two-pane pages behave as in §6.1.
- AC-SH-2: Pinning a menu adds it to "Sering dipakai" and keeps it in its group; clicking the label navigates, clicking the pin pins. Pins persist per user across devices.
- AC-SH-3: The sidebar collapse state persists per user; icon-only mode at 701–1024 px shows centered icons, group separators, and corner badges.
- AC-OF-1 [M]: With the WAN cable unplugged, registration → exam → prescription → dispensing → payment complete on LAN devices; outbound items queue and send within 1 minute of reconnection.
- AC-AI-1: Every AI-generated block shows the disclaimer text.

