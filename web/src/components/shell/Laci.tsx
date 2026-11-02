"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const MENU_ID = "menu-samping";
const layarKecil = () => window.matchMedia("(max-width:700px)").matches;
const app = () => document.getElementById("app");
const terbuka = () => app()?.classList.contains("open") ?? false;
const sidebar = () => document.getElementById(MENU_ID);

/** Drawer state lives on `#app.open` (CSS drives the slide); `inert` keeps the closed drawer out of tab order. */
function atur(buka: boolean, fokus = true) {
  app()?.classList.toggle("open", buka);
  const s = sidebar();
  if (!s) return;
  s.inert = layarKecil() && !buka;
  if (!fokus) return;
  if (buka) s.querySelector<HTMLElement>("nav a")?.focus();
  else document.getElementById("tombol-menu")?.focus();
}

/** Mounted once (inside Scrim): syncs `inert` with the viewport, closes on route change and on Escape. */
export function Scrim() {
  const path = usePathname();
  useEffect(() => {
    const mq = window.matchMedia("(max-width:700px)");
    const sinkron = () => { if (!mq.matches) app()?.classList.remove("open"); const s = sidebar(); if (s) s.inert = mq.matches && !terbuka(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && terbuka()) atur(false); };
    sinkron();
    mq.addEventListener("change", sinkron);
    document.addEventListener("keydown", esc);
    return () => { mq.removeEventListener("change", sinkron); document.removeEventListener("keydown", esc); };
  }, []);
  useEffect(() => { if (terbuka()) atur(false, false); }, [path]); // route change closes the drawer
  return <div className="scrim" onClick={() => atur(false)} />;
}

export function TombolMenu({ children }: { children: React.ReactNode }) {
  return (
    <button id="tombol-menu" className="menu-btn" onClick={() => atur(true)} aria-label="Buka menu" aria-controls={MENU_ID} aria-expanded={false}
      ref={(el) => { // aria-expanded mirrors the drawer class without re-rendering
        if (!el) return;
        const o = new MutationObserver(() => el.setAttribute("aria-expanded", String(terbuka())));
        const a = app();
        if (a) o.observe(a, { attributes: true, attributeFilter: ["class"] });
        return () => o.disconnect();
      }}>
      {children}
    </button>
  );
}

const cocok = (path: string, href: string) => path === href || path.startsWith(href + "/");

export function NavTautan({ href, judul, children }: { href: string; judul: string; children: React.ReactNode }) {
  const aktif = cocok(usePathname(), href);
  return (
    <Link href={href} onClick={() => atur(false, false)} className={aktif ? "on" : ""} aria-current={aktif ? "page" : undefined} aria-label={judul} title={judul}>
      {children}
    </Link>
  );
}

/** Title of the current page in the top bar; `peta` is href -> title. */
export function JudulHalaman({ peta }: { peta: Record<string, string> }) {
  const path = usePathname();
  const href = Object.keys(peta).find((h) => cocok(path, h));
  return <span className="ptitle">{href ? peta[href] : ""}</span>;
}
