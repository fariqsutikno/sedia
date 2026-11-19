import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { obat } from "../../db/schema/obat";
import { kunjungan, kunjunganObat } from "../../db/schema/pasien";
import { penyakit } from "../../db/schema/penyakit";
import { statusSuratKunjungan } from "../pemeriksaan/surat";
import { bacaKoreksi } from "./koreksi";
import type { Blok } from "../../lib/mahasiswi/validasi";
import { GalatSedia } from "../galat";
import { cariPasienByNomor, type Pasien, type Wali } from "../pasien/pasien";
import { bolehKlinis, type SesiMahasiswi } from "./hak";

type Conn = Tx | typeof db;

export const APA_BLOK: Record<Blok, string> = { diri: "Ubah data diri", kesehatan: "Ubah kesehatan", wali: "Ubah kontak wali" };

export type Riwayat = Pick<typeof kunjungan.$inferSelect, "id" | "mulai" | "kodePenyakit" | "keluhan" | "vital" | "tindakan" | "hasil" | "hariSurat" | "rujukTujuan" | "alasanRujuk"> & {
  perawat: string | null; namaPenyakit: string[]; obat: { nama: string; jumlah: number }[];
  /** Isi terkini bila dikoreksi (penyakit sudah menggantikan kode di atas); null = pakai isi asli. */
  obatKoreksi: string | null; hasilKoreksi: string | null;
  koreksi: { kapan: Date; oleh: string | null; alasan: string; sebelum: { penyakit: string; obat: string; hasil: string } }[];
  surat: { jenis: "SK" | "RJ"; nomor: string; status: "berlaku" | "batal"; revisi: number } | null;
};
export type Versi = { kapan: Date; oleh: string | null; blok: Blok; perubahan: { label: string; lama: string; baru: string }[] };
/** Bagian kesehatan: ada hanya bila sesi punya izin `pasien` (Keuangan tidak menerimanya sama sekali, bukan disembunyikan). */
export type Klinis = { alergi: string[] | null; kondisiKronis: string[] | null; golonganDarah: string | null; riwayat: Riwayat[]; daftarPenyakit: { kode: string; nama: string }[] };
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
  const daftarPenyakit = await conn.select({ kode: penyakit.kode, nama: penyakit.nama }).from(penyakit).where(and(eq(penyakit.klinikId, sesi.klinikId), eq(penyakit.aktif, true))).orderBy(penyakit.nama);
  return { ...profil, klinis: { alergi: p.alergi, kondisiKronis: p.kondisiKronis, golonganDarah: p.golonganDarah, riwayat: await lengkapiRiwayat(conn, sesi.klinikId, riwayat), daftarPenyakit } };
}

/** Nama penyakit, obat, koreksi, dan status surat supaya baris riwayat terbaca tanpa dibuka (hanya baca). Koreksi terbaru menggantikan isi asli. */
async function lengkapiRiwayat(conn: Conn, klinikId: string, baris: Omit<Riwayat, "namaPenyakit" | "obat" | "obatKoreksi" | "hasilKoreksi" | "koreksi" | "surat">[]): Promise<Riwayat[]> {
  if (!baris.length) return [];
  const ids = baris.map((r) => r.id);
  const [obatKunjungan, koreksi, surat] = await Promise.all([
    conn.select({ kunjunganId: kunjunganObat.kunjunganId, nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat)
      .innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(and(eq(kunjunganObat.klinikId, klinikId), inArray(kunjunganObat.kunjunganId, ids))),
    bacaKoreksi(conn, klinikId, ids),
    statusSuratKunjungan(conn, klinikId, ids),
  ]);
  const kode = [...new Set([...baris.flatMap((r) => r.kodePenyakit ?? []), ...[...koreksi.values()].flat().flatMap((v) => [...v.sebelum.kodePenyakit, ...v.sesudah.kodePenyakit])])];
  const namaKode = kode.length ? await conn.select({ kode: penyakit.kode, nama: penyakit.nama }).from(penyakit).where(and(eq(penyakit.klinikId, klinikId), inArray(penyakit.kode, kode))) : [];
  const nama = new Map(namaKode.map((n) => [n.kode, n.nama]));
  const tampilKode = (c: readonly string[]) => (c.length ? c.map((k) => `${nama.get(k) ?? k} (${k})`).join(", ") : "—");
  return baris.map((r) => {
    const versi = koreksi.get(r.id) ?? [];
    const kodeKini = versi[0]?.sesudah.kodePenyakit ?? r.kodePenyakit;
    return {
      ...r,
      kodePenyakit: kodeKini,
      namaPenyakit: (kodeKini ?? []).map((k) => nama.get(k) ?? k),
      obat: obatKunjungan.filter((o) => o.kunjunganId === r.id).map((o) => ({ nama: o.nama, jumlah: Number(o.jumlah) })),
      obatKoreksi: versi[0]?.sesudah.obat ?? null, hasilKoreksi: versi[0]?.sesudah.hasil ?? null,
      koreksi: versi.map((v) => ({ kapan: v.kapan, oleh: v.oleh, alasan: v.alasan, sebelum: { penyakit: tampilKode(v.sebelum.kodePenyakit), obat: v.sebelum.obat || "—", hasil: v.sebelum.hasil } })),
      surat: surat.get(r.id) ?? null,
    };
  });
}
