import { notFound } from "next/navigation";
import { Hero } from "../../../components/shell/Hero";
import { cariHalaman } from "../../../lib/halaman";
import { wajibHalaman } from "../../../server/auth/halaman";

/** Stand-in for menu pages not built yet; a real page is a sibling folder (like stok/) and takes over its route. */
export default async function HalamanBelumAda({ params }: { params: Promise<{ halaman: string }> }) {
  const { halaman } = await params;
  const h = cariHalaman(halaman);
  if (!h || h.tabBaru) notFound();
  await wajibHalaman(h.id);
  return <Hero judul={h.label} kalimat="Halaman ini belum dibangun." />;
}
