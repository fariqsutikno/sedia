// Wire format (docs/07-api-spec.md §15.1): snake_case kunci, tanggal ISO. Dipasang di batas route, service tetap camelCase.
const snake = (k: string) => k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function ubahKunci(v: unknown, f: (k: string) => string): unknown {
  if (Array.isArray(v)) return v.map((x) => ubahKunci(x, f));
  if (v instanceof Date) return v.toISOString();
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [f(k), ubahKunci(x, f)]));
  return v;
}
export const keWire = (v: unknown) => ubahKunci(v, snake);
/** Body masuk: hanya kunci diubah; NIM sebagai kunci peta (`keputusan`) tidak punya huruf besar atau garis bawah, jadi aman. */
export const dariWire = (v: unknown) => ubahKunci(v, camel);

/** Galat per isian (422): kunci `isian` memakai nama isian form apa adanya (`tanggalLahir`, `wali.0.hp`). */
export const galatIsianBody = (isian: Record<string, string>) =>
  ({ error: { kode: "DATA_TIDAK_SAH", pesan: "Periksa isian yang ditandai.", field: Object.keys(isian)[0] ?? null, detail: { isian } } });
