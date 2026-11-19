import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { MAKS_BARIS } from "../../lib/aktivitas";
import { keCsv } from "../../lib/rumus/laporan";
import { hariIni } from "../../lib/rumus/stok";
import { ZONA_KLINIK } from "../../lib/zona";
import { bacaAktivitas } from "../aktivitas/baca";
import { catatAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import { bangunEkspor, DATASET } from "./ekspor";
import { buatZip, type BerkasZip } from "./zip";

type Conn = Tx | typeof db;
export type SesiCadangan = { klinikId: string; penggunaId: string; izin: IzinPenuh; bolehLihatRupiah: boolean };
export type RiwayatCadangan = { id: string; waktu: Date; oleh: string; ringkas: string };
const OBJEK_CADANGAN = "cadangan";
/** Cadangan memuat semua data klinik; dibatasi supaya tidak dipakai menguras server. */
const MAKS_CADANGAN = 3;
const JENDELA_CADANGAN_MENIT = 10;
const RIWAYAT_MAKS = 10;
const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const RAHASIA = "(rahasia)";

export type HasilCadangan = { zip: Buffer; nama: string; lengkap: boolean };

/**
 * Satu ZIP berisi CSV semua dataset yang boleh dilihat pembuatnya: data kesehatan hanya bagi pemegang hak data pasien, rupiah hanya bagi
 * yang boleh melihatnya, kolom Sebelum/Sesudah catatan aktivitas disembunyikan bagi yang tanpa hak. Tercatat atas nama pembuat.
 */
export async function buatCadangan(conn: typeof db, s: SesiCadangan, sekarang: Date): Promise<HasilCadangan> {
  if (!levelCukup(s.izin.laporan, "lihat")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const lengkap = levelCukup(s.izin.pasien, "kerjakan");
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const [{ n }] = await tx.select({ n: count() }).from(catatanAktivitas).where(and(
      eq(catatanAktivitas.klinikId, s.klinikId), eq(catatanAktivitas.penggunaId, s.penggunaId), eq(catatanAktivitas.objekJenis, OBJEK_CADANGAN),
      gt(catatanAktivitas.waktu, sql`now() - make_interval(mins => ${JENDELA_CADANGAN_MENIT}::int)`)));
    if (n >= MAKS_CADANGAN) throw new GalatSedia("TERLALU_SERING");
    const berkas: BerkasZip[] = [];
    const dilewati: string[] = [];
    for (const d of DATASET) {
      if ((d.kesehatan && !lengkap) || (d.uang && !s.bolehLihatRupiah)) { dilewati.push(d.nama); continue; }
      const b = await bangunEkspor(tx, s.klinikId, d.id, s.bolehLihatRupiah, sekarang);
      berkas.push({ nama: `${d.berkas}.csv`, isi: keCsv(b.kepala, b.baris) });
    }
    const aktivitas = await bacaAktivitas(tx, s.klinikId, levelCukup(s.izin.pasien, "lihat"), { q: "", orang: "", jenis: "", dari: "", sampai: "" });
    berkas.push({ nama: "catatan-aktivitas.csv", isi: keCsv(["Waktu", "Oleh", "Jenis", "Apa", "Sebelum", "Sesudah", "Alasan"],
      aktivitas.baris.map((b) => [WAKTU.format(b.waktu), b.orang, b.jenis, b.apa, b.tersembunyi ? RAHASIA : (b.sebelum ?? ""), b.tersembunyi ? RAHASIA : (b.sesudah ?? ""), b.alasan ?? ""])) });
    const catatanSaya = [
      `Cadangan SEDIA ${hariIni(sekarang)}. Setiap berkas CSV dibuka langsung di Excel.`,
      `Catatan aktivitas memuat paling banyak ${MAKS_BARIS} catatan terbaru.`,
      dilewati.length ? `Tidak termasuk (di luar hak pembuat cadangan): ${dilewati.join(", ")}.` : "Semua data termasuk.",
    ].join("\r\n");
    berkas.push({ nama: "BACA-SAYA.txt", isi: catatanSaya });
    const zip = buatZip(berkas, sekarang);
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Ekspor data", objekJenis: OBJEK_CADANGAN, objekId: null,
      apa: `Cadangan ${dilewati.length ? "tanpa data yang bukan hak pembuat" : "lengkap"}`, sesudah: `${berkas.length - 1} berkas, ${zip.length} byte (ZIP)` });
    return { zip, nama: `cadangan-sedia-${hariIni(sekarang)}.zip`, lengkap: dilewati.length === 0 };
  });
}

/** Riwayat cadangan dari Catatan aktivitas: siapa dan kapan. Berkasnya sendiri tidak disimpan di server. */
export async function bacaRiwayatCadangan(conn: Conn, klinikId: string): Promise<RiwayatCadangan[]> {
  const rows = await conn.select({ a: catatanAktivitas, oleh: pengguna.nama }).from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.objekJenis, OBJEK_CADANGAN))).orderBy(desc(catatanAktivitas.waktu)).limit(RIWAYAT_MAKS);
  return rows.map(({ a, oleh }) => ({ id: a.id, waktu: a.waktu, oleh: oleh ?? "SEDIA", ringkas: `${a.apa} · ${typeof a.sesudah === "string" ? a.sesudah : ""}` }));
}
