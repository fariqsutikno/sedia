import { db } from "../../../db";
import { CariPeriksa } from "../../../components/pemeriksaan/CariPeriksa";
import { GridPemeriksaan } from "../../../components/pemeriksaan/GridPemeriksaan";
import { FormKunjungan } from "../../../components/pemeriksaan/FormKunjungan";
import { PanelAntrean } from "../../../components/pemeriksaan/PanelAntrean";
import { PanggilBerikutnya } from "../../../components/pemeriksaan/PanggilBerikutnya";
import { Toast } from "../../../components/belanja/Toast";
import { Hero } from "../../../components/shell/Hero";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { bacaAcuanPenyakit } from "../../../server/katalog/penyakit";
import { bacaNilai } from "../../../server/pengaturan/baca";
import { bacaHalamanPemeriksaan } from "../../../server/pemeriksaan/halaman";
import "../../../styles/belanja.css";
import "../../../styles/pemeriksaan.css";

export default async function Pemeriksaan() {
  const sesi = await wajibHalaman("pemeriksaan");
  if (!levelCukup(sesi.izin.pemeriksaan, "kerjakan")) return <Hero judul="Pemeriksaan" kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;
  const sekarang = new Date();
  const [h, nilai, acuan] = await Promise.all([bacaHalamanPemeriksaan(db, sesi.klinikId, sekarang), bacaNilai(db, sesi.klinikId), bacaAcuanPenyakit(db, sesi.klinikId, sekarang)]);
  const berikut = h.menunggu[0] ?? null;
  const sedang = h.aktif;
  return (
    <>
      <Hero judul="Pemeriksaan" kalimat={`${h.menunggu.length} menunggu · ${h.selesai.length} selesai hari ini · cara antre: ambil nomor di meja depan`}
      >
        <CariPeriksa menunggu={h.menunggu.length} sedang={sedang?.nomor ?? null} dicari={h.dicari} />
      </Hero>
      <GridPemeriksaan key={sedang?.id ?? "kosong"} jumlahMenunggu={h.menunggu.length} sedang={sedang ? { nomorIdentitas: sedang.orang.nomorIdentitas, nama: sedang.orang.nama, jenis: sedang.orang.jenis } : null}
        antre={<PanelAntrean menunggu={h.menunggu} dilewati={h.dilewati} selesai={h.selesai} sedang={sedang} namaKode={acuan.nama} />}
        periksa={sedang ? <FormKunjungan acuan={acuan} aktif={sedang} katalog={h.obat} berikut={berikut} namaPerawat={sesi.nama} pengaturan={{ aturan: nilai.aturan, tindakan: nilai.tindakanCepat, rujukan: nilai.rujukan, maksWakil: nilai.wakil.maks, obatWakil: nilai.wakil.obat }} /> : <PanggilBerikutnya berikut={berikut} terakhir={h.berikutTerakhir} namaKode={acuan.nama} />} />
      <Toast />
    </>
  );
}
