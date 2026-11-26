import { NextResponse, type NextRequest } from "next/server";

// Must mirror NAMA_COOKIE_SESI in server/auth/sesi.ts (this file stays free of server imports); change both together.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-sedia_sesi" : "sedia_sesi";

// Pages only (API routes answer 401 JSON themselves). Presence check is optimistic; real validation is ambilSesi().
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // /cek/<nomor surat>: pemeriksa keaslian (QR di surat) tidak punya akun; halaman itu hanya menampilkan nama disamarkan dan tanggal terbit.
  // /masuk/* = tangkapan layar di panel halaman masuk (public/masuk); logo dipakai halaman masuk.
  const publik = pathname === "/masuk" || pathname.startsWith("/masuk/") || pathname === "/logo-sedia.svg" || pathname.startsWith("/cek/");
  if (!publik && !req.cookies.has(COOKIE)) return NextResponse.redirect(new URL("/masuk", req.url));

  // Per-request CSP nonce (docs/01-app/02-guides/content-security-policy.md). style-src keeps 'unsafe-inline':
  // the mockup uses inline style attributes, which nonces cannot cover.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'", "img-src 'self' data:", "connect-src 'self'", "object-src 'none'",
    "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'",
    ...(process.env.SEDIA_ORIGIN?.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  const h = new Headers(req.headers);
  h.set("x-nonce", nonce);
  h.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: h } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"] };
