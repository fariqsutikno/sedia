"use client";
import { useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { KameraPindai } from "../shell/KameraPindai";
import { DialogKenalBarcode } from "./DialogKenalBarcode";

/** Tombol kamera di kotak cari Katalog; kode yang terbaca menjadi pencarian `q`. Barcode yang belum dikenal membuka dialog penautan. */
export function CariKatalogBarcode({ kenal }: { kenal?: { kode: string; pilihan: { id: string; nama: string }[]; bolehSimpan: boolean } }) {
  const [buka, setBuka] = useState(false);
  // Modal memakai portal ke document.body: dialog baru dirender di peramban, bukan saat SSR.
  const sudahDiPeramban = useSyncExternalStore(() => () => {}, () => true, () => false);
  const router = useRouter();
  const jalur = usePathname();
  const parameter = useSearchParams();
  const keCari = (kode: string) => {
    const baru = new URLSearchParams(parameter);
    if (kode) baru.set("q", kode); else baru.delete("q");
    router.replace(`${jalur}?${baru.toString()}`);
  };
  return (
    <>
      <button type="button" className="btn sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? "Tutup kamera" : "Pindai"}</button>
      {buka && <KameraPindai langsung petunjuk="Arahkan barcode kemasan obat ke kamera" pesanCadangan="ketik kode" saatTerbaca={(kode) => { setBuka(false); keCari(kode); }} />}
      {kenal && sudahDiPeramban && <DialogKenalBarcode {...kenal} saatTertaut={() => router.refresh()} onTutup={() => keCari("")} />}
    </>
  );
}
