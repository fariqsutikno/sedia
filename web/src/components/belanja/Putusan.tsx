"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { perluPersetujuanPimpinan } from "../../lib/rumus/anggaran";
import { jumlahDisetujui, kurangiBawaan, type Putusan as JenisPutusan } from "../../lib/rumus/belanja";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";
import { Legenda, PerKelompok, type KelompokObat } from "./KelompokBaris";
import { PUTUSAN_LABEL } from "./label";

export type BarisPutusan = {
  id: string; obatId: string; nama: string; satuan: string; qty: number; qtyAwal: number;
  asal: "sedia" | "perawat"; alasan: string | null; rinci: string | null; harga: number;
};
type Keputusan = { putusan: JenisPutusan; qty: number; alasan: string };
const SARAN_ALASAN: Record<"kurang" | "tunda", string[]> = {
  kurang: ["Melebihi sisa anggaran", "Stok masih ada"], tunda: ["Bulan depan saja", "Tunggu pencairan dari pusat"],
};
const ALASAN_KEMBALI = ["Melebihi sisa anggaran", "Tunggu pencairan dari pusat", "Jumlah terlalu banyak"];
const MAKS_NAMA_PIMPINAN = 100;
const JENIS: JenisPutusan[] = ["setuju", "kurang", "tunda"];

/** Tahap Diajukan, Keuangan: putusan per baris (setujui, kurangi, tunda), lalu setujui dengan PIN atau kembalikan. */
export function Putusan({ berkasId, baris, sisaAnggaran, batasPimpinan, pengaju, kelompok }: { berkasId: string; baris: BarisPutusan[]; sisaAnggaran: number | null; batasPimpinan: number | null; pengaju: string; kelompok: KelompokObat }) {
  const awal = (): Record<string, Keputusan> => Object.fromEntries(baris.map((b) => [b.id, { putusan: "setuju" as const, qty: b.qty, alasan: "" }]));
  const [k, setK] = useState(awal);
  const [alasanKembali, setAlasanKembali] = useState("");
  const [pimpinan, setPimpinan] = useState("");
  const atur = (id: string, u: Partial<Keputusan>) => setK((s) => ({ ...s, [id]: { ...s[id], ...u } }));
  const pilih = (b: BarisPutusan, p: JenisPutusan) => atur(b.id, { putusan: p, qty: p === "kurang" ? kurangiBawaan(b.qty) : b.qty, alasan: "" });

  const setKelompok = (isi: BarisPutusan[], p: JenisPutusan) => setK((s) => ({ ...s, ...Object.fromEntries(isi.map((b) => [b.id, { putusan: p, qty: b.qty, alasan: "" }])) }));
  const usulan = baris.reduce((s, b) => s + b.qty * b.harga, 0);
  const setuju = baris.reduce((s, b) => s + (k[b.id].putusan === "tunda" ? 0 : jumlahDisetujui(k[b.id].putusan, b.qty, k[b.id].qty) * b.harga), 0);
  const hitung = (p: JenisPutusan) => baris.filter((b) => k[b.id].putusan === p).length;
  const adaPutusan = baris.some((b) => k[b.id].putusan !== "setuju");
  const perluPimpinan = perluPersetujuanPimpinan(setuju, batasPimpinan);
  const lebih = sisaAnggaran !== null && setuju > sisaAnggaran;
  const kirimPutusan = baris.filter((b) => k[b.id].putusan !== "setuju")
    .map((b) => ({ baris_id: b.id, putusan: k[b.id].putusan, qty: k[b.id].putusan === "kurang" ? k[b.id].qty : undefined, alasan: k[b.id].alasan || undefined }));

  return (
    <div className="stack">
      <div className="grid g3 bl-banding">
        <div className="card"><div className="small muted">Diusulkan</div><b>{rp(usulan)}</b></div>
        <div className="card"><div className="small muted">Akan disetujui</div><b>{rp(setuju)}</b></div>
        <div className="card"><div className="small muted">Sisa anggaran sesudahnya</div><b className={lebih ? "bl-merah" : ""}>{sisaAnggaran === null ? "—" : rp(sisaAnggaran - setuju)}</b></div>
      </div>
      <div className="row"><span className="tag t-ok">Disetujui {hitung("setuju")}</span><span className="tag t-kuning">Dikurangi {hitung("kurang")}</span><span className="tag t-abu">Ditunda {hitung("tunda")}</span>
      </div>
      {baris.some((b) => b.asal === "sedia") && <Legenda />}
      <PerKelompok baris={baris} kelompok={kelompok}
        aksi={(_k, isi) => (<>
          <button type="button" className="btn sm" onClick={() => setKelompok(isi, "setuju")}>Setujui semua</button>
          <button type="button" className="btn sm" onClick={() => setKelompok(isi, "tunda")}>Tunda semua</button>
        </>)}
        tampil={(b) => {
          const p = k[b.id];
          return (
            <div key={b.id} className={`bl-obr bl-putusan ${p.putusan === "tunda" ? "bl-tunda" : ""}`}>
              <div className="bl-obr-nama">
                <b>{b.asal === "sedia" && "✦ "}<NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></b> <span className="muted">· diusulkan {b.qty} {b.satuan}</span>
                <div className="small muted">{b.alasan}{b.asal === "sedia" && b.qty !== b.qtyAwal ? ` · ${pengaju} mengubah dari ${b.qtyAwal}` : ""}</div>
                {b.rinci && <details className="small"><summary>Kenapa jumlah ini?</summary><div className="bl-kenapa">{b.rinci}</div></details>}
              </div>
              <div className="seg" role="group" aria-label={`Putusan ${b.nama}`}>
                {JENIS.map((j) => (
                  <button key={j} type="button" aria-pressed={p.putusan === j} className={p.putusan === j ? (j === "setuju" ? "on-ok" : j === "kurang" ? "on-warn" : "on-bad") : ""} onClick={() => pilih(b, j)}>{PUTUSAN_LABEL[j]}</button>
                ))}
              </div>
              <div className="bl-uang"><b className={p.putusan === "tunda" ? "bl-coret" : ""}>{rp((p.putusan === "tunda" ? b.qty : jumlahDisetujui(p.putusan, b.qty, p.qty)) * b.harga)}</b></div>
              {p.putusan !== "setuju" && (
                <div className="bl-putusx">
                  {p.putusan === "kurang" && <input type="number" min={0} max={b.qty} aria-label="Jumlah disetujui" value={p.qty} onChange={(e) => atur(b.id, { qty: Math.min(b.qty, Math.max(0, Number.parseInt(e.target.value, 10) || 0)) })} />}
                  <input type="text" list={`alasan-${b.id}`} placeholder="Alasan (opsional)" aria-label={`Alasan ${b.nama}`} value={p.alasan} onChange={(e) => atur(b.id, { alasan: e.target.value })} />
                  <datalist id={`alasan-${b.id}`}>{SARAN_ALASAN[p.putusan].map((a) => <option key={a} value={a} />)}</datalist>
                </div>
              )}
            </div>
          );
        }} />
      <div className="bl-aksi">
        <div className="row">
          <TombolDialog label="Kembalikan ke perawat" kelas="bl-bahaya" dialog={(tutup) => (
            <DialogAksi judul="Kembalikan ke perawat" perluPin={false} onTutup={tutup} akibat="Alasan dibaca perawat dan tercatat di riwayat."
              tombol={[{ label: "Kembalikan", kelas: "bl-merah-btn", nonaktif: !alasanKembali.trim(), sukses: "Dikembalikan ke perawat dengan alasan.", kirim: () => kirimAksi(berkasId, "kembalikan", { alasan: alasanKembali }) }]}>
              <div className="row">{ALASAN_KEMBALI.map((a) => <button key={a} type="button" className="btn sm" onClick={() => setAlasanKembali(a)}>{a}</button>)}</div>
              <textarea rows={3} placeholder="Tulis alasan…" aria-label="Alasan dikembalikan" value={alasanKembali} onChange={(e) => setAlasanKembali(e.target.value)} />
            </DialogAksi>
          )} />
          {adaPutusan && <button type="button" className="btn" onClick={() => setK(awal())}>Ulang dari awal</button>}
        </div>
        <TombolDialog label={`${adaPutusan ? "Setujui sebagian" : "Setujui"} · ${rp(setuju)}`} kelas="pri" nonaktif={setuju === 0} dialog={(tutup) => (
          <DialogAksi judul="Setujui belanja" perluPin onTutup={tutup}
            akibat={`Menyetujui ${rp(setuju)}.${sisaAnggaran === null ? "" : ` Sisa anggaran menjadi ${rp(sisaAnggaran - setuju)}.`}${lebih ? " Nilai ini melebihi sisa anggaran." : ""} Keuangan tidak bisa membatalkan persetujuan setelah nota dicatat.`}
            tombol={[{ label: "Ya, setujui", nonaktif: perluPimpinan && !pimpinan.trim(), alasan: "Isi nama pimpinan yang menyetujui.", sukses: `Disetujui ${rp(setuju)}. Silakan belanja.`,
              kirim: (pin) => kirimAksi(berkasId, "setujui", { putusan: kirimPutusan, pimpinan: perluPimpinan ? pimpinan.trim() : undefined, pin }) }]}>
            {perluPimpinan && batasPimpinan !== null && (
              <div className="field"><label htmlFor="pimpinan-setuju">Pimpinan yang menyetujui</label>
                <input id="pimpinan-setuju" type="text" maxLength={MAKS_NAMA_PIMPINAN} placeholder="mis. Ns. Hj. Rahma, atasan UKK" value={pimpinan} onChange={(e) => setPimpinan(e.target.value)} />
                <span className="small muted">Nilai ini di atas {rp(batasPimpinan)}, jadi perlu persetujuan pimpinan. Nama dicatat di riwayat pengajuan.</span></div>
            )}
          </DialogAksi>
        )} />
      </div>
    </div>
  );
}
