import { labelPekan, MINGGU_PANAS, noPekan, tingkatPanas, yangMenonjol } from "../../lib/rumus/perkiraan";
import { HARI_SEBARAN, HARI_SEBARAN_PENUH, MIN_KUNJUNGAN_SEBARAN, MIN_ORANG_TAMPIL, type Sebaran } from "../../lib/rumus/perkiraanSebaran";
import type { KelompokRingkas } from "../../server/perkiraan/ringkasan";

// Lima tingkat satu warna biru, terang ke gelap (prototipe RAMP); teks putih di dua tingkat tergelap.
export const RAMP_BIRU = ["#E6F0FF", "#B5CEF8", "#6FA3F5", "#1F6FEB", "#1553B8"];
const TINGKAT_TEKS_PUTIH = 3;
export const warnaSel = (tingkat: number) => ({ background: RAMP_BIRU[tingkat], color: tingkat >= TINGKAT_TEKS_PUTIH ? "#fff" : "var(--ink)" });
export const LegendaPanas = ({ kiri, kanan }: { kiri: string; kanan: string }) => (
  <div className="pk-legpanas"><span>{kiri}</span>{RAMP_BIRU.map((c) => <i key={c} style={{ background: c }} />)}<span>{kanan}</span></div>
);

const PERSEN_PENUH = 100;
/** Panjang batang = nilai ÷ nilai terbesar di kelompoknya; yang terbesar biru, lainnya biru muda. */
const Batang = ({ label, persen, maks }: { label: string; persen: number; maks: number }) => (
  <div className="pk-asr"><span>{label}</span><span className="b" style={{ width: `${maks > 0 ? (persen / maks) * PERSEN_PENUH : 0}%`, ...(persen < maks ? { background: "#BFD3F2" } : {}) }} /><b>{persen}%</b></div>
);

/** Peta panas 8 pekan × penyakit. Tiap baris dibandingkan dengan dirinya sendiri. */
function PetaPanas({ daftar, minggu }: { daftar: KelompokRingkas[]; minggu: string[] }) {
  const pekan = minggu.slice(-MINGGU_PANAS);
  const baris = daftar.map((k) => ({ nama: k.nama, nilai: k.hitung!.nyata.slice(-MINGGU_PANAS) }));
  const menonjol = yangMenonjol(baris, pekan);
  return (
    <>
      <div className="pk-gulir">
        <table className="pk-hm">
          <thead><tr><td />{pekan.map((m) => <th key={m} scope="col" title={labelPekan(m)}>{noPekan(m)}</th>)}</tr></thead>
          <tbody>
            {baris.map(({ nama, nilai }) => {
              const ada = nilai.filter((v): v is number => v !== null);
              const [rendah, tinggi] = [Math.min(...ada), Math.max(...ada)];
              return (
                <tr key={nama}>
                  <th scope="row">{nama}</th>
                  {nilai.map((n, j) => n === null
                    ? <td key={pekan[j]} className="kosong" title={`${nama}, ${labelPekan(pekan[j])}: belum tercatat`}>—</td>
                    : <td key={pekan[j]} style={warnaSel(tingkatPanas(n, rendah, tinggi))} title={`${nama}, ${labelPekan(pekan[j])}: ${n} kunjungan`}>{n}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <LegendaPanas kiri="sepi" kanan="ramai" />
      <div className="small">
        {menonjol.length
          ? <>Yang menonjol: {menonjol.map((m, i) => <span key={m.nama}>{i > 0 && "; "}<b>{m.nama.toLowerCase()}</b> {m.teks}</span>)}.</>
          : "Yang menonjol: tidak ada. Semua penyakit bergerak di sekitar biasanya."}
      </div>
    </>
  );
}

/** Bacaan dari aturan atas agregat; tidak ada kalimat tetap. */
function bacaan(s: Sebaran): string {
  const puncak = s.hari.indexOf(Math.max(...s.hari));
  const bagian = [`Paling ramai hari ${HARI_SEBARAN_PENUH[puncak]} (${s.hari[puncak]}% kunjungan).`];
  const angkatan = s.angkatan.filter((a) => /^\d{4}$/.test(a.label)).sort((a, b) => b.persen - a.persen)[0];
  if (angkatan) bagian.push(`Angkatan ${angkatan.label} paling banyak (${angkatan.persen}%).`);
  if (s.berulang !== null) bagian.push(`${s.berulang} orang datang lagi dalam 30 hari.`);
  return bagian.join(" ");
}

function BacaSebaran({ s }: { s: Sebaran | null }) {
  if (!s) return <div className="small muted">Kunjungan 8 pekan terakhir belum cukup (kurang dari {MIN_KUNJUNGAN_SEBARAN}) untuk membaca angkatan dan hari datang dengan adil.</div>;
  const hariTertinggi = Math.max(...s.hari);
  const angkaTertinggi = Math.max(...s.angkatan.map((a) => a.persen));
  return (
    <>
      <div className="pk-mini3">
        <div><h3>Angkatan</h3><div className="small muted">% kunjungan</div>{s.angkatan.map((a) => <Batang key={a.label} label={a.label} persen={a.persen} maks={angkaTertinggi} />)}</div>
        <div><h3>Hari datang</h3><div className="small muted">% kunjungan</div>{HARI_SEBARAN.map((h, i) => <Batang key={h} label={h} persen={s.hari[i]} maks={hariTertinggi} />)}</div>
        <div>
          <h3>Datang berulang</h3><div className="small muted">≥2× dalam 30 hari</div>
          {s.berulang === null
            ? <div className="small" style={{ marginTop: 4 }}>Kurang dari {MIN_ORANG_TAMPIL} orang, tidak ditampilkan.</div>
            : <><div className="pk-besar">{s.berulang}</div><div className="small">orang</div></>}
        </div>
      </div>
      <div className="ai"><div className="lbl">SEDIA ✦ · BACAAN</div>{bacaan(s)}</div>
    </>
  );
}

export function Analisis({ daftar, terpilih, mingguNyata, sebaran }: { daftar: KelompokRingkas[]; terpilih: KelompokRingkas | undefined; mingguNyata: string[]; sebaran: Sebaran | null }) {
  return (
    <div className="card st">
      <div>
        <h2>{terpilih ? `Analisis ${terpilih.nama.toLowerCase()}` : "Analisis"}</h2>
        <div className="small muted">
          {terpilih ? "8 pekan terakhir · untuk membaca siapa dan kapan" : "Kunjungan 8 pekan terakhir · tiap baris dibandingkan dengan dirinya sendiri, makin gelap makin ramai"}
        </div>
      </div>
      {terpilih ? <BacaSebaran s={sebaran} /> : <PetaPanas daftar={daftar} minggu={mingguNyata} />}
    </div>
  );
}
