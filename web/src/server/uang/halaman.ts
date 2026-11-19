import { and, desc, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { berkasBelanja, nota } from "../../db/schema/belanja";
import { paket, pengguna } from "../../db/schema/orang";
import { anggaranVersi, awalTahunAnggaran, danaMasuk, lpjBulanan, talangan } from "../../db/schema/uang";
import { susunBukuKas, type BarisKas, type BarisKasSaldo } from "../../lib/rumus/anggaran";
import { urutBulan, type TahunAnggaran } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { bacaBatasTalangan } from "../belanja/nota";
import { bacaTahunAnggaran } from "../pengaturan/periode";
import { ringkasanAnggaran, type AnggaranTahun } from "./ringkasan";

type Conn = Tx | typeof db;
const AWAL_BULAN = 5;
const AKHIR_BULAN = 7;

export type TalanganTampil = {
  id: string; berkasId: string; notaId: string; judul: string; berkasNo: string; tempatBeli: string; nomorNota: string | null;
  dibayarPada: string; nilai: number; pembayar: string; digantiCara: "transfer" | "tunai" | null; digantiPada: string | null;
};
export type HalamanAnggaran = {
  ringkas: AnggaranTahun;
  /** Tahun anggaran yang memuat hari ini. Semua larik per bulan di bawah berurutan menurut `periode.bulan`. */
  periode: TahunAnggaran;
  /** Urutan bulan berjalan di tahun anggaran (1 = bulan mulai) dan nomor bulan kalendernya (1-12). */
  urut: number; bulanBerjalan: number; hari: string;
  versi: { nomor: number; nilai: number; pembagian: "pola" | "rata"; tanggal: string; oleh: string; alasan: string }[];
  danaMasuk: { id: string; tanggal: string; keterangan: string; jumlah: number }[];
  /** Nilai nota tiap bulan tahun anggaran (indeks 0 = bulan mulai), sama dengan hitungan Terpakai. */
  belanjaPerBulan: number[];
  /** Jumlah nota dan yang belum berfoto per bulan, untuk pemeriksaan LPJ. */
  notaPerBulan: { jumlah: number; tanpaFoto: number }[];
  kas: BarisKasSaldo[];
  talangan: TalanganTampil[];
  /** Menurut nomor bulan kalender (1-12); unik di dalam satu tahun anggaran. */
  lpj: Record<number, { diserahkanPada: string; kepada: string }>;
  batasTalangan: number | null;
  klinikNama: string;
  perawatNama: string | null;
};

/** Semua data kartu Anggaran & kas dalam satu baca; angka uang tidak dihitung di sini selain jumlah per bulan dan buku kas. */
export async function bacaHalamanAnggaran(conn: Conn, klinikId: string, klinikNama: string, sekarang: Date): Promise<HalamanAnggaran> {
  const hari = hariIni(sekarang);
  const periode = await bacaTahunAnggaran(conn, klinikId, hari);
  const { mulai: dari, sampai } = periode;
  const tahunKalender = [...new Set(periode.bulan.map((b) => b.tahun))];
  const [ringkas, versiSemua, dana, notaTahun, talanganSemua, lpjTahun, batasTalangan, [perawat]] = await Promise.all([
    ringkasanAnggaran(conn, klinikId, sekarang),
    conn.select().from(anggaranVersi).where(and(eq(anggaranVersi.klinikId, klinikId), sql`${awalTahunAnggaran} = ${dari}::date`)).orderBy(desc(anggaranVersi.nomor)),
    conn.select().from(danaMasuk).where(and(eq(danaMasuk.klinikId, klinikId), gte(danaMasuk.tanggal, dari), lt(danaMasuk.tanggal, sampai))).orderBy(danaMasuk.createdAt),
    conn.select({ n: nota, berkasNo: berkasBelanja.no }).from(nota).innerJoin(berkasBelanja, eq(berkasBelanja.id, nota.berkasId))
      .where(and(eq(nota.klinikId, klinikId), gte(nota.tanggal, dari), lt(nota.tanggal, sampai))),
    conn.select({ t: talangan, nama: pengguna.namaPendek, namaLengkap: pengguna.nama, berkasId: berkasBelanja.id, judul: berkasBelanja.judul, berkasNo: berkasBelanja.no })
      .from(talangan).innerJoin(pengguna, eq(pengguna.id, talangan.dibayarOleh))
      .innerJoin(nota, eq(nota.id, talangan.notaId)).innerJoin(berkasBelanja, eq(berkasBelanja.id, nota.berkasId))
      .where(and(eq(talangan.klinikId, klinikId), isNotNull(talangan.notaId))).orderBy(desc(talangan.dibayarPada)),
    conn.select().from(lpjBulanan).where(and(eq(lpjBulanan.klinikId, klinikId), inArray(lpjBulanan.tahun, tahunKalender))),
    bacaBatasTalangan(conn, klinikId),
    conn.select({ nama: pengguna.nama }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId))
      .where(and(eq(pengguna.klinikId, klinikId), eq(paket.kunci, "perawat"), eq(pengguna.aktif, true))).limit(1),
  ]);
  const oleh = new Map((await conn.select({ id: pengguna.id, nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengguna).where(eq(pengguna.klinikId, klinikId))).map((p) => [p.id, p.nama ?? p.lengkap]));

  const belanjaPerBulan = Array<number>(periode.bulan.length).fill(0);
  const notaPerBulan = periode.bulan.map(() => ({ jumlah: 0, tanpaFoto: 0 }));
  for (const { n } of notaTahun) {
    const b = urutBulan(periode, n.tanggal) - 1;
    belanjaPerBulan[b] += n.nilai;
    if (n.sumber !== "koreksi") { notaPerBulan[b].jumlah += 1; if (!n.fotoKunci) notaPerBulan[b].tanpaFoto += 1; }
  }

  const talanganDariNota = new Map(talanganSemua.filter((x) => x.t.notaId).map((x) => [x.t.notaId as string, x]));
  const baris: BarisKas[] = [
    ...dana.map((d) => ({ tanggal: d.tanggal, ket: d.keterangan, sub: "Dari pusat", masuk: d.jumlah, keluar: 0 })),
    ...notaTahun.flatMap(({ n, berkasNo }): BarisKas[] => {
      if (n.sumber !== "talangan") {
        return [{ tanggal: n.tanggal, ket: n.sumber === "koreksi" ? `Koreksi ${n.no}` : `Belanja ${berkasNo}`, sub: `${n.tempatBeli} · ${n.no}`, masuk: 0, keluar: n.nilai }];
      }
      const t = talanganDariNota.get(n.id)?.t;
      // Uang perawat baru keluar dari kas saat diganti (PRD R4); sebelum itu ia utang.
      return t?.digantiPada ? [{ tanggal: t.digantiPada, ket: `Ganti talangan ${oleh.get(t.dibayarOleh) ?? "perawat"}`, sub: `${n.tempatBeli} · ${n.no}`, masuk: 0, keluar: n.nilai }] : [];
    }),
  ];

  const lpj = Object.fromEntries(lpjTahun.filter((l) => l.diserahkanPada && periode.bulan.some((b) => b.tahun === l.tahun && b.bulan === l.bulan)).map((l) => [l.bulan, { diserahkanPada: l.diserahkanPada as string, kepada: l.diserahkanKepada as string }]));
  return {
    ringkas, periode, urut: urutBulan(periode, hari), bulanBerjalan: Number(hari.slice(AWAL_BULAN, AKHIR_BULAN)), hari, batasTalangan, klinikNama, perawatNama: perawat?.nama ?? null,
    versi: versiSemua.map((v) => ({ nomor: v.nomor, nilai: v.nilai, pembagian: v.pembagian, tanggal: v.tanggal, oleh: oleh.get(v.oleh) ?? "", alasan: v.alasan })),
    danaMasuk: dana.map((d) => ({ id: d.id, tanggal: d.tanggal, keterangan: d.keterangan, jumlah: d.jumlah })),
    belanjaPerBulan, notaPerBulan, kas: susunBukuKas(baris), lpj,
    talangan: talanganSemua.map((x): TalanganTampil => ({
      id: x.t.id, berkasId: x.berkasId, notaId: x.t.notaId as string, judul: x.judul, berkasNo: x.berkasNo, tempatBeli: x.t.tempatBeli, nomorNota: x.t.nomorNota,
      dibayarPada: x.t.dibayarPada.toISOString(), nilai: x.t.nilai, pembayar: x.nama ?? x.namaLengkap, digantiCara: x.t.digantiCara, digantiPada: x.t.digantiPada,
    })),
  };
}
