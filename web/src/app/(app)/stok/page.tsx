import { Hero } from "../../../components/shell/Hero";
import { TabelStok } from "../../../components/stok/TabelStok";
import { bolehLihatRupiah, redaksiRupiah } from "../../../server/redaksi";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { daftarStok, paramStok, tanpaBatch } from "../../../server/stok/daftar";

export default async function Stok({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("stok");
  const judul = "Stok";
  if (!levelCukup(sesi.izin.stok, "lihat")) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const param = paramStok((k) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; }, false);
  const sekarang = new Date();
  const rows = await daftarStok(sesi.klinikId, param, sekarang);
  // The "Pakai dulu" note states the clinic-wide total, not just what the search leaves visible.
  const total = param.tab !== "pakai_dulu" ? 0
    : (param.cari ? await daftarStok(sesi.klinikId, { tab: "pakai_dulu" }, sekarang) : rows).reduce((t, r) => t + r.nilaiBerisiko, 0);

  // §11.6: without rupiah rights the money figure is removed, not blanked; the status word stays.
  const rupiah = bolehLihatRupiah(sesi);
  const tampil = rows.map((r) => redaksiRupiah(sesi, tanpaBatch(r), ["nilaiBerisiko"]));

  return (
    <>
      <Hero
        judul={judul}
        kalimat="Sisa per obat dari semua batch aktif. Barang ditahan dan karantina tidak dihitung."
        // [ASUMSI] Q38: alur "Lapor rusak / ED" arrives in Rencana 7; disabled until then.
        aksi={<button className="btn" disabled title="Segera tersedia">Lapor rusak / ED</button>}
      />
      <TabelStok rows={tampil} param={param} totalBerisiko={rupiah ? total : undefined} />
    </>
  );
}
