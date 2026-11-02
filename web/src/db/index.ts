import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { DATABASE_URL } from "./env";

export const db = drizzle(postgres(DATABASE_URL));
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
