import { and, count, eq, inArray, ne } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { pasien } from "../../db/schema/pasien";
import { pemasok } from "../../db/schema/pengadaan";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { anggaranBerlaku } from "../uang/anggaran";
import { bacaTahunAnggaran } from "./periode";
import { bacaNilai } from "./baca";
import { daftarKalender } from "./kalender";

type Conn = Tx | typeof db;
export type LangkahSetup = { no: number; judul: string; siap: boolean; ket: string; href: string; tombol: string };
const PENGGUNA_MINIMAL = 2;

const jumlah = async (q: Promise<{ n: number }[]>) => (await q)[0].n;

/** Tujuh langkah menyiapkan SEDIA. Status dihitung dari data yang ada (bukan disimpan), jadi tidak bisa menyimpang dari keadaan sebenarnya. */
export async function bacaSetup(conn: Conn, klinikId: string, sekarang: Date): Promise<LangkahSetup[]> {
  const periode = await bacaTahunAnggaran(conn, klinikId, hariIni(sekarang));
  const [nilai, orang, mahasiswi, batchAda, obatAda, pemasokAda, anggaran, kalender] = await Promise.all([
    bacaNilai(conn, klinikId),
    jumlah(conn.select({ n: count() }).from(pengguna).where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.aktif, true)))),
    jumlah(conn.select({ n: count() }).from(pasien).where(and(eq(pasien.klinikId, klinikId), inArray(pasien.jenis, ["mahasiswi", "pegawai"])))),
    jumlah(conn.select({ n: count() }).from(batch).where(and(eq(batch.klinikId, klinikId), ne(batch.status, "HABIS")))),
    jumlah(conn.select({ n: count() }).from(obat).where(and(eq(obat.klinikId, klinikId), eq(obat.aktif, true)))),
    jumlah(conn.select({ n: count() }).from(pemasok).where(and(eq(pemasok.klinikId, klinikId), eq(pemasok.aktif, true)))),
    anggaranBerlaku(klinikId, periode.mulai, conn),
    daftarKalender(conn, klinikId),
  ]);
  const { nama, alamat, npwp } = nilai.ukk;
  return [
    { no: 1, judul: "Data UKK & kop", siap: !!(nama && alamat && npwp), ket: "Nama, alamat, dan NPWP lembaga muncul di surat, laporan, dan LPJ.", href: "/pengaturan?bagian=ukk", tombol: "Atur Data UKK & kop surat" },
    { no: 2, judul: "Pengguna & peran", siap: orang >= PENGGUNA_MINIMAL, ket: `${orang} pengguna aktif; perlu perawat dan keuangan.`, href: "/pengaturan?bagian=pengguna", tombol: "Lihat Pengguna & hak" },
    { no: 3, judul: "Data pasien (mahasiswi & pegawai)", siap: mahasiswi > 0, ket: `${mahasiswi} orang di buku induk.`, href: "/mahasiswi", tombol: "Buka Pasien (impor)" },
    { no: 4, judul: "Stok awal per batch", siap: batchAda > 0, ket: `${batchAda} batch bersisa atau berstatus aktif.`, href: "/stok", tombol: "Buka Stok" },
    { no: 5, judul: "Katalog & pemasok", siap: obatAda > 0 && pemasokAda > 0, ket: `${obatAda} obat aktif, ${pemasokAda} tempat beli.`, href: "/katalog", tombol: "Buka Katalog" },
    { no: 6, judul: "Anggaran tahun berjalan", siap: anggaran !== null, ket: anggaran ? `Anggaran ${periode.nama} sudah ditetapkan.` : `Anggaran ${periode.nama} belum ditetapkan.`, href: "/anggaran", tombol: "Buka Anggaran" },
    { no: 7, judul: "Kalender akademik", siap: kalender.length > 0, ket: `${kalender.length} kegiatan.`, href: "/pengaturan?bagian=kalender", tombol: "Atur Kalender akademik" },
  ];
}

/** "Selesai setup": hanya catatan di Catatan aktivitas (status langkah dihitung dari data, bukan disimpan). Dicatat atas nama pengguna yang menekan tombolnya. */
export async function tandaiSetupSelesai(conn: typeof db, s: { klinikId: string; penggunaId: string }, sekarang: Date): Promise<void> {
  await conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const langkah = await bacaSetup(tx, s.klinikId, sekarang);
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Pengaturan", objekJenis: "pengaturan:setup", objekId: null,
      apa: `Setup awal ditandai selesai: ${langkah.filter((l) => l.siap).length} dari ${langkah.length} langkah siap` });
  });
}
