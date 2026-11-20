import { db } from "../../../db";
import { HeroBeranda } from "../../../components/beranda/HeroBeranda";
import { KartuAntrean } from "../../../components/beranda/KartuAntrean";
import { AkanDatang, HariIni, KartuAiBeranda, KerjakanSekarang, Menunggu, TugasCepat } from "../../../components/beranda/KartuBeranda";
import { SegarkanBerkala } from "../../../components/beranda/SegarkanBerkala";
import { ZONA_KLINIK } from "../../../lib/zona";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { bacaBeranda } from "../../../server/beranda/baca";
import "../../../styles/belanja.css";
import "../../../styles/beranda.css";

const JAM_ZONA = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });

export default async function BerandaHalaman() {
  const sesi = await wajibHalaman("beranda");
  const sekarang = new Date();
  const b = await bacaBeranda(db, sesi, sekarang);
  const klinis = b.tampilan === "klinis";
  const pimpinan = !levelCukup(sesi.izin.persetujuan_pesanan, "setujui") && levelCukup(sesi.izin.persetujuan_pimpinan, "setujui"); // tampilan keuangan tanpa tugas keuangan
  const jamKini = Number(JAM_ZONA.format(sekarang));
  return (
    <div className={`br-halaman${klinis ? " br-klinis" : ""}`}>
      <SegarkanBerkala />
      <HeroBeranda sapa={b.sapa} tanggal={b.tanggal} peran={b.peran} status={b.statusUkk} klinis={klinis} pimpinan={pimpinan} />
      <div className="br-grid">
        {klinis ? (
          <>
            <div className="br-kolom"><KartuAntrean antrean={b.antrean} /><KartuAiBeranda ai={b.ai} /></div>
            <div className="br-kolom">
              <KerjakanSekarang tugas={b.tugas} menonjol={false} /><TugasCepat klinis />
              <div className="br-dalam"><HariIni angka={b.angka} perJam={b.perJam} jamKini={jamKini} /><div className="br-kolom"><Menunggu daftar={b.menunggu} /><AkanDatang daftar={b.akanDatang} /></div></div>
            </div>
          </>
        ) : (
          <>
            <div className="br-kolom"><KerjakanSekarang tugas={b.tugas} menonjol /><TugasCepat klinis={false} pimpinan={pimpinan} /></div>
            <div className="br-kolom"><HariIni angka={b.angka} perJam={[]} jamKini={jamKini} /><KartuAiBeranda ai={b.ai} /><Menunggu daftar={b.menunggu} /><AkanDatang daftar={b.akanDatang} /></div>
          </>
        )}
      </div>
    </div>
  );
}
