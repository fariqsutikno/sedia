# SEDIA PRD — Per-task flows

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 5. Per-task flows

Flows follow the daily routine. Every step names the screen and the exact button label. "→" means the system does it automatically. Partial, cancel, and wrong-input cases are listed under each flow.

### 5.1 Register patient and create visit — Pasien [M]
1. Pendaftaran opens **Pasien** and types in the search ("Cari nama, NIK, RM, tgl lahir"). Matching starts at 3 characters, is case-insensitive, and tolerates a missing space or hyphen.
2. Found: select the row. The detail shows Penjamin, Kunjungan terakhir, Alergi obat, and Riwayat kunjungan. Press **"Buat kunjungan"**.
3. Not found: **"Daftar pasien baru"**. Fields: Nama, NIK (16 digits), Tanggal lahir, Jenis kelamin, Telepon, Alamat (cascading region codes: provinsi → kabupaten → kecamatan → desa, Kepmendagri dataset), Penjamin, Nomor peserta (for institutional payers), Alergi obat.
4. Payer = institution → the system checks the participant list. Active: show "Aktif". Inactive: show "Tidak aktif" and offer "Daftarkan sebagai pasien umum" or "Batal".
5. Choose Keperluan (Berobat / Kontrol / Surat sehat) and room → the system assigns a queue number (`A-012`, server-generated, sequential per room per day).

**Wrong input / edge cases**
- NIK already exists → block saving and show the existing patient: "NIK ini sudah terdaftar atas nama … (RM-…). Buka data pasien itu?"
- NIK and address may be filled later → the patient gets status "Belum lengkap" and appears on Pendaftaran's Hari ini card "Data pasien belum lengkap".
- Editing patient data → "Ubah data" creates a new version. Old values stay visible in history (Koreksi).
- Filter (Filter popover): Penjamin, Status (Aktif / Tidak aktif / Belum lengkap). Active filters show as chips with ×.

### 5.2 Queue — Antrean [M]
1. The header shows the room, the doctor, and "sisa kuota X dari Y". Stats: Menunggu, Lama tunggu rata-rata, Selesai hari ini, Batal.
2. Tabs: Menunggu · Diproses · Selesai · Semua. Select a number to see detail (Pasien, Keperluan, Penjamin, Datang, Tanda vital, SATUSEHAT status).
3. Actions: **"Panggil"** (status → Diperiksa; display/voice call is [P]), **"Lewati"** (re-called after the next 2 numbers), **"Batalkan"** (reason required, dialog "Alasan pembatalan (wajib, tercatat)").
- Numbers never go back or get reused after a cancellation.
- Cancellation is written to Catatan aktivitas with the person and the reason.

### 5.3 Examination and prescription — Pemeriksaan [L]
1. The patient picker at the top shows patients with status Menunggu dokter / Menunggu tanda vital. The nurse fills **Tanda vital** (Tekanan darah, Nadi /menit, Suhu °C, Napas /menit, Berat kg).
2. **Keluhan utama**: tap symptom chips. Each stores its ICD-10 R-code (e.g. "nyeri ulu hati R10.1"). **Anamnesa** is free text.
3. **Diagnosa** (doctor only): type everyday words or a code. The search tolerates typos and abbreviations ("mag", "maag", "batuk-pilek", "dbd") and returns the ICD-10 code and name. "Sering dipakai di klinik ini" chips show the clinic's top diagnoses. Multiple diagnoses are allowed; the first is the main one.
4. **Resep**: "Pakai resep favorit untuk {diagnosa}", or search medicines. Every line shows stock. If stock is short, the matching "Sama isinya" substitute appears inline. Each line links to a diagnosis (default: the main diagnosis; selectable per line, field "Untuk").
5. **"Simpan draf"** or **"Simpan & kirim resep"** → the prescription goes to Resep & obat and the visit status → Resep dibuat.

**Edge cases**
- A non-doctor sees Diagnosa disabled with the placeholder "Diisi dokter".
- Diagnosis not found → "Diagnosa tidak ditemukan. Coba kata lain atau ketik kodenya."
- An OOT medicine requires the patient's NIK on record. Without one, the system blocks it with "Obat OOT wajib NIK pasien."
- Quantity > 3× the usual quantity for that medicine → confirmation "Jumlah ini jauh di atas kebiasaan (biasanya …). Lanjutkan?"
- A diagnosis correction after saving creates a new version. The old one stays visible ("versi lama tetap tersimpan"). Logged.

### 5.4 Serve prescription — Resep & obat [L]
1. The list has tabs Menunggu (n) · Diserahkan · Semua and search ("Cari pasien…"). Select a prescription.
2. The table shows Obat · Diminta · Batch (ED terdekat dulu) · Diserahkan · Aturan pakai. → The system pre-selects batches by **FEFO**.
3. Stock enough → **"Serahkan obat"** → stock decreases from the FEFO batches. Prescription → Diserahkan. Visit → Menunggu bayar (or Selesai if `urutan_bayar = bayar dulu` and already paid).
4. **Stock short** (e.g. "Kurang 5") → the teal panel "AMOKSISILIN KURANG 5 KAPSUL · PILIH SATU" appears with options sorted by row:
   - **Sama isinya · boleh langsung** (same active ingredient, strength, and form). Shows stock and price difference ("+Rp 7.250 dibayar pasien" or "Ditanggung pondok"). Button **"Pakai"**: the pharmacist may use it directly.
   - **Beda isi · perlu dokter** (same therapeutic class). Button **"Tanya dokter"** → request goes to the doctor (Hari ini card "Permintaan obat pengganti"). Doctor approves → the line becomes the substitute with "disetujui dr. …". If the doctor does not answer within the configured time (default 15 min) and the setting allows, the responsible pharmacist (apoteker penanggung jawab) may approve.
   - **Serahkan sebagian** ("10 sekarang, 5 menyusul", "Pasien dihubungi"). Button **"Pilih"** → prescription status "Diserahkan sebagian". The remainder is tracked as an obligation.
   - → Always recorded automatically: "Otomatis tercatat: 5 kapsul Amoksisilin diminta tapi kurang. Dipakai SEDIA agar pesanan berikutnya tidak meremehkan kebutuhan." (writes `permintaan_tak_terlayani`).
5. **OOT medicine** (e.g. Dekstrometorfan): dispensing requires a doctor's prescription, a patient NIK, and the pharmacist's **PIN** ("PIN Anda"). There is a per-prescription quantity limit (configurable).
6. Dispensing from a non-FEFO batch requires a reason → logged + Temuan rule (§7.5).

**Partial / cancel / wrong input**
- **Retur / koreksi penyerahan** dialog: Obat, Jumlah kembali, Alasan ("Salah hitung saat menyerahkan" / "Pasien mengembalikan, kemasan utuh" / "Pasien mengembalikan, kemasan rusak (ke karantina)"). "Data penyerahan lama tidak dihapus. Koreksi dicatat sebagai baris baru dan terlihat oleh pemilik."
- Cancelling a prescription needs a reason. A dispensed prescription cannot be cancelled, only returned via retur.
- Undo toast (12 s) after "Serahkan obat" reverses the action if nothing downstream (payment) happened yet.

### 5.5 Cashier — Kasir [M]
1. Left: list with tabs Menunggu (n) · Lunas · Semua, search, and Filter (Waktu: Hari ini / Kemarin / Pilih tanggal; Penjamin). Each row shows name, payer, and the amount the patient pays, or "Ditanggung".
2. Below the list: collapsible card **"Laci kasir · shift pagi"** ("Shift berakhir 14.00 · jangan lupa tutup kasir"). See 5.6.
3. Right: bill detail. Header: name, bill number `TG-…`, payer, participant number + status. → The bill is generated from services and dispensed medicine: "Nominal tidak diketik ulang."
4. Table: Layanan · Jml · Harga · Ditanggung penjamin · Dibayar pasien. Lines not covered carry a reason ("Vitamin tidak ditanggung kontrak pondok"). Totals row. Sentence: "Bagian penjamin (Rp X) masuk Tagihan penjamin dan ditagih lewat invoice bulanan. Pasien membayar Rp Y hari ini."
5. **Cara bayar pasien**: radio list of enabled methods (Tunai; QRIS klinik with masked account; Transfer with masked account; Kartu debit). "+ Bagi ke dua cara bayar" opens a split (two methods; amounts must sum to the patient portion). "Bayar belakangan" shows only if enabled and requires owner approval.
6. **Tanda tangan pasien (bukti pelayanan)**: signature canvas, "Ulangi coretan", "Simpan tanda tangan". Required for every visit with a payer portion > 0.
7. Optional **"Beri diskon"**: above the limit → owner approval.
8. **"Catat pembayaran Rp Y"** → bill Lunas, receipt number `KW-…`, visit Selesai. Payer portion → Tagihan penjamin.

**Mode `lembaga` (free clinic).** The menu label becomes **"Selesaikan layanan"**. No prices are shown to staff unless allowed (`lihat_rupiah` per user). Columns: Layanan & obat · Jml. Note: "Nilai rupiah tidak ditampilkan untuk petugas, sesuai pengaturan klinik. Nilainya tetap tercatat untuk invoice ke lembaga." The signature is still required. Button **"Selesaikan layanan"**.

**Edge cases**
- Participant inactive → the payer portion converts to patient portion only after the cashier confirms. Logged.
- Patient portion Rp 0 → "Catat pembayaran" becomes "Selesaikan (tanpa pembayaran)" but still needs the signature.
- Cancelling a **paid** bill requires owner approval plus a refund record with the same method. Unpaid bills can be cancelled with a reason.
- Split amounts not equal to the patient portion → disabled button + inline message "Jumlah dua cara bayar harus sama dengan Rp Y."

### 5.6 Close the cash drawer (blind) — Kasir › Laci kasir [M]
1. Open "Laci kasir". Text: "Hitung uang di laci dulu. Total menurut sistem tampil setelah Anda mengisi."
2. Enter the count per denomination (100.000 … 1.000) and "Koin & lainnya" → shows "Total tunai di laci".
3. **"Hitung selisih"** → the entered numbers lock ("Angka yang sudah diisi tidak bisa diubah setelah melihat angka sistem."). The system total and difference appear.
4. Difference ≠ 0 → explanation required + choose a witness (saksi). **"Tutup kasir"** → shift transactions lock (A8). Logged as "Tutup kasir · Selisih kas Rp X".

### 5.7 Build the monthly order — Usulan pesanan [L]
1. → Built nightly. Header: "Usulan pesanan · November 2026". Subtitle: "Disusun SEDIA dari pemakaian nyata, musim, dan lama kiriman. Anda yang memutuskan."
2. Stat cards: Total usulan (+ last month), Harus dipesan (n obat), Ditahan karena ED (n obat, "Rp X dicegah terbuang"), Dasar hitung (e.g. "Perkiraan SEDIA · dari 14 bulan data klinik").
3. AI card "KENAPA BULAN INI BERBEDA" (one paragraph, plus the AI disclaimer, §11).
4. Filter (search, pemasok). Summary line: "Menjadi 3 surat pesanan, satu per PBF: PBF A Rp … · PBF B Rp …".
5. Groups: **Harus dipesan** ("Akan habis sebelum barang datang"), **Disarankan** ("Cukup untuk sekarang, perlu untuk sebulan ke depan"), **Tahan dulu** ("Stok lama belum terpakai sebelum ED"). Medicines needing no order are hidden: "N obat lain stoknya cukup dan tidak perlu dipesan."
6. Row: Pilih (checkbox) · Obat ▾ (expands the calculation) · Sisa · Usulan (editable number) · Pemasok (+ "kirim N hari · terpenuhi N%") · Nilai · Alasan · **Aksi ▾**.
7. **Aksi** dialog ("Setiap aksi tercatat dan terlihat oleh pemilik."): Ganti pemasok · Tunda ke bulan depan ("Ditunda ke Desember") · Keluarkan dari usulan · Sudah dipesan mendesak. Multi-select + bulk Tunda/Keluarkan.
8. Changing a quantity by > 20% from the SEDIA proposal requires a reason. The reason is shown to the owner.
9. **"Ajukan ke pemilik"** → status Diajukan, notification to the owner (push/WhatsApp [P], in-app [M]).

**Edge cases**
- New clinic (< 3 months of data) → Dasar hitung "Stok minimum"; the Perkiraan page shows its empty state.
- Total per pemasok below the supplier's minimum order → a line warning "Di bawah minimal order PBF X (Rp …). Gabung atau tunda."
- Usulan already Diajukan → read-only for the pharmacist until the owner returns it.

### 5.8 Approve — Persetujuan [L]
1. Empty: "Belum ada pesanan yang diajukan … Anda akan diberi tahu lewat HP saat diajukan."
2. Submitted: "Persetujuan pesanan obat", "Diajukan Rina Wulandari · 2 Nov 2026". Big total + one sentence (derived, e.g. "Naik dari Oktober (Rp …) karena … Pesanan ini mencegah 2 obat kosong, dan Rp … obat lama ditahan agar tidak terbuang.").
3. Comparisons: Rata-rata 3 bulan, Anggaran obat bulanan, Ke pemasok (subtotal per PBF).
4. List rows: name, qty, value, reason (incl. the pharmacist's edit reason). Buttons **Setuju · Ubah · Tolak** per row (phone-friendly, no table).
5. **"Setujui Rp X"** (total of accepted rows) or **"Kembalikan ke apoteker"** (comment required).
6. → On approval: one **Surat pesanan per pemasok** is created automatically with status Draf, and the special SP types (OOT / prekursor / psikotropika / narkotika) are split into separate SPs.
7. "Lainnya menunggu Anda": other approval items (price difference on invoice → "Terima"; non-FEFO dispensing → "Sudah ditinjau"; stock count difference; discount above limit; custom price; payer rule change; account/QRIS change; access risky combination).

**Rules**
- **Pengaju ≠ penyetuju**: the person who submitted cannot approve, even with both permissions. Show "Anda yang mengajukan, jadi tidak bisa menyetujui sendiri."
- Partial approval → usulan status "Disetujui sebagian".
- Every approval asks for the PIN (§9.5).

### 5.9 Purchase orders and urgent orders — Pesanan obat [M]
1. Table: No. pesanan · Pemasok · Jenis SP (Reguler / OOT / Mendesak / …) · Tanggal · Nilai · Status.
2. Open an order → SP document (printable PDF with clinic letterhead, apoteker penanggung jawab name + SIPA, signature) → **"Kirim lewat WhatsApp"** (opens a WhatsApp deep link with a prefilled message + PDF link) → status Dikirim ke pemasok.
3. **"Pesanan mendesak"**: choose medicine → pemasok (PBF or Apotek rekanan) → quantity. At or below the limit (default Rp 500.000) it is sent immediately and the owner is notified. Above the limit, a one-tap owner approval is needed.
4. Cancel an SP (not yet received) with a reason → Batal.

### 5.10 Receive goods — Terima barang [M]
1. Pick an incoming order. Header: "Pesanan PO-… · PBF …", "Dikirim … · datang … (N hari) · Faktur …". **"Lampirkan foto faktur"** is required.
2. Per line: Dipesan · Datang · Bonus · Batch · ED · Harga faktur. → Price ≠ order price shows "Pesanan Rp …" and adds a review item for the owner. Datang < Dipesan → "Kurang N".
3. Missing batch or ED → line action **"Tahan dulu"** → goes to "Barang ditahan" (not in available stock; "Lengkapi dalam 2 hari kerja"). Actions there: "Lengkapi" / "Kembalikan".
4. **"Simpan penerimaan"** → batches become Siap pakai; the order → Datang sebagian / Selesai; supplier performance and debt update; a new invoice price → "harga beli baru dari faktur" queue in Pengaturan (5.17).
- The receiver must not be the person who created the order (if the clinic has ≥ 2 users with the permission). Otherwise: warning + logged.
- ED < 12 months at receipt → warning; counts into supplier performance ("mengirim obat dengan ED pendek").

### 5.11 Stock count (blind) — Stok opname [M]
1. A scheduled shelf ("Rak B (sirup & krim)"), counter, approver. Text: "Hitung jumlah fisik di rak. Angka sistem disembunyikan sampai hitungan dikunci, supaya hasilnya jujur."
2. Enter Hitungan fisik per medicine (system quantity hidden). **"Kunci hitungan"** → shows system vs physical vs difference.
3. A reason is required per line with a difference → **"Ajukan persetujuan"** → the owner approves (pengaju ≠ penyetuju) → an adjustment is posted; status Selesai.
- OOT/special medicines: two counters required.
- Repeated difference on the same shelf in two consecutive months → Temuan "Selisih opname berulang" (Tinggi).

### 5.12 Report damaged/expired — Stok › "Lapor rusak / ED" [M]
Dialog: Obat & batch, Jumlah, Sebab (Kemasan rusak/basah · Sudah kedaluwarsa), Disetujui oleh (another person), Lampirkan foto. "Anda (…) tidak bisa menyetujui laporan Anda sendiri." → after the second person approves, the batch moves to **Karantina**. Disposal (pemusnahan) needs a berita acara and a witness [P].

### 5.13 Payer billing — Tagihan penjamin [M]
1. Stats: Belum ditagih (bulan ini) + kunjungan, Piutang berjalan, Lewat jatuh tempo.
2. **"Susun invoice November"**: choose the payer → list of visits in the period (date, name, participant number, service group, value) → **"Terbitkan"** → status Terbit, locked, number `INV-PJ-YYMM-NNN` → PDF/Excel → **"Tandai terkirim"**.
3. Payment received → allocate to a specific invoice → Dibayar sebagian / Lunas.
4. Payer rejects an item → **Nota koreksi** `NK-…` referring to the original invoice; the portion moves to the patient or is written off with owner approval. "Invoice asli tidak diubah."
- Invoice detail shows **service groups only, no diagnosis**, unless the contract plus patient consent allow it (UU PDP).

### 5.14 Review findings — Catatan aktivitas [L]
1. Tabs: Semua · Temuan (n) · Apresiasi. Filter: person, type, date.
2. Semua: chronological table Waktu · Oleh · Jenis · Apa · Alasan.
3. Temuan: red banner when ≥ 1 Tinggi is unreviewed: "1 temuan prioritas tinggi · Ada kemungkinan kecurangan. Segera tinjau." Intro: "Pola yang tidak biasa dibanding kebiasaan klinik ini, ditandai SEDIA. Belum tentu kecurangan; periksa dulu, lalu tandai hasilnya. Hanya pemilik yang melihat ini." + AI disclaimer. Each item: level badge (Tinggi/Sedang/Rendah), title · subject, what happened, the explanation SEDIA found, link to the source page. Actions: **"Wajar"** (dialog default "Wajar, sudah dicek") / **"Tindak lanjuti"** (note required). The marking is logged under the owner's name. The banner disappears when no Tinggi remains unreviewed.
4. Apresiasi: positive patterns (e.g. "Obat ED dekat terpakai", "Opname tanpa selisih", "Pemasok tepat waktu", "Kas rapi") with the people involved.

### 5.15 Ask for a report — Laporan › Tanya laporan [L demo, P full]
1. Box "TANYA LAPORAN · SEDIA · Mau lihat laporan apa?" with an input and **"Buat laporan"**, plus suggestion chips.
2. → Result card: title, "Dipahami sebagai: …" (the system's interpretation in plain words), optional chart, table, "Cara menghitung" (collapsible) + "Hanya memakai data yang boleh Anda lihat.", export **CSV · Excel · PDF**, **"Jadikan laporan rutin"** (scheduled email on the 1st).
3. Implementation: the LLM maps the question to a **whitelisted report template + parameters** (it never writes free SQL against production), §9.4.
- Cannot interpret → "SEDIA belum bisa membuat laporan ini. Coba tulis dengan kata lain, atau pilih salah satu contoh."

### 5.16 Set up a new clinic — Pengaturan › Set up klinik [M]
**Step 0 (before the checklist): "Jenis fasilitas"** — choose the facility profile (§7.8): Klinik pratama · UKK sekolah / pesantren · Pos kesehatan perawat. The choice pre-fills packages, menus, and medicine limits and can be changed later in Profil & model layanan (owner approval, logged). New facilities start in **Mode data contoh** (§7.8.3) until the admin switches to Data asli.

"Siap dipakai: N dari 6 langkah". Steps (each opens its own settings page, so nothing is entered twice): 1 Profil & model layanan · 2 Pengguna & paket hak akses · 3 Daftar obat & harga (import Excel, auto-match to the medicine dictionary `obat_ref` (§15.8.2), resolve unmatched) · 4 Pemasok · 5 Stok awal (batches with ED from the first shelf count) · 6 Penjamin & cara bayar · 7 Kalender kejadian (opsional). Badge per step: Selesai / Perlu dilengkapi / Belum. The clinic can serve patients once steps 1–6 are done.

### 5.17 Selling prices — Pengaturan › Daftar obat & harga [M]
1. KFA matching card for unmatched imports ("'Amoxsan 500' belum dikenali. Pilih yang benar:" + candidates + "Bukan salah satunya, cari manual").
2. **"N harga beli baru dari faktur"** card ("Tercatat otomatis saat barang diterima. Tinjau dampaknya ke harga jual."): per line, old → new purchase price and old → new selling price ("tetap (bukan tertinggi)" when it does not change the basis). Actions: Terapkan · Custom · Faktur keliru (forwards a claim to the supplier; old price stays). **"Terapkan semua"**.
3. Collapsible **"Aturan harga jual"**: basis radio (Harga beli tertinggi *Bawaan* · Rata-rata stok · Harga beli terakhir), margins (generik 25%, bermerek 20%, OOT & khusus 20%, minimum 10%). Changes need owner approval.
4. Table: Obat (+ class, margin) · Harga beli per pemasok (each supplier's last invoice price, "termurah" tag) · Dasar · Harga jual · Detail / Harga custom.
5. **"+ Tambah obat"** dialog: 1. Cari di daftar obat resmi (KFA) → 2. Kemasan beli / Satuan jual → 3. Pemasok, Harga beli per unit (HNA + PPN), Stok minimum, Rak, Masuk formularium, golongan flags.
6. "Impor daftar harga" (Excel offer from a supplier; matched per medicine before applying).
- Footer rule: "Setiap perubahan harga perlu persetujuan pemilik, punya tanggal mulai berlaku, dan tercatat. Tagihan yang sudah terbit tidak ikut berubah."
- Custom price below the minimum margin → red text "Di bawah margin minimum" + owner approval required.

### 5.18 Access — Pengaturan › Pengguna / Paket hak akses [M]
1. **Pengguna**: list (name + package, "(diubah)" if adjusted, "Belum ada"). Select → choose a package → adjust the per-menu level (Tidak ada / Lihat / Kerjakan / Setujui) → **"Simpan"**.
2. → Risky combination (e.g. Terima barang + Stok opname + Setujui selisih stok in one person) → warning on save, which can be overridden with a reason; the owner is notified.
3. **Paket hak akses**: Paket bawaan (Apoteker, TTK, Kasir, Dokter, Perawat, Pendaftaran, Pemilik, Admin klinik; each "dipakai N orang"); Paket buatan klinik. Default packages are editable, and "Kembalikan ke bawaan SEDIA" resets them. **"+ Paket baru"** / **"Salin"**.
4. Fixed guards (cannot be switched off): "tidak ada izin menghapus · pengaju tidak bisa menyetujui miliknya sendiri · admin tidak bisa mengubah izinnya sendiri · setiap perubahan izin dilaporkan ke pemilik."

### 5.19 Internet down [L demo, M real]
1. → The connection pill in the top bar turns from "Tersambung" to an offline state. A yellow bar under the top bar reads: "Internet putus sejak 09.12. Pendaftaran, pemeriksaan, resep, stok, dan kasir tetap jalan karena tersimpan di server klinik. Yang antre: N kiriman SATUSEHAT dan pesan WhatsApp ke pemasok; dikirim otomatis saat tersambung. Bila server klinik juga mati, pakai mode catat darurat di perangkat ini."
2. All local functions keep working. Outbound sends queue up.
3. Reconnect → toast "Internet tersambung lagi. N kiriman antre sedang dikirim."
4. **Mode catat darurat** [M]: when the clinic server is unreachable, the device records registrations, prescriptions, and payments locally (IndexedDB) with temporary numbers. They sync and are renumbered by the server later, and the temporary → final mapping is logged.

### 5.20 Sign in, PIN, sign out [M]
- Sign in with username + password. A short **PIN** (6 digits) per person for sensitive actions (approve, dispense OOT, close the drawer, change prices).
- Auto sign-out after 15 minutes idle (configurable). One active session per account.
- Avatar menu: Profil saya · Ubah PIN · Bantuan · **Keluar**.

### 5.21 Notifications [M in-app, P push/WhatsApp]
The bell in the top bar has a dot when unread. Items link to the page. Events: usulan diajukan (owner), pengganti diminta (doctor), temuan Tinggi (owner), barang ditahan > 1 day (pharmacist), invoice due (admin), izin pemasok < 60 days (admin), daily summary (owner, 20.00).


### 5.22 One-nurse service — profile "Pos kesehatan perawat" [M]
1. Hari ini shows one list "Siswa/santri datang" with **"+ Layani"**. One screen per visit: Pasien (search or quick add: name, kelas/kamar, tanggal lahir; NIK optional) → Keluhan & tanda vital → Diagnosa (everyday words → ICD-10) → Obat → Selesai. No queue, no cashier when the service model is `lembaga`.
2. Medicine search shows only `golongan_obat` **bebas** and **bebas terbatas** as selectable. Obat keras rows show a lock and "Perlu dokter pendelegasi".
3. Obat keras can be given only if (a) a **dokter pendelegasi** is registered (§7.8.2) and the nurse picks "Sesuai pendelegasian dr. …" with the standing-order reference, or (b) **"Tindakan darurat"** with a required reason (min 10 characters). Both are logged; (b) creates a Temuan "Obat keras diberikan tanpa dokter" (severity Sedang) for the owner/pondok admin.
4. **"Rujuk"** button: records referral (puskesmas / klinik / RS, reason) and prints or shares a referral note.
5. Narkotika, psikotropika, and prekursor can never be given in this profile.
- Stock, Perkiraan kebutuhan, Usulan pesanan, and Stok opname work the same; the approver is the facility owner/admin (e.g. pondok bendahara).
