"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { angka, rp } from "../../lib/format";
import { habisAtauLama } from "../../lib/rumus/stok";
import { SORT_STOK, type ParamStok, type SortStok, type TabStok } from "../../lib/stokParam";
import type { StokObat } from "../../server/stok/baca"; // type only
import { Ikon } from "../shell/Ikon";
import { TombolKartu } from "./KartuStok";
import { LABEL_SORT, Urutkan } from "./Urutkan";

/** `nilaiBerisiko` is absent when the session may not see rupiah (§11.6). */
export type BarisStok = Omit<StokObat, "batches" | "nilaiBerisiko"> & { nilaiBerisiko?: number };

const TAB: [TabStok, string][] = [["semua", "Semua"], ["hampir_habis", "Hampir habis"], ["pakai_dulu", "Pakai dulu"], ["ed90", "ED ≤ 90 hari"]];
const OOT = <abbr title="Obat-obat tertentu: diawasi ketat, wajib resep dan identitas pasien">OOT</abbr>; // mockup ABBR.OOT
const KOLOM_R: SortStok[] = ["sisa", "harian"];
// Phone: "Urutkan" shows, the column-header hint hides. Desktop: the reverse (docs/03-ui-pages.md §13.3 #1).
const CSS = ".urutkan-hp{display:none}@media (max-width:700px){.urutkan-hp{display:flex}.hint-desk{display:none}}";

function Status({ s }: { s: BarisStok }) {
  const [teks, kelas] = s.status === "Hampir habis" ? ["Hampir habis", "t-merah"] : s.status === "Perlu dipakai dulu" ? ["Perlu dipakai dulu", "t-kuning"]
    : s.jarang ? ["Pemakaian jarang", "t-abu"] : ["Cukup", "t-ok"];
  return (
    <>
      <span className={`tag ${kelas}`}>{teks}</span>
      {s.nilaiBerisiko !== undefined && s.nilaiBerisiko > 0 && <div className="small" style={{ color: "var(--warning)" }}>{rp(s.nilaiBerisiko)} berisiko</div>}
    </>
  );
}

export function TabelStok({ rows, param, totalBerisiko }: { rows: BarisStok[]; param: ParamStok; totalBerisiko?: number }) {
  const router = useRouter();
  const path = usePathname();
  const dir = param.dir ?? "asc";
  const href = (u: Partial<ParamStok>) => {
    const p = { ...param, ...u };
    const qs = new URLSearchParams();
    if (p.tab !== "semua") qs.set("tab", p.tab);
    if (p.cari) qs.set("q", p.cari);
    if (p.sort) { qs.set("sort", p.sort); if (p.dir === "desc") qs.set("dir", "desc"); }
    return qs.size ? `${path}?${qs}` : path;
  };

  // Search: URL is the state; typing is debounced and replaces the history entry (no back-button spam).
  const [teks, setTeks] = useState(param.cari ?? "");
  const terkirim = useRef(param.cari ?? "");
  useEffect(() => { if ((param.cari ?? "") !== terkirim.current) { terkirim.current = param.cari ?? ""; setTeks(param.cari ?? ""); } }, [param.cari]);
  useEffect(() => {
    if (teks.trim() === terkirim.current) return; // terkirim holds the trimmed value that is in the URL
    const t = setTimeout(() => { terkirim.current = teks.trim(); router.replace(href({ cari: teks.trim() || undefined })); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a keystroke restarts the debounce
  }, [teks]);

  const th = (k: SortStok) => {
    const aktif = param.sort === k;
    return (
      <th key={k} className={KOLOM_R.includes(k) ? "r" : ""} aria-sort={aktif ? (dir === "asc" ? "ascending" : "descending") : "none"}>
        <Link className="sortb" style={{ textDecoration: "none" }} href={href({ sort: k, dir: aktif && dir === "asc" ? "desc" : "asc" })}>
          {LABEL_SORT[k]} <span className="ar" aria-hidden="true">{aktif && dir === "desc" ? "▼" : "▲"}</span>
        </Link>
      </th>
    );
  };

  return (
    <>
      <style>{CSS}</style>
      <div className="seg" role="tablist" aria-label="Filter stok">
        {TAB.map(([v, l]) => (
          <Link key={v} role="tab" aria-selected={param.tab === v} className={param.tab === v ? "on" : ""} href={href({ tab: v })}>{l}</Link>
        ))}
      </div>
      <div className="fbar">
        <div className="srch">
          <Ikon nama="magnifying-glass" ukuran={16} className="ico" />
          <input type="search" aria-label="Cari obat…" placeholder="Cari obat…" value={teks} onChange={(e) => setTeks(e.target.value)} />
        </div>
      </div>
      {param.tab === "pakai_dulu" && (
        <div className="note n-warn" style={{ marginBottom: 12 }}>
          {totalBerisiko === undefined ? "Obat ini" : `Total ${rp(totalBerisiko)}`} akan kedaluwarsa sebelum terpakai jika pemakaian seperti biasa. Pesanan obat yang sama ditahan otomatis.
        </div>
      )}
      <Urutkan sort={param.sort} dir={dir} onUbah={(sort, d) => router.push(href({ sort, dir: d }))} />
      <div className="small muted" style={{ marginBottom: 6 }}>{rows.length} obat<span className="hint-desk"> · klik judul kolom untuk mengurutkan</span></div>
      <div className="tbl scroll">
        <table className="rtable">
          <thead><tr>{SORT_STOK.map(th)}<th></th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.obatId}>
                <td data-label="Obat">{s.nama} {s.golongan === "oot" && <span className="tag t-kuning">{OOT}</span>}<div className="small muted">{s.isi}</div></td>
                <td data-label="Sisa" className="r num">{angka(s.stok)} {s.satuan}</td>
                <td data-label="Pakai/hari" className="r num">{angka(s.harian)}</td>
                <td data-label="Perkiraan habis" className="small">{habisAtauLama(s.stok, s.harian)}</td>
                <td data-label="ED terdekat" className="num" style={s.edTerdekatHari !== null && s.edTerdekatHari <= 60 ? { color: "var(--danger)" } : undefined}>
                  {s.edTerdekatHari === null ? "—" : `${s.edTerdekatHari} hari`}
                </td>
                <td data-label="Status"><Status s={s} /></td>
                <td><TombolKartu obatId={s.obatId} nama={s.nama} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="small muted" style={{ padding: 12 }}>Tidak ada obat yang cocok.</p>}
      </div>
    </>
  );
}
