import { defineConfig } from "@playwright/test";

// Needs the dev DB up (docker compose up -d db), migrated and seeded: `pnpm drizzle-kit migrate && pnpm seed`.
// Runs against a built app (`pnpm build` first) so the production CSP is exercised.
export default defineConfig({
  testDir: "e2e",
  workers: 1, // one active session per account: parallel sign-ins as the same user would end each other
  use: { baseURL: "http://localhost:3000" },
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000/masuk",
    reuseExistingServer: true,
    env: { DATABASE_URL: process.env.DATABASE_URL ?? "postgres://sedia:sedia@localhost:55432/sedia" }, // production mode requires it
  },
});
