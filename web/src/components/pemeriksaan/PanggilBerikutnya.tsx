"use client";
import { useRouter } from "next/navigation";
import type { BarisAntre } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { kirimPeriksa } from "./kirim";

/** Kartu BERIKUTNYA, atau Antrean kosong (pemeriksaan.md §3.4). */
export function PanggilBerikutnya({ berikut }: { berikut: BarisAntre | null }) {
  const router = useRouter();
  if (!berikut) return <section className="card"><h2>Antrean kosong</h2><p className="muted">Cari nama di atas atau pindai KTM bila ada yang datang.</p></section>;
  const { orang } = berikut;
  return (
    <section className="card">
      <b className="small muted">BERIKUTNYA</b>
      <h2>{berikut.nomor} · {orang.nama}</h2>
      <p className="small muted">{berikut.keperluan} · menunggu {berikut.menit} menit · Kamar {orang.kamar ?? "—"} · {orang.unit}</p>
      <div className="chips">
        {orang.alergi.length ? <span className="tag t-merah">Alergi: {orang.alergi.join(", ")}</span> : <span className="tag t-ok">Alergi: tidak ada</span>}
        {orang.kronis.length > 0 && <span className="tag t-kuning">{orang.kronis.join(", ")}</span>}
      </div>
      <button type="button" className="btn pri" onClick={async () => { if (await kirimPeriksa("panggil", { antrean_id: berikut.id })) { toast(`Memanggil ${berikut.nomor} · ${orang.nama}`); router.refresh(); } }}>Panggil {berikut.nomor}</button>
    </section>
  );
}
