"use client";
import { useState, type ReactNode } from "react";
import { useBukaLaci } from "../shell/LaciProfil";

type Bagian = "antre" | "periksa";
type Orang = { nomorIdentitas: string; nama: string; jenis: string };

/** Dua kolom Pemeriksaan. Di HP hanya satu tampil; seg Antrean / Periksa / Profil memilihnya (pemeriksaan.html: hpNav). */
export function GridPemeriksaan({ jumlahMenunggu, sedang, antre, periksa }: { jumlahMenunggu: number; sedang: Orang | null; antre: ReactNode; periksa: ReactNode }) {
  const [bagian, setBagian] = useState<Bagian>(sedang ? "periksa" : "antre");
  const buka = useBukaLaci();
  const bisaProfil = !!sedang && sedang.jenis !== "tamu";
  return (
    <>
      <div className="pm-hpnav"><div className="seg" role="tablist" aria-label="Bagian Pemeriksaan">
        <button type="button" role="tab" aria-selected={bagian === "antre"} className={bagian === "antre" ? "on" : ""} onClick={() => setBagian("antre")}>Antrean <span className="n">{jumlahMenunggu}</span></button>
        <button type="button" role="tab" aria-selected={bagian === "periksa"} className={bagian === "periksa" ? "on" : ""} onClick={() => setBagian("periksa")}>{sedang ? "Sedang diperiksa" : "Periksa"}</button>
        <button type="button" disabled={!bisaProfil} onClick={() => sedang && buka?.({ jenis: "orang", id: sedang.nomorIdentitas, nama: sedang.nama })}>Profil</button>
      </div></div>
      <div className="pm-grid" data-bagian={bagian}>{antre}{periksa}</div>
    </>
  );
}
