"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { kirimPeriksa } from "./kirim";

const CARI_MINIMAL = 2;
const JEDA_KETIK_MS = 250;

/** Kotak cari + dialog "belum antre" (pemeriksaan.md §3.2, §5.5). `menunggu` dan `sedang` menentukan pilihan di dialog. */
export function CariPeriksa({ menunggu, sedang }: { menunggu: number; sedang: string | null }) {
  const router = useRouter();
  const kotak = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [temuan, setTemuan] = useState<{ untuk: string; daftar: HasilCari[] } | null>(null);
  // Hasil hanya ditampilkan untuk kata cari yang sama, supaya hasil lama tidak terpilih sebelum yang baru datang.
  const hasil = temuan && temuan.untuk === q.trim() ? temuan.daftar : null;
  const [pilih, setPilih] = useState(0);
  const [calon, setCalon] = useState<HasilCari | null>(null);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); kotak.current?.focus(); }
    };
    window.addEventListener("keydown", tombol);
    return () => window.removeEventListener("keydown", tombol);
  }, []);

  useEffect(() => {
    if (q.trim().length < CARI_MINIMAL) return;
    const jeda = setTimeout(async () => {
      const r = await fetch(`/api/v1/pemeriksaan/cari?q=${encodeURIComponent(q.trim())}`).then((x) => x.json()).catch(() => null);
      setTemuan({ untuk: q.trim(), daftar: r?.hasil ?? [] }); setPilih(0);
    }, JEDA_KETIK_MS);
    return () => clearTimeout(jeda);
  }, [q]);

  async function mulai(h: HasilCari, mode: "antre" | "sekarang") {
    setQ(""); setCalon(null);
    if (h.antreanId) { if (await kirimPeriksa("panggil", { antrean_id: h.antreanId })) { toast(`Memanggil ${h.nomorAntrean} · ${h.nama}`); router.refresh(); } return; }
    const ok = await kirimPeriksa("daftar", { pasien_id: h.pasienId, mode });
    if (ok) { toast(mode === "sekarang" ? `${h.nama} langsung diperiksa.` : `${h.nama} masuk antrean.`); router.refresh(); }
  }
  const pilihBaris = (h: HasilCari) => (h.antreanId || (!menunggu && !sedang) ? mulai(h, "sekarang") : setCalon(h));

  function tombol(e: React.KeyboardEvent) {
    if (!hasil?.length) { if (e.key === "Escape") setQ(""); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setPilih((p) => Math.min(p + 1, hasil.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setPilih((p) => Math.max(p - 1, 0)); }
    if (e.key === "Enter") pilihBaris(hasil[pilih]);
    if (e.key === "Escape") setQ("");
  }

  return (
    <div className="pm-cari">
      <input ref={kotak} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={tombol} autoComplete="off" aria-label="Cari"
        placeholder="Cari nama, NIM, atau kamar mahasiswi… (tekan /)" />
      {hasil && (
        <div className="pm-hasil" role="listbox">
          <div className="small muted">{hasil.length ? "↑↓ lalu Enter" : "Tidak ditemukan. Coba NIM atau pindai KTM."}</div>
          {hasil.map((h, i) => (
            <button key={h.pasienId} type="button" role="option" aria-selected={i === pilih} className={i === pilih ? "on" : ""} onClick={() => pilihBaris(h)}>
              <span><b>{h.nama}</b> {h.adaAlergi && <span className="chip c-bad">alergi</span>}
                <span className="small muted pm-blok">{h.nomorIdentitas}{h.kamar ? ` · Kamar ${h.kamar}` : ""} · {h.unit}</span></span>
              <span className={`chip ${h.nomorAntrean ? "c-info" : "c-neu"}`}>{h.nomorAntrean ? `Panggil ${h.nomorAntrean}` : "Periksa"}</span>
            </button>
          ))}
        </div>
      )}
      {calon && (
        <div className="modal-bg"><div className="modal" role="dialog" aria-modal="true" aria-label={`${calon.nama} belum antre`}>
          <h2>{calon.nama} belum antre</h2>
          <p className="muted">{[menunggu ? `Masih ada ${menunggu} orang menunggu` : null, sedang ? `${sedang} sedang diperiksa` : null].filter(Boolean).join(" dan ")}.</p>
          <div className="pm-kolom">
            <button type="button" className="btn pri" onClick={() => mulai(calon, "antre")}>Masukkan ke antrean · urutan ke-{menunggu + 1}</button>
            <button type="button" className="btn" onClick={() => mulai(calon, "sekarang")}>Periksa sekarang{sedang ? " (yang sedang diperiksa dijeda)" : ""}</button>
            <button type="button" className="btn ghost" onClick={() => setCalon(null)}>Tutup</button>
          </div>
        </div></div>
      )}
    </div>
  );
}
