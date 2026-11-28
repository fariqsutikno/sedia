import { redirect } from "next/navigation";

// Mode landing tidak sampai sini: src/proxy.ts mengalihkan "/" ke halaman-landing/route.ts.
export default function Home() {
  redirect("/beranda");
}
