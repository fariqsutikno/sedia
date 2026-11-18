import { DaftarMahasiswi } from "../../../components/mahasiswi/DaftarMahasiswi";
import { LABEL_FASILITAS } from "../../../lib/fasilitas";
import { Hero } from "../../../components/shell/Hero";
import { bacaParamDaftar } from "../../../lib/mahasiswi/param";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { bacaRingkasan, daftarOrang } from "../../../server/mahasiswi/daftar";
import { bolehKlinis } from "../../../server/mahasiswi/hak";

export default async function Mahasiswi({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("mahasiswi");
  // Daftar memuat alergi dan penyakit menahun: hanya sesi dengan izin pasien.
  if (!bolehKlinis(sesi)) return <Hero judul={LABEL_FASILITAS.orang} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;
  const sp = await searchParams;
  const ambil = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const param = bacaParamDaftar(ambil);
  const [{ baris, jumlah }, ringkasan] = await Promise.all([daftarOrang(sesi.klinikId, param), bacaRingkasan(sesi.klinikId)]);
  return (
    <DaftarMahasiswi param={param} baris={baris} jumlah={jumlah} bukaAwal={ambil("buka")}
      ringkasan={{ ...ringkasan, imporTerakhir: ringkasan.imporTerakhir?.toISOString() ?? null }} />
  );
}
