import { HALAMAN, type HalamanMenu } from "../../lib/halaman";
import { menuBergrup, type HalamanKey } from "../../server/auth/izin";
import { Ikon } from "./Ikon";
import { NavTombol } from "./Laci";

export function Sidebar({ namaKlinik, terlihat, labelKasir }: { namaKlinik: string; terlihat: HalamanKey[]; labelKasir: string }) {
  return (
    <aside className="side">
      <div className="brand">
        <div className="mark">S</div>
        <div><b>SEDIA</b><small>{namaKlinik}</small></div>
      </div>
      <nav className="nav" aria-label="Menu utama">
        {menuBergrup(terlihat).map(({ grup, halaman }) => {
          const item = halaman.filter((h): h is HalamanMenu => h !== "cara"); // "Cara mencoba" is mockup-only (§13.1)
          if (!item.length) return null;
          return (
            <div key={grup}>
              <div className="sep">{grup}</div>
              {item.map((h) => {
                const judul = h === "kasir" ? labelKasir : HALAMAN[h].judul;
                return (
                  <div className="navi" key={h}>
                    <NavTombol href={HALAMAN[h].href} judul={judul}>
                      <span className="l"><span className="ib"><Ikon nama={HALAMAN[h].ikon} /></span><span className="lbl">{judul}</span></span>
                    </NavTombol>
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
