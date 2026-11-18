"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { bulanPendek } from "../../lib/tanggal";
import { BatangBulanan, BatangKelompok } from "./Grafik";

type Lihat = "bulan" | "kelompok";
const PERSEN = 100;

/** Sakelar Per bulan / Per kelompok obat. Kelompok = biaya obat terpakai di pelayanan (bukan nilai nota), karena nota tidak dicatat per kelompok. */
export function BelanjaGrafik({ belanjaPerBulan, bulanBerjalan, kelompok }: {
  belanjaPerBulan: number[]; bulanBerjalan: number; kelompok: { kelompok: string; biaya: number }[];
}) {
  const [lihat, setLihat] = useState<Lihat>("bulan");
  const nilai = belanjaPerBulan.slice(0, bulanBerjalan);
  const total = kelompok.reduce((s, k) => s + k.biaya, 0);
  const perBulan = lihat === "bulan";
  return (
    <section className="card" aria-label="Belanja">
      <div className="between"><h2>{perBulan ? "Belanja per bulan" : "Biaya obat per kelompok obat"}</h2>
        <div className="seg" role="group" aria-label="Tampilan belanja">
          <button type="button" aria-pressed={perBulan} className={perBulan ? "on" : ""} onClick={() => setLihat("bulan")}>Per bulan</button>
          <button type="button" aria-pressed={!perBulan} className={perBulan ? "" : "on"} onClick={() => setLihat("kelompok")}>Per kelompok obat</button>
        </div></div>
      {perBulan ? (
        <>
          <BatangBulanan nilai={nilai} bulanBerjalan={bulanBerjalan} />
          <p className="small muted">{bulanPendek(bulanBerjalan)} masih berjalan (baru {rp(nilai.at(-1) ?? 0)}). Arahkan ke batang untuk angkanya.</p>
        </>
      ) : kelompok.length ? (
        <>
          <BatangKelompok kelompok={kelompok} />
          <p className="small muted">Biaya obat yang dipakai pasien Jan–{bulanPendek(bulanBerjalan)}, menurut kelompok obat.</p>
        </>
      ) : <p className="kosong">Belum ada obat yang dipakai di pelayanan tahun ini.</p>}
      <details className="ag-tabel"><summary>Lihat sebagai tabel</summary>
        <div className="tbl"><table><tbody>
          {perBulan
            ? nilai.map((v, i) => <tr key={i}><td>{bulanPendek(i + 1)}</td><td className="r">{rp(v)}</td></tr>)
            : kelompok.map((k) => <tr key={k.kelompok}><td>{k.kelompok}</td><td className="r">{rp(k.biaya)}</td><td className="r">{Math.round((k.biaya / total) * PERSEN)}%</td></tr>)}
        </tbody></table></div>
      </details>
    </section>
  );
}
