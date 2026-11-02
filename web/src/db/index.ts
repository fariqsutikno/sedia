import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { databaseUrl } from "./env";

type Db = PostgresJsDatabase<Record<string, never>>;
let koneksi: Db | undefined;

/** Lazy: the connection opens on first use, so importing this module never needs DATABASE_URL (e.g. during `next build`). */
export const db: Db = new Proxy({} as Db, {
  get(_, prop) {
    koneksi ??= drizzle(postgres(databaseUrl()));
    const v = Reflect.get(koneksi, prop, koneksi);
    return typeof v === "function" ? v.bind(koneksi) : v;
  },
});
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
