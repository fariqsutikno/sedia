"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cariHalaman, hrefHalaman, type Halaman } from "../../lib/halaman";
import { DaftarMenu, halamanAktif } from "./DaftarMenu";
import { Ikon } from "./Ikon";

/** HP bottom bar: the paket's four shortcuts plus "Menu", which opens the full menu as a sheet. */
export function MenuBawah({ menu, menuHp }: { menu: readonly Halaman[]; menuHp: readonly string[] }) {
  const path = usePathname();
  const [bukaDi, setBukaDi] = useState<string | null>(null);
  const lembar = bukaDi === path; // opened on one page only: choosing another page closes the sheet
  useEffect(() => {
    if (!lembar) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setBukaDi(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [lembar]);

  return (
    <>
      <nav className="bawah" aria-label="Menu bawah">
        {menuHp.map((id) => cariHalaman(id)).filter((h) => !!h).map((h) => (
          <Link key={h.id} href={hrefHalaman(h.id)} aria-current={halamanAktif(path, h.id) ? "page" : undefined}>
            <Ikon nama={h.ikon} />{h.label.split(" ")[0]}
          </Link>
        ))}
        <button aria-expanded={lembar} onClick={() => setBukaDi(path)}><Ikon nama="bars-3" />Menu</button>
      </nav>
      {lembar && (
        <div className="lembar">
          <div className="tirai" onClick={() => setBukaDi(null)} />
          <nav className="menu-isi lembar-isi" aria-label="Semua menu"><DaftarMenu menu={menu} /></nav>
        </div>
      )}
    </>
  );
}
