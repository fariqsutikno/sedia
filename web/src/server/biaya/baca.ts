import { and, eq, inArray, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { batch, mutasiStok, obat, kelompokPenyakit } from "../../db/schema/obat";
import { kunjungan, pasien } from "../../db/schema/pasien";
import type { Penanggung } from "../../lib/acuanBiaya";
import { rp, rpJt } from "../../lib/format";
import {
  biayaLayanan, kelompokUtama, nilaiJasa, MIN_KELOMPOK_KEUANGAN, MIN_SEL_KEUANGAN, perKelompokKunjungan, perKelompokObat, perPenanggung, perkiraanBiaya, ringkasBiaya, susunTemuan, tabelSilang, type BarisBiaya, type Temuan,
} from "../../lib/rumus/biaya";
import { awalBulan as awalBulanKalender, awalBulanBerikut, type TahunAnggaran } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { bulanPenuh, tambahHari } from "../../lib/tanggal";
import { ZONA_KLINIK } from "../../lib/zona";
import { levelCukup } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { daftarTarif } from "../pengaturan/baca";
import { cekCocok } from "../../lib/rumus/opname";
import { bacaStokObat, nilaiStok } from "../stok/baca";
import { persediaanAwal } from "../stok/opname";
import { bacaHalamanAnggaran } from "../uang/halaman";

type Conn = Tx | typeof db;
const AWAL_BULAN_TEKS = 7; // "YYYY-MM".length
const HARI_PEKAN = 7;
const PANJANG_TAHUN = 4;
const PERSEN = 100;
const jamFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const tanggalLokal = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK });

/** Baris pelayanan: satu per kunjungan selesai. Nama, nomor identitas, nama obat, dan tindakan hanya ada bila pembaca boleh melihat data klinis. */
export type BarisTampil = BarisBiaya & { nomor: string; jam: string; pasien: string | null; obatNama: string[] | null };

const DIGIT_URUT = 3;
/** "2026-11" → "2611". */
const nomorBulan = (periode: string) => periode.replace("-", "").slice(PANJANG_TAHUN_PENDEK);
const PANJANG_TAHUN_PENDEK = 2;
const awalBulan = (tanggal: string) => `${tanggal.slice(0, AWAL_BULAN_TEKS)}-01`;
const bulanLalu = (hari: string) => { const a = awalBulan(hari); const akhir = tambahHari(a, -1); return { dari: awalBulan(akhir), sampai: akhir }; };

/**
 * Baris pelayanan dalam rentang. Biaya obat = Σ jumlah keluar × harga beli batch yang benar-benar diambil (FEFO, dari mutasi stok);
 * batch tanpa harga memakai harga acuan obat, lalu 0.
 */
export async function bacaBaris(conn: Conn, klinikId: string, dari: string, sampai: string, lihatKlinis: boolean): Promise<BarisTampil[]> {
  const awal = awalBulan(dari);
  const lokal = sql`(${kunjungan.selesai} AT TIME ZONE ${ZONA_KLINIK})::date`;
  const rows = await conn.select({ k: kunjungan, jenis: pasien.jenis, nama: pasien.nama, nomorId: pasien.nomorIdentitas })
    .from(kunjungan).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
    .where(and(eq(kunjungan.klinikId, klinikId), eq(kunjungan.status, "selesai"), sql`${lokal} >= ${awal}::date`, sql`${lokal} <= ${sampai}::date`))
    .orderBy(kunjungan.selesai, kunjungan.id);
  const pakai = rows.length ? await conn.select({
    kunjunganId: mutasiStok.dokumenId, jumlah: mutasiStok.jumlah, harga: batch.hargaBeli, acuan: obat.hargaBeliAcuan, nama: obat.nama, kelompok: kelompokPenyakit.nama,
  }).from(mutasiStok).innerJoin(batch, eq(batch.id, mutasiStok.batchId)).innerJoin(obat, eq(obat.id, batch.obatId)).leftJoin(kelompokPenyakit, eq(kelompokPenyakit.id, obat.kelompokPenyakitId))
    .where(and(eq(mutasiStok.klinikId, klinikId), eq(mutasiStok.jenis, "keluar_resep"), eq(mutasiStok.dokumenJenis, "kunjungan"), inArray(mutasiStok.dokumenId, rows.map((r) => r.k.id)))) : [];

  const urut = new Map<string, number>();
  const hasil: BarisTampil[] = [];
  for (const { k, jenis, nama, nomorId } of rows) {
    const tanggal = tanggalLokal.format(k.selesai!);
    const periodeNomor = tanggal.slice(0, AWAL_BULAN_TEKS);
    const n = (urut.get(periodeNomor) ?? 0) + 1;
    urut.set(periodeNomor, n);
    if (tanggal < dari) continue;
    const obatKunjungan = pakai.filter((p) => p.kunjunganId === k.id);
    hasil.push({
      id: k.id, tanggal, penanggung: jenis as Penanggung, tindakan: k.tindakan ?? [], // dipakai menghitung biaya layanan; tidak ditampilkan bila pembaca tanpa hak klinis
      nomor: `K-${nomorBulan(periodeNomor)}-${String(n).padStart(DIGIT_URUT, "0")}`, jam: jamFormat.format(k.selesai!).replace(":", "."),
      pasien: lihatKlinis ? `${nama}${jenis === "tamu" ? "" : ` · ${nomorId}`}` : null,
      obat: obatKunjungan.map((p) => ({ kelompok: kelompokUtama(p.kelompok), jumlah: -Number(p.jumlah), biaya: -Number(p.jumlah) * (p.harga ?? p.acuan ?? 0) })),
      obatNama: lihatKlinis ? obatKunjungan.map((p) => `${p.nama.split(" ")[0]} ${-Number(p.jumlah)}`) : null,
    });
  }
  return hasil;
}

async function nilaiRusak(conn: Conn, klinikId: string, dari: string, sampai: string): Promise<number> {
  const lokal = sql`(${mutasiStok.waktu} AT TIME ZONE ${ZONA_KLINIK})::date`;
  const [r] = await conn.select({ nilai: sql<string>`coalesce(sum(-${mutasiStok.jumlah} * coalesce(${batch.hargaBeli}, ${obat.hargaBeliAcuan}, 0)), 0)` })
    .from(mutasiStok).innerJoin(batch, eq(batch.id, mutasiStok.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
    .where(and(eq(mutasiStok.klinikId, klinikId), eq(mutasiStok.jenis, "pemusnahan"), sql`${lokal} >= ${dari}::date`, sql`${lokal} <= ${sampai}::date`));
  return Number(r.nilai);
}

export type Biaya = {
  hari: string; periode: { dari: string; sampai: string }; lihatKlinis: boolean; lihatAnggaran: boolean;
  baris: BarisTampil[]; ringkas: ReturnType<typeof ringkasBiaya>; penanggung: ReturnType<typeof perPenanggung>;
  kelompok: ReturnType<typeof perKelompokObat>; silang: ReturnType<typeof tabelSilang>; sembunyi: (kelompok: string, p: Penanggung) => boolean;
  layananPer: (b: BarisBiaya) => number; jasaPer: (b: BarisBiaya) => number; rusak: number; sisa: number; adaAnggaran: boolean; bulan: number; tahun: number;
  /** Tahun anggaran yang memuat hari ini; bulan LPJ dan perkiraan mengikutinya. */
  tahunAnggaran: TahunAnggaran; perkiraan: ReturnType<typeof perkiraanBiaya>; temuan: Temuan[]; kelompokKunjungan: ReturnType<typeof perKelompokKunjungan>;
  utang: { id: string; berkasId: string; notaId: string; nomor: string; ket: string; tempat: string; nilai: number; pembayar: string }[];
  /** Cek cocok persediaan bulan ini; null bila belum ada opname bulan lalu yang disetujui. */
  cek: ReturnType<typeof cekCocok> | null;
  lpj: { bulan: number; belanja: number; obat: number; layanan: number; rusak: number; persediaanAkhir: number; akhirDiketahui: boolean; jasa: number; n: number };
};

/** Semua angka halaman Biaya pelayanan dalam satu baca. Peran tanpa hak klinis tidak pernah menerima nama, nomor identitas, nama obat, atau tindakan. */
export async function bacaBiaya(conn: Conn, s: SesiAktif, sekarang: Date, periodeMinta: { dari: string; sampai: string }, bulanPilih?: number): Promise<Biaya> {
  const hari = hariIni(sekarang);
  const lihatKlinis = levelCukup(s.izin.pasien, "lihat");
  const awalIni = awalBulan(hari);
  const lalu = bulanLalu(hari);
  const [tarif, barisPeriode, barisBulan, barisLalu, rusak, stok, h, awalPersediaan] = await Promise.all([
    daftarTarif(conn, s.klinikId),
    bacaBaris(conn, s.klinikId, periodeMinta.dari, periodeMinta.sampai, lihatKlinis),
    bacaBaris(conn, s.klinikId, awalIni, hari, false),
    bacaBaris(conn, s.klinikId, lalu.dari, lalu.sampai, false),
    nilaiRusak(conn, s.klinikId, awalIni, hari),
    bacaStokObat(s.klinikId, sekarang, conn),
    bacaHalamanAnggaran(conn, s.klinikId, s.klinikNama, sekarang),
    persediaanAwal(conn, s.klinikId, awalIni),
  ]);
  const ringkas = ringkasBiaya(barisPeriode, tarif);
  const ringkasBulan = ringkasBiaya(barisBulan, tarif);
  const ringkasLalu = ringkasBiaya(barisLalu, tarif);
  const silang = tabelSilang(barisPeriode);
  const kelompok = perKelompokObat(barisPeriode);
  const kelompokBulan = perKelompokObat(barisBulan);
  const totalObatBulan = kelompokBulan.reduce((n, x) => n + x.biaya, 0);

  const nilaiPersediaan = nilaiStok(stok);
  const bulanIni = Number(hari.slice(PANJANG_TAHUN + 1, AWAL_BULAN_TEKS));
  // Bulan LPJ yang bisa dipilih: bulan tahun anggaran ini sampai bulan berjalan (nomor bulan kalender); selain itu bulan berjalan.
  const dipilih = h.periode.bulan.slice(0, h.urut).findIndex((x) => x.bulan === bulanPilih);
  const urutPilih = dipilih >= 0 ? dipilih : h.urut - 1;
  const { tahun: tahunLpj, bulan: bulanLpj } = h.periode.bulan[urutPilih];
  const lpjBulanIni = urutPilih === h.urut - 1;
  const awalLpj = awalBulanKalender(tahunLpj, bulanLpj);
  const akhirLpj = lpjBulanIni ? hari : tambahHari(awalBulanBerikut(tahunLpj, bulanLpj), -1);
  const [barisLpj, rusakLpj] = lpjBulanIni ? [barisBulan, rusak] : await Promise.all([bacaBaris(conn, s.klinikId, awalLpj, akhirLpj, false), nilaiRusak(conn, s.klinikId, awalLpj, akhirLpj)]);
  const ringkasLpj = lpjBulanIni ? ringkasBulan : ringkasBiaya(barisLpj, tarif);
  const hariBerjalan = Number(hari.slice(AWAL_BULAN_TEKS + 1));
  const tahun = Number(hari.slice(0, PANJANG_TAHUN));
  const bulan = bulanIni;
  const biayaHarian = ringkasBulan.obat / Math.max(1, hariBerjalan - 1);
  const cukupHari = ringkasBulan.n > 0 && biayaHarian > 0 ? Math.round(nilaiPersediaan / biayaHarian) : null;
  const { anggaran, terpakai, adaAnggaran } = h.ringkas;
  const sisa = anggaran - terpakai;
  const perkiraan = perkiraanBiaya({
    sisaBulan: h.periode.bulan.slice(h.urut - 1), hari: hariBerjalan, kunjunganBulanIni: ringkasBulan.n,
    kunjungan7Hari: barisBulan.filter((b) => b.tanggal > tambahHari(hari, -HARI_PEKAN)).length, rata: ringkasBulan.rata,
  });
  const belumDiganti = h.talangan.filter((t) => !t.digantiCara);
  const terbesar = kelompokBulan[0];
  const cek = awalPersediaan === null ? null
    : cekCocok({ awal: awalPersediaan, belanja: h.belanjaPerBulan[h.urut - 1], biayaObat: ringkasBulan.obat, rusak, diLemari: nilaiPersediaan });
  const temuan = susunTemuan({
    sisaAkhir: sisa - perkiraan.total[1], bulanAkhir: bulanPenuh(h.periode.bulan.at(-1)!.bulan), adaAnggaran: adaAnggaran && !lihatKlinis, utang: { total: belumDiganti.reduce((n, t) => n + t.nilai, 0), n: belumDiganti.length },
    rata: ringkasBulan.rata, rataLalu: ringkasLalu.n > 0 ? ringkasLalu.rata : null, cukupHari, nilaiPersediaan, rusak, selisihPersediaan: cek?.selisih,
    kelompokTerbesar: terbesar && totalObatBulan > 0 ? { kelompok: terbesar.kelompok, persen: Math.round((terbesar.biaya / totalObatBulan) * PERSEN) } : null, rp, rpJt,
  });

  return {
    hari, periode: periodeMinta, lihatKlinis, lihatAnggaran: !lihatKlinis, baris: barisPeriode, ringkas, penanggung: perPenanggung(barisPeriode, tarif), kelompok, silang,
    // Keuangan: sel dengan kurang dari 5 kunjungan disembunyikan (privasi); Perawat melihat semua.
    sembunyi: (k, p) => { const n = silang.baris.find((x) => x.kelompok === k)?.sel[p].n ?? 0; return !lihatKlinis && n > 0 && n < MIN_SEL_KEUANGAN; },
    layananPer: (r) => biayaLayanan(r, tarif), jasaPer: (r) => nilaiJasa(r, tarif), rusak, sisa, adaAnggaran, bulan, tahun, tahunAnggaran: h.periode, perkiraan, temuan, cek,
    kelompokKunjungan: perKelompokKunjungan(barisBulan, (r) => biayaLayanan(r, tarif)).filter((x) => lihatKlinis || x.n >= MIN_KELOMPOK_KEUANGAN),
    utang: belumDiganti.map((t) => ({ id: t.id, berkasId: t.berkasId, notaId: t.notaId, nomor: t.nomorNota ?? t.berkasNo, ket: t.judul, tempat: t.tempatBeli, nilai: t.nilai, pembayar: t.pembayar })),
    // Nilai persediaan akhir hanya diketahui untuk bulan berjalan (stok sekarang); bulan lalu tidak punya potret nilai.
    lpj: { bulan: bulanLpj, belanja: h.belanjaPerBulan[urutPilih], obat: ringkasLpj.obat, layanan: ringkasLpj.layanan, rusak: rusakLpj, persediaanAkhir: nilaiPersediaan, akhirDiketahui: lpjBulanIni, jasa: ringkasLpj.jasa, n: ringkasLpj.n },
  };
}

