import { Hero } from "../../components/shell/Hero";
import { cariHalaman } from "../../lib/halaman";
import { wajibHalaman } from "../../server/auth/halaman";

// Public screen: outside the (app) frame on purpose, no menu or top bar.
export default async function Layar() {
  await wajibHalaman("kios");
  return <main style={{ padding: 16 }}><Hero judul={cariHalaman("kios")!.label} kalimat="Halaman ini belum dibangun." /></main>;
}
