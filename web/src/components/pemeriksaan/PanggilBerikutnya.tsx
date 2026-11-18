"use client";
import { useRouter } from "next/navigation";
import type { BarisAntre } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { inisialNama } from "../../lib/pengaturan";
import type { TerakhirBerobat } from "../../server/pemeriksaan/halaman";
import { useBukaLaci } from "../shell/LaciProfil";
import { BarisTerakhir } from "./BarisTerakhir";
import { kirimPeriksa } from "./kirim";

/** Kartu BERIKUTNYA, atau Antrean kosong (pemeriksaan.md §3.4). */
export function PanggilBerikutnya({ berikut, terakhir, namaKode }: { berikut: BarisAntre | null; terakhir: TerakhirBerobat | null; namaKode: Readonly<Record<string, string>> }) {
  const router = useRouter();
  const buka = useBukaLaci();
  if (!berikut) return <section className="card"><h2>Antrean kosong</h2><p className="muted">Cari nama di atas atau pindai KTM bila ada yang datang.</p></section>;
  const { orang } = berikut;
  return (
    <section className="card st">
      <div className="small pm-tebal muted">BERIKUTNYA</div>
      <div className="pm-sp">
        <div className="pm-pasien">
          <span className="pm-ava">{inisialNama(orang.nama)}</span>
          <div><h2>{berikut.nomor} · {orang.jenis === "tamu" ? orang.nama : <button type="button" className="nama-profil" onClick={() => buka?.({ jenis: "orang", id: orang.nomorIdentitas, nama: orang.nama })}>{orang.nama}</button>}</h2>
            <div className="small muted">{berikut.keperluan} · menunggu {berikut.menit} menit · Kamar {orang.kamar ?? "—"} · {orang.unit}</div></div>
        </div>
        <button type="button" className="btn pri" onClick={async () => { if (await kirimPeriksa("panggil", { antrean_id: berikut.id })) { toast(`Memanggil ${berikut.nomor} · ${orang.nama}`); router.refresh(); } }}>Panggil {berikut.nomor}</button>
      </div>
      <div className="row">
        {orang.alergi.length ? <span className="tag t-merah">Alergi: {orang.alergi.join(", ")}</span> : <span className="tag t-ok">Alergi: tidak ada</span>}
        {orang.kronis.length > 0 && <span className="tag t-kuning">{orang.kronis.join(", ")}</span>}
      </div>
      {terakhir ? <BarisTerakhir terakhir={terakhir} namaKode={namaKode} /> : <div className="pm-ket">Belum pernah berobat ke UKK.</div>}
    </section>
  );
}
