# SEDIA PRD — Pages, app shell, mockup parity, build order

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 6. Page specs

### 6.1 App shell (all pages)
**Sidebar (left)**
- Brand: SEDIA logo + "Klinik Pratama {nama klinik}".
- Group **"Sering dipakai"** at the top: the user's pinned menus (a copy; the item **also stays in its normal group**). Pin button: pin icon at the row's right on hover/focus. Clicking the row label navigates; clicking the pin pins/unpins. Pins are stored per user (server-side).
- Groups in this order (only menus the user has at least Lihat on are shown):
  - **Pelayanan**: Hari ini · Pasien · Antrean · Pemeriksaan · Resep & obat · Kasir (label "Selesaikan layanan" in `lembaga` mode) · Tagihan penjamin
  - **Alur obat**: Perkiraan kebutuhan · Usulan pesanan · Persetujuan · Pesanan obat · Terima barang · Stok · Stok opname
  - **Pemilik**: Laporan · Catatan aktivitas · Pengaturan
- Each item has an icon in a circle and an optional count badge (e.g. Resep & obat "2", Persetujuan "1"). Active item: primary-tint background, bold, gradient icon circle. **No left vertical line.**
- **Collapsible**: the button in the top-left of the top bar toggles an icon-only sidebar (76 px). In collapsed mode, groups are separated by thin lines and badges sit on the icon corner. The preference is stored per user.
- Breakpoints: ≥ 1025 px full (232 px) or collapsed by choice; 701–1024 px icon-only (72 px, collapse button hidden); ≤ 700 px off-canvas drawer opened by the menu button, with a scrim.

**Top bar** (sticky, height 64)
- Left: collapse/menu button · page title.
- Right: connection pill ("Tersambung" / offline) · date (hidden < 1100 px) · notification bell with dropdown · avatar (initials) + name + package (name hidden < 1100 px) with dropdown: Profil saya, Ubah PIN, Bantuan, Keluar.
- The "Alat uji" button in the mockup is **test-only**. Remove it (§13.1).

**Page header (hero)**: gradient card (primary → primary-2) with title, one-line purpose, and primary action(s) on the right (white button). On phones the actions wrap below.

**Feedback**: toasts appear bottom-center for **12 s** with "Urungkan" when the action is reversible. Dialogs are in-page modals (never native `alert/confirm/prompt`).

**Responsive behavior (must match the mockup)**
- Two-pane pages (Pasien, Antrean, Resep & obat, Kasir; also Pengaturan › Pemasok/Penjamin/Pengguna/Paket): when the content area is < 900 px the panes stack; when it is < 640 px they become **master–detail**. The list shows first; selecting an item shows only the detail with "‹ Kembali ke daftar". Settings use "‹ Semua pengaturan" under 720 px.
- Stat card grids: 4 columns → 2 columns on phones (never 4 stacked).
- Tables on phones become cards: the first cell is the full-width title, then a 2-column grid of label-over-value pairs.
- Laporan on phones: summary figures first, then "Tanya laporan".
- Charts size to their container: max 640 px wide, height 190–200 px. Never stretch full-width on large screens.
- Tap targets ≥ 40 px. No horizontal page scroll at 390 px.

**Permission behavior**: a menu without Lihat is hidden. Pages with Lihat-only show actions disabled with a tooltip saying who can do it (e.g. "Diisi dokter").

### 6.2 Page list

Each page spec gives **Purpose · Content · Primary action · States · Tag**. Exact copy: see the mockup.

**Hari ini** [L] — *the main entry point for every role*
- Purpose: know what to do first without opening menus.
- Content: greeting ("Halo, {nama}!") + date + "Yang perlu Anda tindak hari ini, urut dari yang paling mendesak."; 2–6 action cards sorted by urgency (Mendesak → Perhatian → Saran SEDIA → Info). Each card has a label chip, a big figure, one sentence, and one action button.
- Cards per role (all derived):
  - Apoteker: Resep menunggu · Obat hampir kosong (→ Pesan mendesak) · Perlu dipakai dulu (Rp) · Usulan pesanan siap ditinjau · Barang ditahan · Stok opname terjadwal
  - Dokter: Antrean Anda · Permintaan obat pengganti · Info stok untuk resep
  - Perawat/Pendaftaran: Pasien menunggu tanda vital · Antrean ruang periksa · Data pasien belum lengkap
  - Pemilik: Temuan prioritas tinggi (only if any) · Menunggu persetujuan Anda · Ringkasan pengawasan 7 hari · Obat berisiko kedaluwarsa · Piutang penjamin
  - Admin: Perubahan hak akses minggu ini · Pegawai baru belum punya hak akses
- Multi-role users see the union, deduplicated, sorted by urgency.
- Empty: "Tidak ada yang mendesak hari ini." + illustration slot `sapaan`.

**Pasien** [M] — two-pane list/detail (§5.1). Primary action: "Daftar pasien baru". Detail actions: "Ubah data", "Buat kunjungan".

**Antrean** [M] — stats row + two-pane (§5.2). Primary action: "Panggil".

**Pemeriksaan** [L] — patient picker + two columns: left (Tanda vital, Keluhan utama, Anamnesa), right (Diagnosa, Resep) (§5.3). Primary action: "Simpan & kirim resep". On phones the vital-sign fields are 2 columns.

**Resep & obat** [L] — two-pane (§5.4). Primary action: "Serahkan obat". Secondary: "Retur / koreksi".

**Kasir** [M] — two-pane: list + Laci kasir card / bill detail (§5.5, 5.6). Primary action: "Catat pembayaran Rp Y" / "Selesaikan layanan".

**Tagihan penjamin** [M] — stats + invoice table (Invoice · Penjamin · Periode · Kunjungan · Nilai · Jatuh tempo · Status) + correction note explanation (§5.13). Primary action: "Susun invoice {bulan}".

**Perkiraan kebutuhan** [L]
- Tabs per disease group: Batuk pilek (ISPA) · Lambung · Diare · Kulit · Nyeri & demam · Penyakit kronis (configurable).
- AI card "PERKIRAAN SEDIA · 4 MINGGU KE DEPAN": one sentence + range ("Minggu depan biasanya 56–80 pasien.") + Dasar line + AI disclaimer.
- Line chart: weekly real counts (primary, solid) + forecast (accent, dashed) + range band (accent-tint) + "Hari ini" divider; y-axis grid of 5 lines; month labels. Legend: Catatan nyata · Perkiraan SEDIA · Rentang biasa.
- Card "Seberapa tepat perkiraan sebelumnya?": Meleset rata-rata (WAPE) · Cara lama (minggu sama tahun lalu) · Kejadian di dalam rentang (coverage, "10 dari 12 minggu"), all computed from the backtest.
- Empty / new clinic: "Perkiraan SEDIA belum aktif · Klinik Anda baru punya data 2 bulan…" + "Impor data Excel lama".
- Group demand appears **only as a reason**, never as an order quantity.

**Usulan pesanan** [L] — §5.7. Primary action: "Ajukan ke pemilik".

**Persetujuan** [L] — §5.8. Must be fully usable on a phone. Primary action: "Setujui Rp X".

**Pesanan obat** [M] — §5.9. Primary action: "Pesanan mendesak". Note: "Surat pesanan OOT dan golongan khusus memakai format tersendiri dan ditandatangani apoteker penanggung jawab." Empty state with illustration slot `pesanan_kosong`.

**Terima barang** [M] — §5.10. Primary action: "Simpan penerimaan".

**Stok** [L]
- Tabs: Semua · Hampir habis · Pakai dulu · ED ≤ 90 hari. Filter + search.
- Table (sortable by clicking column headers; on phones by an **"Urutkan"** control, §13.3): Obat (+ content + golongan chip) · Sisa · Pakai/hari · Perkiraan habis ("habis dalam N hari") · ED terdekat (days) · Status (Hampir habis / Cukup / Perlu dipakai dulu + "Rp X berisiko") · **Kartu stok**.
- Kartu stok drawer: per date in/out/balance with document links (resep, penerimaan, opname, retur), filterable by batch; plus a ruang periksa tab when that setting is on.
- Header action: "Lapor rusak / ED" (§5.12).

**Stok opname** [M] — §5.11. Primary action: "Kunci hitungan" → "Ajukan persetujuan".

**Laporan** [L summary, P full]
- Tanya laporan (§5.15).
- Summary cards: Belanja obat {bulan} · Nilai stok sekarang · Berisiko kedaluwarsa · Obat hampir habis.
- Pengawasan (7 hari): counts per type (Pembatalan, Koreksi, Penyerahan bukan batch ED terdekat, Perubahan hak akses, Nomor dokumen loncat, Harga faktur berbeda, Tutup kasir (selisih Rp X)) + "Lihat rinciannya".
- Kiriman SATUSEHAT: Terkirim bulan ini · Menunggu · Gagal, perlu dicek.
- Laporan lengkap [P]: Pembelian obat · Pemakaian obat · Perencanaan pembelian · OOT & golongan khusus · 10 besar penyakit (ICD-10) · Piutang penjamin (each with a period filter + PDF/Excel export).

**Catatan aktivitas** [L] — §5.14. Subtitle: "Tidak ada data yang bisa dihapus. Setiap pembatalan, koreksi, dan perubahan tercatat di sini."

**Pengaturan** [M]
- Left settings sidebar with visible group headers (uppercase small labels) and a "Set up klinik n/6" progress button on top:
  - OBAT & PEMASOK: Daftar obat & harga · Pemasok
  - PEMBAYARAN: Penjamin & cara bayar · Tarif layanan
  - ORANG & AKSES: Pengguna · Paket hak akses
  - KLINIK: Profil & model layanan · Kalender kejadian
  - KEAMANAN: Kepatuhan
- Active item: blue tint + bold, no left line.
- Sections:
  - *Set up klinik* (§5.16).
  - *Daftar obat & harga* (§5.17).
  - *Pemasok*: list with flags ("Izin hampir habis", "Hutang jatuh tempo") + "+ Tambah pemasok"; detail with Aktif/Nonaktifkan and 6 tabs. **Profil** (Jenis, Nomor izin + expiry warning, Apoteker penanggung jawab, Alamat, Kontak sales, "Kirim WhatsApp", "Ubah profil"). **Syarat dagang** (Minimal order, Termin bayar, Diskon, Ongkos kirim, Hari kirim, Batas jam pesan, Lama kirim rata-rata "dihitung otomatis"; "Usulan pesanan memakai syarat ini…"). **Katalog & harga** (Obat · Harga terakhir · Faktur; "Impor daftar harga"). **Kinerja** (Lama kirim, Pesanan terpenuhi, Tepat waktu, Klaim / retur; derived from Terima barang). **Pesanan & hutang** (Belum dibayar, Jatuh tempo terdekat, SP list). **Dokumen** (Izin PBF / SIA, Sertifikat CDOB, SP khusus OOT & prekursor, Faktur pajak; status + "Unggah").
  - *Penjamin & cara bayar*: payer list + "+ Tambah penjamin"; Cara bayar pasien toggles (Tunai, QRIS klinik, Transfer bank, Kartu debit, Boleh dibagi ke dua cara bayar, Bayar belakangan (perlu persetujuan pemilik)). Per payer: Impor daftar peserta · Yang ditanggung (Semua (100%) / Sampai batas per kunjungan / Persentase) · Batas per kunjungan · Tidak ditanggung (Vitamin & suplemen, Obat di luar formularium, Tindakan estetika, Surat keterangan) · Wajib cek kepesertaan · Periode invoice · Jatuh tempo · Rincian di invoice · "Simpan aturan" ("Aturan baru berlaku untuk kunjungan setelah disetujui. Invoice yang sudah terbit tidak berubah.").
  - *Tarif layanan*: Layanan · ICD-9-CM · one column per payer (or "tidak ditanggung") · Ubah; "+ Tambah layanan"; changes need owner approval + effective date.
  - *Pengguna*, *Paket hak akses* (§5.18).
  - *Profil & model layanan*: clinic profile fields (Nama, Nomor izin, Alamat, Apoteker penanggung jawab + SIPA, Jam buka, Logo) + all clinic settings in §8 as radio cards. Under `lembaga`: per-user "Boleh melihat nilai rupiah" toggles.
  - *Kalender kejadian*: Kejadian · Tanggal · Pengaruh biasanya; "Impor kalender akademik"; "+ Tambah kejadian".
  - *Kepatuhan*: Kode & data (% diagnoses ICD-10, % procedures ICD-9-CM, medicines matched to KFA, % addresses with region code) · SATUSEHAT (Status kredensial, Kunjungan siap dikirim) · Perlindungan data (Akses rekam medis tercatat, Data sensitif terenkripsi, Cadangan harian terenkripsi "Terakhir 02.00", Akses vendor ke rekam medis "Tidak diizinkan").

**Profil saya / Ubah PIN / Bantuan** [M] — simple pages: name, phone, package (read-only), change password; change PIN (old PIN + new PIN twice); help = short how-to per role (adapted from the mockup's "Cara mencoba" task list, but written as help, not as test tasks).

### 6.3 States every page must implement
| State | Rule |
|---|---|
| Loading | Skeleton blocks in the card shapes; never a blank screen > 300 ms |
| Empty | Sentence + next action (+ illustration slot where the mockup has one) |
| Error (server) | Inline message in the card: what failed + "Coba lagi"; the form keeps its input |
| Validation | Inline under the field, plain words; the button stays disabled until valid |
| Offline | Works locally; yellow bar; outbound sends show "Menunggu dikirim" |
| No permission | Hidden menu; disabled action with tooltip "Hanya {peran} yang bisa …" |
| Locked record | Read-only + reason ("Terkunci setelah tutup kasir 31 Okt") + "Koreksi" where allowed |

## 13. Mockup reference, parity exceptions, and build order

**Mockup:** https://claude.ai/artifact/L61AsAhdjYRciX3Qe1wPKq (v14, 2 Nov 2026). Commit a copy as `docs/mockup/sedia-mockup.html` so agents without claude.ai access can open it locally. Use the in-mockup "Alat uji › Masuk sebagai" to view each role, and the help task list to reach each state.

### 13.1 Test-only: present in the mockup, must NOT ship
- "Alat uji" button and dropdown (Masuk sebagai, Putuskan/Sambungkan internet, Cara mencoba). Real users sign in (§5.20).
- "Cara mencoba" page and task banner, the assumption checklist, "Salin catatan", and the designer slot-marker toggle ("Tampilkan penanda slot"). Replace with **Bantuan** (§6.2).
- The phase label next to page titles (Demo lomba / MVP pilot / Produk).
- Demo shortcuts: "Lihat sebagai klinik baru", "Lihat contoh (anggap sudah diajukan)", "masuk sebagai dr. Andi" links.

### 13.1b Added in v1.2 (mockup v15)
The mockup now shows: Jenis fasilitas, Mode data, Format nomor RM, Dokter pendelegasi, and Layanan untuk pasien umum (Pengaturan › Profil & model layanan); Set up step "Jenis fasilitas"; user **Ns. Laila Rahmawati** (Paket Perawat tunggal) with the reduced menu, one-screen service, obat keras lock, Tindakan darurat, and Rujuk (§5.22). In the mockup, choosing Ns. Laila in Alat uji switches the profile to Pos kesehatan perawat; in the app the profile is a facility setting, not tied to a user. The Mode data contoh ribbon button "Lihat tampilan Mode data contoh (alat uji)" is test-only (§13.1).

### 13.2 Simulated in the mockup: must be built for real
| Mockup behavior | Real implementation | Tag |
|---|---|---|
| Internet toggle + yellow bar | Real connectivity detection + outbox + clinic server (§9.3) | [L] sim / [M] real |
| SATUSEHAT "(simulasi)" counts | FHIR mapping stored now; sending after credentials | [M] store / [P] send |
| Toast "Mockup: impor Excel…" (medicines, prices, participants, calendar, old usage data) | Real import with column mapping, preview, and validation errors per row | [M] |
| Excel/PDF export toasts | Real exports (exceljs, PDF with letterhead) | [M] |
| CSV export via the artifact download | Normal file download | [L] |
| Tanya laporan keyword matching | LLM → whitelisted templates (§9.4) | [L] 4 templates / [P] more |
| "Kirim WhatsApp" toasts | WhatsApp deep link (wa.me) with prefilled text + PDF link; Business API later | [M] |
| "Jadikan laporan rutin" toast | Scheduled email | [P] |
| Notifications as toasts | In-app notification center; push + WhatsApp | [M] / [P] |
| Profil saya / Ubah PIN / Bantuan / Keluar toasts | Real pages and sign-out | [M] |
| Forecast chart + accuracy numbers (example data) | Nightly forecast + backtest tables | [L] |
| Signature canvas stored in memory | Stored image (S3) linked to the bill | [M] |
| "Unggah" documents, "Lampirkan foto faktur/foto" | Real uploads (images/PDF ≤ 10 MB) | [M] |
| "Pilih tanggal" filter | Date-range picker | [M] |
| Undo toasts that restore memory state | Undo = compensating command within 12 s, only if nothing depends on it | [M] |

### 13.3 Polish backlog: not finished in the mockup, build as specified here
1. **"Urutkan" control on phones** for the Stok table (and every sortable table): a select with the same columns + direction; the "klik judul kolom untuk mengurutkan" hint shows only on desktop.
2. **Custom icons and illustrations** from the team's designer, dropped into the slots in §9.6. Until delivered, use the mockup's line icons.
3. **Dark theme**: tokens exist; ship only after v1 ([P]).
4. Bantuan content per role (rewritten from the mockup's task list as how-to text).
5. Real date-range filters wherever the mockup has "Pilih tanggal".
6. Disposal (pemusnahan) with berita acara + witness ([P]).
7. Queue display screen / voice call ([P]).
8. Multi-clinic switching for owners with several clinics ([P]).
9. Anything else the agent finds missing must be raised as a question, not invented.

### 13.4 Build order
1. **[L] Demo lomba**: data model core (obat, batch, mutasi, resep, usulan, pesanan, catatan_aktivitas) → Hari ini → Pemeriksaan → Resep & obat (FEFO, substitution, partial) → Stok (+ Kartu stok) → Perkiraan (nightly job + backtest) → Usulan → Persetujuan (phone) → auto SP → Catatan aktivitas + Temuan (5 rules) → Laporan summary + Tanya laporan (4 templates) → offline simulation + outbox.
2. **[M] MVP pilot**: auth + PIN + packages → Pasien → Antrean → Kasir (+ blind close, split, `lembaga` mode) → Tagihan penjamin + invoices + nota koreksi → Terima barang → Stok opname → Pesanan (WhatsApp, urgent) → Pengaturan (all sections) + Set up klinik + imports → clinic server deployment + mode catat darurat → real exports.
3. **[P] Produk**: multi-tenant + RLS → SATUSEHAT live → full reports + scheduled reports → push/WhatsApp notifications → disposal → dark theme → vendor admin console (no medical-record access).

### 13.5 Seed data and end-to-end tests
- Seed the mockup's fixtures: 5 users (+ Fajar without a package), 12 patients, 23 medicines with batches and EDs, 4 suppliers, 4 payers, the queue, 2 waiting prescriptions, the Kasir list, 4 invoices, the catatan rows, the Temuan/Apresiasi scenarios, the calendar events, 14 months of synthetic weekly visits per disease group. Because seed figures come from §7.3, small differences from the mockup's example numbers are expected (Q14).
- Write one Playwright test per help task (the mockup's 22 "Cara mencoba" tasks): t1 short-stock prescription · t2 build and submit usulan · t3 approve · t4 dyspepsia diagnosis + prescription · t5 bill a pondok patient · t7 internet down · t8 set up clinic · t6 assign access · t9 patient filter · t10 queue call/skip/cancel · t11 blind drawer close · t12 usulan Aksi · t13 near-ED stock · t14 review Temuan · t15 Tanya laporan + export · t16 payer rules + payment methods · t17 `lembaga` mode · t18 price basis + custom · t19 add medicine + invoice prices · t20 supplier data · t21 custom package · t22 pin menu + collapse sidebar. Each asserts the "Hasil yang diharapkan" text of that task in the mockup.
