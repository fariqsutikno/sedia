"use client";
import { useEffect, useRef, useState } from "react";
import { angka, rp } from "../../lib/format";
import { Hero } from "../shell/Hero";
import { Ikon } from "../shell/Ikon";
import { cocokCari, cocokTampil, golonganRak, ringkasStok, type BarisStok, type Tampil } from "./kalimat";
import { PanelBatch } from "./PanelBatch";

const CHIP: [Tampil, string][] = [["tindak", "Perlu ditindak"], ["habis", "Hampir habis"], ["dulu", "Pakai dulu (ED dekat)"], ["lewat", "Lewat ED"], ["semua", "Semua obat"]];
const KOSONG_PANEL = "Pilih obat untuk melihat batch dan kedaluwarsa.";

/** Stok tab: head with search, filter chips, medicine list and the batch panel. Filtering is client-side over the whole list (a clinic has tens of medicines). */
export function DaftarStok({ rows, kalimat, aksi, bar, bolehRupiah, bisaKerjakan }: { rows: BarisStok[]; kalimat: string; aksi: React.ReactNode; bar: React.ReactNode; bolehRupiah: boolean; bisaKerjakan: boolean }) {
  const [tampil, setTampil] = useState<Tampil>("tindak");
  const [cari, setCari] = useState("");
  const [pilihId, setPilihId] = useState<string | null>(null);
  const kotakCari = useRef<HTMLInputElement>(null);
  const sekarang = new Date();

  // "/" jumps to search, the hint in the placeholder.
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault(); kotakCari.current?.focus();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  const q = cari.trim().toLocaleLowerCase("id");
  // A search looks across every medicine, not only the chosen chip.
  const daftar = rows.filter((s) => (q ? cocokCari(s, q) : cocokTampil(s, tampil)));
  const jumlah = (t: Tampil) => rows.filter((s) => cocokTampil(s, t)).length;
  const pilih = rows.find((s) => s.obatId === pilihId);
  const totalBerisiko = rows.filter((s) => s.status === "Perlu dipakai dulu").reduce((t, s) => t + (s.nilaiBerisiko ?? 0), 0);

  return (
    <>
      <Hero judul="Stok & opname" kalimat={kalimat}>
        <div className="cari">
          <Ikon nama="magnifying-glass" ukuran={20} className="ico" />
          <input ref={kotakCari} type="search" aria-label="Cari obat atau no. batch…" placeholder="Cari obat atau no. batch…  ( / )" autoComplete="off" value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
        {aksi}
      </Hero>
      {bar}
      <div className="stok-grid">
        <div className="card st">
          <div className="chips">
            <span className="lbl">Tampilkan</span>
            {CHIP.map(([t, label]) => (
              <button key={t} className={`chip${tampil === t && !q ? " on" : ""}`} aria-pressed={tampil === t && !q} onClick={() => { setTampil(t); setCari(""); }}>
                {label}<b>{jumlah(t)}</b>
              </button>
            ))}
          </div>
          {q && <div className="kecil mut">{daftar.length} hasil untuk “{cari.trim()}”</div>}
          {tampil === "dulu" && !q && (
            <div className="note n-warn">
              {bolehRupiah ? `Total ${rp(totalBerisiko)}` : "Obat ini"} akan kedaluwarsa sebelum terpakai jika pemakaian seperti biasa. Pesanan obat yang sama ditahan otomatis.
            </div>
          )}
          <div>
            {daftar.map((s) => {
              const r = ringkasStok(s, sekarang);
              return (
                <button key={s.obatId} className={`orow${pilihId === s.obatId ? " on" : ""}`} onClick={() => setPilihId(s.obatId)}>
                  <span><b>{s.nama}</b>{s.golongan === "oot" && <> <span className="tag t-kuning">OOT</span></>}<br /><span className="kecil mut">{golonganRak(s)}</span></span>
                  <span><span className="angka">{angka(s.stok)}</span> <span className="kecil mut">{s.satuan}</span></span>
                  <span className="c3"><span className={`tag ${r.kelas}`}>{r.tag}</span> <span className="kecil">{r.kalimat}</span>
                    {s.nilaiBerisiko !== undefined && s.nilaiBerisiko > 0 && <div className="kecil" style={{ color: "var(--warning)" }}>{rp(s.nilaiBerisiko)} berisiko</div>}</span>
                  <span className="c4 mut" aria-hidden="true">›</span>
                </button>
              );
            })}
            {daftar.length === 0 && <div className="kosong">Tidak ada obat yang cocok.</div>}
          </div>
        </div>
        {pilih && <div className="tirai buka" onClick={() => setPilihId(null)} />}
        <aside className={`stok-panel${pilih ? " buka" : ""}`} aria-label="Batch obat">
          <div className={`card${pilih ? "" : " kosong"}`}>{pilih ? <PanelBatch key={pilih.obatId} obat={pilih} bisaKerjakan={bisaKerjakan} tutup={() => setPilihId(null)} /> : KOSONG_PANEL}</div>
        </aside>
      </div>
    </>
  );
}
