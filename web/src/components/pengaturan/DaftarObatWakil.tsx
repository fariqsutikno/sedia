"use client";
import { useState } from "react";
import { WAKIL_MAKS, WAKIL_MIN } from "../../lib/pengaturan";
import type { ObatWakil } from "../../server/pengaturan/obatWakil";
import { Toast } from "../belanja/Toast";
import { usePenyimpan } from "./FormPengaturan";

const URL_WAKIL = "/api/v1/pengaturan/wakil";
const LABEL_GOLONGAN = { bebas: ["bebas", "t-ok"], bebas_terbatas: ["bebas terbatas", "t-kuning"], keras: ["obat keras · terkunci", "t-abu"] } as const;

/**
 * Diambilkan teman: jumlah paling banyak per obat (simpan saat fokus lepas) dan obat yang boleh (simpan saat dicentang).
 * `terpilih` null = belum pernah diatur: obat bebas tercentang. Obat keras terkunci; server juga menolaknya.
 */
export function DaftarObatWakil({ maks, obat, terpilih, boleh }: { maks: number; obat: ObatWakil[]; terpilih: string[] | null; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [nilai, setNilai] = useState(String(maks));
  const [pilih, setPilih] = useState(() => new Set(terpilih ?? obat.filter((o) => o.golongan === "bebas").map((o) => o.id)));
  async function simpanMaks() { if (!(await simpan(URL_WAKIL, { maks: Number(nilai) }))) setNilai(String(maks)); }
  async function ubahObat(id: string) {
    const baru = new Set(pilih);
    if (!baru.delete(id)) baru.add(id);
    const sebelum = pilih;
    setPilih(baru);
    if (!(await simpan(URL_WAKIL, { maks, obat: obat.filter((o) => baru.has(o.id)).map((o) => o.id) }))) setPilih(sebelum);
  }
  return (
    <div className="pg-isi-daftar">
      <div className="field pg-sempit"><label htmlFor="pg-maks">Paling banyak per obat</label>
        <input id="pg-maks" type="number" min={WAKIL_MIN} max={WAKIL_MAKS} value={nilai} disabled={!boleh} onChange={(e) => setNilai(e.target.value)} onBlur={simpanMaks} /></div>
      <div className="pg-obat-wakil"><b>Obat yang boleh</b>
        {obat.length ? (
          <div className="tbl"><table><tbody>{obat.map((o) => {
            const [label, kelas] = LABEL_GOLONGAN[o.golongan];
            return (
              <tr key={o.id}>
                <td><label><input type="checkbox" checked={pilih.has(o.id)} disabled={o.golongan === "keras" || !boleh} onChange={() => ubahObat(o.id)} /> {o.nama}</label></td>
                <td className="r"><span className={`tag ${kelas}`}>{label}</span></td>
              </tr>
            );
          })}</tbody></table></div>
        ) : <p className="small muted">Belum ada obat di Katalog.</p>}
        <p className="small muted">Obat keras tidak pernah bisa dipilih: tidak ada pelimpahan dokter.</p></div>
      <Toast />
    </div>
  );
}
