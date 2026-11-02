# Rencana 1 — keputusan selama eksekusi

Disalin dari ledger SDD sebelum dihapus. Format: keputusan — alasan — biaya bila keliru.

- work on `main` of a fresh repo (no prior history) — Fariq approved the plan that commits on main and said "gas" — cost if wrong: move commits to a branch later, trivial.
- controller ran `git init` + docs commit 07236e2 before Task 1 (scripts need a repo) — Task 1 implementer skips git init.
- compose db on host port 55432 (host Postgres occupies 5432; not ours to stop) — cost if wrong: one-line port change
- subagent commits may carry 'Claude Sonnet 5.5' trailer — accurate attribution for the model that wrote it — cost if wrong: none
- Task 2 minor cleanup (43cf19f: deletions + config flag removal) verified by controller via git show instead of a re-review seat — pure deletion, tests+build re-run by implementer — cost if wrong: final review catches it.
- 12 tables is correct (controller's "13" was a miscount). Fix commit 0322934 checked by controller (2-line migration + env guard).
- plan typo habisAtauLama(0,50) → intent is (50,0)=lebih dari setahun; (0,50)=habis hari ini pinned — cost if wrong: none
- STOK_TIDAK_CUKUP follows §15.6 (422, "Stok {obat} tinggal {n} {satuan}.") over controller's brief text — spec wins — cost if wrong: none.
- HABIS→SIAP_PAKAI on positive restock (e.g., retur_pasien into same batch) accepted — a batch with stock must be counted — cost if wrong: small.
- TDD RED not recorded for Task 5 — accepted, tests exercise real DB; reviewer to judge test strength.
- audit only actual batch status changes, jenis "Status batch" [ASUMSI Q33] — §7.1 every state change logged; per-recompute logging would spam — cost if wrong: rename jenis.
- seed bulk-inserts backdated history mutasi (catatMutasi stamps now(); harian needs 90d history) + one 'Data contoh' audit row [ASUMSI Q34] — seed-only path — cost if wrong: history audit volume
- Andi sees Stok because Perkiraan is covered by stok:lihat (§15.2) — spec rule over mockup menu list — cost if wrong: add a separate perkiraan key later.
- unknown-IP → skip per-IP limit, global cap 300/15min; trusted proxy → x-real-ip or rightmost XFF; argon2 outside tx + semaphore 4; 429 unaudited (anti-flood, Q37); one audit row per lock window; percobaan_masuk 24h purge allowed (technical security log, not business data) — cost if wrong: tune numbers.
- nav = real <Link> + separate nav-link.css mirroring .nav button rules (sedia.css untouched) — accessibility basics outrank mockup's prototype markup; visual parity kept — cost if wrong: selector drift.
- plan expectation cari '%' → 0 rows was wrong (seed names contain '%'); literal-match assertion accepted — spec intent is literal matching — cost if wrong: none
- final review on sonnet, not opus — Fariq asked sonnet for subagents, opus only if sonnet fails — cost if wrong: re-run on opus
- fix all six Importants now rather than deferring #4–#6 — every later plan copies these seams — cost if wrong: ~1 extra task of time.
- move local unpushed tag v0.1.0 to the fixed head — never pushed, so no one depends on it — cost if wrong: none.
- self-host via @fontsource/manrope (400–800) + @fontsource/ibm-plex-mono (400,500), which declare literal families "Manrope"/"IBM Plex Mono"; no next/font — offline-safe, CSP self-only — cost if wrong: swap import
- both get kolomJejak() so T3's test keeps passing; notifikasi fields per §7.2
- T5 creates galat.ts as the catalog (`KATALOG_GALAT: Record<kode,{status,pesan}>`) with STOK_TIDAK_CUKUP; T7 adds auth codes
- T6 creates web/src/server/auth/sandi.ts with ARGON2_PARAMS, hashSandi, verifikasiSandi (OWASP params from T7); T7 extends with cekSandi + rehash

## Sisa catatan kecil (ditunda)
- Task 5: minor (deferred): HABIS overrides KARANTINA/DITAHAN/KEDALUWARSA at zero; hariCukup Infinity → JSON null (callers handle); no concurrent-decrement test; no _test DB-name guard in test setup; perbaruiStatusBatch hargaBeli fallback cosmetic.
- Task 6: minor (deferred): seed check-then-insert race on concurrent first runs (advisory lock); invented lihatRupiah/pins seed values; KUNCI list duplicates §15.2 — Task 7 should export the key list and seed import it.
- Task 7: minor (deferred): no real-concurrency lockout test; unknown-user audit rows lack attempted username; lazy-DB config error surfaces at first request (instrumentation warning only for proxy).
- Task 8: minor (deferred): nav-link click sets inert while focused (focus drops to body); drawer + account-menu Escape both on document; pin padding rule unmirrored (no pins yet); e2e asserts /terima-barang 404 (update when page lands).
- Task 9: minor (deferred): key={i} on kartu rows; no loading indicator on batch switch; no tests for habis desc / kartu date filter; redundant sesi! assertions; Status column sortable (mockup isn't) — accepted.
- Final fix wave: re-review 14/14 addressed, 0 Critical/Important; residual minors: sweep in-flight guard, TRUNCATE not blocked, wajibSesi never-typing, no tests for items 9/11/12, no route-level lembaga test.
