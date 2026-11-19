import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { obat } from "../../db/schema/obat";
import { kunjungan, kunjunganObat } from "../../db/schema/pasien";
import { penyakit } from "../../db/schema/penyakit";
import type { Blok } from "../../lib/mahasiswi/validasi";
import { GalatSedia } from "../galat";
import { cariPasienByNomor, type Pasien, type Wali } from "../pasien/pasien";
import { bolehKlinis, type SesiMahasiswi } from "./hak";

type Conn = Tx | typeof db;

export const APA_BLOK: Record<Blok, string> = { diri: "Ubah data diri", kesehatan: "Ubah kesehatan", wali: "Ubah kontak wali" };

export type Riwayat = Pick<typeof kunjungan.$inferSelect, "id" | "mulai" | "kodePenyakit" | "keluhan" | "vital" | "tindakan" | "hasil" | "hariSurat" | "rujukTujuan" | "alasanRujuk"> & { perawat: string | null; namaPenyakit: string[]; obat: { nama: string; jumlah: number }[] };
export type Versi = { kapan: Date; oleh: string | null; blok: Blok; perubahan: { label: string; lama: string; baru: string }[] };
/** Bagian kesehatan: ada hanya bila sesi punya izin `pasien` (Keuangan tidak menerimanya sama sekali, bukan disembunyikan). */
export type Klinis = { alergi: string[] | null; kondisiKronis: string[] | null; golonganDarah: string | null; riwayat: Riwayat[] };
export type Profil = {
  nomor: string; nama: string; jenis: Pasien["jenis"]; unit: string; angkatan: number | null; asrama: string | null; kamar: string | null;
  tanggalLahir: string | null; tempatLahir: string | null; alamat: string | null; hp: string | null; status: Pasien["status"];
  wali: Pick<Wali, "urutan" | "hubungan" | "nama" | "hp" | "setujuDikabari">[];
  kurang: ("kontak wali" | "alamat")[]; versi: Versi[]; klinis?: Klinis;
};

const RIWAYAT_MAKS = 200; // ponytail: tanpa halaman; cukup untuk satu mahasiswi, tambahkan "muat lagi" bila ada yang lewat

/** Nilai kosong dibandingkan dan ditampilkan sebagai "—" (§8.7). */
export const nilaiTampil = (v: unknown): string => (Array.isArray(v) ? (v.length ? v.join(", ") : "Tidak ada") : v === null || v === undefined || v === "" ? "—" : String(v));

export function kurangApa(p: { jenis: string; alamat: string | null; adaWali: boolean }): Profil["kurang"] {
  if (p.jenis !== "mahasiswi") return [];
  return [...(p.adaWali ? [] : ["kontak wali" as const]), ...(p.alamat?.trim() ? [] : ["alamat" as const])];
}

export async function bacaProfil(sesi: SesiMahasiswi, nomor: string, conn: Conn = db): Promise<Profil> {
  const p = await cariPasienByNomor(sesi.klinikId, nomor, conn);
  if (!p) throw new GalatSedia("TIDAK_DITEMUKAN");
  const klinis = bolehKlinis(sesi);
  // Keuangan tidak melihat versi Kesehatan: barisnya klinis dan disaring di sini.
  const jejak = await conn.select({ apa: catatanAktivitas.apa, waktu: catatanAktivitas.waktu, sebelum: catatanAktivitas.sebelum, sesudah: catatanAktivitas.sesudah, oleh: pengguna.namaPendek, olehNama: pengguna.nama })
    .from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(
      eq(catatanAktivitas.klinikId, sesi.klinikId), eq(catatanAktivitas.objekJenis, "pasien"), eq(catatanAktivitas.objekId, p.id),
      or(...(Object.values(APA_BLOK).map((a) => eq(catatanAktivitas.apa, `${a} · ${p.nomorIdentitas}`)))),
      klinis ? undefined : eq(catatanAktivitas.isiKlinis, false),
    )).orderBy(desc(catatanAktivitas.waktu));
  const versi: Versi[] = jejak.map((j) => {
    const sebelum = (j.sebelum ?? {}) as Record<string, string>, sesudah = (j.sesudah ?? {}) as Record<string, string>;
    return {
      kapan: j.waktu, oleh: j.oleh ?? j.olehNama, blok: (Object.entries(APA_BLOK).find(([, a]) => j.apa.startsWith(a))![0]) as Blok,
      perubahan: Object.keys(sesudah).map((label) => ({ label, lama: sebelum[label] ?? "—", baru: sesudah[label] })),
    };
  });

  const profil: Profil = {
    nomor: p.nomorIdentitas, nama: p.nama, jenis: p.jenis, unit: p.unit, angkatan: p.angkatan, asrama: p.asrama, kamar: p.kamar,
    tanggalLahir: p.tanggalLahir, tempatLahir: p.tempatLahir, alamat: p.alamat, hp: p.hp, status: p.status,
    wali: p.wali.map(({ urutan, hubungan, nama, hp, setujuDikabari }) => ({ urutan, hubungan, nama, hp, setujuDikabari })),
    kurang: kurangApa({ jenis: p.jenis, alamat: p.alamat, adaWali: p.wali.length > 0 }), versi,
  };
  // Tanpa hak data pasien: identitas dasar saja. Data pribadi dan versi perubahannya tidak ikut sama sekali.
  if (!klinis) return { ...profil, asrama: null, kamar: null, tanggalLahir: null, tempatLahir: null, alamat: null, hp: null, wali: [], kurang: [], versi: [] };
  if (!klinis) return profil;

  const riwayat = await conn.select({
    id: kunjungan.id, mulai: kunjungan.mulai, kodePenyakit: kunjungan.kodePenyakit, keluhan: kunjungan.keluhan, vital: kunjungan.vital, tindakan: kunjungan.tindakan,
    hasil: kunjungan.hasil, hariSurat: kunjungan.hariSurat, rujukTujuan: kunjungan.rujukTujuan, alasanRujuk: kunjungan.alasanRujuk, perawat: pengguna.namaPendek,
  }).from(kunjungan).leftJoin(pengguna, eq(pengguna.id, kunjungan.perawatId))
    .where(and(eq(kunjungan.klinikId, sesi.klinikId), eq(kunjungan.pasienId, p.id), eq(kunjungan.status, "selesai")))
    .orderBy(desc(kunjungan.mulai)).limit(RIWAYAT_MAKS);
  return { ...profil, klinis: { alergi: p.alergi, kondisiKronis: p.kondisiKronis, golonganDarah: p.golonganDarah, riwayat: await lengkapiRiwayat(conn, sesi.klinikId, riwayat) } };
}

/** Nama penyakit dan obat yang dibawa pulang, supaya baris riwayat terbaca tanpa dibuka (hanya baca). */
async function lengkapiRiwayat(conn: Conn, klinikId: string, baris: Omit<Riwayat, "namaPenyakit" | "obat">[]): Promise<Riwayat[]> {
  if (!baris.length) return [];
  const kode = [...new Set(baris.flatMap((r) => r.kodePenyakit ?? []))];
  const [namaKode, obatKunjungan] = await Promise.all([
    kode.length ? conn.select({ kode: penyakit.kode, nama: penyakit.nama }).from(penyakit).where(and(eq(penyakit.klinikId, klinikId), inArray(penyakit.kode, kode))) : [],
    conn.select({ kunjunganId: kunjunganObat.kunjunganId, nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat)
      .innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(and(eq(kunjunganObat.klinikId, klinikId), inArray(kunjunganObat.kunjunganId, baris.map((r) => r.id)))),
  ]);
  const nama = new Map(namaKode.map((n) => [n.kode, n.nama]));
  return baris.map((r) => ({
    ...r,
    namaPenyakit: (r.kodePenyakit ?? []).map((k) => nama.get(k) ?? k),
    obat: obatKunjungan.filter((o) => o.kunjunganId === r.id).map((o) => ({ nama: o.nama, jumlah: Number(o.jumlah) })),
  }));
}
