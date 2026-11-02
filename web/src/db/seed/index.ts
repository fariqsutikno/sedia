import { eq } from "drizzle-orm";
import { db, type Tx } from "../index";
import { klinik } from "../schema/klinik";
import { batch, kelompokPenyakit, mutasiStok, obat } from "../schema/obat";
import { paket, pengguna } from "../schema/orang";
import { katalogPemasok, pemasok } from "../schema/pengadaan";
import { catatAktivitas } from "../../server/audit/catat";
import { hashSandi } from "../../server/auth/sandi";
import { catatMutasi, perbaruiStatusBatch } from "../../server/stok/mutasi";
import { GOLOBAT, KELOMPOK, OBAT, PEMASOK, USERS } from "./data";

export const NAMA_KLINIK = "Klinik Pratama Sehat Sentosa";
const HARI = 86_400_000;
const SANDI = "sedia123";
const PIN = "123456";

function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tglJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

// [ASUMSI] paket bawaan lengkap §5.18 di Rencana 8
const MENU_KE_KUNCI: Record<string, string> = {
  pasien: "pasien", antrean: "pasien", periksa: "pemeriksaan", resep: "resep", kasir: "kasir", tagihan: "kasir",
  stok: "stok", perkiraan: "stok", terima: "terima", opname: "opname", usulan: "pesanan", pesanan: "pesanan",
  persetujuan: "persetujuan_pesanan", laporan: "laporan", catatan: "laporan", pengaturan: "pengaturan",
};
const KUNCI = ["pasien", "pemeriksaan", "resep", "kasir", "stok", "terima", "opname", "pesanan", "persetujuan_pesanan", "selisih_stok", "laporan", "pengaturan"];

function izinDari(menus: string[], pemilik: boolean): Record<string, string> {
  const izin = Object.fromEntries(KUNCI.map((k) => [k, "none"]));
  for (const m of menus) {
    const k = MENU_KE_KUNCI[m];
    if (k) izin[k] = "kerjakan";
  }
  // perkiraan-only access is read-only on stok
  if (menus.includes("perkiraan") && !menus.includes("stok")) izin.stok = "lihat";
  if (pemilik) {
    // owner views stok/kasir and approves, doesn't operate
    for (const k of ["stok", "kasir"]) if (izin[k] !== "none") izin[k] = "lihat";
    izin.persetujuan_pesanan = "setujui";
    izin.selisih_stok = "setujui";
  }
  return izin;
}

/** 90 daily quantities: harian x (1 +/- 0.3), 2 dp, summing exactly to 90 x harian. */
function riwayatHarian(harian: number, rand: () => number): number[] {
  const mentah = Array.from({ length: 90 }, () => 1 + (rand() * 2 - 1) * 0.3);
  const targetSen = Math.round(harian * 90 * 100);
  const skala = targetSen / (mentah.reduce((a, b) => a + b, 0) * harian * 100);
  const sen = mentah.map((w) => Math.round(w * harian * 100 * skala));
  sen[89] += targetSen - sen.reduce((a, b) => a + b, 0);
  return sen.map((s) => s / 100);
}

export async function seed(conn: Tx | typeof db, sekarang: Date): Promise<{ klinikId: string }> {
  return (conn as typeof db).transaction(async (tx) => {
    const [ada] = await tx.select().from(klinik).where(eq(klinik.nama, NAMA_KLINIK));
    if (ada) {
      if (ada.modeData === "asli") throw new Error(`Klinik "${NAMA_KLINIK}" berisi data asli; seed ditolak`);
      return { klinikId: ada.id };
    }
    const klinikId = crypto.randomUUID();
    await tx.insert(klinik).values({ id: klinikId, klinikId, nama: NAMA_KLINIK, profilFasilitas: "klinik_pratama", modeData: "contoh" });

    const pem = new Map<string, string>();
    for (const [k, p] of Object.entries(PEMASOK)) {
      const [r] = await tx.insert(pemasok).values({
        klinikId, nama: p.nama, jenis: p.jenis === "PBF" ? "pbf" : "apotek_rekanan", lamaKirimHari: p.lama,
      }).returning({ id: pemasok.id });
      pem.set(k, r.id);
    }
    const klp = new Map<string, string>();
    for (const [k, g] of Object.entries(KELOMPOK)) {
      const [r] = await tx.insert(kelompokPenyakit).values({ klinikId, nama: g.nama, kodeIcd10Prefixes: g.prefixes }).returning({ id: kelompokPenyakit.id });
      klp.set(k, r.id);
    }

    const rand = mulberry32(42);
    const edDari = (hari: number) => tglJakarta.format(new Date(sekarang.getTime() + hari * HARI));
    for (const [i, o] of OBAT.entries()) {
      const [zatKekuatan, bentuk] = o.isi.split(" · ");
      const m = zatKekuatan.match(/^(.*?)\s+(\d[\d,.]*\s*(?:mg|%))$/);
      const [row] = await tx.insert(obat).values({
        klinikId, nama: o.nama, golonganObat: (GOLOBAT[o.id] ?? "keras") as "bebas" | "bebas_terbatas" | "keras",
        zatAktif: m ? m[1] : zatKekuatan, kekuatan: m ? m[2] : null, bentuk, kelasTerapi: o.kelas, satuanJual: o.sat,
        golongan: o.gol === "OOT" ? "oot" : "biasa", kelompokPenyakitId: klp.get(o.klp),
        hargaBeliAcuan: o.harga, pemasokUtamaId: pem.get(o.pemasok),
      }).returning({ id: obat.id });
      await tx.insert(katalogPemasok).values({ klinikId, pemasokId: pem.get(o.pemasok)!, obatId: row.id, hargaTerakhir: o.harga });

      for (const [noBatch, edHari, qty] of o.b) {
        const [b] = await tx.insert(batch).values({ klinikId, obatId: row.id, noBatch, ed: edDari(edHari), hargaBeli: o.harga }).returning({ id: batch.id });
        await catatMutasi(tx, { klinikId, batchId: b.id, jenis: "masuk", jumlah: qty, dokumenJenis: "data_contoh", dokumenId: klinikId, olehId: null });
      }

      if (o.harian > 0) {
        // Seed-only: Mode data contoh, backdated history; never used by app paths
        const [h] = await tx.insert(batch).values({ klinikId, obatId: row.id, noBatch: `RIW-${o.id}`, ed: edDari(365), status: "HABIS", hargaBeli: o.harga }).returning({ id: batch.id });
        const dokumenId = `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
        const at = (d: number) => new Date(sekarang.getTime() - d * HARI);
        const base = { klinikId, batchId: h.id, dokumenJenis: "data_contoh", dokumenId };
        await tx.insert(mutasiStok).values([
          { ...base, jenis: "masuk" as const, jumlah: String(Math.round(o.harian * 90 * 100) / 100), waktu: at(91) },
          ...riwayatHarian(o.harian, rand).map((q, n) => ({ ...base, jenis: "keluar_resep" as const, jumlah: String(-q), waktu: at(90 - n) })),
        ]);
      }
    }
    await perbaruiStatusBatch(tx, klinikId, sekarang);

    const hash = (s: string) => hashSandi(s);
    const paketId = new Map<string, string>();
    for (const u of Object.values(USERS)) {
      if (paketId.has(u.paket)) continue;
      const [p] = await tx.insert(paket).values({ klinikId, nama: u.paket, jenis: "bawaan", izin: izinDari(u.menus, u.paket === "Paket Pemilik") }).returning({ id: paket.id });
      paketId.set(u.paket, p.id);
    }
    const pins: Record<string, string[]> = { rina: ["resep", "kasir"], andi: ["periksa"], dewi: ["antrean"], sari: ["persetujuan"], yoga: [] };
    const orang = [...Object.entries(USERS).map(([username, u]) => ({ username, nama: u.nama, paketId: paketId.get(u.paket) ?? null })),
      { username: "fajar", nama: "Fajar Nugroho", paketId: null }];
    for (const u of orang) {
      await tx.insert(pengguna).values({
        klinikId, nama: u.nama, username: u.username, passwordHash: await hash(SANDI), pinHash: await hash(PIN), paketId: u.paketId,
        dokter: u.username === "andi", apotekerPj: u.username === "rina", lihatRupiah: u.username === "sari", pins: pins[u.username] ?? [],
      });
    }

    await catatAktivitas(tx, { klinikId, penggunaId: null, jenis: "Data contoh", objekJenis: "klinik", objekId: klinikId, apa: "Data contoh dimuat" });
    return { klinikId };
  });
}
