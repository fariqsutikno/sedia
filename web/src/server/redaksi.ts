import type { SesiAktif } from "./auth/sesi";

/** §11.6 / §15.1 Redaction: in a "lembaga" clinic, rupiah is for users with the lihat_rupiah flag only. */
export const bolehLihatRupiah = (s: Pick<SesiAktif, "modelLayanan" | "flags">): boolean =>
  s.modelLayanan !== "lembaga" || s.flags.lihatRupiah;

/** Returns `obj` without the money keys (removed, never null or 0) when the session may not see rupiah. */
export function redaksiRupiah<T extends object, K extends keyof T>(s: Pick<SesiAktif, "modelLayanan" | "flags">, obj: T, kunci: readonly K[]): Omit<T, K> | T {
  if (bolehLihatRupiah(s)) return obj;
  const salin = { ...obj };
  for (const k of kunci) delete salin[k];
  return salin;
}
