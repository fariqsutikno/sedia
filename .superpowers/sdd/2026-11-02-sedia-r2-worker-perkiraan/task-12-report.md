# Task 12 report
Built /perkiraan page (page.tsx, GrafikPerkiraan client w/ ResizeObserver on #main, KartuAkurasi), e2e (perkiraan.spec.ts + dataPerkiraan.ts insert helper, cleans up), Q48, unit test kelompok_klinik_lain_404.
Tests: vitest green, lint ok, build ok, e2e 15/15. RED: first e2e run failed (no page, dev DB lacked migrations; ran drizzle-kit migrate on dev DB).
Screenshots in scratchpad (app-1440/390/baru, mock-1440/390). Drift fixed: tab links were underlined/blue (added text-decoration:none in page-local style since sedia.css is frozen).
Concerns: "Rata-rata pemakaian" stage without forecasts renders chart with actuals only and an empty range sentence (brief only specifies the Stok minimum empty state). Tabs order is by createdAt, so first tab differs from the mockup's. Inactive tab link colour may still pick a global `a` colour; not re-screenshotted after the final CSS tweak.

## Follow-up (controller fixes)
Tabs via web/src/styles/tabs-link.css; urutan column (migration 0006 backfills by name) set in seed, ordered in baca.ts and worker jobs.py/conftest; first plotted point labelled; empty range sentence hidden. Re-screenshotted app-1440/390: tabs now match mockup order and style. vitest 110, lint, build, e2e 15, worker 54 pass.
