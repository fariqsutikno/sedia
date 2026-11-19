import { bulanPendek, tambahHari, tglLengkap } from "../../lib/tanggal";
import { noPekan } from "../../lib/rumus/perkiraan";
import { ZONA_KLINIK } from "../../lib/zona";
import type { Sumber } from "../../server/perkiraan/sumber";

/** Mirrors worker app.JADWAL: job "perkiraan" jalan tiap malam 01.30. */
const JADWAL_TEKS = "diperbarui otomatis tiap malam";
const HARI_PER_PEKAN = 7;
const TAHUN_BULAN = (iso: string) => { const [t, b] = iso.split("-"); return `${bulanPendek(Number(b))} ${t}`; };
const HARI_BULAN = (iso: string) => { const [, b, h] = iso.split("-"); return `${Number(h)} ${bulanPendek(Number(b))}`; };
const SUMBER_RIWAYAT: Record<string, string> = { impor: "impor", contoh: "data contoh" };

const waktuKlinik = (d: Date) => {
  const tanggal = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(d);
  const jam = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).replace(":", ".");
  return `${tanggal} · ${jam}`;
};

export type MasukanPita = {
  mingguDepan: string[];
  dihitung: Sumber["dihitungPada"];
  awalData: string | null; akhirData: string | null; bulanData: number; kunjungan: number;
  sumber: Sumber;
};

export function PitaInfo({ p }: { p: MasukanPita }) {
  const awal = p.mingguDepan[0];
  const akhir = p.mingguDepan.at(-1)!;
  const akhirMinggu = tambahHari(akhir, HARI_PER_PEKAN - 1);
  const rentangData = p.awalData && p.akhirData ? `${TAHUN_BULAN(p.awalData)} – ${TAHUN_BULAN(tambahHari(p.akhirData, HARI_PER_PEKAN - 1))}` : null;
  const kunjungan = `${p.kunjungan.toLocaleString("id-ID")} kunjungan`;
  const musim = p.sumber.kejadian.find((k) => k.kode === "musim_hujan");
  const rentangKejadian = (k: { mulai: string; selesai: string }) => (k.mulai === k.selesai ? tglLengkap(k.mulai) : `${HARI_BULAN(k.mulai)} – ${tglLengkap(k.selesai)}`);
  return (
    <div className="pk-pita">
      <div>
        <span className="k">Yang diperkirakan</span>
        <b>Pekan {noPekan(awal)}–{noPekan(akhir)}</b>
        <span className="small muted">{HARI_BULAN(awal)} – {tglLengkap(akhirMinggu)} · {p.mingguDepan.length} pekan</span>
      </div>
      <div>
        <span className="k">Dihitung</span>
        <b>{p.dihitung ? waktuKlinik(p.dihitung) : "Belum pernah"}</b>
        <span className="small muted">{p.dihitung ? JADWAL_TEKS : "menunggu hitungan malam berikutnya"}</span>
      </div>
      <div>
        <span className="k">Belajar dari</span>
        <b>{rentangData ? `${rentangData} · ${Math.floor(p.bulanData)} bulan` : "Belum ada data"}</b>
        <span className="small muted">{kunjungan}</span>
      </div>
      <div>
        <span className="k">Ditambah</span>
        <b>Kalender &amp; musim</b>
        <details>
          <summary className="small">Rincian sumber</summary>
          <div className="mini"><span>Kunjungan UKK</span><span className="muted pk-kanan">{rentangData ? `${rentangData} · ${Math.floor(p.bulanData)} bulan · ` : ""}{kunjungan}</span></div>
          {p.sumber.riwayat.baris > 0 && (
            <div className="mini"><span>Riwayat</span><span className="muted pk-kanan">{p.sumber.riwayat.baris.toLocaleString("id-ID")} baris ({p.sumber.riwayat.sumber.map((s) => SUMBER_RIWAYAT[s] ?? s).join(", ")})</span></div>
          )}
          {p.sumber.pemakaian && (
            <div className="mini"><span>Pemakaian obat</span><span className="muted pk-kanan">{p.sumber.pemakaian.baris.toLocaleString("id-ID")} baris harian · {tglLengkap(p.sumber.pemakaian.awal)} – {tglLengkap(p.sumber.pemakaian.akhir)}</span></div>
          )}
          {p.sumber.kejadian.map((k) => (
            <div className="mini" key={`${k.nama}${k.mulai}`}><span>Kalender</span><span className="muted pk-kanan">{k.nama} · {rentangKejadian(k)}</span></div>
          ))}
          {p.sumber.jumlahKejadian === 0 && <div className="mini"><span>Kalender</span><span className="muted pk-kanan">tidak ada kejadian aktif</span></div>}
          {p.sumber.jumlahKejadian > p.sumber.kejadian.length && <div className="mini"><span /><span className="muted pk-kanan">dan {p.sumber.jumlahKejadian - p.sumber.kejadian.length} kejadian lain</span></div>}
          {musim && <div className="mini"><span>Musim</span><span className="muted pk-kanan">musim hujan di kalender; belum terbukti menambah ketepatan</span></div>}
        </details>
      </div>
    </div>
  );
}

