import Link from "next/link";
import { db } from "../../db";
import { formatNpwp } from "../../lib/pengaturan";
import { levelCukup } from "../../server/auth/izin";
import { ambilSesi } from "../../server/auth/sesi";
import { bacaNilai } from "../../server/pengaturan/baca";
import { daftarKalender } from "../../server/pengaturan/kalender";
import { bacaPengguna, namaPemegangHak } from "../../server/pengaturan/pengguna";
import { bolehMengubah } from "../../server/pengaturan/simpan";
import { bacaSetup } from "../../server/pengaturan/setup";
import { tglLengkap } from "../../lib/tanggal";
import { kunciImpor } from "./BagianImpor";
import { ImporData } from "./ImporData";
import { WizardSetup, type LangkahWizard } from "./WizardSetup";

const KEGIATAN_TAMPIL = 5;
const Ringkas = ({ label, isi }: { label: string; isi: string }) => <div className="pg-ringkas"><span className="small muted">{label}</span><b>{isi || "Belum diisi"}</b></div>;

/** Setup awal, tujuh langkah. Isi tiap langkah dirender di sini; langkah impor memakai komponen impor yang sama dengan bagian Impor. */
export async function BagianSetup() {
  const sesi = (await ambilSesi())!;
  const [langkah, nilai, kalender, orang] = await Promise.all([bacaSetup(db, sesi.klinikId, new Date()), bacaNilai(db, sesi.klinikId), daftarKalender(db, sesi.klinikId), bacaPengguna(db, sesi.klinikId)]);
  const keuangan = bolehMengubah(sesi.izin, "keuangan");
  const pasien = levelCukup(sesi.izin.pasien, "kerjakan"), stok = levelCukup(sesi.izin.stok, "kerjakan");
  const terkunci = await kunciImpor(pasien, stok, sesi.klinikId);
  const nama = (dipegang: Parameters<typeof namaPemegangHak>[1]) => namaPemegangHak(orang, dipegang).join(" atau ") || "pemegang haknya";
  const pemegangKeuangan = nama((i) => bolehMengubah(i, "keuangan"));
  const pemegangStok = nama((i) => levelCukup(i.stok, "kerjakan"));
  const pemegangPasien = nama((i) => levelCukup(i.pasien, "kerjakan"));
  const tautan = (href: string, teks: string) => <div><Link className="btn sm" href={href}>{teks}</Link></div>;

  const isi: Record<number, { bisa: boolean; pemegang: string; isi: React.ReactNode }> = {
    1: { bisa: keuangan, pemegang: pemegangKeuangan, isi: <><p className="small muted">Muncul di surat, laporan, dan LPJ.</p>
      <div className="pg-ringkas-grup"><Ringkas label="Nama UKK" isi={nilai.ukk.nama} /><Ringkas label="Alamat" isi={nilai.ukk.alamat} /><Ringkas label="NPWP lembaga" isi={nilai.ukk.npwp ? formatNpwp(nilai.ukk.npwp) : ""} /></div>
      {tautan("/pengaturan?bagian=ukk", "Ubah di Data UKK & kop surat")}</> },
    2: { bisa: keuangan, pemegang: pemegangKeuangan, isi: <><div className="pg-daftar">{orang.pengguna.map((o) => <div key={o.id} className="pg-baris"><span><b>{o.nama}</b><div className="small muted">{o.peran}{o.aktif ? "" : " · nonaktif"}</div></span></div>)}</div>
      {tautan("/pengaturan?bagian=pengguna", "Atur di Pengguna & hak")}</> },
    3: { bisa: pasien, pemegang: pemegangPasien, isi: <ImporData terkunci={terkunci} jenisBoleh={["pasien"]} /> },
    4: { bisa: stok, pemegang: pemegangStok, isi: <ImporData terkunci={terkunci} jenisBoleh={["stok"]} /> },
    5: { bisa: stok, pemegang: pemegangStok, isi: <ImporData terkunci={terkunci} jenisBoleh={["katalog", "pemasok"]} /> },
    6: { bisa: keuangan, pemegang: pemegangKeuangan, isi: <><p>{langkah[5].ket}</p><div className="row"><Link className="btn sm" href="/pengaturan?bagian=periode">Ubah periode</Link><Link className="btn sm" href="/anggaran">Buka Anggaran</Link></div></> },
    7: { bisa: keuangan, pemegang: pemegangKeuangan, isi: <><div className="pg-daftar">{kalender.slice(0, KEGIATAN_TAMPIL).map((k) => <div key={k.id} className="pg-baris"><b>{k.nama}</b><span className="small muted">{tglLengkap(k.mulai)} – {tglLengkap(k.selesai)}</span></div>)}</div>
      {kalender.length > KEGIATAN_TAMPIL && <p className="small muted">dan {kalender.length - KEGIATAN_TAMPIL} kegiatan lain.</p>}
      {tautan("/pengaturan?bagian=kalender", "Atur di Kalender akademik")}</> },
  };
  const wizard: LangkahWizard[] = langkah.map((l) => ({ no: l.no, judul: l.judul, siap: l.siap, ...isi[l.no] }));
  return <WizardSetup langkah={wizard} />;
}
