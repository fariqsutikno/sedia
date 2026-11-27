# Spek: penguncian batas perawat tanpa dokter

Sumber keputusan: `docs/riset-kewenangan-klinis.md` §6.4b (Fariq, 27 Nov 2026). Acuan tampilan: `docs/mockup/kewenangan/kewenangan.html` (halaman Pemeriksaan, Stok, Kewenangan).
Lingkup sesi ini: **penguncian di aplikasi UKK + pencatatan pelimpahan**. Bukan lingkup: izin fasilitas, konsol verifikasi SEDIA, tenaga/SIP per orang, klinik pratama, tag Fornas.

## 1. Aturan (satu sumber)

Satu modul murni baru `web/src/lib/rumus/kewenangan.ts` (tanpa impor DB/framework). Fungsi:

- `bolehDiagnosis(kode, ctx)` → `{ boleh: true } | { boleh: false, alasan: "perlu diperiksa dokter" }`
  - boleh bila: awalan `R`; awalan `Z00`–`Z13` atau `Z71`; atau penyakit `bolehPerawat = true`; atau kode tercantum di pelimpahan berlaku (`ctx.pelimpahan`).
- `bolehObat(obat, ctx)` → `boleh | perlu_pelimpahan | dilarang`
  - `dilarang`: `golongan ∈ {narkotika, psikotropika, prekursor}`.
  - `boleh`: `golonganObat ∈ {bebas, bebas_terbatas}`, atau obat tercantum di pelimpahan berlaku.
  - selain itu `perlu_pelimpahan`.
- `ctx` = `{ pelimpahan: { kode: Set, obatId: Set } , adaDokter: boolean }`. `adaDokter = true` (pengguna punya hak `periksa.obat_keras`) → semua `boleh` kecuali `dilarang` tetap ditolak di fasilitas `pos_perawat`/`ukk`.
- Pelimpahan "berlaku" = `mulai ≤ hari ini ≤ sampai` dan `dicabut_pada IS NULL`; waktu disuntikkan (bukan `new Date()` di dalam fungsi).
- Fungsi yang ada (`boleh`, `bolehDiwakilkan` di `rumus/pemeriksaan.ts`) memanggil `bolehObat`, bukan menduplikasi. Aturan diwakilkan (hanya obat bebas) tetap berlaku di atasnya.

Tes unit tabel untuk kedua fungsi (bab R, Z, daftar C, kode luar, pelimpahan berlaku/berakhir/dicabut, tiga golongan obat, golongan khusus).

## 2. Data (satu migrasi `0032_kewenangan_perawat`)

- `penyakit.boleh_perawat boolean not null default false`. Seed/impor dari `docs/data/katalog-penyakit.csv` kolom baru `boleh_perawat` (isi `ya` untuk 26 kode golongan C di riset §6.4b; kosong selainnya). Backfill baris klinik yang ada berdasarkan kode yang sama.
- `pelimpahan`: `klinik_id`, `dokter_nama`, `dokter_sip`, `bentuk` (`mandat`/`delegatif`), `mulai date`, `sampai date`, `nomor_sk`, `berkas` (jalur lewat modul penyimpanan yang ada, opsional), `dicabut_pada`, `dicabut_alasan`, jejak (`kolomJejak`). RLS/`klinik_id` seperti tabel lain.
- `pelimpahan_butir`: `pelimpahan_id`, `jenis` (`obat`/`diagnosis`), `obat_id` null, `kode` null, check salah satu terisi.
- Katalog › Penyakit: kolom/isian "Boleh ditetapkan perawat" (hak `katalog.ubah_penyakit`), tercatat di Catatan aktivitas.

## 3. Penegakan

| Tempat | Perilaku |
|---|---|
| Pemeriksaan, ubin diagnosis (`FormKunjungan.tsx`, `urutkanKode`) | Ubin yang tidak boleh: tampil terkunci (gaya mockup: abu-abu, garis putus, 🔒). Klik → toast alasan + isi Catatan "curiga {nama medis}" bila kosong. Tidak masuk daftar pilihan |
| Pemeriksaan, saran paket (`saranPaket`) | Obat `perlu_pelimpahan` **tidak dibuang diam-diam**: dikembalikan di daftar baru `perluPelimpahan[]` dan tampil sebagai baris terkunci dengan tombol **Perlu diperiksa dokter** (set hasil) dan **Tindakan darurat** (dialog darurat yang sudah ada di `CariPeriksa.tsx`, alasan wajib) |
| Hasil kunjungan | Tambah pilihan "Perlu diperiksa dokter" bila belum ada [ASUMSI: disimpan sebagai `hasil` baru `perlu_dokter`; bila enum `hasil` menyulitkan, catat di `docs/09-open-questions.md`] |
| Server saat Selesai (`server/pemeriksaan/kunjungan.ts`, dekat `pastikanKodeSah`) | Tolak kode dan obat yang tidak boleh menurut §1, kecuali obat lewat jalur Tindakan darurat (Temuan T-KERAS-TANPA-DOKTER yang sudah ada). Galat baru di `server/galat.ts` dengan pesan Indonesia. **Ini penjaga utama; UI hanya kenyamanan** |
| Koreksi kunjungan (`DialogKoreksi`, `suratKoreksi`) | Aturan diagnosis yang sama |
| Belanja: usulan & terima (`server/belanja/aksi.ts`, `penerimaan.ts`) | Obat `perlu_pelimpahan` ditolak dengan pesan "Obat keras perlu pelimpahan dokter yang berlaku"; `dilarang` selalu ditolak |
| Stok | Obat keras tanpa pelimpahan berlaku: tanda "perlu pelimpahan dokter" + catatan peringatan di kepala halaman (mockup Stok). Stok tidak diubah |
| Pengaturan › Kewenangan & pelimpahan (baru, hak `pengaturan.pemeriksaan`) | Daftar pelimpahan (berlaku/berakhir/dicabut), form tambah (mockup dialog), Cabut dengan alasan, ringkasan "yang dibuka". Semua tercatat di Catatan aktivitas |

Profil: penguncian aktif untuk `profil_fasilitas ∈ {ukk, pos_perawat}`. `klinik_pratama` tidak berubah di sesi ini.

## 4. Selesai berarti

- Tes unit `kewenangan.ts` + tes server: Selesai ditolak untuk B86 tanpa pelimpahan, diterima dengan pelimpahan berlaku, ditolak lagi sesudah dicabut; belanja obat keras ditolak tanpa pelimpahan.
- `pnpm -C web test`, `lint`, `tsc` lulus; e2e `pemeriksaan.spec.ts` dan `mahasiswi.spec.ts` lulus (perbarui bila data contoh memakai kode yang kini terkunci — pakai pelimpahan di seed, jangan melemahkan aturan).
- Seed data contoh berisi satu pelimpahan berlaku (dr. Hana Safira, Permetrin 5% krim + B86) supaya demo tetap jalan.
- Disamakan dengan mockup untuk teks dan tanda; diperiksa di browser (HP 375 px dan laptop).
- Skill `pragmatic-clean-code`: langkah berpikir sebelum menulis + daftar periksa sebelum selesai.
- `docs/STATUS.md` diperbarui, commit kecil berbahasa Indonesia di branch `penguncian-batas-perawat`.
