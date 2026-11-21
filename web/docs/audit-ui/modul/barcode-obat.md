# Rencana: barcode obat, pindai kemasan, baca foto label

Status: rencana, belum dikerjakan. Setiap brief pelaksana dan peninjau WAJIB memanggil skill `pragmatic-clean-code` (langkah berpikir sebelum menulis + daftar periksa sebelum selesai). Aturan ESLint `no-magic-numbers` / `id-denylist` berlaku: angka diberi nama bersatuan, tanpa nama `data/info/item/result/tmp`.

Catatan lokasi: folder `docs/audit-ui` yang sudah ada berada di `../docs/audit-ui` (akar repo). Berkas ini sengaja di `web/docs/audit-ui/modul/` sesuai permintaan; pindahkan bila pemilik mau satu tempat.

---

## (a) Temuan dari kode

| # | Temuan | Bukti |
|---|---|---|
| T1 | `obat` belum punya kolom barcode; ada `kode_kfa` yang tidak dipakai form mana pun | `src/db/schema/obat.ts:28`, `src/components/katalog/FormKatalog.tsx:33-55` |
| T2 | Satu baris `obat` = nama generik + kekuatan ("Parasetamol 500 mg"), dibeli dari banyak pemasok (`katalog_pemasok`, `harga_beli`). Pabrik berbeda = GTIN berbeda untuk obat katalog yang sama | `src/db/schema/obat.ts:25-47`, `src/server/katalog/baca.ts:58` |
| T3 | Ada kunci unik komposit `obat(klinik_id,id)` sebagai sasaran FK komposit; polanya dipakai `baris_belanja_obat_fk` | `src/db/schema/obat.ts:47`, `drizzle/0011_belanja.sql:124,128`, pola drizzle `foreignKey({columns:[t.klinikId,…]})` di `src/db/schema/pasien.ts:53` |
| T4 | Migrasi terakhir `0029_sandi_wajib_nilai_efektif` (idx 29); gaya: komentar tujuan + "Jalur mundur" di kepala berkas | `drizzle/0029_sandi_wajib_nilai_efektif.sql:1-3`, `drizzle/meta/_journal.json` |
| T5 | `KameraPindai` memakai `new BrowserMultiFormatReader(undefined, …)`: tanpa hints → semua format dibaca (1D, QR, DataMatrix, Aztec, PDF417, MaxiCode). Teks UI dan pesan galat khusus KTM/NIM | `src/components/shell/KameraPindai.tsx:5-6,26,43`; `node_modules/@zxing/library/esm/core/MultiFormatReader.js` (tanpa `POSSIBLE_FORMATS` semua reader didorong) |
| T6 | zxing Code128 tanpa hint `ASSUME_GS1` MEMBUANG FNC1 → GS1-128 jadi rangkaian AI tanpa pemisah (field variabel tidak bisa dipisah). Dengan hint: awalan `]C1` + GS (ASCII 29) | `node_modules/@zxing/library/esm/core/oned/Code128Reader.js:116,203-215` |
| T7 | zxing DataMatrix selalu menerjemahkan FNC1 jadi GS (ASCII 29), termasuk di awal (GS1 DataMatrix diawali `\x1d`) | `node_modules/@zxing/library/esm/core/datamatrix/decoder/DecodedBitStreamParser.js:117-118` |
| T8 | `KameraPindai` dipakai 4 tempat (CariPeriksa, DialogPindai, DialogTambah, Kios) — perubahan props harus kompatibel mundur | `src/components/pemeriksaan/CariPeriksa.tsx:122`, `src/components/mahasiswi/DialogPindai.tsx:31`, `DialogTambah.tsx:154`, `src/components/kios/Kios.tsx:145` |
| T9 | Pola layanan luar: `bacaNota.ts` (SDK Anthropic, `kunciBacaFoto()` dari `konfigurasi.ts`, `output_config.format json_schema`, `effort: "low"`, `PanggilModel` bisa diganti di tes, galat `BACA_FOTO_GAGAL`, `bacaNotaTersedia()`) | `src/server/layananLuar/bacaNota.ts:9-99`, `src/server/konfigurasi.ts:10` |
| T10 | Pemakaian: route `POST /api/v1/nota/baca` (cek `bacaNotaTersedia` dulu), orkestrator `bacaFotoUntukNota` (injeksi `baca`), klien `notaApi.ts` (`Hasil<T>`), konteks `baca_foto` via `/nota/konteks`; tes `fotoNota.test.ts:181-210` | `src/app/api/v1/nota/baca/route.ts:12-18`, `src/server/belanja/bacaFotoNota.ts:48-86`, `src/components/belanja/notaApi.ts`, `src/app/api/v1/nota/konteks/route.ts:11` |
| T11 | Batas foto 8 MB (`MAKS_MB_FOTO`), cek jenis dari isi (`jenisDariIsi`) | `src/lib/aturanFotoNota.ts:2-4`, `src/server/belanja/fotoNota.ts:106-112,120-128` |
| T12 | Tidak ada rate-limit pada baca foto nota; satu-satunya pola batas laju adalah kios (Map di memori, per proses) | `src/server/kios/batasLaju.ts:1-27` |
| T13 | Ubah katalog obat: `kerjakanKatalog` hanya untuk `stok ≥ kerjakan`, tiap perubahan `catatAktivitas` jenis "Katalog", objek "obat", ringkasan `beda()` | `src/server/katalog/ubah.ts:27-73`, route `src/app/api/v1/katalog/[jenis]/[aksi]/route.ts` |
| T14 | Route statis berdampingan dengan `[jenis]` sudah ada (`katalog/tindakan/[aksi]`) → `katalog/barcode/[aksi]` aman | `src/app/api/v1/katalog/tindakan/[aksi]/route.ts` |
| T15 | Cari Katalog = form GET `q` disaring di server (`cocokKata`). Pemindai USB mengetik angka + Enter → submit form → cukup tambah pencocokan barcode di filter | `src/app/(app)/katalog/page.tsx:51,67` |
| T16 | Cari Opname = filter klien `${obat} ${noBatch}`; cari Stok = `cocokCari` | `src/components/stok/FormOpname.tsx:31-32,85`, `src/components/stok/kalimat.ts:23` |
| T17 | Impor katalog: `BIDANG_BARU.katalog`, penilai `nilaiKatalog` (baru/sama/diperbarui/bentrok/ditolak/duplikat), berkas Excel dijadikan CSV lewat `read-excel-file`; sel angka → `String(number)` → **nol depan hilang** | `src/lib/impor/bidang.ts:16-24`, `src/server/impor/impor.ts:59-91`, `src/lib/impor/berkas.ts:6-9,19-21` |
| T18 | Penerimaan barang TIDAK punya isian no. batch: `masukkanStok` membuat no. batch sendiri (3 huruf + yymm + huruf). Layar Terima hanya Diterima + ED `bb/tt`. Batch unik `(klinik, obat, no_batch)` | `src/server/belanja/penerimaan.ts:15-27,29-61`, `src/components/belanja/TerimaKlien.tsx:17-53`, `src/server/belanja/aksi.ts:69-71`, `src/db/schema/obat.ts:60` |
| T19 | `masukkanStok` juga dipanggil talangan (`nota.buatTalangan`) | `src/server/belanja/nota.ts:183` |
| T20 | Hak: impor & katalog = `stok kerjakan`; HAK "stok" mengikat `stok`+`opname`; terima = hak belanja `terima/kerjakan` | `src/lib/akses.ts:14`, `src/server/impor/impor.ts:171-174`, `src/server/belanja/aksi.ts:69` |
| T21 | Data layar: Terima dilengkapi `infoNotaTerima`; opname dari `daftarBatchOpname`; katalog dari `daftarObatKatalog` / `profilObat` | `src/components/belanja/Terima.tsx:9-13`, `src/server/belanja/infoNota.ts:25`, `src/server/stok/opname.ts:28-41`, `src/app/(app)/stok/page.tsx:90`, `src/server/katalog/baca.ts:21-27,53-71` |
| T22 | `cocokkanNama(nama, kandidat)` sudah ada untuk mencocokkan nama hasil baca ke katalog | `src/lib/cocokNama.ts:35` |

---

## (b) Keputusan desain

### K1. Tabel terpisah `barcode_obat`, bukan satu kolom

| | Satu kolom `obat.barcode` | Tabel `barcode_obat` (dipilih) |
|---|---|---|
| Generik dari banyak pabrik (T2) | hanya satu GTIN; pabrik kedua menimpa | banyak baris per obat |
| GTIN strip vs dus vs botol | tidak muat | muat |
| Belajar-saat-pindai | pindai merek baru menghapus yang lama | tambah baris |
| Unik per klinik | `unique(klinik_id, barcode)` | `unique(klinik_id, kode)` sama mudah |
| Biaya | 1 kolom, 1 input | 1 tabel kecil, daftar chip di form |

Skema (`src/db/schema/obat.ts`):
```ts
export const barcodeObat = pgTable("barcode_obat", {
  ...kolomJejak(),
  obatId: uuid("obat_id").notNull(),
  kode: text("kode").notNull(), // sudah dinormalkan (src/lib/barcode.ts)
}, (t) => [
  unique("barcode_obat_klinik_kode_uniq").on(t.klinikId, t.kode),
  index("barcode_obat_obat_idx").on(t.obatId),
  foreignKey({ name: "barcode_obat_obat_fk", columns: [t.klinikId, t.obatId], foreignColumns: [obat.klinikId, obat.id] }),
]);
```
Tanpa kolom keterangan/pengali kemasan (YAGNI; lihat P3). Hapus = hard delete baris (data acuan, bukan transaksi), tercatat di aktivitas.

### K2. Normalisasi & pencocokan — fungsi murni di `src/lib/barcode.ts`

Bentuk tersimpan (`kode`):
1. Buang spasi/tab/strip di mana pun, buang awalan identitas simbologi `]xN` (`]C1`, `]d2`, `]Q3`, `]e0`, `]E0`… dari zxing hint ASSUME_GS1 dan dari pemindai USB 2D), buang GS awal.
2. Bila GS1: ambil AI (01) → GTIN-14. Sumber yang dikenali:
   - teks manusia `(01)08991234567890(17)271231(10)ABC`;
   - rangkaian mentah dengan GS (`\x1d`) atau tanpa GS bila (01) di depan (14 angka tetap);
   - GS1 Digital Link (QR URL) `…/01/08991234567890/…`.
3. Angka saja panjang 8/12/13/14 dengan digit cek GS1 sah → `padStart(14,"0")` (GTIN-14). Ini menyamakan EAN-13 dan GTIN-14 ber-nol-depan, UPC-A 12, EAN-8, **dan memulihkan nol depan yang hilang di Excel (T17)**.
4. Lainnya (Code128/Code39 internal, digit cek salah): huruf besar, ASCII cetak `^[\x21-\x7E]{4,48}$`; di luar itu tidak sah.

Tampilan: GTIN-14 yang diawali `0` ditampilkan 13 digit (bentuk di kemasan).

Hasil pindai GS1 juga membawa (10) no. batch dan (17) ED → diisi otomatis di Terima (bonus tanpa AI). AI yang dikenali: 01 (14), 11/15/17 (6, YYMMDD; DD=00 = akhir bulan), 10/21 (variabel ≤20, berhenti di GS/akhir). AI lain → berhenti mengurai, yang sudah didapat tetap dipakai.

```ts
export const MAKS_PANJANG_BARCODE = 48;
export type BacaanKemasan = { kode: string; noBatch: string | null; ed: string | null /* ISO yyyy-mm-dd */ };
/** Teks mentah (kamera, USB, ketik, sel impor) → bentuk simpan; null bila tak sah. */
export function normalkanBarcode(mentah: string): string | null;
/** Seperti normalkanBarcode, plus batch & ED dari GS1. */
export function bacaKodeKemasan(mentah: string): BacaanKemasan | null;
export const digitCekGs1Sah = (angka: string): boolean => …;
export const tampilBarcode = (kode: string): string => …;
/** Untuk filter cari: true bila teks cari, setelah dinormalkan, sama dengan salah satu kode. */
export function cocokBarcode(cari: string, kode: readonly string[]): boolean;
/** Cari obat dari bacaan; kandidat dimuat layar. */
export function cariObatDariKode<T extends { barcode: readonly string[] }>(kode: string, kandidat: readonly T[]): T | null;
```
Pencocokan = sama persis pada bentuk normal (tanpa fuzzy). Teks cari yang tidak bisa dinormalkan → hanya pencarian nama biasa.

### K3. Kamera: hint `ASSUME_GS1`, tanpa membatasi format
`KameraPindai` dapat `hints = new Map([[DecodeHintType.ASSUME_GS1, true]])` (T6). Format TIDAK dibatasi: format KTM belum pasti (`../docs/prd-ukk/03-belum-jelas.md` A12) dan default sudah membaca EAN-13/Code128/DataMatrix/QR. Teks UI jadi props: `petunjuk?: string` (bawaan teks KTM sekarang) dan `pesanCadangan?: string` (bawaan "pakai pemindai USB atau ketik NIM"). Empat pemakai lama tidak berubah.

### K4. Pemindai USB tanpa kode tambahan
Pemindai keyboard-wedge mengetik ke kolom cari yang ada:
- Katalog: filter server `cocokKata(...) || cocokBarcode(q, x.barcode)` (T15). Hasil tunggal → tetap daftar biasa (tidak lompat otomatis).
- Opname: filter klien ditambah `cocokBarcode`; bila tepat satu batch/obat cocok → `buka()` batch itu.
- Stok: `cocokCari` ditambah `cocokBarcode`.
- Terima: satu kolom "Pindai / ketik barcode" di kepala kartu nota (Enter = cocokkan) — ini satu-satunya input baru; pemindai USB mengisinya juga.

### K5. Belajar-saat-pindai
Barcode tak dikenal (sah tapi tak cocok) → dialog "Barcode 8991234567890 belum dikenal. Ini obat apa?" dengan pilihan:
- Terima: obat di baris nota itu (sedikit, pasti relevan);
- Opname: obat dalam daftar hitung;
- Katalog: semua obat aktif (sudah dimuat halaman), dengan cari.
Simpan → `POST /api/v1/katalog/barcode/tambah {obat_id, kode}` → baris tercocok. Tombol simpan hanya tampil bila `stok ≥ kerjakan`; tanpa hak: pesan "Minta perawat pemegang hak stok menautkan barcode ini." Barcode milik obat lain → galat jelas "Barcode ini sudah tertaut ke {nama}." (tidak dipindahkan diam-diam).

### K6. No. batch di penerimaan (prasyarat fitur 3)
Terima saat ini tidak menyimpan no. batch pabrik (T18) sehingga hasil baca label tidak berguna tanpa isian. Rencana: kolom opsional "No. batch" per baris Terima; kosong → nomor otomatis seperti sekarang. `masukkanStok` menerima `noBatch?: string`. Bila obat+batch sudah ada: ED sama → stok ditambahkan ke batch itu (mutasi `masuk`; harga beli batch lama tetap — `ponytail:` harga rata-rata bila perlu), ED beda → tolak "No. batch {x} sudah ada dengan ED lain. Periksa kemasan." Talangan (T19) tidak diubah (parameter opsional). Keputusan pemilik: P1.

### K7. Baca foto label — `src/server/layananLuar/bacaLabelObat.ts`
Meniru `bacaNota.ts`. Tidak menyimpan foto (beda dengan nota yang dokumen keuangan): foto dikirim multipart, dibaca, dibuang.

```ts
export const MODEL_BACA_LABEL = MODEL_BACA_NOTA; // satu sumber model baca foto
export type LabelDibaca = { nama: string; noBatch: string; ed: string | null /* yyyy-mm-dd */; barcode: string };
export const bacaLabelTersedia = bacaNotaTersedia; // kunci yang sama, alasan sama
export async function bacaLabelObat(foto: FotoUntukBaca, panggil?: PanggilModel): Promise<LabelDibaca>;
```
Skema JSON ke model (`output_config.format json_schema`, `effort: "low"`):
```json
{ "type":"object","additionalProperties":false,"required":["nama","no_batch","ed","barcode"],
  "properties":{
    "nama":{"type":"string","description":"Nama obat + kekuatan seperti tercetak; kosong bila tak terbaca"},
    "no_batch":{"type":"string","description":"Teks setelah Batch/Lot/No. Bets/BN; kosong bila tak ada"},
    "ed":{"type":"string","description":"Tanggal kedaluwarsa persis seperti tercetak (mis. 12/2027, DEC 27, 2027-12-31); kosong bila tak ada"},
    "barcode":{"type":"string","description":"Angka di bawah barcode bila terbaca; kosong bila tidak"} } }
```
ED dari model = teks mentah; server mengubahnya dengan `edDariTeks` yang sudah ada (`src/lib/impor/bidang.ts:86`) ditambah nama bulan Inggris/Indonesia 3 huruf (`DEC 27`, `DES 2027`) → ISO; gagal → `null` + catatan "ED tak terbaca, isi manual". Model tidak diminta menghitung tanggal. Barcode dari model dilewatkan `normalkanBarcode` (digit cek wajib sah), selain itu dibuang.
Petunjuk sistem: hanya salin yang tercetak, jangan menebak, abaikan nama pasien/resep/apotek bila label resep (hanya data obat). Galat: `refusal`/`max_tokens`/JSON rusak/jaringan → `GalatSedia("BACA_FOTO_GAGAL", {pesan})` berakhiran "Isi manual."; tanpa kunci → `ALASAN_BACA_NONAKTIF`.

Orkestrator `src/server/stok/bacaLabel.ts`:
```ts
export type HasilBacaLabel = { noBatch: string; ed: string | null; namaDiLabel: string; obatCocok: { id: string; nama: string } | null; barcode: string | null; catatan: string[] };
export async function bacaLabelUntukTerima(conn: Conn, klinikId: string, foto: FotoUntukBaca, obatIdHarapan: string | null, baca = bacaLabelObat): Promise<HasilBacaLabel>;
```
Mencocokkan: barcode → `barcode_obat`; bila tidak, `cocokkanNama(nama, katalog)` (T22). Bila `obatIdHarapan` diberikan dan obat cocok berbeda → catatan "Label terbaca {x}, bukan {y}. Periksa kemasan." Hasil tidak pernah disimpan otomatis; layar mengisi kolom yang masih bisa diedit.

Endpoint `POST /api/v1/stok/label` (multipart `foto`, opsional `obat_id`): `bungkus({})` (CSRF), `wajibIzin(sesi, "terima", "kerjakan")`, cek `bacaLabelTersedia()` lebih dulu, cek `content-length` ≤ `MAKS_BYTE_FOTO + BYTE_BUNGKUS_FORM`, jenis dari isi (`jenisDariIsi`). Konteks kesiapan: dikirim sebagai prop dari server (`Terima.tsx` memanggil `bacaLabelTersedia()`), tidak perlu route konteks baru.

Ukuran foto: layar memperkecil dulu dengan canvas ke sisi terpanjang `SISI_MAKS_FOTO_LABEL_PX = 1568` JPEG kualitas 0,85 (label cukup terbaca, unggahan kecil di HP, aman dari batas ukuran gambar API); server tetap menolak > `MAKS_BYTE_FOTO` (8 MB, satu sumber `aturanFotoNota.ts`). Lihat R4.

Rate-limit: TIDAK ditambahkan — pola untuk baca foto (nota) tidak memakainya, pemanggil sudah masuk dan berhak, dan batas laju kios khusus kios (T12). `ponytail:` naik ke batas per pengguna bila tagihan API terlihat janggal.

### K8. Aktivitas
Semua lewat `catatAktivitas` jenis "Katalog", `objekJenis: "obat"`, `objekId: obatId` (masuk riwayat profil obat lewat `riwayat()` yang sudah ada):
- `"{nama}: barcode {tampil} ditautkan"` / `"… dilepas"`, `sesudah: { kode }`;
- impor: barcode ikut ringkasan impor yang sudah ada (tambah angka `barcode` ke `apa`).
Baca foto label TIDAK dicatat (tidak mengubah data); yang dicatat adalah penerimaan seperti sekarang, ditambah no. batch di `catatBerkas`.

### K9. Impor
Bidang baru katalog `{ id: "barcode", label: "Barcode", wajib: false, kamus: ["barcode","gtin","ean","kodebarcode","kodebatang"], contoh: "8991234567890" }`. Satu sel boleh beberapa kode dipisah `;` atau `|`. Aturan: tiap kode dinormalkan; tak sah → baris `ditolak` "Barcode {x} tidak sah"; dipakai obat lain di SEDIA atau baris lain di berkas → `ditolak` "Barcode {x} sudah dipakai {nama}". Kode baru untuk obat yang ada = `diperbarui` (lunak, tidak `bentrok`); impor tidak pernah melepas barcode.

---

## (c) Berkas dan tugas (satu penulis per berkas)

Urutan gelombang; tugas dalam satu gelombang bisa paralel. [H] = mekanis, cocok Haiku; lainnya Sonnet.

### Gelombang 1 — dasar
| Tugas | Berkas | Isi |
|---|---|---|
| 1 | `src/lib/barcode.ts` (baru) + `src/lib/barcode.test.ts` (baru) | Semua fungsi K2. Tulis tes dulu (TDD). Konstanta: `MAKS_PANJANG_BARCODE`, `PANJANG_GTIN = 14`, `PANJANG_TANGGAL_AI = 6`, `MAKS_PANJANG_AI_VARIABEL = 20`, `KODE_GS = 29`. ED akhir bulan: salin kecil `akhirBulan` (dua salinan ditoleransi) atau ekspor dari `bidang.ts` — pilih ekspor (satu baris). |
| 2 | `src/db/schema/obat.ts` | Tabel `barcodeObat` (K1). |
| 3 [H] | `drizzle/0030_barcode_obat.sql` + `drizzle/meta/*` | `pnpm drizzle-kit generate --name barcode_obat`, lalu tambah komentar kepala bergaya 0029 (tujuan + jalur mundur `DROP TABLE "barcode_obat";`). Bergantung 2. |
| 4 | `src/components/shell/KameraPindai.tsx` | Hint ASSUME_GS1 + props `petunjuk`, `pesanCadangan` (K3). |

### Gelombang 2 — server
| Tugas | Berkas | Isi |
|---|---|---|
| 5 | `src/server/katalog/barcode.ts` (baru) | `barcodePerObat(conn, klinikId): Promise<Map<string, string[]>>`; `tautkanBarcode(tx, s: SesiKatalog, obatId, mentah): Promise<{ kode: string }>` (normalkan, cek obat milik klinik, cek unik → `KATALOG_TIDAK_SAH` "sudah tertaut ke {nama}", catat); `lepasBarcode(tx, s, obatId, kode)`; `kerjakanBarcode(conn, s, aksi: string, badan: unknown)` (cek hak `stok kerjakan`, transaksi, aksi `tambah`/`hapus`). Tangkap pelanggaran unik Postgres (23505) sebagai pesan sama (balapan dua perangkat). |
| 6 [H] | `src/app/api/v1/katalog/barcode/[aksi]/route.ts` (baru) | Salin pola route katalog; `MAKS_BADAN_BYTE = 1_024`. Bergantung 5. |
| 7 | `src/server/katalog/baca.ts` | `KartuObat.barcode: string[]`, `ProfilObat.barcode: string[]` via `barcodePerObat`. |
| 8 | `src/server/stok/opname.ts` | `BatchOpname.barcode: string[]` di `daftarBatchOpname` (satu kueri `barcodePerObat`, gabung di JS). |
| 9 | `src/server/belanja/infoNota.ts` | `InfoNotaTerima.barcode: Record<obatId, string[]>` untuk obat di nota berkas. |
| 10 | `src/server/belanja/penerimaan.ts` | `IsianTerima.noBatch?: string`; `masukkanStok` menerima `noBatch?` (K6, maks panjang = konstanta `MAKS_NO_BATCH = 30` yang sudah dipakai impor sebagai `MAKS_SATUAN` — jadikan satu konstanta bernama di `src/lib/aturanBelanja.ts`). |
| 11 | `src/server/belanja/aksi.ts` | Parser `terima`: `noBatch: b.teksOpsional("no_batch")`. Bergantung 10. |
| 12 | `src/server/layananLuar/bacaLabelObat.ts` (baru) | K7. Ekspor ulang tipe `FotoUntukBaca`, `PanggilModel` dari `bacaNota.ts` (jangan salin). |
| 13 | `src/server/stok/bacaLabel.ts` (baru) | Orkestrator K7. Bergantung 5, 12. |
| 14 | `src/app/api/v1/stok/label/route.ts` (baru) | Endpoint K7. Bergantung 13. Periksa dulu `src/app/api/v1/stok/[aksi]/route.ts` — segmen statis `label` mengalahkan `[aksi]`. |
| 15 | `src/lib/impor/bidang.ts` | Bidang `barcode` + `pecahBarcode(sel): string[]`; tambah nama bulan pada `edDariTeks` (dipakai K7). |
| 16 | `src/server/impor/impor.ts` | `nilaiKatalog`: muat `barcodePerObat` (balik ke peta kode→obat), aturan K9, tulis baris `barcode_obat` setelah insert obat (`returning`). Bergantung 5, 15. |

### Gelombang 3 — layar
| Tugas | Berkas | Isi |
|---|---|---|
| 17 | `src/components/katalog/BarcodeObat.tsx` (baru) | Daftar chip `tampilBarcode` + hapus, input "Ketik / pindai barcode" (Enter = tambah), tombol kamera (`KameraPindai petunjuk="Arahkan barcode kemasan obat ke kamera"`). Panggil route tugas 6. Dipakai di profil obat (bukan di `FormObat`, supaya tambah obat tetap satu langkah; barcode ditautkan setelah obat ada). |
| 18 | `src/components/katalog/Profil.tsx` | Seksi "Barcode kemasan" berisi `BarcodeObat` (boleh ubah bila `boleh`, selain itu daftar saja). |
| 19 | `src/components/katalog/DialogKenalBarcode.tsx` (baru) | Dialog belajar K5: `({ kode, pilihan: {id,nama}[], bolehSimpan, saatTertaut(obatId) , onTutup })`. Dipakai 20–22. |
| 20 | `src/app/(app)/katalog/page.tsx` | Filter `cocokBarcode` (K4); tombol kamera kecil di kotak cari (komponen klien kecil, mengarahkan ke `?tab=obat&q=`); `q` sah sebagai barcode + nol hasil → tampilkan `DialogKenalBarcode`. |
| 21 | `src/components/stok/FormOpname.tsx` (+ `src/app/(app)/stok/page.tsx` meneruskan `barcode`) | `BatchHitungan.barcode`; filter + lompat; tombol kamera; dialog belajar. Dua berkas, satu penulis (page hanya menambah satu bidang di map baris 90). |
| 22 | `src/components/belanja/TerimaKlien.tsx` (+ `Terima.tsx` meneruskan `barcode`, `bacaLabel`) | Kolom "No. batch" per baris; kolom pindai kartu (USB/ketik/kamera) → `bacaKodeKemasan` → sorot baris obat, isi no. batch & ED dari GS1 bila ada, fokus "Diterima"; tak dikenal → dialog belajar (pilihan = obat nota). Tombol "Foto label" per baris (bila `bacaLabel.siap`) → perkecil canvas → `POST /api/v1/stok/label` → isi no. batch/ED yang tetap bisa diedit + catatan. Tanpa kunci: tombol nonaktif dengan alasan. |
| 23 | `src/components/stok/kalimat.ts` | `cocokCari` + `cocokBarcode`; `BarisStok.barcode`. Data dari `src/server/stok/daftar.ts` — kalau penulisnya beda berkas, tugas 23b [H] menambah `barcode` di `daftar.ts`. |
| 24 | `src/components/belanja/labelApi.ts` (baru) | `perkecilFoto(file): Promise<Blob>`, `bacaFotoLabel(foto, obatId): Promise<Hasil<BacaanLabel>>` dengan pola `notaApi.ts` (`Hasil<T>` diimpor, bukan disalin). |

### Gelombang 4 — tes
25 `src/server/katalog/barcode.test.ts`, 26 tambahan di `src/server/impor/impor.test.ts`, 27 `src/server/stok/bacaLabel.test.ts`, 28 tambahan di `src/server/belanja/belanja.test.ts` (no. batch), 29 `e2e/barcode.spec.ts` — rinci di (d). Semua DB pakai Postgres asli seperti tes yang ada.

---

## (d) Rencana tes

Unit murni (`src/lib/barcode.test.ts`):
- EAN-13 `8991234567890` (digit cek sah) → `08991234567890`; `0899…` 14 digit sama; UPC-A 12 digit dan EAN-8 → pad 14; digit cek salah → disimpan sebagai teks (bukan GTIN).
- Spasi/strip `899 1234 567890` = sama dengan tanpa spasi.
- `]C1010899123456789017271231\x1d10ABC` → kode GTIN, batch `ABC`, ED `2027-12-31`; `\x1d0108991234567890…` (DataMatrix) sama; `(01)…(17)270600(10)X` → ED `2027-06-30`; Digital Link URL → GTIN.
- `]e0`/`]d2`/`]Q3` dibuang; alfanumerik `abc-123` → `ABC123`; terlalu pendek/panjang/karakter kontrol → null.
- `cocokBarcode("8991234567890", ["08991234567890"])` true; `cocokBarcode("parasetamol", …)` false.
- `edDariTeks("DEC 27")`, `"DES 2027"`, `"12/2027"` → `2027-12-31`.

DB asli:
- `barcode.test.ts`: tautkan → ada & tercatat aktivitas; kode sama ke obat lain → galat berpesan nama; klinik lain boleh kode sama; obat klinik lain → `TIDAK_DITEMUKAN`; tanpa hak stok → `TIDAK_ADA_IZIN`; lepas → hilang & tercatat.
- `impor.test.ts`: kolom barcode (nol depan hilang dari Excel `8991234567890` tetap cocok), kode dipakai obat lain → ditolak, kode ganda dalam berkas → baris kedua ditolak, obat baru + barcode tersimpan.
- `bacaLabel.test.ts` (pola `fotoNota.test.ts:181-210`, `panggil` palsu): jawaban sah → ED ISO; ED aneh → null + catatan; barcode cocok → obat; nama beda dari harapan → catatan; `refusal`, JSON rusak, jaringan putus → `BACA_FOTO_GAGAL` "Isi manual"; tanpa `ANTHROPIC_API_KEY` → alasan nonaktif. Pastikan permintaan ke model hanya berisi gambar + petunjuk (tanpa id klinik/pengguna).
- `belanja.test.ts`: terima dengan no. batch → batch memakai nomor itu; no. batch ada + ED sama → stok bertambah di batch itu; ED beda → ditolak; kosong → nomor otomatis seperti sekarang.

E2E `e2e/barcode.spec.ts` (tanpa kamera; masukan teks meniru pemindai USB = `fill` + `Enter`; tidak mengklik tautan unduhan):
1. Perawat, Katalog › profil Parasetamol: ketik barcode di "Barcode kemasan" + Enter → chip muncul, riwayat "barcode … ditautkan". Cari `8991234567890` di kotak cari → Parasetamol tampil.
2. Barcode tak dikenal di cari Katalog → dialog belajar → pilih obat → tertaut.
3. Opname: ketik barcode di cari → batch obat itu terbuka.
4. Terima (alur `belanja.spec.ts` sampai Dibelanjakan): ketik string GS1 `(01)…(17)281231(10)LOT9` → no. batch `LOT9` dan ED `12/28` terisi, bisa diedit; terima → batch `LOT9` di Stok.
5. Foto label: `page.route("**/api/v1/stok/label", …)` memalsukan jawaban, unggah gambar uji lewat `setInputFiles` → kolom terisi; jawaban galat → pesan "Isi manual" dan isian manual tetap jalan. Tanpa kunci (lingkungan e2e default) → tombol nonaktif dengan alasan.
6. Keuangan (tanpa stok kerjakan): dialog belajar tidak menampilkan tombol simpan.

Perintah: `pnpm test`, `pnpm lint`, `pnpm e2e e2e/barcode.spec.ts e2e/belanja.spec.ts e2e/katalog.spec.ts e2e/opname.spec.ts e2e/kios.spec.ts` (kios: regresi KameraPindai).

---

## (e) Hak akses

| Aksi | Hak | Sumber |
|---|---|---|
| Tautkan / lepas barcode (Katalog, dialog belajar di mana pun) | `stok ≥ kerjakan` | sama dengan `kerjakanKatalog` (T13) |
| Impor kolom barcode | `stok ≥ kerjakan` | `wajibHak` impor (T20) |
| Pindai untuk mencocokkan (baca saja) | hak halaman masing-masing | tanpa perubahan |
| Isi no. batch saat terima | hak `terima` (belanja) | aksi `terima` (T20) |
| Baca foto label | `terima ≥ kerjakan` | sama dengan menerima; Keuangan tidak perlu |
Tidak ada hak baru di `src/lib/akses.ts`; teks `juga` hak "stok" diubah jadi "Juga impor stok dan katalog, dan barcode obat." (satu baris, ikut tugas 18 atau [H] terpisah).

---

## (f) Risiko dan pertanyaan untuk pemilik

Risiko:
- R1. Barcode 2D BPOM pada kemasan obat Indonesia mungkin memuat (90) NIE dan tidak selalu (01) GTIN. Rancangan menyimpan seluruh teks bersih bila (01) tidak ada → tetap unik per kemasan-produk, tapi bila memuat (10)/(17) maka satu produk menghasilkan kode berbeda per batch. Perlu dicek ke 3–5 kemasan nyata sebelum tugas 1 dikunci; bila terbukti, tambahkan aturan "pakai (90) bila tanpa (01)" (satu cabang di `normalkanBarcode`).
- R2. Barcode yang sama untuk dua obat katalog (mis. dua baris katalog untuk produk sama) ditolak oleh unik — disengaja; pesan menyebut obat pemegangnya.
- R3. Hasil AI salah baca no. batch/ED → mitigasi: selalu bisa diedit, ED lewat pengurai yang sama dengan impor, catatan bila nama label beda dari baris nota.
- R4. Batas ukuran gambar per permintaan API (diingat 5 MB untuk API; belum diverifikasi di dokumentasi skill) di bawah `MAKS_MB_FOTO = 8` yang dipakai foto nota — foto nota besar bisa gagal dibaca hari ini. Perkecil-di-layar (K7) menutup ini untuk label; pertimbangkan hal yang sama untuk foto nota (di luar cakupan, catat di `../docs/09-open-questions.md` oleh pemilik).
- R5. Kamera HP lambat membaca DataMatrix kecil; pemindai USB/ketik tetap jalan.
- R6. Biaya API per foto; tanpa rate-limit (K7). Pantau tagihan.

Pertanyaan (default yang disarankan dipakai bila belum dijawab):
- P1. Kolom no. batch di Terima: tambahkan opsional? **Default: ya, opsional; kosong = nomor otomatis; batch sama + ED sama = digabung, ED beda = ditolak.**
- P2. Foto label juga di Katalog (tambah obat dari foto) dan Opname? **Default: tidak; hanya Terima.**
- P3. Perlu pengali kemasan (pindai dus = 10 strip) untuk opname? **Default: tidak; satu pindai hanya memilih obat/batch, jumlah tetap diketik.**
- P4. Barcode tampil di kartu Katalog/daftar Stok? **Default: hanya di profil obat.**
- P5. Siapa yang boleh menautkan dari dialog belajar di Terima bila penerima tak punya hak stok? **Default: tidak boleh; tampil pesan minta perawat.**
- P6. Model untuk label: sama dengan nota (`claude-opus-5-5`, effort low)? **Default: ya, satu konstanta.** Skill API menyarankan parameter `fallbacks` untuk model ini; bacaNota belum memakainya — samakan keduanya nanti dalam satu perubahan terpisah bila pemilik setuju.

---

## (g) Potret layar sebelum/sesudah

Dev server: `.claude/launch.json` sudah ada (lewat `preview_start`), data `pnpm seed`. Akun perawat `laila` (seperti `e2e/katalog.spec.ts`).
1. Sebelum mulai (di `main`/cabang sekarang) potret: `/katalog?tab=obat&pilih=<id Parasetamol>`, `/stok?bagian=opname`, halaman berkas belanja tahap Dibelanjakan (alur `e2e/belanja.spec.ts`), `/kios` (regresi kamera).
2. Ukuran: desktop 1440×900 dan `resize_window` preset `mobile` (375×812), mode terang.
3. Simpan ke `docs/audit-ui/modul/barcode-obat/sebelum/<halaman>-<lebar>.png`, sesudah ke `…/sesudah/…` dengan nama sama. Jangan mengklik tombol unduh/ekspor saat memotret.
4. Sesudah: tambah potret dialog belajar barcode, kolom no. batch Terima terisi dari GS1, keadaan "Foto label" nonaktif (tanpa kunci) dan hasil baca palsu (rute dipalsukan seperti e2e no. 5).
5. Kembalikan viewport ke `desktop` setelah selesai.

---

## Ringkasan keputusan inti

1. Tabel `barcode_obat` (banyak kode per obat), unik `(klinik_id, kode)`, FK komposit ke `obat(klinik_id,id)`; migrasi `0030_barcode_obat`.
2. Bentuk simpan: GTIN-14 (EAN-8/12/13 di-pad, digit cek wajib sah); selain GTIN = teks huruf besar tanpa spasi, 4–48 karakter.
3. Pengurai GS1 murni di `src/lib/barcode.ts`: `]xN`, GS, `(01)`, Digital Link; ikut ambil (10) batch dan (17) ED.
4. Kamera: tambah hint `ASSUME_GS1`, format tidak dibatasi (KTM belum pasti); teks UI jadi props, pemakai lama tidak berubah.
5. Pemindai USB: cukup pencocokan barcode di filter cari Katalog/Opname/Stok dan satu kolom pindai di Terima.
6. Belajar-saat-pindai: dialog pilih obat → `POST /api/v1/katalog/barcode/tambah`; kode milik obat lain ditolak dengan nama pemegangnya.
7. Hak tautkan/lepas/impor barcode = `stok kerjakan`; pencocokan baca saja ikut hak halaman.
8. Semua perubahan barcode dicatat `catatAktivitas` jenis "Katalog" pada obatnya (masuk riwayat profil).
9. Impor: bidang opsional "Barcode", beberapa kode per sel dipisah `;`/`|`, nol depan Excel dipulihkan, bentrok kode → ditolak.
10. Terima mendapat kolom no. batch opsional (prasyarat foto label); kosong = otomatis seperti sekarang.
11. `bacaLabelObat.ts` meniru `bacaNota.ts`: model, kunci, galat `BACA_FOTO_GAGAL`, `panggil` palsu di tes; foto tidak disimpan.
12. Skema label: `nama`, `no_batch`, `ed` (teks tercetak), `barcode`; ED diurai server ke ISO lewat `edDariTeks`, gagal → kosong + catatan.
13. Endpoint `POST /api/v1/stok/label` (multipart, hak `terima kerjakan`), foto diperkecil di layar ke 1568 px, batas server 8 MB.
14. Tanpa rate-limit baru (sama dengan foto nota); hasil AI selalu bisa diedit dan input manual tetap jalan tanpa kunci.
15. Tes: unit murni untuk normalisasi/GS1/ED, DB asli untuk unik/hak/impor/terima, e2e masukan teks tanpa kamera dan rute label dipalsukan.
