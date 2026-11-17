import { db } from "../../../db";
import { CariPeriksa } from "../../../components/pemeriksaan/CariPeriksa";
import { FormKunjungan } from "../../../components/pemeriksaan/FormKunjungan";
import { PanelAntrean } from "../../../components/pemeriksaan/PanelAntrean";
import { PanggilBerikutnya } from "../../../components/pemeriksaan/PanggilBerikutnya";
import { Toast } from "../../../components/belanja/Toast";
import { Hero } from "../../../components/shell/Hero";
import { KODE_PENYAKIT } from "../../../lib/acuanPemeriksaan";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { bacaNilai } from "../../../server/pengaturan/baca";
import { bacaHalamanPemeriksaan } from "../../../server/pemeriksaan/halaman";
import "../../../styles/belanja.css";
import "../../../styles/pemeriksaan.css";

const NAMA_KODE = Object.fromEntries(KODE_PENYAKIT.map((k) => [k.kode, k.nama]));

export default async function Pemeriksaan() {
  const sesi = await wajibHalaman("pemeriksaan");
  if (!levelCukup(sesi.izin.pemeriksaan, "kerjakan")) return <Hero judul="Pemeriksaan" kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;
  const [h, nilai] = await Promise.all([bacaHalamanPemeriksaan(db, sesi.klinikId, new Date()), bacaNilai(db, sesi.klinikId)]);
  const berikut = h.menunggu[0] ?? null;
  const sedang = h.aktif;
  return (
    <>
      <Hero judul="Pemeriksaan" kalimat={`${h.menunggu.length} menunggu · ${h.selesai.length} selesai hari ini · cara antre: ambil nomor di meja depan`}
        aksi={<CariPeriksa menunggu={h.menunggu.length} sedang={sedang?.nomor ?? null} />} />
      <div className="pm-grid">
        <PanelAntrean menunggu={h.menunggu} dilewati={h.dilewati} selesai={h.selesai} sedang={sedang} namaKode={NAMA_KODE} />
        {sedang ? <FormKunjungan key={sedang.id} aktif={sedang} katalog={h.obat} berikut={berikut} namaPerawat={sesi.nama} pengaturan={{ aturan: nilai.aturan, tindakan: nilai.tindakan, rujukan: nilai.rujukan, maksWakil: nilai.wakil.maks }} />
          : <PanggilBerikutnya berikut={berikut} />}
      </div>
      <Toast />
    </>
  );
}
