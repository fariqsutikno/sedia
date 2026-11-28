import { NextResponse, type NextRequest } from "next/server";
import { modeSedia } from "@/lib/modeSedia";

// Must mirror NAMA_COOKIE_SESI in server/auth/sesi.ts (this file stays free of server imports); change both together.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-sedia_sesi" : "sedia_sesi";

// Pages only (API routes answer 401 JSON themselves). Presence check is optimistic; real validation is ambilSesi().
// Mode landing (selalusedia.web.id) hanya melayani beranda landing, formulir daftar tunggu, dan logo; selain itu 404.
const JALUR_LANDING = new Set(["/", "/api/v1/landing/prospek", "/logo-sedia.svg", "/logo-sedia-ikon.svg"]);
const AWALAN_ASET_LANDING = "/landing/"; // font halaman landing (public/landing)

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (modeSedia() === "landing" && !JALUR_LANDING.has(pathname) && !pathname.startsWith(AWALAN_ASET_LANDING)) return new NextResponse(null, { status: 404 });
  if (pathname.startsWith("/api/")) return NextResponse.next(); // API menjawab 401 sendiri; header-nya diatur next.config.ts
  // /cek/<nomor surat>: pemeriksa keaslian (QR di surat) tidak punya akun; halaman itu hanya menampilkan nama disamarkan dan tanggal terbit.
  // /masuk/* = tangkapan layar di panel halaman masuk (public/masuk); logo dipakai halaman masuk.
  const publik = modeSedia() === "landing" || pathname === "/masuk" || pathname.startsWith("/masuk/") || pathname === "/logo-sedia.svg" || pathname.startsWith("/cek/");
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
  // Landing: "/" dilayani halaman-landing/route.ts (HTML sendiri); alamat tetap "/".
  const res = modeSedia() === "landing" && pathname === "/"
    ? NextResponse.rewrite(new URL("/halaman-landing", req.url), { request: { headers: h } })
    : NextResponse.next({ request: { headers: h } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
