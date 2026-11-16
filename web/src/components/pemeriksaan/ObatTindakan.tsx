"use client";
import Link from "next/link";
import { useState } from "react";
import { ATURAN_PAKAI, TINDAKAN_BAKU } from "../../lib/acuanPemeriksaan";
import { alergiKena } from "../../lib/rumus/pemeriksaan";
import type { DrafTampil, ObatPilih } from "../../server/pemeriksaan/halaman";

const GOLONGAN = { bebas: ["Obat bebas", "c-ok"], bebas_terbatas: ["Bebas terbatas", "c-info"], keras: ["perlu pelimpahan dokter", "c-bad"] } as const;
const HASIL_CARI_MAKS = 8;
const JUMLAH_BAWAAN = 6;
const JUMLAH_MINIMAL = 1;

type Props = { draf: DrafTampil; ubah: (p: Partial<DrafTampil>) => void; katalog: ObatPilih[]; alergi: string[] };

/** ③ Obat dan tindakan (pemeriksaan.md §3.8). Saran paket dan pengganti menyusul di irisan 2. */
export function ObatTindakan({ draf, ubah, katalog, alergi }: Props) {
  const [cari, setCari] = useState("");
  const [lain, setLain] = useState("");
  const dipilih = new Set(draf.obat.map((o) => o.obatId));
  const hasil = cari.trim() ? katalog.filter((o) => `${o.nama} ${o.isi}`.toLowerCase().includes(cari.trim().toLowerCase())).slice(0, HASIL_CARI_MAKS) : [];
  const ubahObat = (id: string, p: Partial<DrafTampil["obat"][number]>) => ubah({ obat: draf.obat.map((o) => (o.obatId === id ? { ...o, ...p } : o)) });
  const tambah = (o: ObatPilih) => {
    if (o.golongan === "keras" || dipilih.has(o.id)) return;
    ubah({ obat: [...draf.obat, { obatId: o.id, jumlah: Math.min(JUMLAH_BAWAAN, Math.max(JUMLAH_MINIMAL, o.stok)), aturan: o.satuan === "tube" ? ATURAN_PAKAI[4] : ATURAN_PAKAI[0] }] });
    setCari("");
  };
  const tambahLain = () => {
    const t = lain.trim();
    if (!t) return;
    ubah({ tindakan: draf.tindakan.includes(t) ? draf.tindakan : [...draf.tindakan, t] });
    setLain("");
  };
  const semuaTindakan = [...TINDAKAN_BAKU, ...draf.tindakan.filter((t) => !(TINDAKAN_BAKU as readonly string[]).includes(t))];

  return (
    <div className="pm-duakol">
      <div>
        <div className="between"><b>Obat</b>{draf.obat.length > 0 && <span className="small muted">{draf.obat.length} obat</span>}</div>
        <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari obat untuk ditambahkan… (mis. para, ambro)" aria-label="Cari obat" autoComplete="off" />
        {cari.trim() && (
          <div className="pm-hasil pm-hasil-obat">
            {hasil.length ? hasil.map((o) => {
              const kena = alergiKena(alergi, o.nama);
              const [labelGol, kelas] = GOLONGAN[o.golongan];
              return (
                <button key={o.id} type="button" disabled={o.golongan === "keras"} onClick={() => tambah(o)}>
                  <span><b>{o.nama}</b> <span className="small muted">stok {o.stok} {o.satuan}</span></span>
                  <span>{kena && <span className="chip c-bad">Alergi {kena}</span>} <span className={`chip ${kelas}`}>{o.golongan === "keras" ? `🔒 ${labelGol}` : labelGol}</span></span>
                </button>
              );
            }) : <p className="note">Tidak ada. Cek ejaan atau nama dagang.</p>}
          </div>
        )}
        {draf.obat.length === 0 && <p className="note">Belum ada obat. Boleh kosong bila hanya tindakan atau edukasi.</p>}
        {draf.obat.map((baris) => {
          const o = katalog.find((x) => x.id === baris.obatId);
          if (!o) return null;
          const kena = alergiKena(alergi, o.nama);
          const kurang = !kena && baris.jumlah > o.stok;
          return (
            <div key={o.id} className="pm-okartu">
              <div className="between">
                <b>{o.nama}</b>
                <span className="row">
                  <button type="button" className="btn sm" aria-label={`Kurangi ${o.nama}`} onClick={() => ubahObat(o.id, { jumlah: Math.max(JUMLAH_MINIMAL, baris.jumlah - 1) })}>−</button>
                  <b aria-live="polite">{baris.jumlah}</b>
                  <button type="button" className="btn sm" aria-label={`Tambah ${o.nama}`} onClick={() => ubahObat(o.id, { jumlah: baris.jumlah + 1 })}>+</button>
                  <span className="small muted">{o.satuan}</span>
                  <button type="button" className="btn ghost sm" aria-label={`Hapus ${o.nama}`} onClick={() => ubah({ obat: draf.obat.filter((x) => x.obatId !== o.id) })}>🗑</button>
                </span>
              </div>
              <select aria-label="Aturan pakai" value={baris.aturan} onChange={(e) => ubahObat(o.id, { aturan: e.target.value })}>
                {ATURAN_PAKAI.map((a) => <option key={a}>{a}</option>)}
              </select>
              {kena && <div className="note n-bad">Alergi {kena}. Obat ini tidak boleh diberikan.
                <button type="button" className="btn sm bl-merah-btn" onClick={() => ubah({ obat: draf.obat.filter((x) => x.obatId !== o.id) })}>Hapus obat ini</button></div>}
              {kurang && <div className="note n-warn">Stok tinggal {o.stok} {o.satuan}, kurang {baris.jumlah - o.stok}.
                {o.stok > 0 && <button type="button" className="btn sm" onClick={() => ubahObat(o.id, { jumlah: o.stok })}>Beri {o.stok} saja</button>}
                <Link className="btn ghost sm" href="/belanja">Masukkan ke usulan belanja</Link></div>}
            </div>
          );
        })}
      </div>
      <div>
        <b>Tindakan</b> <span className="small muted">Yang dikerjakan perawat di ruang UKK. Ketuk untuk memilih.</span>
        <div className="chips">
          {semuaTindakan.map((t) => {
            const on = draf.tindakan.includes(t);
            return <button key={t} type="button" aria-pressed={on} className={`btn sm${on ? " pri" : ""}`}
              onClick={() => ubah({ tindakan: on ? draf.tindakan.filter((x) => x !== t) : [...draf.tindakan, t] })}>{on ? "✓ " : ""}{t}</button>;
          })}
        </div>
        <div className="row">
          <input value={lain} onChange={(e) => setLain(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahLain(); } }} placeholder="Tindakan lain… (mis. ganti perban)" aria-label="Tindakan lain" />
          <button type="button" className="btn sm" disabled={!lain.trim()} onClick={tambahLain}>Tambah</button>
        </div>
        <div className="field"><label htmlFor="pm-catatan">Catatan perawat (opsional, hanya terlihat perawat)</label>
          <textarea id="pm-catatan" rows={3} value={draf.catatan} onChange={(e) => ubah({ catatan: e.target.value })} /></div>
      </div>
    </div>
  );
}
