import Link from "next/link";
import { penyebabFaktor, perubahanDariPekanLalu, persenTeks, type Gabungan } from "../../lib/rumus/perkiraan";
import type { KelompokRingkas } from "../../server/perkiraan/ringkasan";
import { GrafikPerkiraan } from "./GrafikPerkiraan";
import { KartuPenyakit } from "./KartuPenyakit";
import { KotakRingkas } from "./KotakRingkas";
import { LencanaMode } from "./LencanaMode";
import { KenapaNaik, TambahanSemua } from "./RincianFaktor";

type Masukan = {
  g: Gabungan;
  semua: KelompokRingkas[];
  /** Kelompok yang dipilih lewat ?kelompok=; undefined = semua penyakit. */
  terpilih: KelompokRingkas | undefined;
  daftar: KelompokRingkas[];
  mingguNyata: string[]; mingguDepan: string[];
  bulanData: number;
};

/** Kalimat ringkas semua penyakit: angka pekan depan dan penyakit yang paling naik beserta penyebabnya. */
function kalimatSemua(g: Gabungan, daftar: KelompokRingkas[]): string {
  const naik = daftar.map((k) => ({ k, n: perubahanDariPekanLalu(k.hitung!.nyata, k.hitung!.depan) })).sort((a, b) => b.n - a.n)[0];
  const awal = `Pekan depan diperkirakan ±${Math.round(g.depan[0])} kunjungan, ${persenTeks(perubahanDariPekanLalu(g.nyata, g.depan))} dari pekan lalu.`;
  if (!naik || naik.n <= 0) return awal;
  const sebab = penyebabFaktor(naik.k.alasan)?.toLowerCase();
  return `${awal} Kenaikan terbesar: ${naik.k.nama} ${persenTeks(naik.n)}${sebab ? ` karena ${sebab}` : ""}.`;
}

export function KartuPrediksi({ g, semua, terpilih, daftar, mingguNyata, mingguDepan, bulanData }: Masukan) {
  const kasar = daftar.some((k) => k.kasar);
  const rentang = `Minggu depan biasanya ${Math.round(g.bawah[0])}–${Math.round(g.atas[0])} pasien.`;
  return (
    <div className="card st pk-kartu">
      <div className="ai">
        <div className="lbl">PERKIRAAN SEDIA · 4 MINGGU KE DEPAN</div>
        <div style={{ fontSize: 16, marginTop: 4 }}>
          {terpilih ? (terpilih.faktor > 1 ? <b>{terpilih.alasan}.</b> : `${terpilih.alasan}.`) : kalimatSemua(g, daftar)} {rentang}{kasar && " (perkiraan kasar)"}
          {terpilih && <LencanaMode mode={terpilih.mode} />}
        </div>
        <div className="small muted" style={{ marginTop: 4 }}>Dasar: {bulanData} bulan data klinik + kalender kejadian. Model terpilih lewat uji ulang data lama.</div>
      </div>
      <div className="sp">
        <div className="small muted">Pilih penyakit · angka = perkiraan pekan depan</div>
        {terpilih && <Link className="btn sm" href="/perkiraan" scroll={false}>‹ Semua penyakit</Link>}
      </div>
      <KartuPenyakit kelompok={semua} dipilih={terpilih?.id} />
      <div>
        <div className="sp">
          <h2>{g.nama} per pekan</h2>
          <div className="pk-leg">
            <span><i className="ln" style={{ borderColor: "#1F6FEB" }} />Nyata</span>
            <span><i className="ln" style={{ borderColor: "#0F9486", borderTopStyle: "dashed" }} />Tebakan SEDIA</span>
            <span><i className="kotak" style={{ background: "#D3F0EC" }} />Rentang biasa</span>
          </div>
        </div>
        <GrafikPerkiraan d={{ nama: g.nama, mingguNyata, mingguDepan, nyata: g.nyata, tebak: g.tebak, depan: g.depan, bawah: g.bawah, atas: g.atas }} />
      </div>
      <KotakRingkas g={g} mingguDepan={mingguDepan} />
      {terpilih ? <KenapaNaik k={terpilih} /> : <TambahanSemua kelompok={daftar} />}
    </div>
  );
}
