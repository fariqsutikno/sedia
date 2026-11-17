"use client";
import { useRouter } from "next/navigation";
import { BATAS_ANTRE_LAMA_MENIT } from "../../lib/rumus/beranda";
import { tanpaAwalan } from "../../lib/rumus/pemeriksaan";
import type { BarisAntre } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { kirimPeriksa } from "../pemeriksaan/kirim";

/** Kartu Antrean (beranda.md §3.4): nomor teratas besar, tombol Panggil memanggil lalu membuka Pemeriksaan. */
export function KartuAntrean({ antrean }: { antrean: BarisAntre[] }) {
  const router = useRouter();
  const [depan, ...sisa] = antrean;
  async function panggil() {
    if (!depan) return;
    if (await kirimPeriksa("panggil", { antrean_id: depan.id })) { toast(`Memanggil ${depan.nomor} · ${depan.orang.nama}`); router.push("/pemeriksaan"); }
  }
  return (
    <section className="card" aria-label="Antrean">
      <div className="between"><h2>Antrean</h2><span className="chip c-info">{antrean.length} menunggu</span></div>
      {depan ? (
        <>
          <div className="br-depan">
            <span className="br-nomor">{tanpaAwalan(depan.nomor)}</span>
            <div><span className="small muted">Berikutnya</span><div className="br-nama">{depan.orang.nama}</div><span className="small muted">{depan.keperluan} · menunggu {depan.menit} mnt</span></div>
          </div>
          <button type="button" className="btn pri" onClick={panggil}>Panggil {depan.nomor}</button>
          {sisa.length > 0 && <>
            <div className="small muted br-atas">Sesudahnya</div>
            <div className="br-bulat">{sisa.map((b) => <span key={b.id} className={b.menit > BATAS_ANTRE_LAMA_MENIT ? "lama" : ""} title={`${b.nomor} · ${b.orang.nama} · ${b.menit} mnt`}>{tanpaAwalan(b.nomor)}</span>)}</div>
            <p className="small muted">Kuning = menunggu lebih dari {BATAS_ANTRE_LAMA_MENIT} menit</p></>}
        </>
      ) : (
        <><p className="muted">Antrean kosong.</p><button type="button" className="btn pri" disabled>Panggil berikutnya</button></>
      )}
    </section>
  );
}
