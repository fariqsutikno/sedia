const GELAR_DEPAN = /^(dr\.|Bu|Pak|Apt\.|Ns\.)\s*/i;

/** Dua huruf untuk avatar: huruf pertama dari dua kata pertama, tanpa gelar di depan. */
export const inisialDari = (namaLengkap: string): string =>
  namaLengkap.replace(GELAR_DEPAN, "").split(/\s+/).map((k) => k[0]).slice(0, 2).join("").toUpperCase();
