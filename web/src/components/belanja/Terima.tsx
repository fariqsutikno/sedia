"use client";
import { useState } from "react";
import { PANJANG_ED, topengEd } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";

export type BarisTerima = { id: string; obatId: string; nama: string; satuan: string; qtyBeli: number };
export type NotaTerima = { id: string; no: string; tempatBeli: string; nilai: number; baris: BarisTerima[] };

function KartuNota({ n, berkasId }: { n: NotaTerima; berkasId: string }) {
  const [isi, setIsi] = useState<Record<string, { jumlah: string; ed: string }>>(Object.fromEntries(n.baris.map((b) => [b.id, { jumlah: String(b.qtyBeli), ed: "" }])));
  const atur = (id: string, u: Partial<{ jumlah: string; ed: string }>) => setIsi((s) => ({ ...s, [id]: { ...s[id], ...u } }));
  const siap = n.baris.every((b) => (Number.parseInt(isi[b.id].jumlah, 10) || 0) === 0 || isi[b.id].ed.length === PANJANG_ED);
  return (
    <div className="card bl-toko">
      <div className="between"><h3>{n.tempatBeli} · {n.no}</h3><span className="small muted">{rp(n.nilai)}</span></div>
      <div className="tbl"><table>
        <thead><tr><th>Obat</th><th className="r">Di nota</th><th>Diterima</th><th>ED</th></tr></thead>
        <tbody>{n.baris.map((b) => (
          <tr key={b.id}>
            <td><NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></td><td className="r">{b.qtyBeli} {b.satuan}</td>
            <td><input type="number" min={0} max={b.qtyBeli} aria-label={`Diterima ${b.nama}`} value={isi[b.id].jumlah} onChange={(e) => atur(b.id, { jumlah: e.target.value })} /></td>
            <td><input type="text" inputMode="numeric" placeholder="bb/tt" maxLength={PANJANG_ED} aria-label={`ED ${b.nama}`} value={isi[b.id].ed} onChange={(e) => atur(b.id, { ed: topengEd(e.target.value) })} /></td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className="row bl-kanan">
        <TombolDialog label="Terima & masukkan stok" kelas="pri" nonaktif={!siap} dialog={(tutup) => (
          <DialogAksi judul={`Terima ${n.no}`} perluPin={false} onTutup={tutup} akibat="Stok bertambah sesuai jumlah yang diterima, sebagai batch baru dengan ED yang Anda isi."
            tombol={[{ label: "Ya, terima", sukses: "Diterima. Stok bertambah.", kirim: () => kirimAksi(berkasId, "terima", {
              nota_id: n.id, baris: n.baris.map((b) => ({ baris_id: b.id, jumlah: Number.parseInt(isi[b.id].jumlah, 10) || 0, ed: isi[b.id].ed })),
            }) }]} />
        )} />
      </div>
    </div>
  );
}

/** Tahap Dibelanjakan, Perawat: cocokkan barang per nota, isi ED, masukkan ke stok. */
export function Terima({ berkasId, nota }: { berkasId: string; nota: NotaTerima[] }) {
  return (
    <div className="stack">
      <p className="small muted">Yang membeli tidak menerima sendiri. Cocokkan jumlah, isi tanggal kedaluwarsa (bulan/tahun).</p>
      {nota.map((n) => <KartuNota key={n.id} n={n} berkasId={berkasId} />)}
    </div>
  );
}
