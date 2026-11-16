import type { Halaman } from "../../lib/halaman";
import { DaftarMenu } from "./DaftarMenu";

export function Sidebar({ namaFasilitas, menu }: { namaFasilitas: string; menu: readonly Halaman[] }) {
  return (
    <nav className="samping menu-isi" aria-label="Menu utama">
      <div className="merek">
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed local SVGs, nothing to optimise */}
        <img className="lg-penuh" src="/logo-sedia.svg" alt="SEDIA" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lg-ikon" src="/logo-sedia-ikon.svg" alt="SEDIA" />
        <small>{namaFasilitas}</small>
      </div>
      <DaftarMenu menu={menu} />
    </nav>
  );
}
