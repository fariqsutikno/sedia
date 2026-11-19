import { dasarKelompok, musimHujanBelumTerbukti, penyebabFaktor, rata, tambahanFaktor } from "../../lib/rumus/perkiraan";
import type { KelompokRingkas } from "../../server/perkiraan/ringkasan";

/** Mirrors worker faktor.AMBANG_BERUBAH: di bawah ini faktor dianggap stabil. */
const AMBANG_FAKTOR = 0.1;
const PERSEN = 100;
const lebarBatang = (v: number, maks: number) => `${maks > 0 ? Math.min(PERSEN, (Math.abs(v) / maks) * PERSEN) : 0}%`;
const tanda = (v: number) => (Math.round(v) === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(Math.round(v))}`);
const kelasTambah = (v: number) => (v >= 0 ? "naik" : "turun");
const warnaTambah = (v: number) => (v >= 0 ? "var(--danger)" : "var(--success)");

const adaFaktor = (k: KelompokRingkas) => Math.abs(k.faktor - 1) >= AMBANG_FAKTOR;
/** Faktor di bawah ambang dianggap stabil: tambahannya 0, bukan selisih kecil yang tampak seperti sebab. */
const tambahan = (k: KelompokRingkas) => (adaFaktor(k) ? tambahanFaktor(k.hitung!) : 0);
/** Penyebab untuk baris: kata penyebab dari worker, atau "tren" bila faktor berubah tanpa penyebab bernama. */
function penyebab(k: KelompokRingkas): string {
  if (!adaFaktor(k)) return "tidak ada faktor khusus";
  return penyebabFaktor(k.alasan)?.toLowerCase() ?? `tren ${k.faktor > 1 ? "naik" : "turun"} 12 pekan terakhir`;
}
const BelumTerbukti = ({ alasan }: { alasan: string }) => (musimHujanBelumTerbukti(alasan) ? <span className="tag t-kuning" title="Pengaruh musim hujan belum terbukti di data klinik ini; SEDIA tetap menampilkannya sebagai catatan.">belum terbukti</span> : null);

/** Semua penyakit: tambahan kunjungan per pekan akibat faktor, dari terbesar. */
export function TambahanSemua({ kelompok }: { kelompok: KelompokRingkas[] }) {
  const baris = kelompok.filter((k) => k.hitung).map((k) => ({ k, t: tambahan(k) })).sort((a, b) => b.t - a.t);
  const maks = Math.max(0, ...baris.map((b) => Math.abs(b.t)));
  return (
    <div>
      <h3>Tambahan kunjungan per pekan, menurut penyakit</h3>
      <div className="small muted">Dibanding biasanya · pilih penyakit di atas untuk rincian</div>
      {baris.map(({ k, t }) => (
        <div className="fak" key={k.id}>
          <span><b>{k.nama}</b> <span className="muted">· {penyebab(k)}</span> <BelumTerbukti alasan={k.alasan} /></span>
          <span className="b" style={{ width: lebarBatang(t, maks), background: warnaTambah(t) }} />
          <b className={kelasTambah(t)}>{tanda(t)}</b>
        </div>
      ))}
    </div>
  );
}

/** Satu penyakit: dasar + faktor = perkiraan rata-rata 4 pekan. */
export function KenapaNaik({ k }: { k: KelompokRingkas }) {
  const h = k.hitung!;
  const dasar = dasarKelompok(h);
  const tambah = tambahan(k);
  const total = Math.round(rata(h.depan));
  const maks = Math.max(dasar, Math.abs(tambah));
  const judul = total > Math.round(dasar) ? "Kenapa naik?" : total < Math.round(dasar) ? "Kenapa turun?" : "Kenapa segini?";
  return (
    <div>
      <h3>{judul}</h3>
      <div className="small muted">Rata-rata per pekan, {h.depan.length} pekan ke depan</div>
      <div className="fak"><span>Tanpa faktor khusus</span><span className="b" style={{ width: lebarBatang(dasar, maks), background: "#BFD3F2" }} /><b>{Math.round(dasar)}</b></div>
      {adaFaktor(k) && (
        <div className="fak">
          <span>{penyebabFaktor(k.alasan) ?? `Tren ${k.faktor > 1 ? "naik" : "turun"}`} <BelumTerbukti alasan={k.alasan} /></span>
          <span className="b" style={{ width: lebarBatang(tambah, maks), background: warnaTambah(tambah) }} />
          <b className={kelasTambah(tambah)}>{tanda(tambah)}</b>
        </div>
      )}
      <div className="fak total"><span>Perkiraan</span><span /><b>{total}</b></div>
      {k.cara && <div className="small muted" style={{ marginTop: 6 }}>Ditebak dengan cara <b>{k.cara.toLowerCase()}</b>, yang dipilih SEDIA setelah diuji pada data lama.</div>}
    </div>
  );
}
