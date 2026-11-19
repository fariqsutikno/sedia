"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AMBANG_PIN_RUPIAH, PANJANG_ED, topengEd } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { DialogAksi } from "./DialogAksi";
import type { ObatPilihan } from "./Draf";
import { kirimAksi } from "./kirim";
import { bacaTempat, PilihTempat, type Tempat } from "./PilihTempat";

export type BeliMendesakProps = { pilihan: ObatPilihan[]; mendesakIds: string[]; tempat: Tempat[]; batas: number | null };
type Isi = { obatId: string; jumlah: string; harga: string; ed: string };
const MIN_HURUF_CARI = 2;
const MAKS_HASIL_CARI = 5;
const bulat = (t: string) => Number.parseInt(t, 10) || 0;

/** Beli mendesak (belanja.md §5.6): minta keuangan membeli, atau perawat bayar dulu (talangan) di bawah batas. */
export function BeliMendesak({ pilihan, mendesakIds, tempat, batas, onTutup }: BeliMendesakProps & { onTutup: () => void }) {
  const router = useRouter();
  const [isi, setIsi] = useState<Isi[]>([]);
  const [cari, setCari] = useState("");
  const [alasan, setAlasan] = useState("");
  const [tempatId, setTempatId] = useState("");
  const [tempatLain, setTempatLain] = useState("");
  const tambah = (o: ObatPilihan) => setIsi((l) => (l.some((x) => x.obatId === o.obatId) ? l : [...l, { obatId: o.obatId, jumlah: String(o.saran || 1), harga: String(o.harga || ""), ed: "" }]));
  const ubah = (obatId: string, k: keyof Isi, v: string) => setIsi((l) => l.map((x) => (x.obatId === obatId ? { ...x, [k]: v } : x)));
  const total = isi.reduce((s, x) => s + bulat(x.jumlah) * bulat(x.harga), 0);
  const lewatBatas = batas !== null && total > batas;
  const hasil = cari.trim().length >= MIN_HURUF_CARI
    ? pilihan.filter((o) => !isi.some((x) => x.obatId === o.obatId) && o.nama.toLocaleLowerCase("id").includes(cari.trim().toLocaleLowerCase("id"))).slice(0, MAKS_HASIL_CARI) : [];
  const tempatDipilih = bacaTempat(tempat, tempatId, tempatLain);
  const baris = isi.filter((x) => bulat(x.jumlah) > 0);
  const dasar = (x: Isi) => ({ obat_id: x.obatId });

  return (
    <DialogAksi lebar judul="Beli mendesak" perluPin={total >= AMBANG_PIN_RUPIAH} onTutup={onTutup}
      akibat="Beli sendiri dulu: uang Anda diganti keuangan, barang langsung masuk stok. Atau minta keuangan membeli."
      tombol={[
        {
          label: "Minta keuangan membeli", kelas: "", nonaktif: !baris.length, sukses: "Diajukan ke keuangan sebagai mendesak.",
          kirim: () => kirimAksi("baru", "minta_mendesak", { alasan, baris: baris.map((x) => ({ ...dasar(x), qty: bulat(x.jumlah) })) }),
          sesudah: (h) => router.push(`/belanja?buka=${h.berkasId}`),
        },
        {
          label: "Saya bayar dulu (talangan)", nonaktif: !baris.length || lewatBatas || !tempatDipilih || baris.some((x) => !bulat(x.harga) || x.ed.length < PANJANG_ED),
          sukses: "Talangan tercatat. Keuangan diminta mengganti.",
          kirim: (pin) => kirimAksi("baru", "talangan", {
            tempat_beli: tempatDipilih?.nama, pemasok_id: tempatDipilih?.pemasokId, alasan, pin,
            baris: baris.map((x) => ({ ...dasar(x), jumlah: bulat(x.jumlah), harga: bulat(x.harga), ed: x.ed })),
          }),
          sesudah: (h) => router.push(`/belanja?buka=${h.berkasId}`),
        },
      ]}>
      <button type="button" className="btn acc sm" onClick={() => pilihan.filter((o) => mendesakIds.includes(o.obatId)).forEach(tambah)}>✦ Tambah semua obat yang hampir habis</button>
      <div className="bl-tambah">
        <input type="search" placeholder="Tambah obat lain…" aria-label="Tambah obat lain" value={cari} onChange={(e) => setCari(e.target.value)} />
        {hasil.length > 0 && <ul className="bl-hasil">{hasil.map((o) => (
          <li key={o.obatId}><button type="button" onClick={() => { tambah(o); setCari(""); }}><b>{o.nama}</b><span className="small muted">stok {o.stok} · saran ✦ {o.saran}</span></button></li>
        ))}</ul>}
      </div>
      {isi.map((x) => {
        const o = pilihan.find((p) => p.obatId === x.obatId)!;
        return (
          <div key={x.obatId} className="bl-mendesak-baris">
            <b>{mendesakIds.includes(x.obatId) && "✦ "}{o.nama}</b>
            <input type="number" min={0} aria-label={`Jumlah ${o.nama}`} value={x.jumlah} onChange={(e) => ubah(x.obatId, "jumlah", e.target.value)} />
            <input type="number" min={0} aria-label={`Harga ${o.nama}`} placeholder="Harga" value={x.harga} onChange={(e) => ubah(x.obatId, "harga", e.target.value)} />
            <input type="text" inputMode="numeric" aria-label={`ED ${o.nama}`} placeholder="bb/tt" maxLength={PANJANG_ED} value={x.ed} onChange={(e) => ubah(x.obatId, "ed", topengEd(e.target.value))} />
            <button type="button" className="btn sm ghost" aria-label={`Hapus ${o.nama}`} onClick={() => setIsi((l) => l.filter((y) => y.obatId !== x.obatId))}>Hapus</button>
          </div>
        );
      })}
      <div className="field"><label htmlFor="alasan-mendesak">Kenapa mendesak</label>
        <input id="alasan-mendesak" type="text" placeholder="mis. diare 4 orang malam ini" value={alasan} onChange={(e) => setAlasan(e.target.value)} /></div>
      <PilihTempat tempat={tempat} nilai={tempatId} lain={tempatLain} onUbah={(n, l) => { setTempatId(n); setTempatLain(l); }} label="Dibeli di (untuk talangan)" />
      <div className={`note ${lewatBatas ? "n-bad" : "n-info"}`}>
        Total <b>{rp(total)}</b> · batas talangan {batas === null ? "tidak dibatasi" : rp(batas)}{lewatBatas ? ". Melebihi batas: minta persetujuan dulu." : "."}
      </div>
    </DialogAksi>
  );
}
