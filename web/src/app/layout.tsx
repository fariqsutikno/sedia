import type { Metadata } from "next";
import { connection } from "next/server";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@/styles/sedia.css";
import "@/styles/nav-link.css";
import "@/styles/tabs-link.css";

export const metadata: Metadata = { title: "SEDIA" };

// Dynamic on purpose: the per-request CSP nonce (src/proxy.ts) can only be applied to server-rendered pages.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
