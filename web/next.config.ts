import type { NextConfig } from "next";

const prod = process.env.NODE_ENV === "production";

// Static security headers for every response. The page CSP (with a per-request nonce) is set in src/proxy.ts;
// API responses are JSON only, so they get a locked-down CSP here.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: "standalone", // image produksi kecil (web/Dockerfile)
  outputFileTracingIncludes: { "/halaman-landing": ["./src/landing/halaman.html"] },
  async headers() {
    const umum = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
      ...(prod ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
    ];
    return [
      { source: "/:path*", headers: umum },
      { source: "/api/:path*", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" }] },
    ];
  },
};

export default nextConfig;
