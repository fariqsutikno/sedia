import { bulanPendek } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";

const TINGGI_BATANG_PX = 140;
const PERSEN = 100;

/** Batang mendatar terurut (penyakit, obat). Lebar batang = nilai / nilai terbesar; baris pertama harus terbesar. Kode (ICD) tampil sebagai pil abu. */
export function BatangMendatar({ baris, aria }: { baris: { nama: string; kode?: string; rujuk?: { jenis: "obat" | "penyakit"; id: string }; nilai: number; teks: string }[]; aria: string }) {
  const maks = Math.max(1, ...baris.map((b) => b.nilai));
  return (
    <div className="lp-hb-daftar" role="img" aria-label={aria}>
      {baris.map((b) => (
        <div key={b.nama + (b.kode ?? "")} className="lp-hb" title={`${b.nama}: ${b.teks}`}>
          <span className="lp-hb-nama">{b.rujuk ? <NamaProfil jenis={b.rujuk.jenis} id={b.rujuk.id}>{b.nama}</NamaProfil> : b.nama}{b.kode && <span className="tag t-abu">{b.kode}</span>}</span>
          <div className="lp-hb-bar" style={{ width: `${(b.nilai / maks) * PERSEN}%` }} />
          <span className="lp-hb-nilai">{b.teks}</span>
        </div>
      ))}
    </div>
  );
}

/** Kolom HTML dengan tinggi piksel tetap, supaya huruf tidak ikut membesar saat kartu melebar. */
function Kolom({ nilai, maks, kelas, judul, angka }: { nilai: number; maks: number; kelas: string; judul: string; angka?: boolean }) {
  return (
    <div className="lp-kol-batang" title={judul}>
      <span className="lp-kol-angka">{angka ? nilai : ""}</span>
      <div className={`lp-kol-bar ${kelas}`} style={{ height: `${(nilai / maks) * TINGGI_BATANG_PX}px` }} />
    </div>
  );
}

/** Kolom kunjungan per bulan (tahun anggaran ini); `bulan` = nomor bulan kalender tiap kolom, `dipilih`/`banding` = urutan bulan (mulai 1). Bulan terpilih dan pembanding diwarnai, tahun lalu di tooltip. */
export function KolomBulan({ ini, lalu, bulan, dipilih, banding, nama, namaLalu, tampilAngka }: { ini: number[]; lalu: number[]; bulan: number[]; dipilih: number[]; banding: number[]; nama: string; namaLalu: string; tampilAngka: boolean }) {
  const maks = Math.max(1, ...ini, ...lalu);
  return (
    <div className="lp-kol" role="img" aria-label={`Kunjungan per bulan ${nama}`}>
      {ini.map((n, i) => {
        const sorot = dipilih.includes(i + 1) ? "dipilih" : banding.includes(i + 1) ? "banding" : "lain";
        return (
          <div key={i} className="lp-kol-sel">
            <Kolom nilai={n} maks={maks} kelas={sorot} judul={`${bulanPendek(bulan[i])} · ${n} kunjungan\n${namaLalu}: ${lalu[i] ?? 0}`} angka={tampilAngka && sorot !== "lain"} />
            <span className="lp-kol-bulan">{bulanPendek(bulan[i])}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Kolom berkelompok dengan dua seri (periode ini dan pembanding), lengkap dengan legenda. */
export function KolomKelompok({ kelompok, seri, aria }: { kelompok: string[]; seri: [{ nama: string; nilai: number[] }, { nama: string; nilai: number[] }]; aria: string }) {
  const maks = Math.max(1, ...seri[0].nilai, ...seri[1].nilai);
  return (
    <div>
      <div className="lp-kol" role="img" aria-label={aria}>
        {kelompok.map((k, i) => (
          <div key={k} className="lp-kol-sel">
            <div className="lp-kol-pasang">
              {seri.map((s, j) => <Kolom key={s.nama} nilai={s.nilai[i]} maks={maks} kelas={j === 0 ? "dipilih" : "lalu"} judul={`${k} · ${s.nama}: ${s.nilai[i]}`} angka />)}
            </div>
            <span className="lp-kol-bulan">{k}</span>
          </div>
        ))}
      </div>
      <div className="lp-legenda small muted">{seri.map((s, j) => <span key={s.nama}><i className={`lp-kol-bar ${j === 0 ? "dipilih" : "lalu"}`} />{s.nama}</span>)}</div>
    </div>
  );
}
