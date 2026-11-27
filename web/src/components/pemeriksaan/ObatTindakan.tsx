"use client";
import Link from "next/link";
import { useState } from "react";
import { aturanAwal, type AcuanPenyakit } from "../../lib/acuanPemeriksaan";
import { alergiKena, batasJumlah, bolehDiwakilkan, cariPengganti, saranPaket, type Pengganti } from "../../lib/rumus/pemeriksaan";
import type { DrafTampil, ObatPilih } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { Ikon } from "../shell/Ikon";

const GOLONGAN = { bebas: ["Obat bebas", "t-ok"], bebas_terbatas: ["Bebas terbatas", "t-biru"], keras: ["perlu pelimpahan dokter", "t-merah"] } as const;
const HASIL_CARI_MAKS = 8;
const JUMLAH_BAWAAN = 6;
const PENGGANTI_MAKS = 2;
const JUMLAH_MINIMAL = 1;

type Props = { acuan: AcuanPenyakit; draf: DrafTampil; ubah: (p: Partial<DrafTampil>) => void; katalog: ObatPilih[]; alergi: string[]; diwakilkan: boolean; aturan: string[]; tindakanBaku: string[]; maksWakil: number; obatWakil: string[] | null };

/** ③ Obat dan tindakan (pemeriksaan.md §3.8). Saran paket dan pengganti menyusul di irisan 2. */
export function ObatTindakan({ acuan, draf, ubah, katalog, alergi, diwakilkan, aturan, tindakanBaku, maksWakil, obatWakil }: Props) {
  const syarat = { diwakilkan, maksWakil, obatWakil };
  const terkunci = (o: ObatPilih) => (diwakilkan ? !bolehDiwakilkan(o, obatWakil) : o.golongan === "keras");
  const [cari, setCari] = useState("");
  const [lain, setLain] = useState("");
  const dipilih = new Set(draf.obat.map((o) => o.obatId));
  const hasil = cari.trim() ? katalog.filter((o) => `${o.nama} ${o.isi}`.toLowerCase().includes(cari.trim().toLowerCase())).slice(0, HASIL_CARI_MAKS) : [];
  const ubahObat = (id: string, p: Partial<DrafTampil["obat"][number]>) => ubah({ obat: draf.obat.map((o) => (o.obatId === id ? { ...o, ...p } : o)) });
  const tambah = (o: ObatPilih) => {
    if (terkunci(o) || dipilih.has(o.id)) return;
    ubah({ obat: [...draf.obat, { obatId: o.id, jumlah: batasJumlah(Math.min(JUMLAH_BAWAAN, Math.max(JUMLAH_MINIMAL, o.stok)), syarat), aturan: aturanAwal(o.satuan, aturan) }] });
    setCari("");
  };
  const tambahLain = () => {
    const t = lain.trim();
    if (!t) return;
    ubah({ tindakan: draf.tindakan.includes(t) ? draf.tindakan : [...draf.tindakan, t] });
    setLain("");
  };
  const kartu = draf.obat.map((b) => katalog.find((o) => o.id === b.obatId)).filter((o): o is ObatPilih => !!o);
  const { saran, kenaAlergi } = saranPaket(acuan.paket, draf.kode, katalog, alergi, kartu, syarat);
  const namaKode = draf.kode.map((k) => acuan.nama[k]).filter(Boolean).join(" + ");
  const pakaiPaket = () => ubah({ obat: [...draf.obat, ...saran.map((x) => ({ obatId: x.obat.id, jumlah: x.jumlah, aturan: aturanAwal(x.obat.satuan, aturan) }))] });
  // Stok kurang: jumlah awal yang diminta dicatat supaya selisihnya terbaca sebagai permintaan tak terlayani.
  const catatTak = (lama: ObatPilih, diminta: number) => (diminta > lama.stok ? [...draf.takTerlayani.filter((t) => t.obatId !== lama.id), { obatId: lama.id, diminta }] : draf.takTerlayani);
  const ganti = (lama: ObatPilih, p: ObatPilih, jumlah: number) => {
    ubah({ takTerlayani: catatTak(lama, jumlah), obat: draf.obat.map((b) => (b.obatId === lama.id ? { ...b, obatId: p.id, jumlah: Math.max(JUMLAH_MINIMAL, batasJumlah(Math.min(jumlah, p.stok), syarat)) } : b)) });
    toast(`Diganti ${p.nama}.`);
  };
  const tombolGanti = (lama: ObatPilih, jumlah: number, daftar: Pengganti[]) => daftar.slice(0, PENGGANTI_MAKS).map(({ obat: p, isiSama }) => (
    <button key={p.id} type="button" className="btn sm" onClick={() => ganti(lama, p, jumlah)}>Ganti {p.nama}{isiSama ? " (isi sama)" : ""} · stok {p.stok}</button>
  ));
  const semuaTindakan = [...tindakanBaku, ...draf.tindakan.filter((t) => !tindakanBaku.includes(t))];

  return (
    <div className="pm-duakol">
      <div>
        <div className="between"><b className="pm-tebal">Obat</b>{draf.obat.length > 0 && <span className="small muted">{draf.obat.length} obat</span>}</div>
        {(saran.length > 0 || kenaAlergi.length > 0) && (
          <div className="pm-ai" aria-label="Saran SEDIA">
            <div className="pm-ai-lbl">✦ SARAN SEDIA untuk {namaKode}</div>
            {saran.length > 0 && <div className="pm-sp"><span>{saran.map((x) => `${x.obat.nama} ${x.jumlah}`).join(", ")}</span>
              <button type="button" className="btn sm" onClick={pakaiPaket}>Tambahkan</button></div>}
            {saran.filter((x) => x.catatan).map((x) => <div key={x.obat.id} className="small muted">{x.obat.nama}: {x.catatan}</div>)}
            {kenaAlergi.map((x) => (
              <div key={x.nama} className="pm-peringatan small">⚠ {x.nama} tidak disarankan: alergi {x.alergi}.{" "}
                {x.pengganti.length ? <>Pengganti: {x.pengganti.slice(0, PENGGANTI_MAKS).map(({ obat: p }) => (
                  <button key={p.id} type="button" className="btn sm" onClick={() => ubah({ obat: [...draf.obat, { obatId: p.id, jumlah: batasJumlah(Math.min(JUMLAH_BAWAAN, p.stok), syarat), aturan: aturanAwal(p.satuan, aturan) }] })}>+ {p.nama} · stok {p.stok}</button>
                ))}</> : "Tidak ada pengganti di lemari; cari obat lain atau rujuk."}</div>
            ))}
            <span className="small muted">Dari kebiasaan UKK ini. Periksa sebelum memberi.</span>
          </div>
        )}
        <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari obat untuk ditambahkan… (mis. para, ambro)" aria-label="Cari obat" autoComplete="off" />
        {cari.trim() && (
          <div className="pm-hasil pm-hasil-obat">
            {hasil.length ? hasil.map((o) => {
              const kena = alergiKena(alergi, o.nama);
              const [labelGol, kelas] = GOLONGAN[o.golongan];
              return (
                <button key={o.id} type="button" disabled={terkunci(o)} onClick={() => tambah(o)}>
                  <span><b>{o.nama}</b> <span className="small muted">stok {o.stok} {o.satuan}</span></span>
                  <span>{kena && <span className="tag t-merah">Alergi {kena}</span>} <span className={`tag ${kelas}`}>{o.golongan === "keras" ? `🔒 ${labelGol}` : terkunci(o) ? "🔒 tidak boleh diambilkan teman" : labelGol}</span></span>
                </button>
              );
            }) : <p className="note">Tidak ada. Cek ejaan atau nama dagang.</p>}
          </div>
        )}
        {draf.obat.length === 0 && <p className="pm-ket">Belum ada obat. Boleh kosong bila hanya tindakan atau edukasi.</p>}
        {draf.obat.map((baris) => {
          const o = katalog.find((x) => x.id === baris.obatId);
          if (!o) return null;
          const kena = alergiKena(alergi, o.nama);
          const kurang = !kena && baris.jumlah > o.stok;
          return (
            <div key={o.id} className="pm-okartu">
              <div className="pm-okartu1">
                <b>{o.nama}</b>
                <div className="pm-step">
                  <button type="button" aria-label={`Kurangi ${o.nama}`} onClick={() => ubahObat(o.id, { jumlah: Math.max(JUMLAH_MINIMAL, baris.jumlah - 1) })}>−</button>
                  <span aria-live="polite">{baris.jumlah}</span>
                  <button type="button" aria-label={`Tambah ${o.nama}`} onClick={() => { if (diwakilkan && baris.jumlah >= maksWakil) { toast(`Diwakilkan: paling banyak ${maksWakil} per obat.`); return; } ubahObat(o.id, { jumlah: baris.jumlah + 1 }); }}>+</button>
                </div>
                <span className="small muted">{o.satuan}</span>
                <button type="button" className="btn ghost sm merah" aria-label={`Hapus ${o.nama}`} onClick={() => ubah({ obat: draf.obat.filter((x) => x.obatId !== o.id) })}><Ikon nama="trash" ukuran={18} /></button>
              </div>
              <select aria-label="Aturan pakai" value={baris.aturan} onChange={(e) => ubahObat(o.id, { aturan: e.target.value })}>
                {aturan.map((a) => <option key={a}>{a}</option>)}
              </select>
              {kena && <div className="note n-bad">Alergi {kena}. Obat ini tidak boleh diberikan.
                {tombolGanti(o, baris.jumlah, cariPengganti(o, katalog, alergi, dipilih, syarat))}
                <button type="button" className="btn sm bl-merah-btn" onClick={() => ubah({ obat: draf.obat.filter((x) => x.obatId !== o.id) })}>Hapus obat ini</button></div>}
              {kurang && <div className="note n-warn">Stok tinggal {o.stok} {o.satuan}, kurang {baris.jumlah - o.stok}.
                {o.stok > 0 && <button type="button" className="btn sm" onClick={() => ubah({ takTerlayani: catatTak(o, baris.jumlah), obat: draf.obat.map((b) => (b.obatId === o.id ? { ...b, jumlah: o.stok } : b)) })}>Beri {o.stok} saja</button>}
                {tombolGanti(o, baris.jumlah, cariPengganti(o, katalog, alergi, dipilih, syarat))}
                <Link className="btn ghost sm" href="/belanja">Masukkan ke usulan belanja</Link></div>}
            </div>
          );
        })}
      </div>
      <div>
        <div className="pm-tebal">Tindakan</div>
        <div className="small muted">Yang dikerjakan perawat di ruang UKK. Ketuk untuk memilih.</div>
        <div className="pm-tdk">
          {semuaTindakan.map((t) => {
            const on = draf.tindakan.includes(t);
            return <button key={t} type="button" aria-pressed={on} className={on ? "on" : ""}
              onClick={() => ubah({ tindakan: on ? draf.tindakan.filter((x) => x !== t) : [...draf.tindakan, t] })}>{on ? "✓ " : ""}{t}</button>;
          })}
        </div>
        <div className="pm-satubaris">
          <input type="text" value={lain} onChange={(e) => setLain(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahLain(); } }} placeholder="Tindakan lain… (mis. ganti perban)" aria-label="Tindakan lain" />
          <button type="button" className="btn sm" onClick={tambahLain}>Tambah</button>
        </div>
        <textarea id="pm-catatan" rows={3} aria-label="Catatan perawat (opsional, hanya terlihat perawat)" placeholder="Catatan perawat (opsional, hanya terlihat perawat)" value={draf.catatan} onChange={(e) => ubah({ catatan: e.target.value })} />
      </div>
    </div>
  );
}
