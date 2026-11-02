import type { Perkiraan } from "../../server/perkiraan/baca"; // type only

export function KartuAkurasi({ akurasi }: { akurasi: NonNullable<Perkiraan["akurasi"]> }) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3>Seberapa tepat perkiraan sebelumnya?</h3>
      <p className="small muted" style={{ margin: "0 0 8px" }}>Uji ulang {akurasi.dari} minggu terakhir pada data klinik sendiri.</p>
      <div className="grid g3">
        <div><div className="small muted">Meleset rata-rata</div><div className="num">±{akurasi.meleset}%</div></div>
        <div>
          <div className="small muted">Cara lama (minggu sama tahun lalu)</div>
          <div className="num">{akurasi.caraLama === null ? "belum cukup data" : `±${akurasi.caraLama}%`}</div>
        </div>
        <div><div className="small muted">Kejadian di dalam rentang</div><div className="num">{akurasi.diDalam} dari {akurasi.dari} minggu</div></div>
      </div>
    </div>
  );
}
