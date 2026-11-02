import { integer, timestamp, uuid } from "drizzle-orm/pg-core";

/** Standard trace columns (§7.1). Spread into every table. createdBy/updatedBy null = Sistem. */
export const kolomJejak = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  klinikId: uuid("klinik_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by"),
  version: integer("version").notNull().default(1),
});
