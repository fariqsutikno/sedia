// Load dev defaults from .env.local if present (Node 24); real env wins.
try {
  process.loadEnvFile(".env.local");
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
}
/** Resolved on first use (not at import) so `next build` can evaluate modules without a database. */
export function databaseUrl(): string {
  if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set in production");
  }
  return process.env.DATABASE_URL ?? "postgres://sedia:sedia@localhost:55432/sedia";
}
export const DATABASE_URL_TEST = process.env.DATABASE_URL_TEST ?? "postgres://sedia:sedia@localhost:55432/sedia_test";
