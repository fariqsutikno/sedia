# SEDIA PRD — API spec

> Part of the SEDIA spec set. Start at **00-README.md**. Section numbers (§) are global across all files; the README maps each § to its file.

## 15. API spec

This section defines the contract between the screens and the server (§15.1–15.7), the external integrations (§15.8), and clinic-server ↔ cloud sync (§15.9). Paths and field names are normative. If a framework favors server actions instead of REST, keep the same names, permission checks, and payloads.

### 15.1 Conventions
- **Base:** `/api/v1`, JSON over HTTPS (TLS on the LAN too, §9.5). UTF-8. Field names in `snake_case`, Indonesian domain words as in §7.2.
- **Auth:** an HTTP-only, Secure, SameSite=Lax session cookie + a CSRF token header `X-CSRF-Token` on every non-GET call. The session carries `pengguna_id`, `klinik_id`, and effective permissions.
- **PIN step-up:** sensitive calls require `X-SEDIA-PIN-Token`, obtained from `POST /auth/pin` and valid for 5 minutes for one `tujuan`. Marked 🔒 in the catalog.
- **No DELETE method exists** for any business resource (§11). Cancellation = `POST …/batalkan` with `alasan`. Correction = `POST …/koreksi`. Deactivation = `POST …/nonaktifkan`. Logout = `POST /auth/keluar`. An automated test asserts that no route uses DELETE except `DELETE /me/sesi/{id}` (revoke one's own session).
- **Idempotency:** every POST that creates a document accepts `Idempotency-Key` (UUID). The server stores the key for 7 days and returns the original response on repeat. **Required** for offline-queued calls (§15.9).
- **Concurrency:** mutable resources return `versi`. Updates send `If-Match: {versi}`; a mismatch returns 409 `VERSI_BERUBAH`.
- **Time:** the server sets all timestamps (ISO 8601 with the clinic's offset). Client-sent timestamps are ignored except `waktu_lokal` in offline sync, which is stored for audit only.
- **Money** = integer rupiah. **Quantity** = decimal string with up to 2 decimals (`"10"`, `"0.5"`).
- **Pagination:** cursor based: `?limit=50&cursor=…` → `{ "data": [...], "next_cursor": "…" | null }`.
- **Filtering:** query params named after §6 filters (`q`, `status`, `penjamin_id`, `tab`, `sort`, `dir`, `dari`, `sampai`).
- **Redaction:** the server removes rupiah fields (never sends nulls that the UI might format as Rp 0) when `klinik.model_layanan = lembaga` and the user lacks `lihat_rupiah`. Clinical fields (`anamnesa`, diagnoses) are removed for users without `Pemeriksaan:lihat`.
- **Audit:** every non-GET call writes `catatan_aktivitas` server-side; clients never write audit rows directly. GETs on medical records write `akses_rekam_medis`.
- **Errors:** HTTP status + body:
```json
{ "error": { "kode": "PENGAJU_TIDAK_BOLEH_MENYETUJUI", "pesan": "Anda yang mengajukan, jadi tidak bisa menyetujui sendiri.", "field": null, "detail": {} } }
```
`pesan` is UI-ready Indonesian (§3 vocabulary) and shown as is. The catalog is in §15.6.

### 15.2 Permission keys
Packages (§5.18) grant a level per key: `none` < `lihat` < `kerjakan` < `setujui` (each includes the lower ones). Endpoints declare the minimum level.

| Key (UI label) | Covers |
|---|---|
| `pasien` (Pasien) | Pasien, Antrean, kunjungan creation |
| `pemeriksaan` (Pemeriksaan) | Vital signs, keluhan, anamnesa, diagnosis (diagnosis also needs the doctor flag on the user), resep writing |
| `resep` (Resep & obat) | Serving prescriptions, substitution, retur |
| `kasir` (Kasir) | Bills, payments, drawer, Tagihan penjamin, invoices |
| `stok` (Stok) | Stock views, Kartu stok, Perkiraan kebutuhan (lihat), Lapor rusak / ED (kerjakan) |
| `terima` (Terima barang) | Receipts, Barang ditahan |
| `opname` (Stok opname) | Counting sessions |
| `pesanan` (Pesanan obat) | Usulan (kerjakan = edit/submit), Pesanan, urgent orders |
| `persetujuan_pesanan` (Persetujuan pesanan) | Approving usulan, urgent orders above the limit, price/tarif/payer rule changes, discounts, refunds; **owner-level: sees Temuan and Apresiasi** |
| `selisih_stok` (Setujui selisih stok) | Approving count adjustments and quarantine |
| `laporan` (Laporan) | Laporan, Tanya laporan, Catatan aktivitas (Semua tab) |
| `pengaturan` (Pengaturan) | Settings, users, packages, imports (kerjakan); approvals of settings are under `persetujuan_pesanan:setujui` |

Facility profile (§7.8) adds the default package **Perawat tunggal** and **Admin lembaga**; `/me` returns `profil_fasilitas` and `mode_data`. Medicine search (`/obat/cari`) returns `boleh_diberikan: bool` + `alasan_kunci` per row for the current user (§7.8.2); the server re-checks on save (error `OBAT_PERLU_DOKTER`).

User flags (not packages): `dokter` (may set diagnosis and approve "Beda isi"), `apoteker_pj` (responsible pharmacist: signs SP, may approve "Beda isi" when the setting allows), `lihat_rupiah`.

Menu visibility = at least `lihat` on the key in this table (§6.1). Admins with `pengaturan:kerjakan` see Catatan aktivitas limited to `jenis = Hak akses`.

### 15.3 Endpoint catalog

Legend: 🔒 = PIN step-up; **[tag]** = phase; ⚡ = must work offline on the clinic server (all endpoints do in [M]; ⚡ marks those that the **mode catat darurat** PWA must also queue locally).

**Auth & me**
| Method · Path | Purpose | Permission | Notes |
|---|---|---|---|
| POST `/auth/masuk` | Sign in (username, password) | — | Rate-limited; returns the user + permissions |
| POST `/auth/keluar` | Sign out | session | |
| POST `/auth/pin` | Get a PIN token `{pin, tujuan}` | session | 5 wrong → 423 `PIN_TERKUNCI` for 5 min + owner notified |
| GET `/me` | Profile, packages, effective permissions, flags, pins, sidebar_mini | session | |
| PATCH `/me/preferensi` | `{pins: [...], sidebar_mini: bool}` | session | Per-user, synced across devices (AC-SH-2/3) |
| POST `/me/ubah-pin` 🔒 | Change PIN | session | |
| POST `/me/ubah-sandi` | Change password | session | |
| GET `/me/sesi` · DELETE `/me/sesi/{id}` | List / revoke own sessions | session | Only allowed DELETE |

**Shell**
| Method · Path | Purpose | Permission | Notes |
|---|---|---|---|
| GET `/hari-ini` | Cards for the user's roles (§6.2), already sorted | session | Each card: `{kode, label_status, judul, angka, kalimat, aksi:{label, tujuan}}` |
| GET `/notifikasi` · POST `/notifikasi/{id}/baca` | Bell list / mark read | session | |
| GET `/status` | Connection: `{internet: bool, sejak, antre: {satusehat, whatsapp, email}}` | session | Drives the connection pill + yellow bar |
| GET `/stream` | Server-sent events: `hari_ini_berubah`, `notifikasi`, `status`, `antrean_berubah` | session | Fallback: poll every 30 s |

**Pasien & antrean [M]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/pasien?q=&penjamin_id=&status=` | Search (RM/NIK/name/birth date; ≥ 3 chars) | pasien:lihat |
| POST `/pasien` ⚡ | Register (NIK duplicate → 409 `NIK_SUDAH_ADA` with `detail.pasien_id`) | pasien:kerjakan |
| GET `/pasien/{id}` | Detail + visit history (clinical fields redacted per permission) | pasien:lihat |
| POST `/pasien/{id}/koreksi` | New version of patient data | pasien:kerjakan |
| GET `/penjamin/{id}/peserta?no=` | Membership check | pasien:lihat |
| POST `/kunjungan` ⚡ | Create visit → returns `no_antrean` | pasien:kerjakan |
| GET `/antrean?ruang_id=&tab=` | Queue + stats | pasien:lihat |
| POST `/kunjungan/{id}/panggil` · `/lewati` | Call / skip | pasien:kerjakan |
| POST `/kunjungan/{id}/batalkan` | `{alasan}` (required) | pasien:kerjakan |

**Pemeriksaan [L]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/pemeriksaan/antrean` | Patient picker list | pemeriksaan:lihat |
| GET `/kunjungan/{id}/rekam-medis` | Current version + history | pemeriksaan:lihat |
| PUT `/kunjungan/{id}/rekam-medis` ⚡ | Save vitals, keluhan, anamnesa (new version if already saved) | pemeriksaan:kerjakan |
| GET `/icd10/cari?q=` | Diagnosis search (everyday words, typos, abbreviations) → `[{kode, nama, cocok_karena}]` | pemeriksaan:lihat |
| GET `/icd10/sering` | "Sering dipakai di klinik ini" | pemeriksaan:lihat |
| PUT `/kunjungan/{id}/diagnosa` | `[{kode_icd10, utama}]` | pemeriksaan:kerjakan + `dokter` |
| GET `/obat/cari?q=&untuk_resep=1` | Medicine search with stock and the inline "Sama isinya" suggestion | pemeriksaan:lihat |
| GET `/resep-favorit?kode_icd10=` | Favorite prescription for a diagnosis | pemeriksaan:lihat |
| POST `/kunjungan/{id}/resep` ⚡ | `{status: draf|kirim, baris:[{obat_id, jumlah, aturan_pakai, diagnosa_kode}]}`; 422 `OOT_WAJIB_NIK`; 200 with `peringatan: JUMLAH_TIDAK_WAJAR` unless `konfirmasi: true` | pemeriksaan:kerjakan + `dokter` |
| GET `/permintaan-pengganti?status=menunggu` | Doctor's substitution requests | pemeriksaan:kerjakan + `dokter` |
| POST `/permintaan-pengganti/{id}/jawab` 🔒 | `{setuju: bool, catatan}` | `dokter` or `apoteker_pj` (setting) |

**Resep & obat [L]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/resep?tab=menunggu|diserahkan|semua&q=` | List | resep:lihat |
| GET `/resep/{id}` | Detail with FEFO batch plan per line + `kurang` + substitution options (§14.6.4) | resep:lihat |
| POST `/resep/{id}/pengganti` | `{resep_detail_id, obat_pengganti_id, tingkat}`: `sama_isi` applies immediately; `beda_isi` creates a `permintaan_pengganti` | resep:kerjakan |
| POST `/resep/{id}/serahkan` ⚡ 🔒(if OOT) | `{baris:[{resep_detail_id, batch_id?, jumlah, non_fefo_alasan?}], sebagian: bool}` → writes penyerahan, mutasi, permintaan_tak_terlayani | resep:kerjakan |
| POST `/resep/{id}/batalkan` | Only before any dispensing | resep:kerjakan |
| POST `/penyerahan/{id}/retur` | `{jumlah, alasan, tujuan: batch_asal|karantina}` | resep:kerjakan |

**Kasir & tagihan penjamin [M]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/tagihan?tab=menunggu|lunas|semua&waktu=hari_ini|kemarin|rentang&dari=&sampai=&penjamin_id=` | Cashier list | kasir:lihat |
| GET `/tagihan/{id}` | Lines with porsi + reasons, totals, enabled payment methods | kasir:lihat |
| POST `/tagihan/{id}/tanda-tangan` ⚡ | multipart PNG | kasir:kerjakan |
| POST `/tagihan/{id}/diskon` | `{persen|nominal, alasan}` → above limit creates an approval item | kasir:kerjakan |
| POST `/tagihan/{id}/bayar` ⚡ | `{pembayaran:[{metode, jumlah}]}`; sum must equal porsi_pasien (422 `JUMLAH_BAGI_TIDAK_SAMA`); requires a signature when porsi_penjamin > 0 (422 `TANDA_TANGAN_WAJIB`) | kasir:kerjakan |
| POST `/tagihan/{id}/selesaikan` ⚡ | `lembaga` mode or porsi_pasien = 0 | kasir:kerjakan |
| POST `/tagihan/{id}/batalkan` | Unpaid: `{alasan}`; paid: creates an approval item + refund on approval | kasir:kerjakan |
| GET `/shift/aktif` | Current shift (no system total) | kasir:kerjakan |
| POST `/shift/{id}/hitung` 🔒 | `{pecahan:{"100000":n,…}, koin_lainnya}` → **only now** returns `total_sistem`, `selisih`; the counts are locked | kasir:kerjakan |
| POST `/shift/{id}/tutup` | `{keterangan, saksi_id}` (required if selisih ≠ 0) | kasir:kerjakan |
| GET `/tagihan-penjamin/ringkasan` | Belum ditagih, piutang, lewat tempo | kasir:lihat |
| GET `/invoice-penjamin?status=` · GET `/invoice-penjamin/{id}` | List / detail | kasir:lihat |
| POST `/invoice-penjamin` | Draft `{penjamin_id, periode}` → lines from unbilled visits | kasir:kerjakan |
| POST `/invoice-penjamin/{id}/terbitkan` 🔒 | Lock + number | kasir:kerjakan |
| POST `/invoice-penjamin/{id}/tandai-terkirim` | | kasir:kerjakan |
| GET `/invoice-penjamin/{id}/berkas?format=pdf|xlsx` | File | kasir:lihat |
| POST `/invoice-penjamin/{id}/pembayaran` | `{jumlah, tanggal, referensi}` | kasir:kerjakan |
| POST `/invoice-penjamin/{id}/nota-koreksi` | `{kunjungan_id, nilai, alasan, tindak}` → approval if `hapus_buku` | kasir:kerjakan |

**Stok, opname [L/M]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/stok?tab=semua|hampir_habis|pakai_dulu|ed90&q=&sort=&dir=` | Table with derived columns (§7.3) | stok:lihat |
| GET `/obat/{id}/kartu-stok?dari=&sampai=&batch_id=&lokasi=` | Stock card rows with running balance + document links | stok:lihat |
| POST `/lapor-rusak` | `{batch_id, jumlah, sebab, penyetuju_id, foto}` | stok:kerjakan |
| POST `/stok/ajukan` | `{jenis: rusak\|koreksi, batch_id, jumlah, alasan, catatan?}` → menunggu; stok belum berubah | stok:kerjakan |
| POST `/stok/putuskan` 🔒 | `{pengajuan_id, putusan: setujui\|tolak, alasan?}`; setuju = mutasi `pemusnahan`/`penyesuaian` + batch berubah dalam satu transaksi; 403 `SETUJUI_SENDIRI` bila pengaju | selisih_stok:setujui |
| POST `/stok/karantina` · `/stok/kembalikan` | `{batch_id, alasan, catatan?}` · `{batch_id}`; status batch `KARANTINA`, keluar dari stok tersedia | stok:kerjakan |
| POST `/lapor-rusak/{id}/setujui` 🔒 | By `penyetuju_id` only (≠ pelapor) | selisih_stok:setujui |
| GET `/opname?status=` · GET `/opname/{id}` | Sessions; **`jumlah_sistem` absent until locked** | opname:lihat |
| PUT `/opname/{id}/hitung` ⚡ | `[{obat_id, batch_id?, jumlah_fisik}]` | opname:kerjakan |
| POST `/opname/{id}/kunci` | Irreversible; returns system quantities + differences | opname:kerjakan |
| POST `/opname/{id}/ajukan` | `{alasan_per_baris}` | opname:kerjakan |
| POST `/opname/{id}/putuskan` 🔒 | `{setuju: bool, catatan}`; 403 if the caller counted | selisih_stok:setujui |

**Perkiraan, usulan, persetujuan, pesanan, terima [L/M]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/perkiraan?kelompok_id=` | Series (actual + forecast + band), sentence, basis, accuracy card | stok:lihat |
| GET `/usulan/berjalan` | Current usulan: header stats, narasi, per-supplier subtotals, groups, lines with `rincian_hitung` | pesanan:lihat |
| PATCH `/usulan/{id}/baris/{baris_id}` | `{jumlah_diubah, alasan_ubah}`; > 20% change without a reason → 422 `ALASAN_UBAH_WAJIB` | pesanan:kerjakan |
| POST `/usulan/{id}/aksi` | `{baris_ids:[…], aksi: tunda|keluar|mendesak|ganti_pemasok, pemasok_id?}` | pesanan:kerjakan |
| POST `/usulan/{id}/ajukan` | → Diajukan + owner notification | pesanan:kerjakan |
| POST `/usulan/{id}/hitung-ulang` | Recompute now (after stock changes) | pesanan:kerjakan |
| GET `/persetujuan` | Submitted usulan + other items ("Lainnya menunggu Anda") | persetujuan_pesanan:lihat |
| POST `/usulan/{id}/putuskan` 🔒 | `{baris:[{baris_id, keputusan: setuju|ubah|tolak, jumlah?, catatan?}], kembalikan?: {catatan}}`; 403 `PENGAJU_TIDAK_BOLEH_MENYETUJUI` → creates SPs per supplier/class | persetujuan_pesanan:setujui |
| POST `/persetujuan/{item_id}/putuskan` 🔒 | Generic approval items (price, tarif, payer rule, discount, refund, account, risky access, urgent order) | persetujuan_pesanan:setujui |
| GET `/pesanan?status=` · GET `/pesanan/{id}` | Orders | pesanan:lihat |
| GET `/pesanan/{id}/sp.pdf` | SP document with letterhead | pesanan:lihat |
| POST `/pesanan/{id}/kirim` | Marks Dikirim + returns `wa_link` (§15.8.5) | pesanan:kerjakan |
| POST `/pesanan/mendesak` | `{obat_id, pemasok_id, jumlah}` → sent or approval item (limit §8) | pesanan:kerjakan |
| POST `/pesanan/{id}/batalkan` | Before the first receipt | pesanan:kerjakan |
| GET `/penerimaan/masuk` | Orders awaiting receipt | terima:lihat |
| POST `/penerimaan` ⚡ | `{pesanan_id, no_faktur, foto_faktur, baris:[{obat_id, jumlah_datang, bonus, no_batch?, ed?, harga_faktur, tahan?: {sebab}}]}`; missing batch/ED forces `ditahan` | terima:kerjakan |
| GET `/penerimaan/ditahan` · POST `/penerimaan/ditahan/{id}/lengkapi` · `/kembalikan` | Barang ditahan | terima:kerjakan |

**Laporan, catatan [L]**
| Method · Path | Purpose | Permission |
|---|---|---|
| GET `/laporan/ringkasan` | Summary cards, pengawasan 7 hari, SATUSEHAT counts | laporan:lihat |
| POST `/laporan/tanya` | `{pertanyaan}` or `{template_kode, parameter}` (chips) → `{dipahami_sebagai, kolom, baris, grafik?, cara_menghitung}` (§14.8) | laporan:lihat |
| GET `/laporan/tanya/{log_id}/ekspor?format=csv|xlsx|pdf` | Export the last result (re-runs the query) 🔒 for patient-level data | laporan:lihat |
| POST `/laporan/rutin` | `{template_kode, parameter, jadwal, penerima}` **[P]** | laporan:lihat |
| GET `/laporan/lengkap/{kode}?periode=&format=` | Full reports **[P]** | laporan:lihat |
| GET `/catatan?jenis=&oleh=&dari=&sampai=` | Activity log | laporan:lihat (admin: Hak akses only) |
| GET `/temuan?status=` · POST `/temuan/{id}/tandai` | `{hasil: wajar|tindak_lanjut, catatan}` | persetujuan_pesanan:setujui |
| GET `/apresiasi` | | persetujuan_pesanan:setujui |

**Pengaturan [M]** (all writes need `pengaturan:kerjakan`; changes marked ✓ create an owner approval item)
| Method · Path | Purpose |
|---|---|
| GET/PUT `/pengaturan/klinik` | Profile + §8 clinic settings (✓ for model_layanan, urutan_bayar, batas values) |
| PUT `/pengaturan/klinik/lihat-rupiah` | `{pengguna_id: bool}` (✓) |
| GET `/pengaturan/setup` | Set up steps + status (§5.16) |
| GET `/pengaturan/obat?q=` · POST `/pengaturan/obat` · POST `/pengaturan/obat/{id}/koreksi` · `/nonaktifkan` | Medicine master |
| GET `/kfa/cari?q=` | KFA lookup (§15.8.2) |
| POST `/pengaturan/obat/impor` → GET `/pengaturan/obat/impor/{job}` | Excel import with KFA auto-match; returns unmatched + candidates |
| POST `/pengaturan/obat/impor/{job}/cocokkan` | `{baris, kode_kfa | cari_manual}` |
| GET/PUT `/pengaturan/harga/aturan` | Basis, margins, rounding (✓) |
| GET `/pengaturan/harga?q=` | Table: price per supplier, basis, selling price |
| POST `/pengaturan/harga/{obat_id}/custom` | `{harga, berlaku_mulai, alasan}` (✓) |
| GET `/pengaturan/harga/faktur-baru` · POST `/pengaturan/harga/faktur-baru/{id}` | `{tindakan: terapkan|custom|faktur_keliru, harga?}`; `POST …/terapkan-semua` |
| POST `/pengaturan/harga/impor` | Supplier price list import |
| GET/POST `/pengaturan/pemasok` · GET/PUT `/pengaturan/pemasok/{id}` · POST `…/nonaktifkan` | Profile, syarat dagang |
| GET `/pengaturan/pemasok/{id}/katalog` · `/kinerja` · `/hutang` · `/dokumen` | Tabs (derived data read-only) |
| POST `/pengaturan/pemasok/{id}/dokumen` | Upload (multipart) |
| GET/POST `/pengaturan/penjamin` · PUT `/pengaturan/penjamin/{id}/aturan` (✓) | Payers + rules |
| POST `/pengaturan/penjamin/{id}/peserta/impor` | Participant list import |
| GET/PUT `/pengaturan/cara-bayar` | Methods (✓ for accounts) |
| GET/POST `/pengaturan/layanan` · PUT `/pengaturan/tarif/{layanan_id}` | Services + per-payer tariffs (✓) |
| GET/POST `/pengaturan/pengguna` · PUT `/pengaturan/pengguna/{id}/akses` · POST `…/nonaktifkan` | Users; PUT returns `peringatan: KOMBINASI_BERISIKO` → resend with `{lanjut: true, alasan}`; 403 `TIDAK_BOLEH_UBAH_IZIN_SENDIRI` |
| GET/POST `/pengaturan/paket` · PUT `/pengaturan/paket/{id}` · POST `…/salin` · POST `…/kembalikan-bawaan` | Packages |
| GET/POST `/pengaturan/kalender` · POST `/pengaturan/kalender/impor` | Calendar events |
| GET `/pengaturan/kepatuhan` | Compliance figures (derived) |
| POST `/impor/riwayat` | Old visits/usage for forecasting (§14.2) |

### 15.4 Key payload examples

**GET /hari-ini** (Rina)
```json
{ "sapaan": "Halo, Rina Wulandari!", "tanggal": "Senin, 2 November 2026",
  "kartu": [
    { "kode": "resep_menunggu", "label_status": "Mendesak", "judul": "Resep menunggu", "angka": "2 resep",
      "kalimat": "Ahmad Fauzi (obat kurang) dan Budi Santoso (obat OOT).",
      "aksi": { "label": "Layani resep", "tujuan": "/resep?tab=menunggu" } },
    { "kode": "usulan_siap", "label_status": "Saran SEDIA", "judul": "Usulan pesanan siap ditinjau",
      "angka": "10 obat · Rp 1.523.900", "kalimat": "2 obat harus dipesan minggu ini.",
      "aksi": { "label": "Tinjau usulan", "tujuan": "/usulan" } } ] }
```
The server builds `angka` and `kalimat` from §7.3 formulas, so the screen never formats business sentences itself.

**GET /resep/{id}** (short line)
```json
{ "id": "…", "pasien": {"nama": "Ahmad Fauzi", "no_antrean": "A-011", "penjamin": "Pondok Al-Hikmah"},
  "dokter": "dr. Andi Pratama", "diagnosa": ["J06.9"],
  "baris": [{ "resep_detail_id": "…", "obat": "Amoksisilin 500 mg", "diminta": "15", "satuan": "kapsul",
      "rencana_batch": [{"batch_id": "…", "no_batch": "AMX2409", "ed": "2027-05-30", "jumlah": "10"}],
      "kurang": "5", "aturan_pakai": "3×1 sampai habis",
      "pengganti": {
        "judul": "AMOKSISILIN KURANG 5 KAPSUL · PILIH SATU",
        "opsi": [
          {"tingkat": "sama_isi", "obat_id": "…", "nama": "Amoxsan 500 mg", "stok": "120", "harga_teks": "+Rp 7.250 dibayar pasien", "aksi": "Pakai"},
          {"tingkat": "beda_isi", "obat_id": "…", "nama": "Sefadroksil 500 mg", "stok": "200", "harga_teks": "Ditanggung pondok", "aksi": "Tanya dokter"},
          {"tingkat": "sebagian", "teks": "10 sekarang, 5 menyusul", "harga_teks": "Pasien dihubungi", "aksi": "Pilih"} ],
        "catatan_otomatis": "Otomatis tercatat: 5 kapsul Amoksisilin diminta tapi kurang. Dipakai SEDIA agar pesanan berikutnya tidak meremehkan kebutuhan." } }],
  "ai_disclaimer": "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada tenaga kesehatan." }
```

**POST /usulan/{id}/putuskan**
```json
{ "baris": [
    {"baris_id": "…amx", "keputusan": "setuju"},
    {"baris_id": "…amb", "keputusan": "ubah", "jumlah": "400", "catatan": "Cukup 400 dulu"},
    {"baris_id": "…aml", "keputusan": "tolak", "catatan": "Stok masih ada"} ] }
```
→ `200 { "status": "disetujui_sebagian", "total_disetujui": 1474900, "pesanan": [{"no_po": "PO-2611-015", "pemasok": "PBF Anugrah Farma", "jenis_sp": "reguler"}, …] }`

**POST /shift/{id}/hitung**
```json
{ "pecahan": {"100000": 3, "50000": 4, "20000": 5, "10000": 6, "5000": 4, "2000": 10, "1000": 8}, "koin_lainnya": 3500 }
```
→ `200 { "total_fisik": 708500, "total_sistem": 710000, "selisih": -1500, "terkunci": true }` (before this call, no endpoint returns `total_sistem`; AC-KS-4).

**POST /laporan/tanya**
```json
{ "pertanyaan": "biaya per kunjungan pondok 3 bulan terakhir" }
```
→
```json
{ "log_id": "…", "template_kode": "biaya_per_kunjungan",
  "dipahami_sebagai": "Biaya rata-rata per kunjungan pasien Pondok Pesantren Al-Hikmah, Agustus–Oktober 2026",
  "kolom": ["Bulan", "Kunjungan", "Biaya", "Per kunjungan"],
  "baris": [["Agu", 128, 9420000, 73594], ["Sep", 131, 9660000, 73740], ["Okt", 142, 10420000, 73380]],
  "grafik": {"jenis": "bar", "x": "Bulan", "y": "Per kunjungan"},
  "cara_menghitung": "Biaya layanan dan obat yang ditanggung penjamin dibagi jumlah kunjungan per bulan. Hanya memakai data yang boleh Anda lihat.",
  "ai_disclaimer": "Hasil AI SEDIA. Bisa keliru — periksa sebelum memutuskan; keputusan tetap pada pemilik klinik." }
```

### 15.5 Realtime and notifications
- `GET /stream` (SSE) pushes `{tipe, data}` events. The UI refreshes the affected widget only. Events: `hari_ini_berubah`, `notifikasi` (bell dot), `status` (internet), `antrean_berubah`, `resep_masuk`, `persetujuan_masuk`.
- Push to phones **[P]**: Web Push (VAPID) for the owner's approvals and Temuan Tinggi; WhatsApp notifications are optional and need the Business API (§15.8.5).

### 15.6 Error code catalog (UI-ready messages)
| HTTP | `kode` | `pesan` |
|---|---|---|
| 401 | `BELUM_MASUK` | "Sesi Anda berakhir. Silakan masuk lagi." |
| 403 | `TIDAK_ADA_IZIN` | "Anda belum punya izin untuk ini. Hubungi admin klinik." |
| 403 | `PENGAJU_TIDAK_BOLEH_MENYETUJUI` | "Anda yang mengajukan, jadi tidak bisa menyetujui sendiri." |
| 403 | `TIDAK_BOLEH_UBAH_IZIN_SENDIRI` | "Izin Anda sendiri hanya bisa diubah admin lain atau pemilik." |
| 403 | `PIN_DIPERLUKAN` | "Masukkan PIN Anda untuk melanjutkan." |
| 423 | `PIN_TERKUNCI` | "PIN salah 5 kali. Coba lagi dalam 5 menit." |
| 409 | `NIK_SUDAH_ADA` | "NIK ini sudah terdaftar atas nama {nama} ({no_rm}). Buka data pasien itu?" |
| 409 | `VERSI_BERUBAH` | "Data ini baru saja diubah orang lain. Muat ulang untuk melihat versi terbaru." |
| 409 | `TERKUNCI` | "Data ini sudah terkunci ({sebab}). Gunakan koreksi." |
| 422 | `ALASAN_WAJIB` | "Tulis alasannya dulu." |
| 422 | `ALASAN_UBAH_WAJIB` | "Jumlah berubah lebih dari 20% dari usulan SEDIA. Tulis alasannya agar pemilik paham." |
| 422 | `OOT_WAJIB_NIK` | "Obat OOT wajib NIK pasien." |
| 422 | `STOK_TIDAK_CUKUP` | "Stok {obat} tinggal {n} {satuan}." |
| 422 | `JUMLAH_BAGI_TIDAK_SAMA` | "Jumlah dua cara bayar harus sama dengan {rp}." |
| 422 | `TANDA_TANGAN_WAJIB` | "Minta tanda tangan pasien dulu sebagai bukti pelayanan." |
| 422 | `PESERTA_TIDAK_AKTIF` | "Peserta {no} tidak aktif di {penjamin}." |
| 422 | `DATA_BARANG_BELUM_LENGKAP` | "Nomor batch dan ED wajib diisi. Pilih Tahan dulu bila belum ada." |
| 422 | `DI_BAWAH_MARGIN_MINIMUM` | "Harga di bawah margin minimum. Perlu persetujuan pemilik." |
| 200 + `peringatan` | `JUMLAH_TIDAK_WAJAR` | "Jumlah ini jauh di atas kebiasaan (biasanya {n}). Lanjutkan?" |
| 200 + `peringatan` | `KOMBINASI_BERISIKO` | "Kombinasi izin ini berisiko: {daftar}. Lanjutkan dengan alasan? Pemilik akan diberi tahu." |
| 503 | `LAYANAN_LUAR_TIDAK_TERSEDIA` | "Layanan {nama} sedang tidak bisa dihubungi. Data disimpan dan dikirim otomatis nanti." |

### 15.7 Files
- Uploads: `POST /berkas` (multipart, ≤ 10 MB, image/jpeg, image/png, application/pdf) → `{berkas_id}`. Stored in S3-compatible storage (§9.2). Downloads use signed URLs valid 10 minutes (7 days for SP PDFs shared with suppliers).

### 15.8 External integrations

Each integration runs **server-side only** and goes through the `antrean_keluar` outbox where it sends data. Status column "Verify" lists what must be confirmed before building.

#### 15.8.1 SATUSEHAT (FHIR R4) — [M] store, [P] send
- **Purpose:** send Patient lookup, Encounter, Condition, Procedure, MedicationRequest, MedicationDispense, Observation (vitals).
- **Environments:** sandbox/staging base `https://api-satusehat-stg.kemkes.go.id` and production `https://api-satusehat.kemkes.go.id`.
- **Auth:** OAuth2 client credentials: `POST {auth_base}/oauth2/v1/accesstoken?grant_type=client_credentials` with `client_id` and `client_secret` (form) → bearer token valid about 1 hour. Cache the token per clinic and refresh 5 minutes before expiry.
- **Credentials** are issued per registered health facility (organization ID + client credentials) after portal registration. SEDIA stores them per clinic, encrypted. The vendor cannot register on a clinic's behalf without its documents.
- **Flow per visit (on Selesai):** Patient by NIK → IHS number (cache) → Encounter → Condition(s) → Observation(s) → Procedure(s) → MedicationRequest/Dispense, each referencing the previous IDs. Store each request/response in `kirim_satusehat`.
- **Retry:** exponential backoff (1 min, 5 min, 30 min, 2 h, 12 h), max 8 attempts → Gagal + admin notification. 4xx validation errors do not retry; they show in Kepatuhan with the message.
- **Verify:** the current SATUSEHAT profile and required fields per resource; rate limits; whether a clinic without SATUSEHAT registration may operate SEDIA (yes, sending stays queued). The sandbox accepts some payloads that production rejects, so test against production rules before go-live.

#### 15.8.2 Medicine dictionary and KFA — `obat_ref` [M], KFA [P]
- **Purpose:** official medicine codes and attributes (active ingredient, strength, form, class) for matching imports, substitution rules (§14.6.4), and SATUSEHAT.
- **Access options:** (A) the KFA API under SATUSEHAT with the clinic's credentials (live search); (B) a periodic snapshot of KFA data loaded into a local table `kfa_ref` (offline search, used by default for matching and substitution).
- **Plan:** build B for search and matching (works offline and before credentials exist); use A to refresh the snapshot and verify codes when credentials are available.
- **Decision (2 Nov 2026):** KFA is **not required for [L]/[M]**. The pilot and UKK serve students/santri/members, not the general public. [M] uses SEDIA's own dictionary `obat_ref` (name, zat_aktif, kekuatan, bentuk, kelas_terapi ATC-4, golongan_obat, golongan), seeded by the team and extended per clinic. `kode_kfa` stays nullable and is filled in [P] when a facility turns on "Layanan untuk pasien umum".

#### 15.8.3 ICD-10 and ICD-9-CM — [L]
- **Source of codes:** WHO ICD API v2 supports ICD-10 releases 2008, 2010, 2016, and 2019 (English only). It needs an account → client ID/secret → OAuth2 client credentials at `https://icdaccessmanagement.who.int/connect/token`, plus the header `API-Version: v2`. WHO also offers a locally deployable API (Docker), which suits the clinic server.
- **Use in SEDIA:** load ICD-10 **2019 edition** (decided) once into `icd10_ref`. The everyday-words search runs **locally** over `icd10_ref` + `icd10_sinonim` (an Indonesian synonym table SEDIA maintains: "maag, mag, lambung → K30"; "batuk pilek, flu, selesma, ispa → J06.9"; "dbd, demam berdarah → A91"; …), with trigram + edit-distance matching for typos. Never call the WHO API on each keystroke.
- **ICD-9-CM:** no WHO API. Source: the CMS (US Centers for Medicare & Medicaid Services) final ICD-9-CM release (version 32, FY2015), Volume 3 procedure codes with full titles. ICD-9-CM is a US-government work maintained by CMS/NCHS and is generally treated as public domain; Indonesian practice (INA-CBG/iDRG) also uses ICD-9-CM procedures. SEDIA loads only the procedures used by the clinic's tariffs and adds Indonesian display names of its own. **Remaining check:** confirm with Kemenkes whether a national Indonesian edition is required for [P] claims.

#### 15.8.4 Region codes (Kepmendagri) — [M]
- Load the latest Kepmendagri region dataset (provinsi → kabupaten/kota → kecamatan → desa) into `wilayah_ref` from a maintained open dataset (e.g. community repositories on GitHub that track each Kepmendagri update, including 2025). Store `kode_wilayah` at village level.
- Update yearly; old codes stay valid for existing patients (never delete).
- **Verify:** that the chosen dataset matches the latest Kepmendagri decree, and its license.

#### 15.8.5 WhatsApp — [M] deep link, [P] Business API optional
- **[M]:** `https://wa.me/{nomor_e164_tanpa_plus}?text={urlencoded}`, opened from the user's device. Message template for an SP:
  `"Assalamu'alaikum/Selamat {pagi}, {kontak}. Kami {nama klinik} memesan obat sesuai surat pesanan {no_po} ({n} item, Rp {total}). Surat pesanan: {link_pdf_7_hari}. Mohon konfirmasi ketersediaan dan perkiraan kirim. Terima kasih. — {apoteker_pj}"`
  The greeting style is configurable per clinic. Offline: the link opens when the device has data; the SP status changes only when the user confirms "Sudah dikirim".
- **[P]:** WhatsApp Business Platform (Cloud API) for automatic notifications to owners/suppliers needs a verified business account and approved templates. **Verify** cost and approval steps before committing.

#### 15.8.6 LLM (Claude API) — [L]
- Messages API, server-side, the model ID from config (§14.8.1). Requests contain no patient identities (asserted in tests). Timeout 8 s, retry once, then fallback.
- Keys: one key per deployment in a secret store; per-clinic usage metering in `laporan_log`.
- **Verify:** the cost per clinic per month at expected usage (≈ 50 questions/month/clinic) to set the budget cap.

#### 15.8.7 Email — [P]
SMTP (or a transactional provider) for scheduled reports and invoice sending. DKIM/SPF on the vendor domain. Payer invoice emails attach the PDF; a patient-level detail is never sent unless allowed (§5.13).

#### 15.8.8 Payments
No payment gateway in v1: QRIS/transfer are recorded manually by the cashier (method + amount). **[P]** option: QRIS dynamic payment status via a licensed PJP; out of scope until requested.

### 15.9 Clinic server ↔ cloud sync [M]
- **Direction 1, clinic → cloud (replication):** an outbox of changed rows per table (`sync_keluar`: table, id, versi, payload_enc, waktu). The worker pushes batches to `POST https://cloud/api/v1/sync/terima` (mutual TLS + clinic key). The cloud stores an encrypted mirror for owner remote views and backup. At-least-once delivery; the cloud applies idempotently by `(table, id, versi)`.
- **Direction 2, cloud → clinic (commands):** remote actions (owner approvals from a phone off the LAN, settings changes) are stored as commands in the cloud: `POST /sync/perintah` with `{id, jenis, payload, dibuat_oleh, dibuat_pada}`. The clinic server pulls them (`GET /sync/perintah?setelah=`) and executes them through the same endpoints and permission checks; results flow back via direction 1. The UI shows "Menunggu tersambung ke klinik" for queued commands.
- **Conflicts:** the clinic server is authoritative for transactions; a command that fails validation (e.g. the usulan changed in the meantime → `VERSI_BERUBAH`) returns to the owner with the error message.
- **Mode catat darurat (PWA):** queued calls are stored in IndexedDB with `Idempotency-Key`, temporary numbers (`SEMENTARA-…`), and `waktu_lokal`. On reconnect they replay in order; the server assigns final numbers and logs the mapping. Only the ⚡ endpoints are allowed in this mode.
- **Backups:** nightly encrypted dump to the cloud (§9.5); restore drill monthly in [P].

### 15.10 API acceptance criteria
- AC-API-1: The route scanner finds no DELETE route except `/me/sesi/{id}` and no route that physically removes rows.
- AC-API-2: For every endpoint in §15.3, a test calls it with a user lacking the permission and gets 403 `TIDAK_ADA_IZIN`.
- AC-API-3: In `lembaga` mode, a response snapshot for a user without `lihat_rupiah` contains no rupiah field on any endpoint used by Kasir/Selesaikan layanan, Resep, Stok, or Hari ini.
- AC-API-4: Replaying a POST with the same `Idempotency-Key` returns the same body and creates no second document.
- AC-API-5: `/shift/{id}` and `/opname/{id}` never include system totals before the lock (snapshot test).
- AC-API-6: SATUSEHAT send jobs retry per §15.8.1, stop on 4xx, and surface in Kepatuhan; credentials never appear in logs.
- AC-API-7: All `pesan` strings exist in the i18n file and pass the vocabulary check (§3 right column absent).
