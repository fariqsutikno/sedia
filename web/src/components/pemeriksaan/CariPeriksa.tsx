"use client";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { KameraPindai } from "../shell/KameraPindai";
import { nimDariKode } from "../../lib/mahasiswi/identitas";
import { Ikon } from "../shell/Ikon";
import { DialogWakil } from "./DialogWakil";
import { kirimPeriksa } from "./kirim";
import { CARI_MINIMAL, useHasilCari } from "./useHasilCari";

type Dialog = "pindai" | "darurat" | null;

/** Dialog dirender di body: di dalam hero ia mewarisi teks putih dan terkurung tumpukan z hero. */
const Lapis = ({ children }: { children: React.ReactNode }) => createPortal(children, document.body);

/** Kotak cari, Pindai KTM, Darurat, dan dialog-dialognya (pemeriksaan.md §3.1, §3.2, §5). `menunggu` dan `sedang` menentukan pilihan di dialog "belum antre". */
export function CariPeriksa({ menunggu, sedang, dicari }: { menunggu: number; sedang: string | null; dicari: { mahasiswi: number; pegawai: number } }) {
  const router = useRouter();
  const kotak = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [pilih, setPilih] = useState(0);
  const [calon, setCalon] = useState<HasilCari | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [darurat, setDarurat] = useState(false);
  const [wakil, setWakil] = useState<{ awal: HasilCari | null } | null>(null);
  const [kodePindai, setKodePindai] = useState("");
  const [tamu, setTamu] = useState<string | null>(null);
  const hasil = useHasilCari(q);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); kotak.current?.focus(); }
    };
    window.addEventListener("keydown", tombol);
    return () => window.removeEventListener("keydown", tombol);
  }, []);

  const selesaiKirim = (ok: boolean, pesan: string) => { if (ok) { toast(pesan); router.refresh(); } };
  async function mulai(h: HasilCari, mode: "antre" | "sekarang") {
    setQ(""); setCalon(null);
    if (darurat) { setDarurat(false); selesaiKirim(await kirimPeriksa("darurat", { pasien_id: h.pasienId }), `${h.nama}: kunjungan darurat dimulai.`); return; }
    if (h.antreanId) { selesaiKirim(await kirimPeriksa("panggil", { antrean_id: h.antreanId }), `Memanggil ${h.nomorAntrean} · ${h.nama}`); return; }
    selesaiKirim(await kirimPeriksa("daftar", { pasien_id: h.pasienId, mode }), mode === "sekarang" ? `${h.nama} langsung diperiksa.` : `${h.nama} masuk antrean.`);
  }
  const pilihBaris = (h: HasilCari) => (darurat || h.antreanId || (!menunggu && !sedang) ? mulai(h, "sekarang") : setCalon(h));

  async function cariKode(kode: string) {
    const nim = nimDariKode(kode);
    const r = await fetch(`/api/v1/pemeriksaan/cari?q=${encodeURIComponent(nim)}`).then((x) => x.json()).catch(() => null);
    const temu: HasilCari[] = r?.hasil ?? [];
    if (temu.length !== 1) { toast("Tidak ditemukan. Coba NIM atau pindai KTM."); return; }
    setDialog(null); setKodePindai("");
    pilihBaris(temu[0]);
  }
  const pindai = (e: React.FormEvent) => { e.preventDefault(); void cariKode(kodePindai); };
  async function mulaiTamu() {
    const nama = tamu?.trim();
    if (!nama) return;
    setDialog(null); setTamu(null);
    selesaiKirim(await kirimPeriksa("darurat", { tamu_nama: nama }), `${nama}: kunjungan darurat dimulai.`);
  }

  function tombol(e: React.KeyboardEvent) {
    if (!hasil?.length) { if (e.key === "Escape") { setQ(""); setDarurat(false); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setPilih((p) => Math.min(p + 1, hasil.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setPilih((p) => Math.max(p - 1, 0)); }
    if (e.key === "Enter") pilihBaris(hasil[pilih] ?? hasil[0]);
    if (e.key === "Escape") setQ("");
  }

  return (
    <>
      <div className="cari">
        <Ikon nama="magnifying-glass" className="ico" />
        <input ref={kotak} type="search" value={q} onChange={(e) => { setQ(e.target.value); setPilih(0); }} onKeyDown={tombol} autoComplete="off" aria-label="Cari"
          placeholder={darurat ? "Darurat: ketik nama atau NIM, lalu pilih" : "Cari nama, NIM, atau kamar pasien… (tekan /)"} />
        {hasil && q.trim().length >= CARI_MINIMAL && !calon && !wakil && (
          <div className="pm-hasil" role="listbox">
            <div className="pm-hasil-h">{hasil.length ? `Dari ${dicari.mahasiswi.toLocaleString("id-ID")} mahasiswi dan ${dicari.pegawai.toLocaleString("id-ID")} pegawai · ↑↓ lalu Enter` : "Tidak ditemukan. Coba NIM atau pindai KTM."}</div>
            {hasil.map((h, i) => {
              const rincian = <><b>{h.nama}</b>{h.adaAlergi && <> <span className="tag t-merah">alergi</span></>}<br />
                <span className="small muted">{h.nomorIdentitas}{h.kamar ? ` · Kamar ${h.kamar}` : ""} · {h.unit}</span></>;
              if (h.jenis !== "mahasiswi") return (
                <button key={h.pasienId} type="button" role="option" aria-selected={i === pilih} className={`pm-hrow pm-hrow-utama${i === pilih ? " on" : ""}`} onClick={() => pilihBaris(h)}>
                  <span className="pm-hinfo">{rincian}</span><span className={`tag ${h.nomorAntrean ? "t-biru" : "t-abu"}`}>{h.nomorAntrean ? `di antrean ${h.nomorAntrean}` : "Datang sendiri"}</span>
                </button>
              );
              return (
                <div key={h.pasienId} className={`pm-hrow${i === pilih ? " on" : ""}`}>
                  <div className="pm-hinfo">{rincian}</div>
                  <div className="pm-haksi">
                    <button type="button" role="option" aria-selected={i === pilih} aria-label={`${h.nomorAntrean ? `Panggil ${h.nomorAntrean}` : "Periksa"} ${h.nama}`} className="btn sm pri" onClick={() => pilihBaris(h)}>{h.nomorAntrean ? `Panggil ${h.nomorAntrean}` : "Periksa"}</button>
                    <button type="button" className="btn sm" onClick={() => { setWakil({ awal: h }); setQ(""); }}><Ikon nama="user-group" ukuran={18} /> Diambilkan teman</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <button type="button" className="hbtn" title="Pindai KTM pasien di depan Anda" onClick={() => setDialog("pindai")}><Ikon nama="scan" /> Pindai KTM</button>
      <button type="button" className="hbtn darurat" title="Layani tanpa antre" onClick={() => setDialog("darurat")}><Ikon nama="plus" /> Darurat</button>

      {calon && (
        <Lapis><div className="modal-bg"><div className="modal" role="dialog" aria-modal="true" aria-label={`${calon.nama} belum antre`}>
          <h2>{calon.nama} belum antre</h2>
          <p className="small muted pm-ket-nol">{[menunggu ? `Masih ada ${menunggu} orang menunggu` : null, sedang ? `${sedang} sedang diperiksa` : null].filter(Boolean).join(" dan ")}.</p>
          <div className="pm-kolom">
            <button type="button" className="btn pri" onClick={() => mulai(calon, "antre")}>Masukkan ke antrean · urutan ke-{menunggu + 1}</button>
            <button type="button" className="btn" onClick={() => mulai(calon, "sekarang")}>Periksa sekarang{sedang ? " (yang sedang diperiksa dijeda)" : ""}</button>
            </div>
          <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={() => setCalon(null)}>Tutup</button></div>
        </div></div></Lapis>
      )}
      {dialog === "pindai" && (
        <Lapis><div className="modal-bg"><form className="modal" role="dialog" aria-modal="true" aria-label="Pindai KTM" onSubmit={pindai}>
          <h2>Pindai KTM</h2>
          <KameraPindai bacaAngkaKtm saatTerbaca={(k) => void cariKode(k)} />
          <p className="small muted pm-ket-nol">Bisa juga dengan pemindai barcode USB: cukup arahkan, kodenya langsung terisi. Atau ketik NIM.</p>
          <input autoFocus value={kodePindai} onChange={(e) => setKodePindai(e.target.value)} aria-label="Kode KTM atau NIM" autoComplete="off" />
          <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={() => setDialog(null)}>Tutup</button>
            <button className="btn pri" disabled={!kodePindai.trim()}>Cari</button></div>
        </form></div></Lapis>
      )}
      {dialog === "darurat" && (
        <Lapis><div className="modal-bg"><div className="modal" role="dialog" aria-modal="true" aria-label="Kunjungan darurat">
          <h2 className="pm-merah">Kunjungan darurat</h2><p className="small muted pm-ket-nol">Langsung dilayani, mendahului antrean. Pilih siapa yang datang:</p>
          <div className="pm-kolom">
            <button type="button" className="btn" onClick={() => { setDialog(null); setDarurat(true); kotak.current?.focus(); toast("Ketik nama atau NIM, lalu pilih."); }}>Cari pasien · nama/NIM</button>
            {tamu === null ? <button type="button" className="btn" onClick={() => setTamu("")}>Tamu · tulis nama</button> : (
              <div className="row"><input autoFocus value={tamu} onChange={(e) => setTamu(e.target.value)} aria-label="Nama tamu" placeholder="Nama tamu" />
                <button type="button" className="btn pri" disabled={!tamu.trim()} onClick={mulaiTamu}>Mulai</button></div>
            )}
            </div>
          <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={() => { setDialog(null); setTamu(null); }}>Tutup</button></div>
        </div></div></Lapis>
      )}
      {wakil && <Lapis><DialogWakil awal={wakil.awal} tutup={() => setWakil(null)} /></Lapis>}
    </>
  );
}
