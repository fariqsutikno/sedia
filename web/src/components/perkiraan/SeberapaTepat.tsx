import { tingkatTepat, type Gabungan } from "../../lib/rumus/perkiraan";
import { CARA, KODE_CARA_LAMA } from "../../lib/rumus/perkiraanCara";
import type { KelompokRingkas } from "../../server/perkiraan/ringkasan";
import { LegendaPanas, warnaSel } from "./Analisis";

const PERSEN = 100;

export function SeberapaTepat({ semua, daftar, g }: { semua: KelompokRingkas[]; daftar: KelompokRingkas[]; g: Gabungan }) {
  const masuk = daftar.flatMap((k) => (k.akurasi ? [k.akurasi] : []));
  const dinilai = semua.filter((k) => Object.keys(k.wape).length > 0);
  const dibandingkan = dinilai.filter((k) => k.akurasi && k.akurasi.caraLama !== null);
  const lebihTepat = dibandingkan.filter((k) => k.akurasi!.meleset < k.akurasi!.caraLama!).length;
  const dasar = dinilai.filter((k) => k.mode.mode === "Dasar").map((k) => k.nama);
  return (
    <div className="card st">
      <div className="sp"><h2>Seberapa tepat SEDIA</h2><span className="tag t-ai">✦ SEDIA</span></div>
      {g.meleset !== null && (
        <div className="ai st8">
          <div className="lbl">SEDIA ✦ · SELAMA INI</div>
          <div style={{ fontSize: 15, lineHeight: "24px" }}>
            Pada 12 pekan terakhir, tebakan jumlah pasien {g.nama === "Semua penyakit" ? "" : `${g.nama.toLowerCase()} `}rata-rata <b>meleset {g.meleset}%</b>.
            Kalau SEDIA bilang 100 pasien, yang datang biasanya {PERSEN - g.meleset}–{PERSEN + g.meleset}.
          </div>
          {masuk.length > 0 && (
            <div className="small muted">Kenyataan jatuh di dalam rentang biasa pada {masuk.reduce((n, a) => n + a.diDalam, 0)} dari {masuk.reduce((n, a) => n + a.dari, 0)} pekan{masuk.length > 1 ? " (semua penyakit dijumlahkan)" : ""}.</div>
          )}
        </div>
      )}
      <div>
        <h3>Nilai tiap cara menebak</h3>
        <div className="small muted">Rata-rata meleset (%) pada 12 pekan terakhir · angka kecil = lebih tepat · bingkai dan ✓ = yang dipakai</div>
        {dinilai.length === 0
          ? <div className="small muted" style={{ marginTop: 6 }}>Uji ulang data lama belum jalan, jadi belum ada nilai.</div>
          : (
            <>
              <div className="pk-gulir" style={{ marginTop: 6 }}>
                <table className="pk-hm pk-hm-cara">
                  <thead><tr><td />{CARA.map((c) => <th key={c.kode} scope="col">{c.nama}</th>)}</tr></thead>
                  <tbody>
                    {dinilai.map((k) => (
                      <tr key={k.id}>
                        <th scope="row">{k.nama}</th>
                        {CARA.map((c) => {
                          const w = k.wape[c.kode];
                          if (w === undefined) return <td key={c.kode} className="kosong" title="Data belum cukup">—</td>;
                          const pilih = k.kodeTerpilih === c.kode;
                          return <td key={c.kode} className={pilih ? "pk-pakai" : undefined} style={warnaSel(tingkatTepat(w))} title={`${k.nama}, ${c.nama}: meleset ${w}%${pilih ? " (dipakai)" : ""}`}>{w}%{pilih ? " ✓" : ""}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <LegendaPanas kiri="sering meleset" kanan="lebih tepat" />
              {dibandingkan.length > 0 && <div className="small" style={{ marginTop: 6 }}>SEDIA lebih tepat dari {CARA.find((c) => c.kode === KODE_CARA_LAMA)!.nama.toLowerCase()} di {lebihTepat} dari {dibandingkan.length} penyakit.</div>}
              {dasar.length > 0 && <div className="small muted">{dasar.join(", ")} memakai cara dasar karena belum terbukti ada yang lebih tepat.</div>}
            </>
          )}
      </div>
    </div>
  );
}
