import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Scrim } from "../../components/shell/Laci";
import { PitaModeData } from "../../components/shell/PitaModeData";
import { Sidebar } from "../../components/shell/Sidebar";
import { TopBar } from "../../components/shell/TopBar";
import { db } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { HALAMAN } from "../../lib/halaman";
import { menuTerlihat } from "../../server/auth/izin";
import { ambilSesi, NAMA_COOKIE_CSRF } from "../../server/auth/sesi";

export default async function TataLetakAplikasi({ children }: { children: React.ReactNode }) {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/masuk");
  const [k] = await db.select({ nama: klinik.nama, modelLayanan: klinik.modelLayanan }).from(klinik).where(eq(klinik.id, sesi.klinikId));
  const labelKasir = k?.modelLayanan === "lembaga" ? "Selesaikan layanan" : "Kasir"; // mockup render()
  const petaJudul = Object.fromEntries(Object.values(HALAMAN).map((h) => [h.href, h.judul]));
  petaJudul[HALAMAN.kasir.href] = labelKasir;

  return (
    <div className="app" id="app">
      <Scrim />
      <Sidebar namaKlinik={k?.nama ?? "SEDIA"} terlihat={menuTerlihat(sesi.izin, sesi.profil)} labelKasir={labelKasir} />
      <div>
        <TopBar nama={sesi.nama} paket={sesi.paketNama} petaJudul={petaJudul} namaCookieCsrf={NAMA_COOKIE_CSRF} />
        <div id="offBar">{sesi.modeData === "contoh" && <PitaModeData />}</div>
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
