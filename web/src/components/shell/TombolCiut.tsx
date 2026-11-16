"use client";
import { MASA_COOKIE_CIUT_DETIK, NAMA_COOKIE_CIUT } from "../../lib/menuCiut";
import { Ikon } from "./Ikon";

export const ID_KERANGKA = "kerangka";

/** Toggles `.ciut` on the frame and remembers it in a cookie; the server renders the class from that cookie next time. */
export function TombolCiut() {
  function balik() {
    const ciut = document.getElementById(ID_KERANGKA)!.classList.toggle("ciut");
    document.cookie = `${NAMA_COOKIE_CIUT}=${ciut ? 1 : 0}; path=/; max-age=${MASA_COOKIE_CIUT_DETIK}; samesite=lax`;
  }
  return (
    <button className="ib tombol-ciut" aria-label="Ciutkan menu" onClick={balik}>
      <span className="i-lebar"><Ikon nama="bars-3" /></span>
      <span className="i-ciut"><Ikon nama="arrow-right" /></span>
    </button>
  );
}
