import { defineConfig } from "drizzle-kit";
import { DATABASE_URL } from "./src/db/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: DATABASE_URL },
});
