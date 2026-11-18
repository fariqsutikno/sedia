"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angka, rp } from "../../lib/format";
import { MAKS_ALASAN_TOLAK, NAMA_ALASAN, NAMA_LINGKUP, NAMA_STATUS_OPNAME } from "../../lib/opname";
import { rpBertanda } from "../../lib/rumus/opname";
import { tglLengkap } from "../../lib/tanggal";
import type { OpnameTampil } from "../../server/stok/opname"; // type only
import { kirimKe, toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

const CHIP_STATUS = { menunggu: "t-kuning", disetujui: "t-ok", ditolak: "t-merah" } as const;

export function RiwayatOpname({ riwayat, awalId, bisaSetujui, penggunaId }: { riwayat: OpnameTampil[]; awalId?: string; bisaSetujui: boolean; penggunaId: string }) {
  const router = useRouter();
  const [pilihan, setPilihan] = useState(awalId);
  const [menolak, setMenolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const o = riwayat.find((x) => x.id === pilihan) ?? riwayat[0];

  const putuskan = async (setuju: boolean) => {
    setSibuk(true);
    const h = await kirimKe("/api/v1/opname/putuskan", { opname_id: o.id, putusan: setuju ? "setujui" : "tolak", alasan });
    setSibuk(false);
    if (!h.ok) { toast(h.pesan); return; }
    toast(setuju ? "Selisih disetujui. Stok sudah diperbarui." : "Hasil opname ditolak. Perawat diminta menghitung ulang.");
    setMenolak(false); setAlasan("");
    router.refresh();
  };

  if (!o) return <section className="card"><h2>Riwayat opname</h2><p className="muted">Belum ada opname.</p></section>;
  const cocok = o.cocok.length;
  const sendiri = o.pengajuId === penggunaId;
  return (
    <div className="op-riwayat">
      <section className="card op-daftar-kartu" aria-label="Riwayat opname"><h2>Riwayat opname</h2>
        {riwayat.map((x) => (
          <button key={x.id} type="button" className="op-kartu-riwayat" aria-current={x.id === o.id} onClick={() => { setPilihan(x.id); setMenolak(false); }}>
            <span className="between"><b>{x.judul}</b><span className={`tag ${CHIP_STATUS[x.status]}`}>{NAMA_STATUS_OPNAME[x.status]}</span></span>
            <span className="small muted">{tglLengkap(x.tanggal)} · {NAMA_LINGKUP[x.lingkup]} · {x.jumlahBatch} batch</span>
            <span className="small">{x.selisih.length ? `${x.selisih.length} selisih${x.nilaiSelisih !== undefined ? ` · ${rpBertanda(x.nilaiSelisih)}` : ""}` : "Semua cocok"}</span>
          </button>))}
      </section>
      <section className="card op-detail" aria-label={`Detail ${o.judul}`}>
        <h2>{o.judul}</h2>
        <p className="small muted">{tglLengkap(o.tanggal)} · {o.jam} · {NAMA_LINGKUP[o.lingkup]}</p>
        <p>{o.selisih.length
          ? <>Dari {o.jumlahBatch} batch, <b>{cocok} cocok</b> dan <b>{o.selisih.length} beda</b>. {o.nilaiSelisih !== undefined && o.nilaiSelisih !== 0 && `Nilai obat ${o.nilaiSelisih < 0 ? "berkurang" : "bertambah"} ${rp(Math.abs(o.nilaiSelisih))}.`}</>
          : <>Semua {o.jumlahBatch} batch cocok dengan catatan.</>}</p>
        <div className="op-alur" aria-label="Tahap">
          <div><i className="ok">✓</i><b>Dihitung</b><span>{o.pengaju}</span></div>
          <div><i className={o.status === "menunggu" ? "tunggu" : "ok"}>{o.status === "menunggu" ? "2" : "✓"}</i>
            <b>{o.status === "menunggu" ? "Menunggu" : o.status === "ditolak" ? "Ditolak" : "Disetujui"}</b>
            <span>{o.status === "menunggu" ? "Keuangan" : o.diputuskanOleh ? `${o.diputuskanOleh}` : "Tanpa selisih"}</span></div>
          <div><i className={o.status === "disetujui" ? "ok" : ""}>{o.status === "disetujui" ? "✓" : "3"}</i><b>Stok diperbarui</b><span>{o.status === "disetujui" ? "selesai" : o.status === "ditolak" ? "tidak diubah" : "setelah disetujui"}</span></div>
        </div>
        {o.alasanTolak && <p className="small">Alasan ditolak: “{o.alasanTolak}”</p>}
        {o.selisih.length > 0 && <h3>Yang beda</h3>}
        {o.selisih.map((s) => {
          const d = s.diLemari - s.menurutCatatan;
          return (
            <div key={s.noBatch + s.obat} className={`op-selisih ${d < 0 ? "kurang" : "lebih"}`}>
              <span className="between"><b>{s.obat}</b><b>{d < 0 ? "Kurang" : "Lebih"} {angka(Math.abs(d))} {s.satuan}</b></span>
              <span className="small">Catatan {angka(s.menurutCatatan)} · di lemari {angka(s.diLemari)} · batch {s.noBatch}{s.harga !== undefined ? ` · ${rp(Math.abs(d) * s.harga)}` : ""}</span>
              <span className="small"><span className="tag t-abu">{NAMA_ALASAN[s.alasan]}</span>{s.catatan ? ` “${s.catatan}”` : ""}</span>
            </div>);
        })}
        {cocok > 0 && <details><summary>Lihat {cocok} batch yang cocok</summary><ul>{o.cocok.map((c) => <li key={c.noBatch + c.obat}>{c.obat} {c.noBatch} <span className="tag t-ok">Cocok</span></li>)}</ul></details>}
        {o.status === "menunggu" && (bisaSetujui && !sendiri
          ? menolak ? (
            <div className="op-alasan"><label>Alasan menolak<input value={alasan} maxLength={MAKS_ALASAN_TOLAK} onChange={(e) => setAlasan(e.target.value)} /></label>
              <div className="row"><button type="button" className="btn" onClick={() => setMenolak(false)}>Batal</button>
                <button type="button" className="btn pri" disabled={sibuk || !alasan.trim()} onClick={() => putuskan(false)}>Tolak hasil</button></div></div>
          ) : <div className="row"><button type="button" className="btn pri" disabled={sibuk} onClick={() => putuskan(true)}>Setujui selisih</button>
            <button type="button" className="btn" onClick={() => setMenolak(true)}>Tolak</button></div>
          : <p className="small muted">{sendiri ? "Pengaju tidak bisa menyetujui hitungannya sendiri." : "Menunggu Keuangan menyetujui. Perawat tidak bisa menyetujui hitungannya sendiri."}</p>)}
        <Toast />
      </section>
    </div>
  );
}
