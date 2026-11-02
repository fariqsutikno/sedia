import { defineConfig } from "@playwright/test";
import { E2E_DATABASE_URL } from "./e2e/baseDatos";

process.env.DATABASE_URL = E2E_DATABASE_URL; // test process and workers; never the dev DB
const PORT_E2E = 3100; // not :3000, so a dev server on the dev DB is never reused

// Needs the DB container up (docker compose up -d db); globalSetup creates, migrates and seeds sedia_e2e.
// Builds and runs the production app so the production CSP is exercised.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/globalSetup.ts",
  workers: 1, // one active session per account: parallel sign-ins as the same user would end each other
  use: { baseURL: `http://localhost:${PORT_E2E}` },
  webServer: {
    command: `pnpm build && exec node_modules/.bin/next start -p ${PORT_E2E}`,
    url: `http://localhost:${PORT_E2E}/masuk`,
    reuseExistingServer: false, // always a fresh build on the e2e DB
    timeout: 300_000,
    env: { DATABASE_URL: E2E_DATABASE_URL }, // production mode requires it
  },
});
