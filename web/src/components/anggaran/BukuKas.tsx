"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import type { BarisKasSaldo } from "../../lib/rumus/anggaran";
import { tglLengkap } from "../../lib/tanggal";

const BARIS_AWAL = 8;
const BARIS_TAMBAH = 10;
type Saring = "semua" | "masuk" | "keluar";
const SARINGAN: [Saring, string][] = [["semua", "Semua"], ["masuk", "Masuk"], ["keluar", "Keluar"]];

/** Buku kas (anggaran.md §3.4): terbaru di atas; saldo sekarang selalu dari seluruh buku, bukan dari saringan. */
export function BukuKas({ kas }: { kas: BarisKasSaldo[] }) {
  const [saring, setSaring] = useState<Saring>("semua");
  const [tampil, setTampil] = useState(BARIS_AWAL);
  const terbaru = [...kas].reverse().filter((b) => saring === "semua" || (saring === "masuk" ? b.masuk > 0 : b.keluar !== 0));
  return (
    <section className="card" aria-label="Buku kas">
      <div className="between"><h2>Buku kas</h2>
        <div className="seg" role="group" aria-label="Saring buku kas">
          {SARINGAN.map(([v, l]) => <button key={v} type="button" aria-pressed={saring === v} className={saring === v ? "on" : ""} onClick={() => { setSaring(v); setTampil(BARIS_AWAL); }}>{l}</button>)}
        </div></div>
      <p className="small muted">Uang masuk dari pusat dan keluar per nota. Terbaru di atas.</p>
      <div className="tbl ag-kas"><table>
        <thead><tr><th>Tanggal</th><th>Keterangan</th><th className="r">Masuk</th><th className="r">Keluar</th><th className="r ag-hp-x">Saldo</th></tr></thead>
        <tbody>{terbaru.slice(0, tampil).map((b, i) => (
          <tr key={`${b.tanggal}-${i}`}>
            <td className="small">{tglLengkap(b.tanggal)}</td><td><b>{b.ket}</b><div className="small muted">{b.sub}</div></td>
            <td className="r ag-masuk">{b.masuk ? rp(b.masuk) : ""}</td><td className="r">{b.keluar ? rp(b.keluar) : ""}</td><td className="r ag-hp-x">{rp(b.saldo)}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className="between">
        {terbaru.length > tampil ? <button type="button" className="btn sm" onClick={() => setTampil((n) => n + BARIS_TAMBAH)}>Tampilkan lebih banyak</button> : <span />}
        <span className="small muted">Saldo sekarang <b>{rp(kas.at(-1)?.saldo ?? 0)}</b></span>
      </div>
    </section>
  );
}
