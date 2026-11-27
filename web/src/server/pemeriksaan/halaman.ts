import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { antrean, kunjungan, kunjunganObat, pasien, wali } from "../../db/schema/pasien";
import { isiObat } from "../stok/baca";
import { hariIni } from "../../lib/rumus/stok";
import { formatNomor, menitMenunggu, type Vital } from "../../lib/rumus/pemeriksaan";
import { whereCari } from "../mahasiswi/daftar";
import { stokPerObat } from "./stokKeluar";

type Conn = Tx | typeof db;
const MAKS_HASIL_CARI = 8;
const MS_PER_HARI = 86_400_000;

export type OrangAntre = {
  pasienId: string; nama: string; nomorIdentitas: string; jenis: "mahasiswi" | "pegawai" | "tamu"; unit: string;
  angkatan: number | null; kamar: string | null; alergi: string[]; kronis: string[];
  asrama: string | null; tempatLahir: string | null; tanggalLahir: string | null; alamat: string | null;
};
export type BarisAntre = { id: string; nomor: string; seri: string; keperluan: string; menit: number; orang: OrangAntre };
export type BarisSelesai = { id: string; nomor: string; nama: string; nomorIdentitas: string; jenis: OrangAntre["jenis"]; jam: string; kode: string[]; surat: boolean; rujuk: boolean; kabari: boolean };
export type TerakhirBerobat = {
  tanggal: string; hariLalu: number; kode: string[]; obat: { obatId: string; nama: string; jumlah: number }[]; hasil: string | null; hariSurat: number | null;
};
export type DrafTampil = {
  vital: Vital; keluhan: string; kode: string[]; obat: { obatId: string; jumlah: number; aturan: string }[]; takTerlayani: { obatId: string; diminta: number }[]; tindakan: string[];
  catatan: string; hasil: "kembali" | "istirahat" | "rujuk" | "cukup" | "datang"; hariSurat: number; rujukTujuan: string; alasanRujuk: string; kabariWali: boolean;
};
export type Aktif = BarisAntre & {
  darurat: boolean; pengambil: { nama: string; kamar: string | null } | null; wali: { hubungan: string; nama: string; setuju: boolean }[]; jumlahKunjungan: number; terakhir: TerakhirBerobat | null; draf: DrafTampil };
export type ObatPilih = { id: string; nama: string; isi: string; satuan: string; golongan: "bebas" | "bebas_terbatas" | "keras"; stok: number };
export type HalamanPemeriksaan = {
  hari: string; menunggu: BarisAntre[]; dilewati: BarisAntre[]; selesai: BarisSelesai[]; aktif: Aktif | null; obat: ObatPilih[]; berikutTerakhir: TerakhirBerobat | null;
  /** Orang aktif yang bisa dicari di kolom cari (tamu tidak terdaftar). */
  dicari: { mahasiswi: number; pegawai: number };
};

/** Seed lama punya kunjungan selesai tanpa jam selesai; waktu mulai menggantikan. */
const waktuKunjungan = sql`coalesce(${kunjungan.selesai}, ${kunjungan.mulai})`;
const kolomOrang = {
  pasienId: pasien.id, nama: pasien.nama, nomorIdentitas: pasien.nomorIdentitas, jenis: pasien.jenis, unit: pasien.unit,
  angkatan: pasien.angkatan, kamar: pasien.kamar, alergi: pasien.alergi, kronis: pasien.kondisiKronis,
  asrama: pasien.asrama, tempatLahir: pasien.tempatLahir, tanggalLahir: pasien.tanggalLahir, alamat: pasien.alamat,
};
const dariOrang = (o: Omit<OrangAntre, "alergi" | "kronis"> & { alergi: string[] | null; kronis: string[] | null }): OrangAntre =>
  ({ ...o, alergi: o.alergi ?? [], kronis: o.kronis ?? [] });

const DRAF_KOSONG: DrafTampil = {
  vital: {}, keluhan: "", kode: [], obat: [], takTerlayani: [], tindakan: [], catatan: "", hasil: "kembali", hariSurat: 1, rujukTujuan: "", alasanRujuk: "", kabariWali: false,
};

const barisAntre = (sekarang: Date) => ({ a, ...o }: { a: typeof antrean.$inferSelect } & Omit<OrangAntre, "alergi" | "kronis"> & { alergi: string[] | null; kronis: string[] | null }): BarisAntre =>
  ({ id: a.id, nomor: formatNomor(a.seri, a.urut), seri: a.seri, keperluan: a.keperluan, menit: menitMenunggu(a.jamDaftar, sekarang), orang: dariOrang(o) });

/** Nomor yang masih menunggu hari ini, urut antrean (kartu Antrean di Beranda). */
export async function bacaMenunggu(conn: Conn, klinikId: string, sekarang: Date): Promise<BarisAntre[]> {
  const rows = await conn.select({ a: antrean, ...kolomOrang }).from(antrean).innerJoin(pasien, eq(pasien.id, antrean.pasienId))
    .where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, hariIni(sekarang)), eq(antrean.status, "menunggu"))).orderBy(asc(antrean.posisi));
  return rows.map(barisAntre(sekarang));
}

export async function bacaHalamanPemeriksaan(conn: Conn, klinikId: string, sekarang: Date): Promise<HalamanPemeriksaan> {
  const tanggal = hariIni(sekarang);
  const antre = await conn.select({ a: antrean, ...kolomOrang }).from(antrean).innerJoin(pasien, eq(pasien.id, antrean.pasienId))
    .where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, tanggal), inArray(antrean.status, ["menunggu", "dipanggil", "dilewati"])))
    .orderBy(asc(antrean.posisi));
  const baris = barisAntre(sekarang);

  const selesaiHariIni = await conn.select({ k: kunjungan, a: antrean, nama: pasien.nama, nomorIdentitas: pasien.nomorIdentitas, jenis: pasien.jenis }).from(kunjungan)
    .innerJoin(antrean, eq(antrean.id, kunjungan.antreanId)).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
    .where(and(eq(kunjungan.klinikId, klinikId), eq(antrean.tanggal, tanggal), eq(kunjungan.status, "selesai"))).orderBy(desc(kunjungan.selesai));

  const sedang = antre.find((r) => r.a.status === "dipanggil");
  const aktif = sedang ? await bacaAktif(conn, klinikId, baris(sedang), sedang.a.diambilOleh, sekarang) : null;
  const [daftarObat, stok] = await Promise.all([
    conn.select().from(obat).where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true))).orderBy(obat.nama),
    stokPerObat(conn, klinikId, sekarang),
  ]);
  const pertama = antre.find((r) => r.a.status === "menunggu");
  const berikutTerakhir = pertama ? (await riwayatSelesai(conn, klinikId, pertama.pasienId, sekarang)).terakhir : null;
  const [dicari] = await conn.select({
    mahasiswi: sql<number>`count(*) filter (where ${pasien.jenis} = 'mahasiswi')::int`,
    pegawai: sql<number>`count(*) filter (where ${pasien.jenis} = 'pegawai')::int`,
  }).from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.status, "aktif")));
  return {
    hari: tanggal, aktif, berikutTerakhir, dicari,
    menunggu: antre.filter((r) => r.a.status === "menunggu").map(baris),
    dilewati: antre.filter((r) => r.a.status === "dilewati").map(baris),
    selesai: selesaiHariIni.map(({ k, a, nama, nomorIdentitas, jenis }) => ({
      id: k.id, nomor: formatNomor(a.seri, a.urut), nama, nomorIdentitas, jenis, jam: k.selesai!.toISOString(), kode: k.kodePenyakit ?? [], surat: k.hasil === "istirahat", rujuk: k.hasil === "rujuk", kabari: k.hasil === "rujuk" && !!k.kabariWali,
    })),
    obat: daftarObat.map((o) => ({ id: o.id, nama: o.nama, isi: isiObat(o), satuan: o.satuanJual, golongan: o.golonganObat, stok: stok.get(o.id) ?? 0 })),
  };
}

/** Jumlah kunjungan selesai dan yang terakhir (dengan obatnya) milik satu orang; dipakai kartu kunjungan dan kartu BERIKUTNYA. */
async function riwayatSelesai(conn: Conn, klinikId: string, pasienId: string, sekarang: Date): Promise<{ jumlah: number; terakhir: TerakhirBerobat | null }> {
  const lalu = await conn.select().from(kunjungan).where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.pasienId, pasienId), eq(kunjungan.status, "selesai"))).orderBy(desc(waktuKunjungan));
  const terakhir = lalu[0];
  if (!terakhir) return { jumlah: 0, terakhir: null };
  const obatLalu = await conn.select({ obatId: obat.id, nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat).innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(eq(kunjunganObat.kunjunganId, terakhir.id));
  const waktu = terakhir.selesai ?? terakhir.mulai;
  return {
    jumlah: lalu.length,
    terakhir: {
      tanggal: waktu.toISOString(), hariLalu: Math.round((Date.parse(hariIni(sekarang)) - Date.parse(hariIni(waktu))) / MS_PER_HARI),
      kode: terakhir.kodePenyakit ?? [], obat: obatLalu.map((o) => ({ ...o, jumlah: Number(o.jumlah) })), hasil: terakhir.hasil, hariSurat: terakhir.hariSurat,
    },
  };
}

async function bacaAktif(conn: Conn, klinikId: string, b: BarisAntre, diambilOleh: string | null, sekarang: Date): Promise<Aktif> {
  const [ambil] = diambilOleh ? await conn.select({ nama: pasien.nama, kamar: pasien.kamar }).from(pasien).where(eq(pasien.id, diambilOleh)) : [];
  const daftarWali = b.orang.jenis === "mahasiswi" ? await conn.select().from(wali).where(and(eq(wali.klinikId, klinikId), eq(wali.pasienId, b.orang.pasienId))).orderBy(wali.urutan) : [];
  const [k] = await conn.select().from(kunjungan).where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.antreanId, b.id), eq(kunjungan.status, "berjalan")));
  const riwayat = await riwayatSelesai(conn, klinikId, b.orang.pasienId, sekarang);
  const baris = k ? await conn.select().from(kunjunganObat).where(eq(kunjunganObat.kunjunganId, k.id)).orderBy(kunjunganObat.createdAt) : [];
  return {
    ...b, darurat: k?.darurat ?? false, pengambil: ambil ?? null, wali: daftarWali.map((w) => ({ hubungan: w.hubungan, nama: w.nama, setuju: w.setujuDikabari })), jumlahKunjungan: riwayat.jumlah,
    terakhir: riwayat.terakhir,
    draf: k ? {
      vital: (k.vital as Vital | null) ?? {}, keluhan: k.keluhan ?? "", kode: k.kodePenyakit ?? [], tindakan: k.tindakan ?? [], catatan: k.catatan ?? "",
      obat: baris.map((o) => ({ obatId: o.obatId, jumlah: Number(o.jumlah), aturan: o.aturan })),
      takTerlayani: ((k.takTerlayani as { obatId: string; diminta: number }[] | null) ?? []).map(({ obatId, diminta }) => ({ obatId, diminta })),
      hasil: k.hasil ?? (b.seri === "W" ? "cukup" : "kembali"), hariSurat: k.hariSurat ?? 1,
      rujukTujuan: k.rujukTujuan ?? "", alasanRujuk: k.alasanRujuk ?? "", kabariWali: k.kabariWali ?? false,
    } : { ...DRAF_KOSONG, hasil: b.seri === "W" ? "cukup" : "kembali" },
  };
}

export type HasilCari = { pasienId: string; nama: string; nomorIdentitas: string; jenis: OrangAntre["jenis"]; unit: string; kamar: string | null; adaAlergi: boolean; antreanId: string | null; nomorAntrean: string | null };

/** Pencarian mahasiswi dan pegawai aktif; nomor antrean bila orang itu masih antre hari ini. */
export async function cariOrang(conn: Conn, klinikId: string, q: string, sekarang: Date): Promise<HasilCari[]> {
  const cocok = whereCari(q);
  if (!cocok) return [];
  const rows = await conn.select(kolomOrang).from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.status, "aktif"), inArray(pasien.jenis, ["mahasiswi", "pegawai"]), cocok)).orderBy(pasien.nama).limit(MAKS_HASIL_CARI);
  if (!rows.length) return [];
  const antre = await conn.select().from(antrean).where(and(eq(antrean.klinikId, klinikId), eq(antrean.tanggal, hariIni(sekarang)), inArray(antrean.status, ["menunggu", "dilewati", "dipanggil"]), inArray(antrean.pasienId, rows.map((r) => r.pasienId))));
  return rows.map((r) => {
    const a = antre.find((x) => x.pasienId === r.pasienId);
    return { pasienId: r.pasienId, nama: r.nama, nomorIdentitas: r.nomorIdentitas, jenis: r.jenis, unit: r.unit, kamar: r.kamar, adaAlergi: (r.alergi?.length ?? 0) > 0, antreanId: a?.id ?? null, nomorAntrean: a ? formatNomor(a.seri, a.urut) : null };
  });
}
