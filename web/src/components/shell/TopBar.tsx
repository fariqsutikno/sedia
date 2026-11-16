import { NAMA_COOKIE_CSRF, type SesiAktif } from "../../server/auth/sesi";
import type { Notifikasi } from "../../server/notifikasi";
import { JudulHalaman } from "./JudulHalaman";
import { KartuAkun } from "./KartuAkun";
import { Lonceng } from "./Lonceng";
import { TandaKoneksi } from "./TandaKoneksi";
import { TombolCiut } from "./TombolCiut";

export function TopBar({ sesi, notifikasi }: { sesi: SesiAktif; notifikasi: Notifikasi[] }) {
  return (
    <header className="atas">
      <TombolCiut />
      <JudulHalaman />
      <TandaKoneksi />
      <Lonceng notifikasi={notifikasi} />
      <KartuAkun nama={sesi.nama} namaPendek={sesi.namaPendek} jabatan={sesi.jabatan} namaCookieCsrf={NAMA_COOKIE_CSRF} />
    </header>
  );
}
