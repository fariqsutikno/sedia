import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { dirData } from "../konfigurasi";

/**
 * Batas penyimpanan berkas: satu-satunya modul yang menyentuh sistem berkas untuk unggahan.
 * Kunci memakai garis miring ("nota/{klinik}/{acak}.jpg"). Ganti ke penyimpanan lain = ganti isi dua fungsi ini.
 */
const KUNCI_SAH = /^[a-z0-9][a-z0-9._/-]*$/;

function jalurAman(kunci: string): string {
  if (!KUNCI_SAH.test(kunci) || kunci.includes("..") || kunci.includes("//")) throw new Error("Kunci berkas tidak sah");
  const akar = resolve(dirData());
  const jalur = resolve(join(akar, kunci));
  if (!jalur.startsWith(akar + sep)) throw new Error("Kunci berkas keluar dari folder data");
  return jalur;
}

export async function simpanBerkas(kunci: string, isi: Uint8Array): Promise<void> {
  const jalur = jalurAman(kunci);
  await mkdir(dirname(jalur), { recursive: true });
  await writeFile(jalur, isi);
}

/** Isi berkas, atau null bila tidak ada. */
export async function bacaBerkas(kunci: string): Promise<Buffer | null> {
  try { return await readFile(jalurAman(kunci)); } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
