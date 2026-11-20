import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LaciProfil } from "../../components/shell/LaciProfil";
import { MenuBawah } from "../../components/shell/MenuBawah";
import { Sidebar } from "../../components/shell/Sidebar";
import { ID_KERANGKA } from "../../components/shell/TombolCiut";
import { TopBar } from "../../components/shell/TopBar";
import { menuDalamPaket } from "../../lib/halaman";
import { NAMA_COOKIE_CIUT } from "../../lib/menuCiut";
import { ambilSesi } from "../../server/auth/sesi";
import { notifikasiUntuk } from "../../server/notifikasi";

export default async function TataLetakAplikasi({ children }: { children: React.ReactNode }) {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/masuk");
  if (sesi.wajibGantiSandi) redirect("/ganti-sandi");
  const ciut = (await cookies()).get(NAMA_COOKIE_CIUT)?.value === "1";
  const menu = menuDalamPaket(sesi.halaman);

  return (
    <LaciProfil halamanBoleh={sesi.halaman}>
      <div className={`kerangka${ciut ? " ciut" : ""}`} id={ID_KERANGKA}>
        <Sidebar namaFasilitas={sesi.klinikNama} menu={menu} />
        <TopBar sesi={sesi} notifikasi={await notifikasiUntuk(sesi)} />
        <main id="main">{children}</main>
        <MenuBawah menu={menu} menuHp={sesi.menuHp} />
      </div>
    </LaciProfil>
  );
}
