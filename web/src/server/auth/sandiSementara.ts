import { randomInt } from "node:crypto";

// Tanpa 0/O/1/l/I supaya mudah dibacakan atau diketik dari kertas.
const HURUF = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PANJANG_SEMENTARA = 14;

/** Sandi acak sekali pakai untuk pengguna baru atau atur ulang. Hanya dikembalikan ke pemanggil sekali; tidak dicatat. */
export const buatSandiSementara = (): string => Array.from({ length: PANJANG_SEMENTARA }, () => HURUF[randomInt(HURUF.length)]).join("");
