"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angka, rp } from "../../lib/format";
import { MAKS_ALASAN_TOLAK, NAMA_ALASAN, NAMA_LINGKUP, NAMA_STATUS_OPNAME } from "../../lib/opname";
import { rpBertanda } from "../../lib/rumus/opname";
import { tglLengkap } from "../../lib/tanggal";
import type { OpnameTampil } from "../../server/stok/opname"; // type only
import { kirimKe, toast } from "../belanja/kirim";
import { NamaProfil } from "../shell/LaciProfil";
import { Toast } from "../belanja/Toast";

/** "31 Okt 15.05": tanggal tanpa tahun + jam, untuk tahap di alur. */
const tglJam = (tanggal: string, jam: string) => `${tglLengkap(tanggal).replace(/ \d{4}$/, "")} ${jam}`;

const CHIP_STATUS = { menunggu: "t-kuning", disetujui: "t-ok", ditolak: "t-merah" } as const;

export function RiwayatOpname({ riwayat, awalId, bisaSetujui, penggunaId }: { riwayat: OpnameTampil[]; awalId?: string; bisaSetujui: boolean; penggunaId: string }) {
  const router = useRouter();
  const [pilihan, setPilihan] = useState(awalId);
  const [buka, setBuka] = useState(awalId !== undefined);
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

  if (!o) return <section className="card"><h2>Riwayat opname</h2><p className="mut">Belum ada opname.</p></section>;
  const cocok = o.cocok.length;
  const sendiri = o.pengajuId === penggunaId;
  const status = o.status;
  return (
    <div className="op-riwayat">
      <section className="card st" aria-label="Riwayat opname"><h2>Riwayat opname</h2>
        <div className="st8">{riwayat.map((x) => (
          <button key={x.id} type="button" className="op-rcard" aria-current={x.id === o.id} onClick={() => { setPilihan(x.id); setBuka(true); setMenolak(false); }}>
            <span className="sp"><b>{x.judul}</b><span className={`tag ${CHIP_STATUS[x.status]}`}>{NAMA_STATUS_OPNAME[x.status]}</span></span>
            <span className="kecil mut">{tglLengkap(x.tanggal)} · {NAMA_LINGKUP[x.lingkup]} · {x.jumlahBatch} batch</span>
            <span className="kecil">{x.selisih.length ? `${x.selisih.length} selisih${x.nilaiSelisih !== undefined ? ` · ${rpBertanda(x.nilaiSelisih)}` : ""}` : "Semua cocok"}</span>
          </button>))}</div>
      </section>
      {buka && <div className="tirai" onClick={() => setBuka(false)} />}
      <aside className={`op-detail${buka ? " buka" : ""}`} aria-label={`Detail ${o.judul}`}>
        <div className="card st">
          <div className="sp op-kepala-detail">
            <div><h2>{o.judul}</h2><div className="kecil mut">{tglLengkap(o.tanggal)} · {o.jam} · {NAMA_LINGKUP[o.lingkup]}</div></div>
            <button type="button" className="btn sm op-tutup" onClick={() => setBuka(false)}>Tutup</button>
          </div>
          <div className="op-ringkas">{o.selisih.length
            ? <>Dari {o.jumlahBatch} batch, <b>{cocok} cocok</b> dan <b>{o.selisih.length} beda</b>. {o.nilaiSelisih !== undefined && o.nilaiSelisih !== 0 && `Nilai obat ${o.nilaiSelisih < 0 ? "berkurang" : "bertambah"} ${rp(Math.abs(o.nilaiSelisih))}.`}</>
            : <>Semua {o.jumlahBatch} batch cocok dengan catatan.</>}</div>
          <div className="op-alur" aria-label="Tahap">
            <div className="ok"><i>✓</i><b>Dihitung</b><span className="mut">{o.pengaju}<br />{tglJam(o.tanggal, o.jam)}</span></div>
            <div className={status === "menunggu" ? "kini" : status === "ditolak" ? "tolak" : "ok"}><i>{status === "menunggu" ? "2" : status === "ditolak" ? "✕" : "✓"}</i>
              <b>{status === "menunggu" ? "Menunggu" : status === "ditolak" ? "Ditolak" : "Disetujui"}</b>
              <span className="mut">{status === "menunggu" ? "Keuangan" : o.diputuskanOleh ? <>{o.diputuskanOleh}{o.diputuskanPada && <><br />{tglJam(...(o.diputuskanPada.split(" ") as [string, string]))}</>}</> : "Tanpa selisih"}</span></div>
            <div className={status === "disetujui" ? "ok" : ""}><i>{status === "disetujui" ? "✓" : "3"}</i><b>Stok diperbarui</b><span className="mut">{status === "disetujui" ? "selesai" : status === "ditolak" ? "tidak diubah" : "setelah disetujui"}</span></div>
          </div>
          {o.alasanTolak && <p className="kecil">Alasan ditolak: “{o.alasanTolak}”</p>}
          {o.selisih.length > 0 && <div className="st8"><h3>Yang beda</h3>
            {o.selisih.map((s) => {
              const d = s.diLemari - s.menurutCatatan;
              return (
                <div key={s.noBatch + s.obat} className={`op-sel ${d < 0 ? "kurang" : "lebih"}`}>
                  <div className="sp"><b><NamaProfil jenis="obat" id={s.obatId}>{s.obat}</NamaProfil></b><span className="op-sel-besar">{d < 0 ? "Kurang" : "Lebih"} {angka(Math.abs(d))} {s.satuan}</span></div>
                  <div className="kecil">Catatan {angka(s.menurutCatatan)} · di lemari {angka(s.diLemari)} · batch {s.noBatch}{s.harga !== undefined ? ` · ${rp(Math.abs(d) * s.harga)}` : ""}</div>
                  <div><span className="tag t-abu">{NAMA_ALASAN[s.alasan]}</span>{s.catatan && <> <span className="kecil">“{s.catatan}”</span></>}</div>
                </div>);
            })}</div>}
          {cocok > 0 && <details><summary>Lihat {cocok} batch yang cocok</summary>{o.cocok.map((c) => <div key={c.noBatch + c.obat} className="mini"><span>{c.obat} <span className="mut">{c.noBatch}</span></span><span className="tag t-ok">Cocok</span></div>)}</details>}
          {status === "menunggu" && (bisaSetujui && !sendiri
            ? menolak ? (
              <div className="st8"><label className="kecil mut" htmlFor="alasan-tolak">Alasan menolak</label><input id="alasan-tolak" value={alasan} maxLength={MAKS_ALASAN_TOLAK} onChange={(e) => setAlasan(e.target.value)} />
                <div className="row"><button type="button" className="btn" onClick={() => setMenolak(false)}>Batal</button>
                  <button type="button" className="btn pri" disabled={sibuk || !alasan.trim()} onClick={() => putuskan(false)}>Tolak hasil</button></div></div>
            ) : <div className="row"><button type="button" className="btn pri" disabled={sibuk} onClick={() => putuskan(true)}>Setujui selisih</button>
              <button type="button" className="btn" onClick={() => setMenolak(true)}>Tolak</button></div>
            : <div className="kecil mut">{sendiri ? "Pengaju tidak bisa menyetujui hitungannya sendiri." : "Menunggu Keuangan menyetujui. Perawat tidak bisa menyetujui hitungannya sendiri."}</div>)}
          <Toast />
        </div>
      </aside>
    </div>
  );
}
