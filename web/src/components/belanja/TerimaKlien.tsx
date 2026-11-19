"use client";
import { formatNpwp } from "../../lib/pengaturan";
import { useState } from "react";
import { PANJANG_ED, topengEd } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";
import { LihatFotoNota } from "./LihatFotoNota";
import "../../styles/notaFoto.css";

export type BarisTerima = { id: string; obatId: string; nama: string; satuan: string; qtyBeli: number };
export type NotaTerima = { id: string; no: string; tempatBeli: string; nilai: number; baris: BarisTerima[] };
export type NotaTerimaLengkap = NotaTerima & { npwpPemasok: string | null; adaFoto: boolean };
export type Pembeli = { nama: string; npwp: string | null };

function KartuNota({ n, berkasId }: { n: NotaTerimaLengkap; berkasId: string }) {
  const [isi, setIsi] = useState<Record<string, { jumlah: string; ed: string }>>(Object.fromEntries(n.baris.map((b) => [b.id, { jumlah: String(b.qtyBeli), ed: "" }])));
  const atur = (id: string, u: Partial<{ jumlah: string; ed: string }>) => setIsi((s) => ({ ...s, [id]: { ...s[id], ...u } }));
  const diterima = (id: string) => Number.parseInt(isi[id].jumlah, 10) || 0;
  const edKurang = n.baris.filter((b) => diterima(b.id) > 0 && isi[b.id].ed.length !== PANJANG_ED);
  const siap = edKurang.length === 0;
  return (
    <div className="card bl-toko">
      <div className="bl-toko-kepala">
        <div>
          <h3>{n.tempatBeli} · {n.no}</h3>
          <div className="small muted">{n.npwpPemasok ? `NPWP ${formatNpwp(n.npwpPemasok)}` : "NPWP pemasok belum diisi (Katalog › Pemasok)"}</div>
        </div>
        <div className="row"><span className="small muted">{rp(n.nilai)}</span><LihatFotoNota notaId={n.id} no={n.no} ada={n.adaFoto} /></div>
      </div>
      <div className="tbl bl-terima-tbl"><table>
        <thead><tr><th>Obat</th><th className="r">Di nota</th><th>Diterima</th><th>ED</th></tr></thead>
        <tbody>{n.baris.map((b) => (
          <tr key={b.id}>
            <td><NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></td><td className="r">{b.qtyBeli} {b.satuan}</td>
            <td><input type="number" min={0} max={b.qtyBeli} aria-label={`Diterima ${b.nama}`} value={isi[b.id].jumlah} onChange={(e) => atur(b.id, { jumlah: e.target.value })} /></td>
            <td><input type="text" inputMode="numeric" placeholder="bb/tt" maxLength={PANJANG_ED} aria-label={`ED ${b.nama}`} value={isi[b.id].ed} onChange={(e) => atur(b.id, { ed: topengEd(e.target.value) })} /></td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className="bl-kanan-baris">
        {!siap && <span className="small muted" role="status">Isi ED (bulan/tahun, mis. 1228) untuk {edKurang.length <= 2 ? edKurang.map((b) => b.nama).join(" dan ") : `${edKurang.length} obat`}.</span>}
        <TombolDialog label="Terima & masukkan stok" kelas="pri" nonaktif={!siap} dialog={(tutup) => (
          <DialogAksi judul={`Terima ${n.no}`} perluPin={false} onTutup={tutup} akibat="Stok bertambah sesuai jumlah yang diterima, sebagai batch baru dengan ED yang Anda isi."
            tombol={[{ label: "Ya, terima", sukses: "Diterima. Stok bertambah.", kirim: () => kirimAksi(berkasId, "terima", {
              nota_id: n.id, baris: n.baris.map((b) => ({ baris_id: b.id, jumlah: diterima(b.id), ed: isi[b.id].ed })),
            }) }]} />
        )} />
      </div>
    </div>
  );
}

/** Tahap Dibelanjakan, Perawat: cocokkan barang per nota, isi ED, masukkan ke stok. */
export function TerimaKlien({ berkasId, nota, pembeli }: { berkasId: string; nota: NotaTerimaLengkap[]; pembeli: Pembeli }) {
  return (
    <div className="stack">
      <p className="small muted">Yang membeli tidak menerima sendiri. Cocokkan jumlah, isi tanggal kedaluwarsa (bulan/tahun).</p>
      <p className="small muted bl-pembeli">Pembeli: {pembeli.nama} · {pembeli.npwp ? `NPWP ${formatNpwp(pembeli.npwp)}` : "NPWP lembaga belum diisi (Pengaturan › Data UKK)"}</p>
      {nota.map((n) => <KartuNota key={n.id} n={n} berkasId={berkasId} />)}
    </div>
  );
}
