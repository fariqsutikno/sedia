import type { db, Tx } from "../../db";
import type { GolonganObat } from "../../lib/katalog";
import { hargaTerakhirPerObat } from "../belanja/harga";
import { levelCukup } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { GalatSedia } from "../galat";
import { redaksiRupiah } from "../redaksi";
import { bacaPenyakitKlinik } from "./penyakit";
import { profilObat, profilPemasok } from "./baca";

type Conn = Tx | typeof db;
export type SesiLaci = Pick<SesiAktif, "klinikId" | "izin" | "modelLayanan" | "flags">;
export const JENIS_LACI = ["obat", "penyakit", "pemasok"] as const;
export type JenisLaci = (typeof JENIS_LACI)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KODE_PENYAKIT = /^[A-Za-z0-9.]{1,12}$/;

export type LaciObat = {
  jenis: "obat"; id: string; nama: string; isi: string; golongan: GolonganObat; satuan: string; aktif: boolean; rak: string | null;
  stok: number; status: string | null; edTerdekat: string | null; hargaTerakhir?: number | null;
  tempatBeli: { pemasokId: string; pemasok: string; harga?: number | null; termurah: boolean }[];
  isiSama: { id: string; nama: string }[]; pengganti: { id: string; nama: string }[]; penyakit: { kode: string; nama: string }[];
};
export type LaciPenyakit = {
  jenis: "penyakit"; id: string; kode: string; nama: string; medis: string; aktif: boolean; kataPemicu: string[];
  paket: { obatId: string; nama: string; jumlah: number; satuan: string }[];
};
export type LaciPemasok = {
  jenis: "pemasok"; id: string; nama: string; jenisPemasok: string; aktif: boolean; lamaKirimHari: number | null;
  telepon: string | null; alamat: string | null; npwp: string | null; terminHari: number | null; hariKirim: string | null; minOrder?: number | null;
  obat: { obatId: string; nama: string; harga?: number | null; termurah: boolean }[];
};
export type IsiLaci = LaciObat | LaciPenyakit | LaciPemasok;

const tidakAda = () => new GalatSedia("TIDAK_DITEMUKAN");

/** Isi laci profil obat/penyakit/pemasok: sama dengan profil di Katalog. Hak stok-lihat; klinik dari sesi; id (penyakit: kode ICD) klinik lain = 404; rupiah diredaksi tanpa hak. */
export async function bacaIsiLaci(conn: Conn, sesi: SesiLaci, jenis: string, id: string, sekarang: Date): Promise<IsiLaci> {
  if (!levelCukup(sesi.izin.stok, "lihat")) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (jenis === "obat" && UUID.test(id)) return (await laciObat(conn, sesi, id, sekarang)) ?? Promise.reject(tidakAda());
  if (jenis === "pemasok" && UUID.test(id)) return (await laciPemasok(conn, sesi, id)) ?? Promise.reject(tidakAda());
  if (jenis === "penyakit" && KODE_PENYAKIT.test(id)) return (await laciPenyakit(conn, sesi, id, sekarang)) ?? Promise.reject(tidakAda());
  throw tidakAda();
}

async function laciObat(conn: Conn, sesi: SesiLaci, id: string, sekarang: Date): Promise<LaciObat | null> {
  const p = await profilObat(conn, sesi.klinikId, id, sekarang);
  if (!p) return null;
  const hargaTerakhir = (await hargaTerakhirPerObat(conn, sesi.klinikId)).get(id) || p.obat.hargaBeliAcuan || null;
  const termurah = Math.min(...p.harga.map((h) => h.harga ?? Infinity));
  const ed = p.stok?.batches.map((b) => b.ed).sort()[0] ?? null;
  const isi: LaciObat = {
    jenis: "obat", id, nama: p.obat.nama, isi: p.isi, golongan: p.obat.golonganObat, satuan: p.obat.satuanJual, aktif: p.obat.aktif, rak: p.stok?.rak ?? null,
    stok: p.stok?.stok ?? 0, status: p.stok?.status ?? null, edTerdekat: ed, hargaTerakhir,
    tempatBeli: p.harga.map((h) => ({ pemasokId: h.pemasokId, pemasok: h.pemasok, harga: h.harga, termurah: h.harga !== null && h.harga === termurah })),
    isiSama: p.isiSama, pengganti: p.pengganti, penyakit: p.penyakit,
  };
  return { ...redaksiRupiah(sesi, isi, ["hargaTerakhir"]), tempatBeli: isi.tempatBeli.map((t) => redaksiRupiah(sesi, t, ["harga"])) } as LaciObat;
}

async function laciPenyakit(conn: Conn, sesi: SesiLaci, kode: string, sekarang: Date): Promise<LaciPenyakit | null> {
  const k = (await bacaPenyakitKlinik(conn, sesi.klinikId, sekarang)).find((x) => x.kode === kode);
  if (!k) return null;
  return {
    jenis: "penyakit", id: k.kode, kode: k.kode, nama: k.nama, medis: k.medis, aktif: k.aktif, kataPemicu: k.pemicu.split(" ").filter(Boolean),
    // obat keras tidak pernah disarankan (belum ada pelimpahan dokter): tidak ikut ditampilkan di laci
    paket: k.paket.filter((x) => x.golongan !== "keras").map(({ obatId, nama, jumlah, satuan }) => ({ obatId, nama, jumlah, satuan })),
  };
}

async function laciPemasok(conn: Conn, sesi: SesiLaci, id: string): Promise<LaciPemasok | null> {
  const p = await profilPemasok(conn, sesi.klinikId, id);
  if (!p) return null;
  const s = p.pemasok;
  const isi: LaciPemasok = {
    jenis: "pemasok", id, nama: s.nama, jenisPemasok: s.jenis, aktif: s.aktif, lamaKirimHari: s.lamaKirimHari, telepon: s.teleponWa || null, alamat: s.alamat, npwp: s.npwp || null,
    terminHari: s.terminHari || null, hariKirim: s.hariKirim || null, minOrder: s.minOrder || null,
    obat: p.obat.map(({ obatId, nama, harga, termurah }) => ({ obatId, nama, harga, termurah })),
  };
  return { ...redaksiRupiah(sesi, isi, ["minOrder"]), obat: isi.obat.map((o) => redaksiRupiah(sesi, o, ["harga"])) } as LaciPemasok;
}
