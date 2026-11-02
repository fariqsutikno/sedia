"use client";
import { ZONA_KLINIK } from "../../lib/zona";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { angka } from "../../lib/format";
import type { KartuWire as Kartu } from "../../server/stok/wire"; // type only

const tgl = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, day: "numeric", month: "short", year: "numeric" });
const STATUS_BATCH: Record<string, string> = {
  SIAP_PAKAI: "", PERLU_DIPAKAI_DULU: "", KARANTINA: "karantina", KEDALUWARSA: "kedaluwarsa", HABIS: "habis", DITAHAN: "ditahan",
};
const FOKUS = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** "Kartu stok" button + in-page dialog (mockup bukaKartu). Focus moves into the dialog and returns to the button on close. */
export function TombolKartu({ obatId, nama }: { obatId: string; nama: string }) {
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const tutup = () => { setBuka(false); tombol.current?.focus(); };
  return (
    <>
      <button ref={tombol} className="btn sm" onClick={() => setBuka(true)}>Kartu stok</button>
      {buka && createPortal(<Dialog obatId={obatId} nama={nama} tutup={tutup} />, document.body)}
    </>
  );
}

function Dialog({ obatId, nama, tutup }: { obatId: string; nama: string; tutup: () => void }) {
  const judul = useId();
  const kotak = useRef<HTMLDivElement>(null);
  const [batchId, setBatchId] = useState("");
  const [kartu, setKartu] = useState<Kartu | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => { kotak.current?.querySelector<HTMLElement>("button")?.focus(); }, []);
  useEffect(() => {
    const ac = new AbortController();
    fetch(`/api/v1/obat/${obatId}/kartu-stok${batchId ? `?batch_id=${batchId}` : ""}`, { signal: ac.signal })
      .then(async (r) => (r.ok ? (setGalat(null), setKartu(await r.json())) : setGalat((await r.json()).error?.pesan ?? "Terjadi masalah di sistem. Coba lagi sebentar lagi.")))
      .catch(() => { if (!ac.signal.aborted) setGalat("Terjadi masalah di sistem. Coba lagi sebentar lagi."); });
    return () => ac.abort();
  }, [obatId, batchId]);

  function tombolKeyboard(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); tutup(); return; }
    if (e.key !== "Tab") return;
    const f = [...kotak.current!.querySelectorAll<HTMLElement>(FOKUS)].filter((x) => !x.hasAttribute("disabled"));
    if (!f.length) return;
    const aktif = document.activeElement;
    if (e.shiftKey && (aktif === f[0] || !kotak.current!.contains(aktif))) { e.preventDefault(); f.at(-1)!.focus(); }
    else if (!e.shiftKey && aktif === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }

  return (
    <div className="modal-bg" onClick={(e) => { if (e.target === e.currentTarget) tutup(); }} onKeyDown={tombolKeyboard}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={judul} ref={kotak}>
        <div className="between">
          <h2 id={judul} style={{ margin: 0 }}>Kartu stok · {nama}</h2>
          <button className="btn sm" onClick={tutup}>Tutup</button>
        </div>
        {galat && <p className="small" role="alert" style={{ color: "var(--danger)" }}>{galat}</p>}
        {kartu && (
          <>
            <p className="small muted">
              {kartu.obat.isi} · sisa sekarang <b className="num">{angka(Number(kartu.sisa_bisa_dipakai))} {kartu.obat.satuan}</b>.
              Setiap baris berasal dari transaksi; tidak bisa diubah langsung.
            </p>
            <div className="field">
              <label htmlFor={`${judul}-b`}>Batch</label>
              <select id={`${judul}-b`} value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                <option value="">Semua batch</option>
                {kartu.batches.map((b) => <option key={b.id} value={b.id}>{b.no_batch}</option>)}
              </select>
            </div>
            <div className="tbl">
              <table>
                <thead><tr><th>Tanggal</th><th>Keterangan</th><th className="r">Masuk</th><th className="r">Keluar</th><th className="r">Sisa</th></tr></thead>
                <tbody>
                  {[...kartu.baris].reverse().map((r, i) => (
                    <tr key={i}>
                      <td className="num small">{tgl.format(new Date(r.tanggal))}</td>
                      <td className="small">{r.keterangan}</td>
                      <td className="r num">{Number(r.masuk) ? angka(Number(r.masuk)) : ""}</td>
                      <td className="r num">{Number(r.keluar) ? angka(Number(r.keluar)) : ""}</td>
                      <td className="r num">{angka(Number(r.sisa))}</td>
                    </tr>
                  ))}
                  {kartu.baris.length === 0 && <tr><td colSpan={5} className="small muted">Belum ada transaksi.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="small muted">
              Batch: {kartu.batches.map((b, i) => (
                <span key={b.id}>{i > 0 && " · "}<span className="code">{b.no_batch}</span> {angka(Number(b.sisa))}{STATUS_BATCH[b.status] ? ` (${STATUS_BATCH[b.status]})` : ""}</span>
              ))}
            </p>
            <p className="small"><b>Sisa yang bisa dipakai: <span className="num">{angka(Number(kartu.sisa_bisa_dipakai))} {kartu.obat.satuan}</span></b>. Batch karantina, kedaluwarsa, dan ditahan tidak dihitung.</p>
          </>
        )}
      </div>
    </div>
  );
}
