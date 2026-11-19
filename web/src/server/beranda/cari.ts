import type { db, Tx } from "../../db";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { daftarBerkas } from "../belanja/baca";
import { bolehLihatBelanja } from "../belanja/giliran";
import { daftarPemasokKatalog } from "../katalog/baca";

type Conn = Tx | typeof db;
const MAKS_PER_JENIS = 3;
const huruf = (t: string) => t.toLocaleLowerCase("id");

export type HasilCariKeuangan = { nota: { id: string; judul: string; ket: string }[]; pemasok: { id: string; nama: string; jenis: string }[] };

/** Kotak cari Beranda Keuangan (beranda.md §3.1): pengajuan/nota lewat pencarian Belanja, dan tempat beli dari Katalog. Obat dicari di Stok. */
export async function cariKeuangan(conn: Conn, s: { klinikId: string; izin: IzinPenuh }, kata: string): Promise<HasilCariKeuangan> {
  const [berkas, pemasok] = await Promise.all([
    bolehLihatBelanja(s.izin) ? daftarBerkas(conn, s.klinikId, s.izin, { status: "semua", cari: kata, halaman: 1 }) : null,
    levelCukup(s.izin.stok, "lihat") ? daftarPemasokKatalog(conn, s.klinikId) : [],
  ]);
  return {
    nota: (berkas?.baris ?? []).slice(0, MAKS_PER_JENIS).map((b) => ({ id: b.id, judul: b.judul, ket: `${b.no} · ${b.tanggal}` })),
    pemasok: pemasok.filter((p) => huruf(p.nama).includes(huruf(kata))).slice(0, MAKS_PER_JENIS).map((p) => ({ id: p.id, nama: p.nama, jenis: p.jenis })),
  };
}
