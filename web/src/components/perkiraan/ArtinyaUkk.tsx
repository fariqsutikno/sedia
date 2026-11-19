import Link from "next/link";
import { angka, rp } from "../../lib/format";
import { JARAK_BELANJA_HARI } from "../../lib/rumus/pesan";
import { HARI_SEBARAN_PENUH, type Sebaran } from "../../lib/rumus/perkiraanSebaran";
import type { Gabungan } from "../../lib/rumus/perkiraan";
import type { BarisObat, KebutuhanObat } from "../../server/perkiraan/kebutuhan";

/** Stok yang cukup kurang dari ini: tag merah (mendesak); selain itu kuning. */
const HARI_MENDESAK = 14;
/** Naik lebih dari ini dari biasanya: usul buka UKK lebih awal (PRD §8.1). */
const RASIO_BUKA_AWAL = 1.15;
const PERSEN = 100;

const BarisKurang = ({ b }: { b: BarisObat }) => (
  <div className="pk-orow">
    <span>
      <b>{b.nama}</b><br />
      <span className="small muted">Butuh ±{angka(b.kebutuhan.butuh)} · sisa {angka(b.stok)} {b.satuan} (cukup {b.kebutuhan.cukupHari} hari)</span>
    </span>
    <span className={`tag ${b.kebutuhan.cukupHari < HARI_MENDESAK ? "t-merah" : "t-kuning"}`}>Kurang {angka(b.kebutuhan.kurang)}</span>
  </div>
);

/** Antrean: hari paling ramai menurut kunjungan nyata × perkiraan pekan depan. Hanya bila sebaran cukup. */
function Antrean({ g, sebaran }: { g: Gabungan; sebaran: Sebaran }) {
  const hari = sebaran.hari.indexOf(Math.max(...sebaran.hari));
  const perkiraan = Math.round((g.depan[0] * sebaran.hari[hari]) / PERSEN);
  return (
    <div className="st8">
      <h3>Antrean</h3>
      <div className="small">
        Hari paling ramai biasanya <b>{HARI_SEBARAN_PENUH[hari]}</b> ({sebaran.hari[hari]}% kunjungan): pekan depan diperkirakan <b>±{perkiraan} pasien</b>.{" "}
        {g.depan[0] > g.dasar * RASIO_BUKA_AWAL ? "Pertimbangkan buka UKK 30 menit lebih awal." : "Masih wajar."}
      </div>
    </div>
  );
}

export function ArtinyaUkk({ nama, k, g, sebaran, perawat }: { nama: string; k: KebutuhanObat; g: Gabungan; sebaran: Sebaran | null; perawat: boolean }) {
  const dihitung = k.kurang.length + k.cukup.length;
  return (
    <div className="card st">
      <div>
        <div className="sp"><h2>Artinya untuk UKK</h2><span className="tag t-ai">✦ SEDIA</span></div>
        <div className="small muted">{nama} · sampai belanja berikutnya (±{JARAK_BELANJA_HARI} hari)</div>
      </div>
      <div className="st8">
        <h3>Obat</h3>
        {k.kurang.map((b) => <BarisKurang key={b.obatId} b={b} />)}
        {dihitung === 0 && <div className="small muted">Belum ada obat di kelompok ini yang bisa dihitung.</div>}
        {dihitung > 0 && k.kurang.length === 0 && <div className="small muted">Semua obat cukup.</div>}
        {k.cukup.length > 0 && (
          <details className="pk-det">
            <summary>{k.cukup.length} obat cukup</summary>
            {k.cukup.map((b) => <div className="mini" key={b.obatId}><span>{b.nama}</span><span className="muted">cukup {b.kebutuhan.cukupHari} hari</span></div>)}
          </details>
        )}
        {k.keras.length > 0 && <div className="small muted">{k.keras.join(", ")} tidak dihitung: obat keras, belum ada pelimpahan dokter.</div>}
        {k.tanpaPemakaian > 0 && <div className="small muted">{k.tanpaPemakaian} obat belum punya riwayat pemakaian 90 hari, jadi belum dihitung.</div>}
        {k.kurang.length > 0 && (
          <div className="ai st8">
            <div className="lbl">SEDIA ✦</div>
            <div>
              {k.nilaiBelanja > 0 ? <>Perkiraan belanja <b>{rp(k.nilaiBelanja)}</b> untuk {k.kurang.length} obat.</> : <>{k.kurang.length} obat perlu dibeli (harga belum tercatat).</>}
              {k.adaDiBelanja > 0 && <> {k.adaDiBelanja} dari obat ini juga sudah disarankan di halaman Belanja.</>}
            </div>
            <Link className="btn pri" href="/belanja">Buka Belanja ›</Link>
          </div>
        )}
      </div>
      {perawat && sebaran && <Antrean g={g} sebaran={sebaran} />}
    </div>
  );
}
