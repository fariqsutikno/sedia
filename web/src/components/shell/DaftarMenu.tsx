"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { hrefHalaman, type Halaman } from "../../lib/halaman";
import { Ikon } from "./Ikon";

export const halamanAktif = (path: string, id: string) => path === hrefHalaman(id) || path.startsWith(hrefHalaman(id) + "/");

/** Menu items with their group titles. Used by the side menu and the HP menu sheet. */
export function DaftarMenu({ menu }: { menu: readonly Halaman[] }) {
  const path = usePathname();
  return menu.map((h) => {
    const isi = (
      <>
        <Ikon nama={h.ikon} />
        <span className="lb">{h.label}</span>
        {h.tabBaru && <span className="tab-baru" role="link" title="Buka di tab baru">↗</span>}
      </>
    );
    const aktif = halamanAktif(path, h.id);
    return (
      <Fragment key={h.id}>
        {h.judulGrup && <div className="gh">{h.judulGrup}</div>}
        {h.tabBaru
          ? <a className="mi" href={hrefHalaman(h.id)} target="_blank" rel="noopener" title={h.label}>{isi}</a>
          : <Link className="mi" href={hrefHalaman(h.id)} title={h.label} aria-current={aktif ? "page" : undefined}>{isi}</Link>}
      </Fragment>
    );
  });
}
