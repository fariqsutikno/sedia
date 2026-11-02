import { hash, verify } from "@node-rs/argon2";

// argon2id (Algorithm.Argon2id = 2), OWASP minimum parameters.
export const ARGON2_PARAMS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const hashSandi = (plain: string): Promise<string> => hash(plain, { ...ARGON2_PARAMS, algorithm: 2 });

export const verifikasiSandi = (hashStr: string, plain: string): Promise<boolean> =>
  verify(hashStr, plain).catch(() => false);
