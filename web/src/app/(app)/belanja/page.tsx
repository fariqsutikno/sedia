import { Suspense } from "react";
import { db } from "../../../db";
import { BatasTalangan } from "../../../components/belanja/AksiUang";
import { DaftarBerkas } from "../../../components/belanja/DaftarBerkas";
import { IsiBerkas, type KonteksBerkas } from "../../../components/belanja/IsiBerkas";
import { KepalaUang } from "../../../components/belanja/KepalaUang";
import type { ObatPilihan } from "../../../components/belanja/Draf";
import type { SaranTampil } from "../../../components/belanja/KartuSaran";
import { Toast } from "../../../components/belanja/Toast";
import { TombolBaru, TombolRutin } from "../../../components/belanja/TombolBaru";
import { Hero } from "../../../components/shell/Hero";
import { hariIni } from "../../../lib/rumus/stok";
import { tambahHari } from "../../../lib/tanggal";
import { levelCukup } from "../../../server/auth/izin";
import { wajibHalaman } from "../../../server/auth/halaman";
import { punyaPin } from "../../../server/auth/pin";
import type { Tahap } from "../../../server/belanja/dasar";
import { daftarBerkas, daftarTempatBeli, detailBerkas, jumlahMenunggu, penerimaPerTahap, STATUS_DAFTAR, tahunBerkasTersedia, type StatusDaftar } from "../../../server/belanja/baca";
import { bolehLihatBelanja } from "../../../server/belanja/giliran";
import { bacaBatasUang } from "../../../server/belanja/batas";
import { saranBelanja } from "../../../server/belanja/saran";
import { NarasiUsulan } from "../../../components/belanja/NarasiUsulan";
import { KATALOG_GALAT } from "../../../server/galat";
import { ringkasanAnggaran } from "../../../server/uang/ringkasan";
import "../../../styles/belanja.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JENIS = ["rutin", "mendesak", "talangan"] as const;
const KOSONG: Record<StatusDaftar, string> = { jalan: "Belum ada pengajuan berjalan.", anda: "Tidak ada pengajuan yang menunggu Anda.", selesai: "Belum ada pengajuan selesai.", semua: "Belum ada pengajuan." };
const BENTUK_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

export default async function Belanja({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibHalaman("belanja");
  const judul = "Belanja obat";
  if (!bolehLihatBelanja(sesi.izin)) return <Hero judul={judul} kalimat={KATALOG_GALAT.TIDAK_ADA_IZIN.pesan} />;

  const sp = await searchParams;
  const satu = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const status: StatusDaftar = STATUS_DAFTAR.find((s) => s === satu("status")) ?? "jalan";
  const jenis = JENIS.find((j) => j === satu("jenis"));
  const periode = BENTUK_TANGGAL.test(satu("periode") ?? "") ? satu("periode") : undefined;
  const halaman = Math.max(1, Math.trunc(Number(satu("halaman"))) || 1);
  const q = satu("q")?.trim() || undefined;
  const talangan = satu("talangan") === "1";
  const buka = UUID.test(satu("buka") ?? "") ? satu("buka") : undefined;

  const { klinikId, izin } = sesi;
  const sekarang = new Date();
  const perawat = levelCukup(izin.pesanan, "kerjakan");
  const keuangan = levelCukup(izin.persetujuan_pesanan, "setujui");
  const [anggaran, daftar, menunggu, penerima, tahunTersedia, tempat, batasUang, saranSemua] = await Promise.all([
    ringkasanAnggaran(db, klinikId, sekarang),
    daftarBerkas(db, klinikId, izin, { status, jenis, periode, cari: q, talanganBelumDiganti: talangan, halaman }),
    jumlahMenunggu(db, klinikId, izin),
    penerimaPerTahap(db, klinikId),
    tahunBerkasTersedia(db, klinikId, sekarang),
    daftarTempatBeli(db, klinikId),
    bacaBatasUang(db, klinikId),
    saranBelanja(db, klinikId, sekarang),
  ]);
  const batas = batasUang.talangan;
  const peran = Object.fromEntries(Object.entries(penerima).map(([t, p]) => [t, p.nama ?? p.peran])) as Partial<Record<Tahap, string>>;
  const tampilId = buka ?? daftar.baris[0]?.id;
  const detail = tampilId ? await detailBerkas(db, klinikId, tampilId) : null;

  const hari = hariIni(sekarang);
  const saran: SaranTampil[] = (perawat ? saranSemua : []).filter((s) => !s.sudahAda).map((s) => ({
    obatId: s.obatId, nama: s.nama, satuan: s.satuan, stok: s.stok, jumlah: s.jumlah, kelompok: s.kelompok, harga: s.harga,
    hariCukup: Number.isFinite(s.hariCukup) ? s.hariCukup : null, lamaTunggu: s.lamaTunggu, rinci: s.rinci,
    batasTanggal: s.batasAjukanHari === null ? null : tambahHari(hari, s.batasAjukanHari), batasHari: s.batasAjukanHari,
  }));
  const pilihan: ObatPilihan[] = saranSemua.map((s) => ({
    obatId: s.obatId, nama: s.nama, satuan: s.satuan, stok: s.stok, hariCukup: Number.isFinite(s.hariCukup) ? s.hariCukup : null, harga: s.harga, saran: s.kelompok === "tahan" ? 0 : s.jumlah,
  }));
  const belanjaMendesak = { pilihan, mendesakIds: saran.filter((s) => s.kelompok === "mendesak").map((s) => s.obatId), tempat, batas };
  const kelompok = Object.fromEntries(saranSemua.map((s) => [s.obatId, s.kelompok]));
  const konteks: KonteksBerkas = { izin, penggunaId: sesi.penggunaId, punyaPin: await punyaPin(db, klinikId, sesi.penggunaId), sekarang, peran, penerima, kelompok, sisaAnggaran: anggaran.adaAnggaran ? anggaran.sisa : null, batasPimpinan: batasUang.pimpinan, pilihan, saran, tempat, belanjaMendesak };

  return (
    <>
      <Hero judul={judul} kalimat={`${menunggu ? `${menunggu} pengajuan menunggu Anda` : "Tidak ada yang menunggu Anda"} · usul → setujui (pimpinan bila di atas batas) → belanja → terima`}
        aksiAtas={<>{perawat && <TombolBaru mendesak={belanjaMendesak} />}{keuangan && <BatasTalangan batas={batas} />}</>}>
        <KepalaUang a={anggaran} ambang={batasUang.ambangSisa} />
      </Hero>
      <div className={`bl-grid ${buka ? "bl-buka" : ""}`}>
        <DaftarBerkas baris={daftar.baris} total={daftar.total} param={{ status, jenis, periode, q, talangan, halaman }} tahunTersedia={tahunTersedia}
          bukaId={buka} bolehTalangan={keuangan} peranTahap={peran as Record<string, string>} />
        <div className={buka ? "" : "bl-otomatis"}>
          {detail?.berkas.tahap === "draf" && perawat && (
            <Suspense fallback={null}><NarasiUsulan klinikId={klinikId} obatHampirHabis={saranSemua.filter((s) => s.kelompok === "mendesak" && !s.sudahAda).map((s) => s.nama)} /></Suspense>
          )}
          {detail ? <IsiBerkas d={detail} k={konteks} /> : (
            <div className="card kosong"><h2>{q || jenis || periode || talangan ? "Tidak ada pengajuan yang cocok dengan saringan." : KOSONG[status]}</h2>{perawat && status === "jalan" && !q && !jenis && !periode && <TombolRutin />}</div>
          )}
        </div>
      </div>
      <Toast />
    </>
  );
}
