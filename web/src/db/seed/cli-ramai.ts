// Run: pnpm seed (dasar) lalu pnpm seed:ramai. Hanya untuk demo/uji manual; e2e memakai seed dasar.
import { db } from "../index";
import { eq } from "drizzle-orm";
import { pengguna } from "../schema/orang";
import { seedRamai } from "./ramai";

(async () => {
  const [k] = await db.select({ id: pengguna.klinikId }).from(pengguna).where(eq(pengguna.username, "laila")); // klinik contoh milik akun laila
  if (!k) throw new Error("Jalankan pnpm seed dulu.");
  const hasil = await db.transaction((tx) => seedRamai(tx, k.id, new Date()));
  console.log(hasil ? `Data ramai siap: ${hasil.kunjungan} kunjungan, ${hasil.berkas} siklus belanja, ${hasil.opname} opname.` : "Data ramai sudah pernah dimuat.");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
