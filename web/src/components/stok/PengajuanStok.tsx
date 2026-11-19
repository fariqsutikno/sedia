"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angka, rp } from "../../lib/format";
import { MAKS_ALASAN_TOLAK, NAMA_ALASAN, NAMA_JENIS_PENGAJUAN, NAMA_STATUS_OPNAME } from "../../lib/opname";
import { kirimKe } from "../belanja/kirim";
import type { PengajuanTampil } from "../../server/stok/pengajuan"; // type only
import { tglLengkap } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";

/** "19 Nov 07.56" dari "2026-11-19 07.56". */
const tglJam = (waktu: string) => { const [tanggal, jam] = waktu.split(" "); return `${tglLengkap(tanggal).replace(/ \d{4}$/, "")} ${jam}`; };

const CHIP_STATUS = { menunggu: "t-kuning", disetujui: "t-ok", ditolak: "t-merah" } as const;

function Kartu({ p, bisaSetujui, penggunaId }: { p: PengajuanTampil; bisaSetujui: boolean; penggunaId: string }) {
  const router = useRouter();
  const [menolak, setMenolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const sendiri = p.pengajuId === penggunaId;

  async function putuskan(setuju: boolean) {
    setSibuk(true); setGalat(null);
    const h = await kirimKe("/api/v1/stok/putuskan", { pengajuan_id: p.id, putusan: setuju ? "setujui" : "tolak", alasan });
    setSibuk(false);
    if (!h.ok) { setGalat(h.pesan); return; }
    router.refresh();
  }

  const isi = p.jenis === "rusak"
    ? `${angka(p.jumlah)} ${p.satuan} rusak dari ${angka(p.menurutCatatan)}`
    : `${p.selisih < 0 ? "Kurang" : "Lebih"} ${angka(Math.abs(p.selisih))} ${p.satuan}: catatan ${angka(p.menurutCatatan)}, di lemari ${angka(p.jumlah)}`;
  return (
    <div className={`ps-kartu ${p.jenis === "rusak" || p.selisih < 0 ? "kurang" : "lebih"}`}>
      <div className="sp"><b>{NAMA_JENIS_PENGAJUAN[p.jenis]} · <NamaProfil jenis="obat" id={p.obatId}>{p.obat}</NamaProfil></b><span className={`tag ${CHIP_STATUS[p.status]}`}>{NAMA_STATUS_OPNAME[p.status]}</span></div>
      <div className="kecil">{isi} · batch {p.noBatch}{p.nilai !== undefined ? ` · ${rp(p.nilai)}${p.jenis === "rusak" ? " terbuang" : ""}` : ""}</div>
      <div><span className="tag t-abu">{NAMA_ALASAN[p.alasan]}</span>{p.catatan && <> <span className="kecil">“{p.catatan}”</span></>}</div>
      <div className="kecil mut">Diajukan {p.pengaju} · {tglJam(p.waktu)}{p.diputuskanOleh ? ` · diputuskan ${p.diputuskanOleh}` : ""}</div>
      {p.alasanTolak && <div className="kecil">Alasan ditolak: “{p.alasanTolak}”</div>}
      {p.status === "menunggu" && (bisaSetujui && !sendiri ? (
        menolak ? (
          <form className="st8" onSubmit={(e) => { e.preventDefault(); if (alasan.trim()) void putuskan(false); }}>
            <label className="kecil mut" htmlFor={`tolak-${p.id}`}>Alasan menolak</label>
            <input id={`tolak-${p.id}`} value={alasan} maxLength={MAKS_ALASAN_TOLAK} autoFocus onChange={(e) => setAlasan(e.target.value)} />
            <div className="row"><button type="button" className="btn" onClick={() => setMenolak(false)}>Batal</button>
              <button type="submit" className="btn pri" disabled={sibuk || !alasan.trim()}>Tolak pengajuan</button>
              {!alasan.trim() && <span className="kecil mut">Tulis alasan menolak dulu.</span>}</div>
          </form>
        ) : <div className="row"><button type="button" className="btn pri" disabled={sibuk} onClick={() => putuskan(true)}>Setujui</button><button type="button" className="btn" onClick={() => setMenolak(true)}>Tolak</button></div>
      ) : <div className="kecil mut">{sendiri ? "Pengaju tidak bisa menyetujui pengajuannya sendiri." : "Menunggu Keuangan menyetujui. Perawat tidak bisa menyetujui pengajuannya sendiri."}</div>)}
      {galat && <p className="note n-bad" role="alert">{galat}</p>}
    </div>
  );
}

/** Pengajuan Lapor rusak / ED dan Koreksi jumlah: Keuangan menyetujui di sini. Tidak tampil bila belum ada. */
export function PengajuanStok({ daftar, bisaSetujui, penggunaId }: { daftar: PengajuanTampil[]; bisaSetujui: boolean; penggunaId: string }) {
  if (daftar.length === 0) return null;
  const menunggu = daftar.filter((p) => p.status === "menunggu");
  const selesai = daftar.filter((p) => p.status !== "menunggu");
  return (
    <section className="card st ps-bagian" aria-label="Pengajuan stok">
      <h2>Pengajuan rusak dan koreksi{menunggu.length > 0 && <span className="n"> · {menunggu.length} menunggu</span>}</h2>
      {menunggu.length === 0 && <p className="mut small">Tidak ada yang menunggu persetujuan.</p>}
      {menunggu.map((p) => <Kartu key={p.id} p={p} bisaSetujui={bisaSetujui} penggunaId={penggunaId} />)}
      {selesai.length > 0 && <details><summary>Sudah diputuskan ({selesai.length})</summary>{selesai.map((p) => <Kartu key={p.id} p={p} bisaSetujui={bisaSetujui} penggunaId={penggunaId} />)}</details>}
    </section>
  );
}
