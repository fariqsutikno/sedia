import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { DATABASE_URL_TEST } from "../src/db/env";

export default async function setup() {
  const sql = postgres(DATABASE_URL_TEST, { max: 1, onnotice: () => {} });
  try {
    // Every test file connects through DATABASE_URL_TEST, so one check here guards them all: never migrate or test a real database.
    const [{ nama }] = await sql`select current_database() as nama`;
    if (!String(nama).endsWith("_test")) {
      const pesan = `Uji hanya boleh memakai database berakhiran _test (terhubung ke "${nama}")`;
      console.error(pesan); // vitest 5 fails to print globalSetup errors with a stack, so say it plainly first
      throw new Error(pesan);
    }
    await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
  } finally {
    await sql.end();
  }
}
