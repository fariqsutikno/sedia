// Run: pnpm drizzle-kit migrate (first), then pnpm seed.
import { db } from "../index";
import { seed } from "./index";

seed(db, new Date()).then(({ klinikId }) => {
  console.log(`Data contoh siap: klinik ${klinikId}`);
  process.exit(0);
}, (e) => { console.error(e); process.exit(1); });
