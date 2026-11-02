import { execSync } from "node:child_process";
import postgres from "postgres";
import { E2E_DATABASE_URL, MAINTENANCE_DATABASE_URL } from "./baseDatos";

export default async function globalSetup() {
  const admin = postgres(MAINTENANCE_DATABASE_URL);
  try {
    const [ada] = await admin`select 1 from pg_database where datname = 'sedia_e2e'`;
    if (!ada) await admin.unsafe("CREATE DATABASE sedia_e2e");
  } finally {
    await admin.end();
  }
  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  execSync("pnpm exec drizzle-kit migrate", { env, stdio: "ignore" });
  execSync("pnpm seed", { env, stdio: "ignore" });
}
