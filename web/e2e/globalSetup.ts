import { execSync } from "node:child_process";
import postgres from "postgres";
import { E2E_DATABASE_URL, MAINTENANCE_DATABASE_URL } from "./baseDatos";

export default async function globalSetup() {
  const admin = postgres(MAINTENANCE_DATABASE_URL);
  try {
    // Fresh every run: the seed names its clinic, so a database seeded by an older seed would hold two clinics.
    await admin.unsafe("DROP DATABASE IF EXISTS sedia_e2e WITH (FORCE)");
    await admin.unsafe("CREATE DATABASE sedia_e2e");
  } finally {
    await admin.end();
  }
  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  execSync("pnpm exec drizzle-kit migrate", { env, stdio: "ignore" });
  execSync("pnpm seed", { env, stdio: "ignore" });
}
