// Load dev defaults from .env.local if present (Node 24); real env wins.
try { process.loadEnvFile(".env.local"); } catch {}
export const DATABASE_URL = process.env.DATABASE_URL ?? "postgres://sedia:sedia@localhost:55432/sedia";
export const DATABASE_URL_TEST = process.env.DATABASE_URL_TEST ?? "postgres://sedia:sedia@localhost:55432/sedia_test";
