"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { HasilCari } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { kirimPeriksa } from "./kirim";
import { useHasilCari } from "./useHasilCari";

const HASIL_TEMAN_MAKS = 5;

function Pilih({ judul, nilai, setNilai, lain, tampilAlergi }: { judul: string; nilai: HasilCari | null; setNilai: (h: HasilCari | null) => void; lain: string | null; tampilAlergi: boolean }) {
  const [q, setQ] = useState("");
  const hasil = (useHasilCari(q) ?? []).filter((h) => h.jenis === "mahasiswi" && h.pasienId !== lain).slice(0, HASIL_TEMAN_MAKS);
  return (
    <div className="field"><label>{judul}</label>
      {nilai ? (
        <div className="pm-wl"><div className="pm-sp"><span><b>{nilai.nama}</b><br /><span className="small muted">{nilai.nomorIdentitas} · Kamar {nilai.kamar ?? "—"}{tampilAlergi && nilai.adaAlergi && <> · <b className="pm-merah">ada alergi</b></>}</span></span>
          <button type="button" className="btn sm" onClick={() => setNilai(null)}>Ganti</button></div></div>
      ) : (
        <>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, NIM, atau kamar…" aria-label={`Cari ${judul.toLowerCase()}`} autoComplete="off" />
          {hasil.map((h) => <button key={h.pasienId} type="button" className="pm-teman" onClick={() => setNilai(h)}><span>{h.nama}</span><span className="small muted">{h.nomorIdentitas} · {h.kamar}</span></button>)}
        </>
      )}
    </div>
  );
}

/** Obat diambilkan teman (pemeriksaan.md §5.4). `awal` = yang sakit bila dibuka dari baris hasil cari. */
export function DialogWakil({ awal, tutup }: { awal: HasilCari | null; tutup: () => void }) {
  const router = useRouter();
  const [sakit, setSakit] = useState<HasilCari | null>(awal);
  const [pengambil, setPengambil] = useState<HasilCari | null>(null);
  async function mulai() {
    if (!sakit || !pengambil) return;
    if (await kirimPeriksa("wakil", { pasien_id: sakit.pasienId, pengambil_id: pengambil.pasienId })) { toast(`${sakit.nama}: obat diambilkan ${pengambil.nama}.`); tutup(); router.refresh(); }
  }
  return (
    <div className="modal-bg"><div className="modal" role="dialog" aria-modal="true" aria-label="Obat diambilkan teman">
      <h2>Obat diambilkan teman</h2><p className="small muted pm-ket-nol">Hanya obat bebas, paling banyak 6 per obat, tanpa surat.</p>
      <Pilih judul="Yang sakit" nilai={sakit} setNilai={setSakit} lain={pengambil?.pasienId ?? null} tampilAlergi />
      <Pilih judul="Yang mengambil" nilai={pengambil} setNilai={setPengambil} lain={sakit?.pasienId ?? null} tampilAlergi={false} />
      <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={tutup}>Tutup</button>
        <button type="button" className="btn pri" disabled={!sakit || !pengambil} onClick={mulai}>Mulai</button></div>
    </div></div>
  );
}
