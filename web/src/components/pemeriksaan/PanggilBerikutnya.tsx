"use client";
import { useRouter } from "next/navigation";
import type { BarisAntre } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { inisialNama } from "../../lib/pengaturan";
import { kirimPeriksa } from "./kirim";

/** Kartu BERIKUTNYA, atau Antrean kosong (pemeriksaan.md §3.4). */
export function PanggilBerikutnya({ berikut }: { berikut: BarisAntre | null }) {
  const router = useRouter();
  if (!berikut) return <section className="card kosong"><h2>Antrean kosong</h2><p className="muted">Cari nama di atas atau pindai KTM bila ada yang datang.</p></section>;
  const { orang } = berikut;
  return (
    <section className="card st">
      <div className="small pm-tebal muted">BERIKUTNYA</div>
      <div className="pm-sp">
        <div className="pm-pasien">
          <span className="pm-ava">{inisialNama(orang.nama)}</span>
          <div><h2>{berikut.nomor} · {orang.nama}</h2>
            <div className="small muted">{berikut.keperluan} · menunggu {berikut.menit} menit · Kamar {orang.kamar ?? "—"} · {orang.unit}</div></div>
        </div>
        <button type="button" className="btn pri" onClick={async () => { if (await kirimPeriksa("panggil", { antrean_id: berikut.id })) { toast(`Memanggil ${berikut.nomor} · ${orang.nama}`); router.refresh(); } }}>Panggil {berikut.nomor}</button>
      </div>
      <div className="row">
        {orang.alergi.length ? <span className="tag t-merah">Alergi: {orang.alergi.join(", ")}</span> : <span className="tag t-ok">Alergi: tidak ada</span>}
        {orang.kronis.length > 0 && <span className="tag t-kuning">{orang.kronis.join(", ")}</span>}
      </div>
    </section>
  );
}
