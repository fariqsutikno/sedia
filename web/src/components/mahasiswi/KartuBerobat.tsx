"use client";
import { Fragment } from "react";
import { Modal } from "./Modal";
import type { ProfilWire } from "./tipe";

// Pencetakan: hanya muka kartu, lebar 85,6 mm, di pojok kiri atas (mahasiswi.md §5.2).
const CSS_CETAK = "@media print{body *{visibility:hidden}.kartu-berobat,.kartu-berobat *{visibility:visible}.kartu-berobat{position:fixed;left:0;top:0;width:85.6mm;aspect-ratio:85.6/54;box-shadow:none}}";

export function KartuBerobat({ p, tutup }: { p: ProfilWire; tutup: () => void }) {
  const k = p.klinis;
  const mhs = p.jenis === "mahasiswi";
  const baris: [string, string][] = mhs
    ? [["NIM", p.nomor], ["Prodi", `${p.unit} · ${p.angkatan ?? "—"}`], ["Asrama", `${p.asrama ?? "—"} · ${p.kamar ?? "—"}`], ["Gol. darah", k?.golongan_darah || "—"], ["Alergi", k?.alergi?.length ? k.alergi.join(", ") : "Tidak ada"]]
    : [["NIP", p.nomor], ["Unit", p.unit], ["Gol. darah", k?.golongan_darah || "—"], ["Alergi", k?.alergi?.length ? k.alergi.join(", ") : "Tidak ada"]];
  return (
    <Modal judul="Kartu berobat" tutup={tutup} lebar={560}>
      <style>{CSS_CETAK}</style>
      <div className="kartu-berobat card" style={{ aspectRatio: "85.6 / 54", width: "min(520px,100%)", padding: 12, display: "flex", flexDirection: "column", gap: 4, overflow: "hidden" }}>
        <div><b>KARTU BEROBAT</b> <span className="small muted">Unit Kesehatan Kampus · Asrama Putri</span></div>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{p.nama}</div>
        <div style={{ display: "flex", gap: 8, flex: 1, minHeight: 0 }}>
          <dl className="small" style={{ margin: 0, flex: 1, display: "grid", gridTemplateColumns: "auto 1fr", gap: "0 8px" }}>
            {baris.map(([a, b]) => <Fragment key={a}><dt className="muted">{a}</dt><dd style={{ margin: 0 }}>{b}</dd></Fragment>)}
          </dl>
          {/* ponytail: belum ada pustaka QR; kode tertulis ini yang dibaca pemindai USB. Ganti dengan gambar QR bila pustaka dipasang. */}
          <div className="code" style={{ alignSelf: "flex-end" }} aria-label="Kode kartu">SEDIA:{p.nomor}</div>
        </div>
        <div className="small" style={{ background: "linear-gradient(90deg,#F5B83D,#1F6FEB)", color: "#fff", borderRadius: 6, padding: "2px 8px" }}>✦ SEDIA · pindai kode di kios untuk ambil nomor</div>
      </div>
      <p className="small muted">Ukuran KTP (85,6 × 54 mm). Kode berisi NIM saja; golongan darah dan alergi tercetak di muka kartu.</p>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn pri" onClick={() => window.print()}>Cetak kartu</button>
      </div>
    </Modal>
  );
}
