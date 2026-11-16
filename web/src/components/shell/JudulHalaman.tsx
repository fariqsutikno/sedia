"use client";
import { usePathname } from "next/navigation";
import { HALAMAN } from "../../lib/halaman";
import { halamanAktif } from "./DaftarMenu";

export function JudulHalaman() {
  const path = usePathname();
  return <span className="judul">{HALAMAN.find((h) => halamanAktif(path, h.id))?.label ?? ""}</span>;
}
