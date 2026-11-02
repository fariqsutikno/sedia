import { hash, verify } from "@node-rs/argon2";

// argon2id (Algorithm.Argon2id = 2), OWASP minimum parameters.
export const ARGON2_PARAMS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashSandi = (plain: string): Promise<string> => hash(plain, { ...ARGON2_PARAMS, algorithm: 2 });

export const verifikasiSandi = (hashStr: string, plain: string): Promise<boolean> =>
  verify(hashStr, plain).catch(() => false);

const AWALAN_PARAM = `$argon2id$v=19$m=${ARGON2_PARAMS.memoryCost},t=${ARGON2_PARAMS.timeCost},p=${ARGON2_PARAMS.parallelism}$`;
/** True when a stored hash was made with other parameters (or another algorithm): rehash on next sign-in. */
export const perluHashUlang = (hashStr: string): boolean => !hashStr.startsWith(AWALAN_PARAM);

export const PANJANG_SANDI_MIN = 10;
/** Upper bound so a huge body cannot be used to burn CPU in argon2. */
export const PANJANG_SANDI_MAKS = 256;

/** Rule for new or changed passwords. Returns the Indonesian reason, or null when acceptable. */
export function cekSandi(sandi: string, username: string): string | null {
  if (sandi.length < PANJANG_SANDI_MIN) return `Kata sandi minimal ${PANJANG_SANDI_MIN} karakter.`;
  if (sandi.length > PANJANG_SANDI_MAKS) return `Kata sandi paling panjang ${PANJANG_SANDI_MAKS} karakter.`;
  if (sandi.trim().toLowerCase() === username.trim().toLowerCase()) return "Kata sandi tidak boleh sama dengan nama pengguna.";
  return null;
}
