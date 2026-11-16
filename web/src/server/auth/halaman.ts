import { redirect } from "next/navigation";
import { wajibSesi, type SesiAktif } from "./sesi";

const HALAMAN_AWAL = "beranda";

/** Server components: the signed-in user must have this page in their paket (data), else back to Beranda. */
export async function wajibHalaman(id: string): Promise<SesiAktif> {
  const sesi = await wajibSesi();
  // Beranda is the redirect target: redirecting from it would loop for a paket without it.
  if (id !== HALAMAN_AWAL && !sesi.halaman.includes(id)) redirect(`/${HALAMAN_AWAL}`);
  return sesi;
}
