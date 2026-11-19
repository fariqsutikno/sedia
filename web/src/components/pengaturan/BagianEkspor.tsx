import { db } from "../../db";
import { ZONA_KLINIK } from "../../lib/zona";
import { levelCukup } from "../../server/auth/izin";
import { ambilSesi } from "../../server/auth/sesi";
import { bacaRiwayatCadangan } from "../../server/ekspor/cadangan";
import { DATASET } from "../../server/ekspor/ekspor";
import { bolehLihatRupiah } from "../../server/redaksi";

const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });

/** Ekspor per dataset dan cadangan lengkap. Kunci per dataset mengikuti hak pembaca; server menolak lagi bila tautan dibuka paksa. */
export async function BagianEkspor() {
  const sesi = (await ambilSesi())!;
  const kesehatan = levelCukup(sesi.izin.pasien, "kerjakan"), rupiah = bolehLihatRupiah(sesi);
  const bolehCadangan = levelCukup(sesi.izin.laporan, "lihat");
  const riwayat = await bacaRiwayatCadangan(db, sesi.klinikId);
  return (
    <div className="pg-akses">
      <p className="small muted">Berkas CSV (UTF-8) yang dibuka langsung di Excel. Setiap unduhan tercatat atas nama Anda.</p>
      <div className="pg-daftar">
        {DATASET.map((d) => {
          const terkunci = (d.kesehatan && !kesehatan) || (d.uang && !rupiah) || !bolehCadangan;
          return (
            <div key={d.id} className="pg-baris"><span><b>{d.nama}</b>{d.kesehatan && <> <span className="tag t-abu">data kesehatan</span></>}
              <div className="small muted">{terkunci ? (d.kesehatan ? "Hanya pemegang hak ekspor data kesehatan." : "Hanya yang boleh melihat rupiah.") : d.ket}</div></span>
              {terkunci ? <button type="button" className="btn sm" disabled>Ekspor</button> : <a className="btn sm" href={`/api/v1/ekspor/${d.id}`} download>Ekspor</a>}</div>
          );
        })}
        <div className="pg-baris"><span><b>Catatan aktivitas</b><div className="small muted">{kesehatan ? "Semua perubahan, siapa dan kapan." : "Rincian kesehatan disembunyikan."}</div></span><a className="btn sm" href="/api/v1/aktivitas/ekspor" download>Ekspor</a></div>
      </div>
      <div className="pg-grup">
        <div className="between"><span><b>{kesehatan ? "Cadangan lengkap" : "Cadangan tanpa data kesehatan"}</b>
          <div className="small muted">Satu berkas ZIP berisi semua data di atas{kesehatan ? "" : ", kecuali data kesehatan"}. Setiap dataset satu CSV.</div></span>
          {bolehCadangan ? <a className="btn pri" href="/api/v1/ekspor/cadangan" download>Buat cadangan</a> : <button type="button" className="btn pri" disabled>Buat cadangan</button>}</div>
        <div><b>Riwayat cadangan</b>
          {riwayat.length ? riwayat.map((r) => (
            <div key={r.id} className="pg-riwayat-baris small"><span><b>{WAKTU.format(r.waktu)}</b><div className="muted">{r.ringkas}</div></span><span className="muted">{r.oleh}</span></div>
          )) : <p className="small muted">Belum ada cadangan. Berkas tidak disimpan di server; unduh dan simpan di tempat aman.</p>}</div>
      </div>
    </div>
  );
}
