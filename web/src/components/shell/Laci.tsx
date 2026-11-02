"use client";
import { usePathname, useRouter } from "next/navigation";

const bukaTutup = (o: boolean) => document.getElementById("app")?.classList.toggle("open", o);

export function Scrim() {
  return <div className="scrim" onClick={() => bukaTutup(false)} />;
}

export function TombolMenu({ children }: { children: React.ReactNode }) {
  return <button className="menu-btn" onClick={() => bukaTutup(true)} aria-label="Buka menu">{children}</button>;
}

export function NavTombol({ href, judul, children }: { href: string; judul: string; children: React.ReactNode }) {
  const router = useRouter();
  const aktif = usePathname() === href;
  return (
    <button className={aktif ? "on" : ""} aria-current={aktif ? "page" : undefined} aria-label={judul} title={judul}
      onClick={() => { bukaTutup(false); router.push(href); }}>
      {children}
    </button>
  );
}

/** Title of the current page in the top bar; `peta` is href -> title. */
export function JudulHalaman({ peta }: { peta: Record<string, string> }) {
  return <span className="ptitle">{peta[usePathname()] ?? ""}</span>;
}
