import { and, eq, inArray } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { obat } from "../../db/schema/obat";
import { hitungKebutuhan, type Kebutuhan } from "../../lib/rumus/perkiraanKebutuhan";
import { hargaTerakhirPerObat } from "../belanja/harga";
import { saranBaru, saranBelanja } from "../belanja/saran";
import { bacaStokObat, statistikHarianPerObat } from "../stok/baca";

type Conn = Tx | typeof db;

export type BarisObat = {
  obatId: string; nama: string; satuan: string; stok: number; harga: number; kelompokId: string;
  /** Dasar hitungan, supaya "Contoh hitungan" memakai angka yang sama dengan barisnya. */
  harian: number; faktor: number; lamaKirim: number; kebutuhan: Kebutuhan;
};
export type KebutuhanObat = {
  /** Obat yang stoknya kurang untuk sampai belanja berikutnya, paling genting (cukup paling sedikit hari) dulu. */
  kurang: BarisObat[];
  cukup: BarisObat[];
  /** Obat keras tidak dihitung: belum ada pelimpahan dokter. */
  keras: string[];
  /** Obat tanpa pemakaian 90 hari terakhir: tidak ada dasar untuk menghitung. */
  tanpaPemakaian: number;
  nilaiBelanja: number;
  /** Berapa obat yang kurang ini juga sudah disarankan di halaman Belanja. */
  adaDiBelanja: number;
};

/** faktor per kelompok_id = rata-rata perkiraan ÷ rata-rata nyata terakhir (lib faktorObat); obat tanpa kelompok tidak dihitung. */
export async function bacaKebutuhan(klinikId: string, faktorPerKelompok: ReadonlyMap<string, number>, sekarang: Date, conn: Conn = db): Promise<KebutuhanObat> {
  const kelompokIds = [...faktorPerKelompok.keys()];
  if (kelompokIds.length === 0) return { kurang: [], cukup: [], keras: [], tanpaPemakaian: 0, nilaiBelanja: 0, adaDiBelanja: 0 };
  const milik = await conn.select({ id: obat.id, kelompokId: obat.kelompokPenyakitId, stokMinimum: obat.stokMinimum }).from(obat)
    .where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true), inArray(obat.kelompokPenyakitId, kelompokIds)));
  const kelompokDari = new Map(milik.map((o) => [o.id, o]));
  const [stok, statistik, harga, saran] = await Promise.all([
    bacaStokObat(klinikId, sekarang, conn), statistikHarianPerObat(conn, klinikId, sekarang),
    hargaTerakhirPerObat(conn, klinikId), saranBelanja(conn, klinikId, sekarang),
  ]);

  const kurang: BarisObat[] = [];
  const cukup: BarisObat[] = [];
  const keras: string[] = [];
  let tanpaPemakaian = 0;
  for (const s of stok) {
    const m = kelompokDari.get(s.obatId);
    if (!m?.kelompokId) continue;
    if (s.golonganObat === "keras") { keras.push(s.nama); continue; }
    if (s.harian <= 0) { tanpaPemakaian += 1; continue; }
    const faktor = faktorPerKelompok.get(m.kelompokId) ?? 1;
    const kebutuhan = hitungKebutuhan(
      { harian: s.harian, sdHarian: statistik.get(s.obatId)?.sd ?? 0, stok: s.stok, lamaKirim: s.lamaKirim, stokMinimum: Number(m.stokMinimum) }, faktor,
    );
    const baris = {
      obatId: s.obatId, nama: s.nama, satuan: s.satuan, stok: s.stok, harga: harga.get(s.obatId) ?? 0, kelompokId: m.kelompokId,
      harian: s.harian, faktor, lamaKirim: s.lamaKirim, kebutuhan,
    };
    (kebutuhan.kurang > 0 ? kurang : cukup).push(baris);
  }
  const urut = (a: BarisObat, b: BarisObat) => a.kebutuhan.cukupHari - b.kebutuhan.cukupHari || a.nama.localeCompare(b.nama);
  kurang.sort(urut);
  cukup.sort(urut);
  const disarankan = new Set(saranBaru(saran).filter((s) => s.jumlah > 0).map((s) => s.obatId));
  return {
    kurang, cukup, keras: keras.sort(), tanpaPemakaian,
    nilaiBelanja: kurang.reduce((n, b) => n + b.kebutuhan.kurang * b.harga, 0),
    adaDiBelanja: kurang.filter((b) => disarankan.has(b.obatId)).length,
  };
}
