"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { rp, angka } from "../../lib/format";
import { KELIPATAN_KEMASAN } from "../../lib/rumus/pesan";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi, toast } from "./kirim";

export type BarisDraf = {
  id: string; obatId: string; nama: string; satuan: string; qty: number; qtyAwal: number;
  asal: "sedia" | "perawat"; alasan: string | null; rinci: string | null; harga: number;
};
export type ObatPilihan = { obatId: string; nama: string; satuan: string; stok: number; hariCukup: number | null; harga: number; saran: number };
const MIN_HURUF_CARI = 2;
const MAKS_HASIL_CARI = 6;

const teksCukup = (hari: number | null) => (hari === null ? "tanpa pemakaian" : hari < 1 ? "habis hari ini" : `cukup ${Math.floor(hari)} hari`);

/** Tong sampah Heroicons (outline); belum ada di shell/Ikon. */
const IkonSampah = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);

function BarisUsulan({ b, berkasId }: { b: BarisDraf; berkasId: string }) {
  const router = useRouter();
  const [isi, setIsi] = useState(String(b.qty));
  async function simpan(qty: number) {
    const h = await kirimAksi(berkasId, "ubah", { baris_id: b.id, qty });
    if (!h.ok) toast(h.pesan);
    router.refresh();
  }
  const ubah = (qty: number) => { const n = Math.max(0, qty); setIsi(String(n)); void simpan(n); };
  const sekarang = Number.parseInt(isi, 10) || 0;
  return (
    <div className="bl-obr">
      <div className="bl-obr-nama">
        <b>{b.asal === "sedia" && <span className="bl-sedia" title="Dari usulan SEDIA">✦ </span>}<NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></b>
        <div className="kecil mut">
          {b.alasan && `${b.alasan} · `}{b.asal === "sedia" && b.qty !== b.qtyAwal && <b>diubah dari {b.qtyAwal}</b>}
        </div>
        {b.rinci && <details className="kenapa"><summary>Kenapa jumlah ini?</summary><div className="kecil">{b.rinci}</div></details>}
      </div>
      <div className="bl-stepper">
        <button type="button" aria-label={`Kurangi ${b.nama}`} onClick={() => ubah(sekarang - KELIPATAN_KEMASAN)}>−</button>
        <input type="number" min={0} aria-label={`Jumlah ${b.nama}`} value={isi} onChange={(e) => setIsi(e.target.value)} onBlur={() => ubah(sekarang)} />
        <button type="button" aria-label={`Tambah ${b.nama}`} onClick={() => ubah(sekarang + KELIPATAN_KEMASAN)}>+</button>
      </div>
      <div className="bl-uang"><b>{b.qty > 0 ? rp(b.qty * b.harga) : "—"}</b><div className="kecil mut">{b.satuan} · {rp(b.harga)}</div></div>
      <button type="button" className="bl-hapus" aria-label={`Hapus ${b.nama}`} onClick={async () => {
        const h = await kirimAksi(berkasId, "hapus", { baris_id: b.id });
        if (!h.ok) { toast(h.pesan); return; }
        toast(`${b.nama} dihapus dari pengajuan.`);
        router.refresh();
      }}><IkonSampah /></button>
    </div>
  );
}

function TambahObat({ pilihan, berkasId }: { pilihan: ObatPilihan[]; berkasId: string }) {
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<ObatPilihan | null>(null);
  const hasil = cari.trim().length >= MIN_HURUF_CARI
    ? pilihan.filter((o) => o.nama.toLocaleLowerCase("id").includes(cari.trim().toLocaleLowerCase("id"))).slice(0, MAKS_HASIL_CARI) : [];
  return (
    <div className="bl-tambah">
      <input type="search" placeholder="Tambah obat: ketik nama…" aria-label="Tambah obat: ketik nama…" value={cari} onChange={(e) => setCari(e.target.value)} />
      {cari.trim().length >= MIN_HURUF_CARI && (
        <ul className="bl-hasil">
          {hasil.length ? hasil.map((o) => (
            <li key={o.obatId}><button type="button" onClick={() => setTerpilih(o)}>
              <b>{o.nama}</b><span className="small muted">stok {angka(o.stok)} {o.satuan} · {teksCukup(o.hariCukup)}</span><span className="small">{rp(o.harga)}</span>
            </button></li>
          )) : <li className="small muted bl-kosong">Sudah ada di pengajuan atau tidak ditemukan.</li>}
        </ul>
      )}
      {terpilih && <DialogTambah o={terpilih} berkasId={berkasId} onTutup={() => { setTerpilih(null); setCari(""); }} />}
    </div>
  );
}

function DialogTambah({ o, berkasId, onTutup }: { o: ObatPilihan; berkasId: string; onTutup: () => void }) {
  const [qty, setQty] = useState(String(o.saran || KELIPATAN_KEMASAN));
  const jumlah = Number.parseInt(qty, 10) || 0;
  return (
    <DialogAksi judul={`Tambah ${o.nama}`} perluPin={false} onTutup={onTutup} tombol={[{
      label: "Tambahkan", sukses: `${o.nama} masuk pengajuan.`, kirim: () => kirimAksi(berkasId, "tambah", { obat_id: o.obatId, qty: jumlah }),
    }]}>
      <div className="ai bl-sedia-kotak">
        <div className="lbl">✦ SARAN SEDIA</div>
        <div className="small">
          Stok {angka(o.stok)} {o.satuan}, {teksCukup(o.hariCukup)}.{" "}
          {o.saran > 0 ? <>Disarankan beli <b>{o.saran} {o.satuan}</b>.</> : <>Disarankan <b>tidak dibeli</b> sekarang.</>}
        </div>
      </div>
      <div className="field"><label htmlFor="tambah-qty">Jumlah ({o.satuan})</label>
        <input id="tambah-qty" type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} /></div>
      <p className="small muted">Nilai {rp(jumlah * o.harga)}</p>
    </DialogAksi>
  );
}

/** Tahap Draf, Perawat: daftar usulan yang bisa diubah, tambah obat, reset ke saran, ajukan. */
export function Draf({ berkasId, baris, dihapus, pilihan, sisaAnggaran, ada, bisaReset }: {
  berkasId: string; baris: BarisDraf[]; dihapus: string[]; pilihan: ObatPilihan[]; sisaAnggaran: number | null; ada: boolean; bisaReset: boolean;
}) {
  const nilai = baris.reduce((s, b) => s + b.qty * b.harga, 0);
  const sedia = baris.filter((b) => b.asal === "sedia" && b.qty > 0);
  return (
    <div className="stack">
      {sedia.length > 0 && (
        <div className="ai"><div className="lbl">✦ USULAN SEDIA</div>
          <div className="small">{sedia.length} obat, {rp(sedia.reduce((s, b) => s + b.qty * b.harga, 0))}. Buka &quot;Kenapa?&quot; untuk hitungannya. Perubahan Anda terlihat oleh keuangan.</div></div>
      )}
      {!ada && <p className="muted">Belum ada obat. Minta usulan dari SEDIA di atas atau tambah obat sendiri.</p>}
      <div className="bl-daftar">{baris.map((b) => <BarisUsulan key={`${b.id}-${b.qty}`} b={b} berkasId={berkasId} />)}</div>
      {dihapus.length > 0 && <p className="small muted">Dihapus: {dihapus.join(", ")}</p>}
      <TambahObat pilihan={pilihan} berkasId={berkasId} />
      <div className="bl-aksi">
        <div><b>{rp(nilai)}</b>{sisaAnggaran !== null && <span className="small muted"> · sisa anggaran {rp(sisaAnggaran)}</span>}</div>
        <div className="row">
          {bisaReset && <TombolDialog label="↺ Reset ke saran SEDIA" dialog={(tutup) => (
            <DialogAksi judul="Reset ke saran SEDIA?" perluPin={false} onTutup={tutup}
              akibat="Jumlah yang Anda ubah kembali ke angka SEDIA dan obat yang Anda hapus muncul lagi. Obat yang Anda tambah sendiri tidak berubah."
              tombol={[{ label: "↺ Reset", sukses: "Direset ke saran SEDIA. Obat tambahan Anda tetap ada.", kirim: () => kirimAksi(berkasId, "reset") }]} />
          )} />}
          <TombolDialog label="Ajukan ke keuangan" kelas="pri" dialog={(tutup) => (
            <DialogAksi judul="Ajukan ke keuangan" perluPin={false} onTutup={tutup}
              akibat={`Mengajukan ${rp(nilai)}. Setelah diajukan, usulan tidak bisa diubah kecuali dikembalikan keuangan.`}
              tombol={[{ label: "Ya, ajukan", sukses: "Diajukan. Keuangan perlu menyetujui.", kirim: () => kirimAksi(berkasId, "ajukan") }]} />
          )} />
        </div>
      </div>
    </div>
  );
}
