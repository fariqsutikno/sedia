import { defineConfig } from "@playwright/test";

// Needs the dev DB up (docker compose up -d db), migrated and seeded: `pnpm drizzle-kit migrate && pnpm seed`.
// Builds and runs the production app so the production CSP is exercised.
export default defineConfig({
  testDir: "e2e",
  workers: 1, // one active session per account: parallel sign-ins as the same user would end each other
  use: { baseURL: "http://localhost:3000" },
  webServer: {
    command: "pnpm build && exec node_modules/.bin/next start",
    url: "http://localhost:3000/masuk",
    reuseExistingServer: true, // local speed; a reused server may be stale, stop it to force a fresh build
    timeout: 300_000,
    env: { DATABASE_URL: process.env.DATABASE_URL ?? "postgres://sedia:sedia@localhost:55432/sedia" }, // production mode requires it
  },
});
