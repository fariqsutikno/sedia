// Format kawat (docs/07-api-spec.md §15.1): kunci snake_case, uang bilangan bulat, waktu ISO. Layanan tetap camelCase.
const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export function keWire(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(keWire);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [snake(k), keWire(x)]));
  return v;
}
