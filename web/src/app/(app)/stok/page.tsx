import Link from "next/link";
import { db } from "../../../db";
import { Hero } from "../../../components/shell/Hero";
import { FormOpname } from "../../../components/stok/FormOpname";
import { RiwayatOpname } from "../../../components/stok/RiwayatOpname";
import { TabelStok } from "../../../components/stok/TabelStok";
import { hariIni } from "../../../lib/rumus/stok";
import { bulanPenuh, tglLengkap } from "../../../lib/tanggal";
import { bolehLihatRupiah, redaksiRupiah } from "../../../server/redaksi";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { daftarStok, paramStok, tanpaBatch } from "../../../server/stok/daftar";
import { bacaRiwayatOpname, daftarBatchOpname, opnameBulanIni, opnameTerakhir, untukPembaca } from "../../../server/stok/opname";
import "../../../styles/opname.css";

const BAGIAN = ["stok", "opname", "riwayat"] as const;
const SATU_BULAN_AWAL = 5;
const SATU_BULAN_AKHIR = 7;

export default async function Stok({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("stok");
  const judul = "Stok";
  if (!levelCukup(sesi.izin.stok, "lihat")) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const sekarang = new Date();
  const hari = hariIni(sekarang);
  const bisaHitung = levelCukup(sesi.izin.opname, "kerjakan");
  const bisaSetujui = levelCukup(sesi.izin.selisih_stok, "setujui");
  const diminta = BAGIAN.find((b) => b === satu("bagian")) ?? "stok";
  const bagian = diminta === "opname" && !bisaHitung ? "stok" : diminta;
  const rupiah = bolehLihatRupiah(sesi);

  const [riwayat, terakhir] = await Promise.all([bacaRiwayatOpname(db, sesi.klinikId), opnameTerakhir(db, sesi.klinikId)]);
  const bulanIni = opnameBulanIni(riwayat, hari);
  const menunggu = riwayat.filter((o) => o.status === "menunggu").length;
  const namaBulan = bulanPenuh(Number(hari.slice(SATU_BULAN_AWAL, SATU_BULAN_AKHIR)));
  const tab: [typeof BAGIAN[number], string][] = [["stok", "Stok"], ...(bisaHitung ? [["opname", bulanIni ? "Opname ✓" : `Opname ${namaBulan}`] as [typeof BAGIAN[number], string]] : []), ["riwayat", "Riwayat opname"]];
  const kalimat = `Sisa per obat dari semua batch aktif. Barang ditahan dan karantina tidak dihitung.${terakhir ? ` Opname terakhir ${tglLengkap(terakhir.tanggal)}.` : ""}`;
  const aksi = (
    <>
      {bisaHitung && <Link className="btn" href="/stok?bagian=opname">Mulai opname</Link>}
      {/* [ASUMSI] Q38: alur "Lapor rusak / ED" arrives in Rencana 7; disabled until then. */}
      <button className="btn" disabled title="Segera tersedia">Lapor rusak / ED</button>
    </>
  );
  const bar = (
    <div className="seg" role="tablist">{tab.map(([k, label]) => (
      <Link key={k} href={k === "stok" ? "/stok" : `/stok?bagian=${k}`} role="tab" aria-selected={bagian === k} className={bagian === k ? "on" : ""}>
        {label}{k === "riwayat" && menunggu > 0 && <> <span className="cnt">{menunggu}</span></>}</Link>))}</div>
  );

  if (bagian === "riwayat") {
    const tampil = riwayat.map((o) => untukPembaca(o, rupiah));
    return <><Hero judul={judul} kalimat={kalimat} aksiAtas={aksi} />{bar}<RiwayatOpname riwayat={tampil} awalId={satu("id") || undefined} bisaSetujui={bisaSetujui} penggunaId={sesi.penggunaId} /></>;
  }

  if (bagian === "opname") {
    const tambahan = satu("tambahan") === "1";
    if (bulanIni && !tambahan) {
      const n = bulanIni.selisih.length;
      return (
        <><Hero judul={judul} kalimat={kalimat} aksiAtas={aksi} />{bar}
          <section className="card op-selesai" aria-label="Opname sudah dikerjakan">
            <span className="tag t-ok">Selesai</span><h2>{bulanIni.judul} sudah dikerjakan</h2>
            <p>Dihitung {tglLengkap(bulanIni.tanggal)} {bulanIni.jam} · {n === 0 ? "semua cocok" : bulanIni.status === "menunggu" ? `${n} selisih menunggu persetujuan Keuangan` : `${n} selisih sudah ${bulanIni.status === "ditolak" ? "ditolak" : "disetujui"}`}.</p>
            <div className="row"><Link className="btn pri" href={`/stok?bagian=riwayat&id=${bulanIni.id}`}>Lihat hasil</Link><Link className="btn" href="/stok?bagian=opname&tambahan=1">Opname tambahan</Link></div>
            <p className="small muted">Opname tambahan dipakai kalau curiga ada selisih sebelum jadwal, misalnya setelah lemari bocor.</p>
          </section></>
      );
    }
    const batch = (await daftarBatchOpname(db, sesi.klinikId, "semua")).map((b) => ({ batchId: b.batchId, obat: b.obat, noBatch: b.noBatch, ed: b.ed, lokasi: b.lokasi, satuan: b.satuan, jumlah: b.jumlah }));
    return <><Hero judul={judul} kalimat={kalimat} aksiAtas={aksi} />{bar}<FormOpname batch={batch} judul={tambahan ? `Opname tambahan ${namaBulan}` : `Opname ${namaBulan}`} tambahan={tambahan} /></>;
  }

  const param = paramStok((k) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; }, false);
  const rows = await daftarStok(sesi.klinikId, param, sekarang);
  // The "Pakai dulu" note states the clinic-wide total, not just what the search leaves visible.
  const total = param.tab !== "pakai_dulu" ? 0
    : (param.cari ? await daftarStok(sesi.klinikId, { tab: "pakai_dulu" }, sekarang) : rows).reduce((t, r) => t + r.nilaiBerisiko, 0);

  // §11.6: without rupiah rights the money figure is removed, not blanked; the status word stays.
  const tampil = rows.map((r) => redaksiRupiah(sesi, tanpaBatch(r), ["nilaiBerisiko"]));

  return (
    <>
      <Hero judul={judul} kalimat={kalimat} aksiAtas={aksi} />
      {bar}
      <TabelStok rows={tampil} param={param} totalBerisiko={rupiah ? total : undefined} />
    </>
  );
}
