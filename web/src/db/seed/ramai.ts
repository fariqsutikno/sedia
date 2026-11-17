import { and, eq, inArray } from "drizzle-orm";
import type { Tx } from "../index";
import { TINDAKAN_BAKU } from "../../lib/acuanPemeriksaan";
import { ZONA_KLINIK } from "../../lib/zona";
import { tambahHari } from "../../lib/tanggal";
import { catatAktivitas } from "../../server/audit/catat";
import { ajukan, buatBerkas, setujui, tambahBaris } from "../../server/belanja/berkas";
import { barisBerkas } from "../../server/belanja/dasar";
import { catatNota } from "../../server/belanja/nota";
import { terimaNota } from "../../server/belanja/penerimaan";
import { bacaPenyakitKlinik } from "../../server/katalog/penyakit";
import { bacaStokObat, nilaiStok } from "../../server/stok/baca";
import { catatanAktivitas } from "../schema/audit";
import { batch, mutasiStok, obat } from "../schema/obat";
import { opname, opnameBaris } from "../schema/opname";
import { paket, pengguna } from "../schema/orang";
import { kunjungan, kunjunganObat, pasien } from "../schema/pasien";

/**
 * Data contoh RAMAI untuk demo dan uji manual (bukan untuk e2e): ±75 hari kunjungan beserta obat keluar, tiga siklus belanja
 * (diajukan, disetujui, nota, diterima), dan tiga opname bulanan. Dipasang di atas seed dasar; dijalankan sekali.
 * Memakai fungsi aplikasi yang sama (belanja, stok) supaya angkanya konsisten di Biaya, Laporan, Perkiraan, dan Beranda.
 */
const HARI_MUNDUR = 75;
const MS_HARI = 86_400_000;
const PENANDA = "Data ramai dimuat";
const tglJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_KLINIK });

function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pilihBobot = <T>(rand: () => number, daftar: readonly (readonly [T, number])[]): T => {
  const total = daftar.reduce((n, [, b]) => n + b, 0);
  let r = rand() * total;
  for (const [x, b] of daftar) { r -= b; if (r <= 0) return x; }
  return daftar[0][0];
};
const waktuLokal = (tanggal: string, jam: number, menit: number) => new Date(`${tanggal}T${String(jam).padStart(2, "0")}:${String(menit).padStart(2, "0")}:00+07:00`);
/** "2028-05-09" → "05/28": bentuk ED yang diterima Penerimaan (bb/tt). */
const edBulanTahun = (iso: string): string => `${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
const akhirBulanLalu = (hari: string, mundur: number): string => {
  const [t, b] = hari.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1 - mundur + 1, 0));
  return d.toISOString().slice(0, 10);
};

export async function seedRamai(tx: Tx, klinikId: string, sekarang: Date): Promise<{ kunjungan: number; berkas: number; opname: number } | null> {
  const [sudah] = await tx.select({ id: catatanAktivitas.id }).from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.apa, PENANDA)));
  if (sudah) return null;
  const rand = mulberry32(2026);
  const hari = tglJakarta.format(sekarang);

  const orang = await tx.select({ id: pengguna.id, kunci: paket.kunci }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId)).where(eq(pengguna.klinikId, klinikId));
  const perawat = orang.find((o) => o.kunci === "perawat")!.id;
  const keuangan = orang.find((o) => o.kunci === "keuangan")!.id;
  const mahasiswi = await tx.select({ id: pasien.id }).from(pasien).where(and(eq(pasien.klinikId, klinikId), eq(pasien.jenis, "mahasiswi"), eq(pasien.status, "aktif")));
  const obatRows = await tx.select({ id: obat.id, harga: obat.hargaBeliAcuan }).from(obat).where(eq(obat.klinikId, klinikId));
  const hargaObat = new Map(obatRows.map((o) => [o.id, o.harga ?? 0]));
  const penyakit = (await bacaPenyakitKlinik(tx, klinikId, sekarang)).filter((p) => p.aktif);
  const bobotKode = penyakit.map((p) => [p, Math.max(1, p.perBulan || 1)] as const);
  const bobotBawaan = new Map([["J06.9", 41], ["K30", 27], ["N94.6", 22], ["R51", 19], ["R50.9", 17], ["A09", 11], ["L30.9", 10]]);
  const bobot = penyakit.map((p) => [p, bobotBawaan.get(p.kode) ?? bobotKode.find(([x]) => x === p)![1]] as const);

  // ── Kunjungan: hari kerja (Minggu libur), 5–12 per hari, obat keluar dari batch riwayat per obat.
  const batchRiwayat = new Map<string, { id: string; total: number }>();
  const baris: (typeof kunjungan.$inferInsert)[] = [];
  const obatBaris: (typeof kunjunganObat.$inferInsert)[] = [];
  const keluar: (typeof mutasiStok.$inferInsert)[] = [];
  const idBatchRiwayat = async (obatId: string): Promise<{ id: string; total: number }> => {
    let b = batchRiwayat.get(obatId);
    if (!b) {
      const [baru] = await tx.insert(batch).values({ klinikId, obatId, noBatch: `RM-${obatId.slice(0, 6).toUpperCase()}`, ed: tambahHari(hari, 365), status: "HABIS", hargaBeli: hargaObat.get(obatId) ?? 0 }).returning({ id: batch.id });
      b = { id: baru.id, total: 0 };
      batchRiwayat.set(obatId, b);
    }
    return b;
  };
  let nomorUrut = 0;
  for (let mundur = HARI_MUNDUR; mundur >= 1; mundur--) {
    const tanggal = tambahHari(hari, -mundur);
    if (new Date(`${tanggal}T12:00:00Z`).getUTCDay() === 0) continue;
    const jumlah = 5 + Math.floor(rand() * 8) + (mundur % 30 < 6 ? 3 : 0); // gelombang kasus tiap bulan
    nomorUrut = 0;
    for (let i = 0; i < jumlah; i++) {
      const p = pilihBobot(rand, bobot);
      const hasil = pilihBobot(rand, [["kembali", 68], ["istirahat", 24], ["rujuk", 5], ["cukup", 3]] as const);
      const mulai = waktuLokal(tanggal, 7 + Math.floor(rand() * 7), Math.floor(rand() * 60));
      const selesai = new Date(mulai.getTime() + (8 + Math.floor(rand() * 14)) * 60_000);
      const id = crypto.randomUUID();
      const tindakan = rand() < 0.35 ? [TINDAKAN_BAKU[Math.floor(rand() * TINDAKAN_BAKU.length)]] : [];
      nomorUrut += 1;
      baris.push({
        id, klinikId, pasienId: mahasiswi[Math.floor(rand() * mahasiswi.length)].id, perawatId: perawat, nomorAntrean: `A-${String(nomorUrut).padStart(2, "0")}`,
        mulai, selesai, createdAt: mulai, vital: { suhu: String(36 + Math.round(rand() * 28) / 10), tensi: "110/70", nadi: String(72 + Math.floor(rand() * 20)) },
        keluhan: p.nama.toLowerCase(), kodePenyakit: [p.kode], tindakan, hasil, hariSurat: hasil === "istirahat" ? 1 + Math.floor(rand() * 3) : null,
        rujukTujuan: hasil === "rujuk" ? "RS Citra Husada" : null, alasanRujuk: hasil === "rujuk" ? "Perlu pemeriksaan lanjutan" : null, status: "selesai",
      });
      for (const x of p.paket.filter((y) => y.obatAktif && y.golongan !== "keras")) {
        const jml = Math.max(1, Math.round(x.jumlah * (0.5 + rand() * 0.8)));
        const b = await idBatchRiwayat(x.obatId);
        b.total += jml;
        obatBaris.push({ klinikId, kunjunganId: id, obatId: x.obatId, jumlah: String(jml), aturan: "3×1 sesudah makan" });
        keluar.push({ klinikId, batchId: b.id, jenis: "keluar_resep", jumlah: String(-jml), dokumenJenis: "kunjungan", dokumenId: id, waktu: selesai });
      }
    }
  }
  for (let i = 0; i < baris.length; i += 500) await tx.insert(kunjungan).values(baris.slice(i, i + 500));
  for (let i = 0; i < obatBaris.length; i += 500) await tx.insert(kunjunganObat).values(obatBaris.slice(i, i + 500));
  // Batch riwayat berisi tepat sebanyak yang keluar, jadi stok sekarang tidak berubah.
  await tx.insert(mutasiStok).values([...batchRiwayat.values()].map((b) => ({ klinikId, batchId: b.id, jenis: "masuk" as const, jumlah: String(b.total), dokumenJenis: "data_contoh", dokumenId: klinikId, waktu: new Date(sekarang.getTime() - (HARI_MUNDUR + 1) * MS_HARI) })));
  for (let i = 0; i < keluar.length; i += 500) await tx.insert(mutasiStok).values(keluar.slice(i, i + 500));

  // ── Belanja: tiga siklus bulanan penuh (rutin → ajukan → setujui → nota → diterima).
  const stok = await bacaStokObat(klinikId, sekarang, tx);
  const sering = [...stok].sort((a, b) => b.harian - a.harian).filter((s) => s.harian > 0).slice(0, 6);
  const pPerawat = { klinikId, penggunaId: perawat };
  const pKeuangan = { klinikId, penggunaId: keuangan };
  const tempat = ["Apotek Sejahtera", "Kimia Farma Jember", "PBF Mitra Sehat"];
  let berkas = 0;
  for (let siklus = 3; siklus >= 1; siklus--) {
    const tanggal = tambahHari(hari, -siklus * 28);
    const saat = (jamPlus: number) => new Date(waktuLokal(tanggal, 9, 0).getTime() + jamPlus * 3_600_000);
    const b = await buatBerkas(tx, pPerawat, { jenis: "rutin", judul: `Belanja rutin ${tanggal.slice(0, 7)}`, tahap: "draf", sekarang: saat(0) });
    for (const s of sering) await tambahBaris(tx, pPerawat, b.id, { obatId: s.obatId, qty: 20 + Math.floor(rand() * 60) });
    await ajukan(tx, pPerawat, b.id, saat(1));
    const diajukan = await barisBerkas(tx, b.id);
    await setujui(tx, pKeuangan, b.id, diajukan.map((x) => ({ barisId: x.id, putusan: "setuju" as const })), saat(24));
    const dibeli = await barisBerkas(tx, b.id);
    const nota = await catatNota(tx, pKeuangan, b.id, {
      tempatBeli: tempat[siklus % tempat.length], sumber: "dana_belanja", sekarang: saat(48),
      baris: dibeli.filter((x) => !x.dihapus).map((x) => ({ barisId: x.id, jumlah: x.qtyDisetujui, harga: Math.round((hargaObat.get(x.obatId) ?? 1000) * (0.95 + rand() * 0.2)) })),
    });
    await terimaNota(tx, pPerawat, b.id, nota.id, dibeli.filter((x) => !x.dihapus).map((x) => ({ barisId: x.id, jumlah: x.qtyDisetujui, ed: edBulanTahun(tambahHari(hari, 540)) })), saat(72));
    berkas++;
  }

  // ── Opname: tiga akhir bulan terakhir, Parasetamol kurang tiap kali (memunculkan pola "Perlu dicek").
  const semuaBatch = await tx.select({ id: batch.id, obatId: batch.obatId, harga: batch.hargaBeli }).from(batch).where(and(eq(batch.klinikId, klinikId), inArray(batch.status, ["SIAP_PAKAI", "PERLU_DIPAKAI_DULU"])));
  const parasetamol = stok.find((s) => s.nama.startsWith("Parasetamol"))?.batches[0]?.id;
  const nilai = Math.round(nilaiStok(await bacaStokObat(klinikId, sekarang, tx)));
  let opnameDibuat = 0;
  for (const [i, mundur] of [3, 2, 1].entries()) {
    const tanggal = akhirBulanLalu(hari, mundur);
    if (tanggal >= hari) continue;
    const [o] = await tx.insert(opname).values({
      klinikId, judul: `Opname ${tanggal.slice(0, 7)}`, tanggal, lingkup: "semua", jumlahBatch: semuaBatch.length, status: "disetujui", createdBy: perawat, createdAt: waktuLokal(tanggal, 15, 0),
      diputuskanOleh: keuangan, diputuskanPada: waktuLokal(tambahHari(tanggal, 1), 9, 0), nilaiPersediaan: Math.round(nilai * (0.9 + i * 0.05)),
    }).returning({ id: opname.id });
    await tx.insert(opnameBaris).values(semuaBatch.map((b) => {
      const kurang = b.id === parasetamol ? 8 + i * 2 : 0;
      return { klinikId, opnameId: o.id, batchId: b.id, menurutCatatan: "100", diLemari: String(100 - kurang), harga: b.harga ?? 0, alasan: kurang ? ("keluar_belum_dicatat" as const) : null, createdBy: perawat };
    }));
    opnameDibuat++;
  }

  await catatAktivitas(tx, { klinikId, penggunaId: null, jenis: "Data contoh", objekJenis: "klinik", objekId: klinikId, apa: PENANDA });
  return { kunjungan: baris.length, berkas, opname: opnameDibuat };
}
