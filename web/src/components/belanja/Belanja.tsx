"use client";
import { useState } from "react";
import { AMBANG_PIN_RUPIAH } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";
import { STATUS_BELI_LABEL, STATUS_BELI_WARNA } from "./label";
import { bacaTempat, PilihTempat, type Tempat } from "./PilihTempat";

export type BarisBelanja = {
  id: string; obatId: string; nama: string; satuan: string; qtyDisetujui: number; harga: number;
  status: keyof typeof STATUS_BELI_LABEL; tempatPesan: string | null; noNota: string | null;
};

function Pesan({ b, berkasId, tempat, tutup }: { b: BarisBelanja; berkasId: string; tempat: Tempat[]; tutup: () => void }) {
  const [id, setId] = useState("");
  const [lain, setLain] = useState("");
  const t = bacaTempat(tempat, id, lain);
  return (
    <DialogAksi judul={`Pesan ${b.nama}`} perluPin={false} onTutup={tutup} akibat="Obat tidak ada di tempat langsung? Pesan supaya didatangkan."
      tombol={[{ label: "Simpan pesanan", nonaktif: !t, sukses: "Pesanan tercatat.", kirim: () => kirimAksi(berkasId, "pesan", { baris_id: b.id, tempat: t?.nama }) }]}>
      <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={(n, l) => { setId(n); setLain(l); }} label="Dipesan di" />
    </DialogAksi>
  );
}

function CatatNota({ berkasId, baris, tempat, namaPembayar, tutup }: { berkasId: string; baris: BarisBelanja[]; tempat: Tempat[]; namaPembayar: string; tutup: () => void }) {
  const [id, setId] = useState("");
  const [lain, setLain] = useState("");
  const [sumber, setSumber] = useState<"dana_belanja" | "talangan">("dana_belanja");
  const [isi, setIsi] = useState<Record<string, { ada: boolean; jumlah: string; harga: string }>>(
    Object.fromEntries(baris.map((b) => [b.id, { ada: false, jumlah: String(b.qtyDisetujui), harga: String(b.harga || "") }])));
  const atur = (bid: string, u: Partial<{ ada: boolean; jumlah: string; harga: string }>) => setIsi((s) => ({ ...s, [bid]: { ...s[bid], ...u } }));
  const angka = (t: string) => Number.parseInt(t, 10) || 0;
  const dipilih = baris.filter((b) => isi[b.id].ada && angka(isi[b.id].jumlah) > 0);
  const total = dipilih.reduce((s, b) => s + angka(isi[b.id].jumlah) * angka(isi[b.id].harga), 0);
  const t = bacaTempat(tempat, id, lain);
  const kirim = async (pin: string) => {
    if (!t) return { ok: false as const, pesan: "Pilih tempat beli." };
    if (!dipilih.length) return { ok: false as const, pesan: "Centang obat yang ada di nota." };
    return kirimAksi(berkasId, "nota", {
      tempat_beli: t.nama, pemasok_id: t.pemasokId, sumber, pin,
      baris: dipilih.map((b) => ({ baris_id: b.id, jumlah: angka(isi[b.id].jumlah), harga: angka(isi[b.id].harga) })),
    });
  };
  return (
    <DialogAksi judul="Catat nota" perluPin={total >= AMBANG_PIN_RUPIAH} onTutup={tutup} tombol={[{ label: "Simpan nota", sukses: "Nota tercatat.", kirim }]}
      akibat="Nota yang dicatat menambah terpakai di anggaran dan tidak bisa dihapus; salah ketik diperbaiki dengan koreksi.">
      <button type="button" className="btn sm" disabled title="Segera tersedia">✦ Foto nota → isi otomatis</button>
      <p className="small muted">SEDIA akan membaca tempat, obat, jumlah, dan harga dari foto. Untuk sekarang isi manual.</p>
      <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={(n, l) => { setId(n); setLain(l); }} />
      <div className="tbl"><table>
        <thead><tr><th><span className="sr-only">Ada di nota</span></th><th>Obat</th><th className="r">Jumlah</th><th className="r">Harga satuan</th></tr></thead>
        <tbody>{baris.map((b) => (
          <tr key={b.id}>
            <td><input type="checkbox" aria-label={`Ada di nota ${b.nama}`} checked={isi[b.id].ada} onChange={(e) => atur(b.id, { ada: e.target.checked })} /></td>
            <td>{b.nama}{b.status === "dipesan" && <span className="chip c-warn"> dipesan di {b.tempatPesan}</span>}</td>
            <td><input type="number" min={0} disabled={!isi[b.id].ada} aria-label={`Jumlah ${b.nama}`} value={isi[b.id].jumlah} onChange={(e) => atur(b.id, { jumlah: e.target.value })} /></td>
            <td><input type="number" min={0} disabled={!isi[b.id].ada} aria-label={`Harga ${b.nama}`} value={isi[b.id].harga} onChange={(e) => atur(b.id, { harga: e.target.value })} /></td>
          </tr>
        ))}
        <tr><td /><td colSpan={2}><b>Total nota</b></td><td className="r"><b>{rp(total)}</b></td></tr></tbody>
      </table></div>
      <p className="small muted">Centang hanya obat yang ada di nota ini. Sisanya tetap di daftar belanja, bisa dibeli di tempat lain.</p>
      <div className="field"><label htmlFor="sumber-nota">Dibayar dari</label>
        <select id="sumber-nota" value={sumber} onChange={(e) => setSumber(e.target.value as typeof sumber)}>
          <option value="dana_belanja">Dana belanja</option><option value="talangan">Talangan {namaPembayar}</option>
        </select></div>
    </DialogAksi>
  );
}

/** Tahap Disetujui, Keuangan: daftar belanja per obat, pesan, tidak tersedia, catat nota. */
export function Belanja({ berkasId, baris, tempat, namaPembayar, bisaKerja }: { berkasId: string; baris: BarisBelanja[]; tempat: Tempat[]; namaPembayar: string; bisaKerja: boolean }) {
  const belum = baris.filter((b) => b.status === "belum" || b.status === "dipesan");
  return (
    <div className="stack">
      {bisaKerja && <p className="small muted">Beli di apotek mana saja. Habis di satu apotek? Coba apotek lain, atau pesan supaya didatangkan.</p>}
      <div className="bl-daftar">
        {baris.map((b) => (
          <div key={b.id} className="bl-obr bl-belanja">
            <div className="bl-obr-nama"><b><NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></b>
              <div className="small muted">{b.status === "dibeli" ? b.noNota : b.status === "dipesan" ? `dipesan di ${b.tempatPesan}` : `${rp(b.harga)}/${b.satuan}`}</div></div>
            <div className="bl-uang">{b.qtyDisetujui} {b.satuan}</div>
            <span className={`chip ${STATUS_BELI_WARNA[b.status]}`}>{STATUS_BELI_LABEL[b.status]}</span>
            {bisaKerja && (b.status === "belum" || b.status === "dipesan") && (
              <div className="row">
                {b.status === "belum" && <TombolDialog kecil label="Pesan / minta didatangkan" dialog={(tutup) => <Pesan b={b} berkasId={berkasId} tempat={tempat} tutup={tutup} />} />}
                <TombolDialog kecil label="Tidak tersedia" dialog={(tutup) => (
                  <DialogAksi judul={`${b.nama} tidak tersedia`} perluPin={false} onTutup={tutup} akibat="Obat ini ditunda dan ikut pengajuan berikutnya."
                    tombol={[{ label: "Ya, tidak tersedia", sukses: `${b.nama} tidak tersedia; ikut pengajuan berikutnya.`, kirim: () => kirimAksi(berkasId, "tidak_tersedia", { baris_id: b.id }) }]} />
                )} />
              </div>
            )}
          </div>
        ))}
      </div>
      {bisaKerja && (
        <div className="bl-aksi">
          <div>{belum.length ? `${belum.length} obat belum dibeli` : "Semua sudah dibeli"}</div>
          <TombolDialog label="Catat nota" kelas="pri" nonaktif={!belum.length} dialog={(tutup) => <CatatNota berkasId={berkasId} baris={belum} tempat={tempat} namaPembayar={namaPembayar} tutup={tutup} />} />
        </div>
      )}
    </div>
  );
}
