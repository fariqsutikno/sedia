import Link from "next/link";
import { db } from "../../../db";
import { Hero } from "../../../components/shell/Hero";
import { FormOpname } from "../../../components/stok/FormOpname";
import { RiwayatOpname } from "../../../components/stok/RiwayatOpname";
import { AksiStok } from "../../../components/stok/DialogStok";
import { PengajuanStok } from "../../../components/stok/PengajuanStok";
import { DaftarStok } from "../../../components/stok/DaftarStok";
import type { BarisStok } from "../../../components/stok/kalimat";
import { hariIni } from "../../../lib/rumus/stok";
import { bulanPenuh, tglLengkap } from "../../../lib/tanggal";
import { bolehLihatRupiah, redaksiRupiah } from "../../../server/redaksi";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { KATALOG_GALAT } from "../../../server/galat";
import { daftarStok } from "../../../server/stok/daftar";
import { bacaPengajuan, pengajuanUntukPembaca } from "../../../server/stok/pengajuan";
import { bacaRiwayatOpname, daftarBatchOpname, opnameBulanIni, opnameTerakhir, untukPembaca } from "../../../server/stok/opname";
import "../../../styles/opname.css";
import "../../../styles/stok.css";

const BAGIAN = ["stok", "opname", "riwayat"] as const;
const SATU_BULAN_AWAL = 5;
const SATU_BULAN_AKHIR = 7;
const TAHUN_AKHIR = 4;
const BULAN_SETAHUN = 12;

export default async function Stok({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("stok");
  const judul = "Stok & opname";
  if (!levelCukup(sesi.izin.stok, "lihat")) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const sekarang = new Date();
  const hari = hariIni(sekarang);
  const bisaHitung = levelCukup(sesi.izin.opname, "kerjakan");
  const bisaKerjakan = levelCukup(sesi.izin.stok, "kerjakan");
  const bisaSetujui = levelCukup(sesi.izin.selisih_stok, "setujui");
  const diminta = BAGIAN.find((b) => b === satu("bagian")) ?? "stok";
  const bagian = diminta === "opname" && !bisaHitung ? "stok" : diminta;
  const rupiah = bolehLihatRupiah(sesi);

  const [riwayat, terakhir, semua, pengajuan, batchPilihan] = await Promise.all([
    bacaRiwayatOpname(db, sesi.klinikId), opnameTerakhir(db, sesi.klinikId), daftarStok(sesi.klinikId, { tab: "semua" }, sekarang), bacaPengajuan(db, sesi.klinikId),
    bisaKerjakan ? daftarBatchOpname(db, sesi.klinikId, "semua") : Promise.resolve([]),
  ]);
  const bulanIni = opnameBulanIni(riwayat, hari);
  const menunggu = riwayat.filter((o) => o.status === "menunggu").length + pengajuan.filter((p) => p.status === "menunggu").length;
  const perluTindak = semua.filter((s) => s.status !== "Cukup").length;
  const jumlahBatch = semua.reduce((n, s) => n + s.batches.length, 0);
  const namaBulan = bulanPenuh(Number(hari.slice(SATU_BULAN_AWAL, SATU_BULAN_AKHIR)));
  const bulanAngka = Number(hari.slice(SATU_BULAN_AWAL, SATU_BULAN_AKHIR));
  const bulanDepan = `${bulanPenuh((bulanAngka % BULAN_SETAHUN) + 1)} ${Number(hari.slice(0, TAHUN_AKHIR)) + (bulanAngka === BULAN_SETAHUN ? 1 : 0)}`;
  const tab: [typeof BAGIAN[number], string, number][] = [["stok", "Stok", perluTindak], ...(bisaHitung ? [["opname", bulanIni ? "Opname ✓" : `Opname ${namaBulan}`, 0] as [typeof BAGIAN[number], string, number]] : []), ["riwayat", "Riwayat opname", menunggu]];
  const kalimat = `${semua.length} obat · ${jumlahBatch} batch${terakhir ? ` · opname terakhir ${tglLengkap(terakhir.tanggal)}` : ""}`;
  const aksi = (
    <>
      {bisaHitung && <Link className="hbtn" href="/stok?bagian=opname">Mulai opname</Link>}
      {bisaKerjakan && <AksiStok mode="rusak" kepala label="Lapor rusak / ED" pilihan={batchPilihan.map(({ batchId, obatId, obat, noBatch, ed, satuan, jumlah }) => ({ batchId, obatId, obat, noBatch, ed, satuan, jumlah }))} />}
    </>
  );
  const bar = (
    <div className="seg stok-tab" role="tablist">{tab.map(([k, label, n]) => (
      <Link key={k} href={k === "stok" ? "/stok" : `/stok?bagian=${k}`} role="tab" aria-selected={bagian === k} className={bagian === k ? "on" : ""}>
        {label}{n > 0 && <span className="n">{n}</span>}</Link>))}</div>
  );
  const kepala = <Hero judul={judul} kalimat={kalimat}>{aksi}</Hero>;

  if (bagian === "riwayat") {
    const tampil = riwayat.map((o) => untukPembaca(o, rupiah));
    return <>{kepala}{bar}<PengajuanStok daftar={pengajuan.map((p) => pengajuanUntukPembaca(p, rupiah))} bisaSetujui={bisaSetujui} penggunaId={sesi.penggunaId} /><RiwayatOpname riwayat={tampil} awalId={satu("id") || undefined} bisaSetujui={bisaSetujui} penggunaId={sesi.penggunaId} /></>;
  }

  if (bagian === "opname") {
    const tambahan = satu("tambahan") === "1";
    if (bulanIni && !tambahan) {
      const n = bulanIni.selisih.length;
      return (
        <>{kepala}{bar}
          <section className="card op-selesai" aria-label="Opname sudah dikerjakan">
            <div className="row"><span className="tag t-ok">Selesai</span><h2>{bulanIni.judul} sudah dikerjakan</h2></div>
            <p>Dihitung {tglLengkap(bulanIni.tanggal)} {bulanIni.jam} · {n === 0 ? "semua cocok" : bulanIni.status === "menunggu" ? `${n} selisih menunggu persetujuan Keuangan` : `${n} selisih sudah ${bulanIni.status === "ditolak" ? "ditolak" : "disetujui"}`}.</p>
            <div className="op-berikut"><b>Opname berikutnya: {bulanDepan}</b><div className="small muted">Opname dikerjakan sebulan sekali.</div></div>
            <div className="row"><Link className="btn pri" href={`/stok?bagian=riwayat&id=${bulanIni.id}`}>Lihat hasil</Link><Link className="btn" href="/stok?bagian=opname&tambahan=1">Opname tambahan</Link></div>
            <p className="small muted">Opname tambahan dipakai kalau curiga ada selisih sebelum jadwal, misalnya setelah lemari bocor.</p>
          </section></>
      );
    }
    const batch = (await daftarBatchOpname(db, sesi.klinikId, "semua")).map((b) => ({ batchId: b.batchId, obatId: b.obatId, obat: b.obat, noBatch: b.noBatch, ed: b.ed, lokasi: b.lokasi, satuan: b.satuan, jumlah: b.jumlah, barcode: b.barcode }));
    return <>{kepala}{bar}<FormOpname batch={batch} judul={tambahan ? `Opname tambahan ${namaBulan}` : `Opname ${namaBulan}`} tambahan={tambahan} bisaTautkan={bisaKerjakan} /></>;
  }

  // §11.6: without rupiah rights the money figure is removed, not blanked; the status word stays.
  const rows: BarisStok[] = semua.map((r) => {
    const { batches, titikPesan, isiSampai, ...sisa } = r; void titikPesan; void isiSampai;
    return { ...redaksiRupiah(sesi, sisa, ["nilaiBerisiko"]), batches: batches.map((b) => ({ ed: b.ed, jumlah: b.jumlah })) };
  });
  return <DaftarStok rows={rows} kalimat={kalimat} aksi={aksi} bar={bar} bolehRupiah={rupiah} bisaKerjakan={bisaKerjakan} />;
}
