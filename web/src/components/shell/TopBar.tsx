import { ZONA_KLINIK } from "../../lib/zona";
import { Ikon } from "./Ikon";
import { JudulHalaman, TombolMenu } from "./Laci";
import { MenuAkun } from "./MenuAkun";

const isoTanggal = () => new Intl.DateTimeFormat("sv-SE", { timeZone: ZONA_KLINIK }).format(new Date());
const tanggal = () => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONA_KLINIK }).format(new Date());

export function TopBar({ nama, paket, petaJudul, namaCookieCsrf }: { nama: string; paket: string; petaJudul: Record<string, string>; namaCookieCsrf: string }) {
  // same initials rule as the mockup: strip title prefix, first letters of the first two words
  const inisial = nama.replace(/^(dr\.|Bu|Apt\.|Ns\.)\s*/, "").split(" ").map((x) => x[0]).slice(0, 2).join("");
  return (
    <header className="top">
      <div className="tl">
        <TombolMenu><Ikon nama="menu" ukuran={20} /></TombolMenu>
        <JudulHalaman peta={petaJudul} />
      </div>
      <div className="tr">
        {/* [ASUMSI] Rencana 5: real connection detection; static for now */}
        <span className="netpill"><span className="dot" style={{ background: "var(--success)" }} /><span className="t">Tersambung</span></span>
        <time dateTime={isoTanggal()} className="num small muted datep">{tanggal()}</time>
        {/* [ASUMSI] Rencana 8: bell dropdown content */}
        <div className="dd"><button className="iconbtn" aria-label="Pemberitahuan"><Ikon nama="bel" ukuran={20} /></button></div>
        <MenuAkun nama={nama} paket={paket} inisial={inisial} namaCookieCsrf={namaCookieCsrf} />
      </div>
    </header>
  );
}
