import { readFileSync } from "node:fs";
import { join } from "node:path";
import { modeSedia } from "@/lib/modeSedia";
import { urlDemo } from "@/server/konfigurasi";

// Landing asli = src/landing/halaman.html (turunan docs/mockup/landing/landing.html tanpa bagian mockup). Bukan page React:
// halaman penuh dengan CSS dan skrip sendiri, jadi tidak tercampur gaya aplikasi. Dicapai lewat rewrite "/" di src/proxy.ts.
const halaman = readFileSync(join(process.cwd(), "src/landing/halaman.html"), "utf8");

export function GET(req: Request) {
  if (modeSedia() !== "landing") return new Response(null, { status: 404 });
  const nonce = req.headers.get("x-nonce") ?? "";
  const isi = halaman.replaceAll("__NONCE__", nonce).replaceAll("__URL_DEMO__", urlDemo());
  return new Response(isi, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
