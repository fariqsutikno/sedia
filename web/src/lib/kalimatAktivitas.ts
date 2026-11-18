// Catatan aktivitas tersimpan apa adanya (JSON, user-agent, enum, rupiah polos). Berkas ini hanya mengubah cara menampilkannya jadi kalimat manusia.
import { angka, rp } from "./format";
import { tglLengkap } from "./tanggal";

/** Kunci angka yang artinya rupiah. Satu sumber; kunci uang baru ditambahkan di sini. */
const KUNCI_RUPIAH = new Set(["nilai", "batas", "total", "harga", "saldo"]);
const MIN_DIGIT_RUPIAH = 4; // "Rp 500" sudah terbaca; hanya angka panjang tanpa titik yang diberi pemisah ribuan
const RUPIAH_POLOS = new RegExp(String.raw`Rp\s?(\d{${MIN_DIGIT_RUPIAH},})(?![\d.,])`, "g");
const TANGGAL_ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
const ENUM_HURUF_BESAR = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/;
const GELAR = /^(Ns\.|Pak|Ibu|Bu|Dr\.|dr\.)\s+/;
const BANYAK_WARNA_ORANG = 6;
const PENGALI_HASH = 31;
const MODUL_HASH = 1_000_003;
const PERANGKAT_HP = /Android|iPhone|iPad|Mobile/i;

const kalimatDari = (kata: string) => { const t = kata.replace(/_/g, " "); return t[0].toUpperCase() + t.slice(1); };
const isObjek = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isKosong = (v: unknown) => v === null || v === undefined || v === "" || v === "—" || (Array.isArray(v) && !v.length) || (isObjek(v) && !Object.keys(v).length);

/** "Mozilla/5.0 (Linux; Android…" → "HP"; peramban desktop → "PC UKK". */
export const perangkatDari = (userAgent: string): string => (!userAgent || userAgent === "tidak diketahui" ? "perangkat tidak dikenal" : PERANGKAT_HP.test(userAgent) ? "HP" : "PC UKK");

/** Teks bebas (apa, alasan): rupiah polos diberi titik, tanggal ISO jadi "9 Nov 2026". */
export const rapikanTeks = (s: string): string =>
  s.replace(RUPIAH_POLOS, (_, n: string) => rp(Number(n))).replace(TANGGAL_ISO, (iso) => tglLengkap(iso));

function nilai(kunci: string, v: unknown): string {
  if (isKosong(v)) return "kosong";
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (typeof v === "number") return KUNCI_RUPIAH.has(kunci) ? rp(v) : angka(v);
  if (typeof v === "string") return /^Mozilla\//.test(v) ? `dari ${perangkatDari(v)}` : rapikanTeks(ENUM_HURUF_BESAR.test(v) ? kalimatDari(v.toLowerCase()) : v);
  if (Array.isArray(v)) return v.map((x) => nilai(kunci, x)).join(", ");
  return isiObjek(v as Record<string, unknown>);
}
function isiObjek(o: Record<string, unknown>): string {
  return Object.entries(o).flatMap(([k, v]) => {
    if (k === "device") return [`Dari ${perangkatDari(String(v))}`];
    if (k === "ip") return v === "unknown" ? [] : [`IP ${String(v)}`];
    return [`${kalimatDari(k)}: ${nilai(k, v)}`];
  }).join(", ");
}
const kunciTunggal = (v: unknown) => (isObjek(v) && Object.keys(v).length === 1 ? Object.keys(v)[0] : null);

/** Sebelum/sesudah dari JSON tersimpan → kalimat. Sisi yang kosong jadi null (tidak ada "—" di layar). */
export function kalimatPerubahan(sebelum: unknown, sesudah: unknown): { sebelum: string | null; sesudah: string | null } {
  const kunci = kunciTunggal(sebelum);
  // {stok: 0} → {stok: 300}: nama kolomnya sama di kedua sisi, cukup nilainya.
  const polos = kunci !== null && kunci === kunciTunggal(sesudah);
  const tampil = (v: unknown) => (isKosong(v) ? null : polos ? nilai(kunci, (v as Record<string, unknown>)[kunci]) : nilai("", v));
  return { sebelum: tampil(sebelum), sesudah: tampil(sesudah) };
}

/** "Ns. Laila Rahma" → "LR"; satu kata → dua huruf pertama. */
export function inisialNama(nama: string): string {
  const kata = nama.replace(GELAR, "").trim().split(/\s+/);
  return (kata.length > 1 ? kata[0][0] + kata[1][0] : kata[0].slice(0, 2)).toUpperCase();
}

/** Warna avatar tetap per orang (indeks kelas `ak-w0`…). */
export function warnaOrang(id: string): number {
  let h = 0;
  for (const c of id) h = (h * PENGALI_HASH + c.charCodeAt(0)) % MODUL_HASH;
  return h % BANYAK_WARNA_ORANG;
}
