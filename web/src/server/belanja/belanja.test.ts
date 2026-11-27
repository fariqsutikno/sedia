import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import type { db as dbAsli, Tx } from "../../db";
import { DATABASE_URL_TEST } from "../../db/env";
import { seed } from "../../db/seed";
import { catatanAktivitas } from "../../db/schema/audit";
import { barisBelanja, berkasBelanja, nota } from "../../db/schema/belanja";
import { batch, obat } from "../../db/schema/obat";
import { paket, pengguna } from "../../db/schema/orang";
import { talangan } from "../../db/schema/uang";
import { jumlahSaran } from "../../lib/rumus/pesan";
import { bersihkanIzin, izinEfektif } from "../auth/izin";
import { bacaStokObat } from "../stok/baca";
import { ringkasanAnggaran } from "../uang/ringkasan";
import { kerjakanAksi, type SesiAksi } from "./aksi";
import { menungguOrangLain } from "../beranda/baca";
import { cariKeuangan } from "../beranda/cari";
import { daftarBerkas, detailBerkas, penerimaPerTahap } from "./baca";
import { saranBaru, saranBelanja } from "./saran";

const client = postgres(DATABASE_URL_TEST, { onnotice: () => {} });
const tdb = drizzle(client);
afterAll(() => client.end());

const SEKARANG = new Date("2026-11-02T03:00:00Z");
const PIN = "123456";
class Rollback extends Error {}

type Konteks = {
  tx: Tx; k: string; laila: SesiAksi; wisnu: SesiAksi;
  /** Satu aksi sebagai satu pengguna (satu transaksi bersarang, seperti satu permintaan). */
  jalankan: (s: SesiAksi, aksi: string, id: string, badan?: unknown, waktu?: Date) => ReturnType<typeof kerjakanAksi>;
  obatId: (awal: string) => Promise<string>;
};

async function sesiDari(tx: Tx, klinikId: string, username: string): Promise<SesiAksi> {
  const [u] = await tx.select({ id: pengguna.id, izin: paket.izin }).from(pengguna).innerJoin(paket, eq(paket.id, pengguna.paketId))
    .where(and(eq(pengguna.klinikId, klinikId), eq(pengguna.username, username)));
  return { klinikId, penggunaId: u.id, izin: izinEfektif([bersihkanIzin(u.izin)], {}) };
}

/** Klinik contoh lengkap (seed: obat, stok, laila Perawat, wisnu Keuangan, anggaran) di transaksi yang dibatalkan. */
async function dalamKlinik(fn: (c: Konteks) => Promise<void>) {
  await tdb.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const { klinikId: k } = await seed(tx, SEKARANG);
    const c: Konteks = {
      tx, k, laila: await sesiDari(tx, k, "laila"), wisnu: await sesiDari(tx, k, "wisnu"),
      jalankan: (s, aksi, id, badan = {}, waktu = SEKARANG) => kerjakanAksi(tx as unknown as typeof dbAsli, s, aksi, id, badan, waktu),
      obatId: async (awal) => (await tx.select({ id: obat.id }).from(obat).where(and(eq(obat.klinikId, k), sql`${obat.nama} like ${awal + "%"}`)))[0].id,
    };
    await fn(c);
    throw new Rollback();
  }).catch((e) => { if (!(e instanceof Rollback)) throw e; });
}

const galat = (kode: string) => expect.objectContaining({ kode });
const barisDi = (tx: Tx, berkasId: string) => tx.select().from(barisBelanja).where(eq(barisBelanja.berkasId, berkasId)).orderBy(barisBelanja.createdAt, barisBelanja.id);

/** Perawat menyusun draf rutin berisi dua obat lalu mengajukannya. */
async function ajukanDuaObat(c: Konteks) {
  const { id } = await c.jalankan(c.laila, "rutin", "baru");
  const a = await c.obatId("Ambroksol"), o = await c.obatId("Setirizin");
  await c.jalankan(c.laila, "tambah", id, { obat_id: a, qty: 100 });
  await c.jalankan(c.laila, "tambah", id, { obat_id: o, qty: 60 });
  await c.jalankan(c.laila, "ajukan", id);
  return { id, a, o };
}

describe("alur belanja rutin: usulan → setuju (PIN) → nota → terima → stok", () => {
  it("melewati semua tahap, uang dan stok mengikuti, riwayat lengkap", () => dalamKlinik(async (c) => {
    const awal = await ringkasanAnggaran(c.tx, c.k, SEKARANG);
    expect(awal).toMatchObject({ anggaran: 15_000_000, terpakai: 0, komitmen: 0, sisa: 15_000_000, adaAnggaran: true });

    const { id, a, o } = await ajukanDuaObat(c);
    const [b1] = await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b1).toMatchObject({ tahap: "diajukan", no: "PB-2611-01", diajukanOleh: c.laila.penggunaId });
    // Draf tidak punya komitmen; diajukan juga belum.
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).komitmen).toBe(0);

    const baris = await barisDi(c.tx, id);
    const barisO = baris.find((b) => b.obatId === o)!;
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [{ baris_id: barisO.id, putusan: "kurang", qty: 30, alasan: "Stok masih ada" }] });
    const sesudahSetuju = await barisDi(c.tx, id);
    expect(sesudahSetuju.find((b) => b.obatId === o)).toMatchObject({ putusan: "kurang", qtyDisetujui: 30, alasanPutusan: "Stok masih ada" });
    expect(sesudahSetuju.find((b) => b.obatId === a)).toMatchObject({ putusan: "setuju", qtyDisetujui: 100 });

    const harga = new Map((await c.tx.select({ id: obat.id, h: obat.hargaBeliAcuan }).from(obat).where(eq(obat.klinikId, c.k))).map((r) => [r.id, r.h ?? 0]));
    const komitmen = 100 * harga.get(a)! + 30 * harga.get(o)!;
    const ringkas = await ringkasanAnggaran(c.tx, c.k, SEKARANG);
    expect(ringkas).toMatchObject({ komitmen, terpakai: 0, sisa: 15_000_000 - komitmen });

    // Perawat tidak boleh mencatat nota (hak Keuangan).
    await expect(c.jalankan(c.laila, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", baris: [{ baris_id: barisO.id, jumlah: 30, harga: 400 }] })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));

    // Nota pertama untuk satu obat: komitmen turun, terpakai naik, tahap belum maju.
    const idA = sesudahSetuju.find((b) => b.obatId === a)!.id, idO = sesudahSetuju.find((b) => b.obatId === o)!.id;
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", baris: [{ baris_id: idA, jumlah: 100, harga: 260 }] });
    const tengah = await ringkasanAnggaran(c.tx, c.k, SEKARANG);
    expect(tengah.terpakai).toBe(26_000);
    expect(tengah.komitmen).toBe(30 * harga.get(o)!);
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("disetujui");

    // Nota kedua menuntaskan: tahap Dibelanjakan; harga terakhir obat berubah ke harga nota.
    const hasil = await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "PBF Kimia Raya", sumber: "dana_belanja", baris: [{ baris_id: idO, jumlah: 30, harga: 320 }] });
    expect(hasil.tahap).toBe("dibelanjakan");
    const akhir = await ringkasanAnggaran(c.tx, c.k, SEKARANG);
    expect(akhir).toMatchObject({ terpakai: 26_000 + 9_600, komitmen: 0 });
    const notas = await c.tx.select().from(nota).where(eq(nota.berkasId, id)).orderBy(nota.no);
    expect(notas.map((n) => n.no)).toEqual(["NT-2611-01", "NT-2611-02"]);

    // Terima: ED salah ditolak dan tidak menulis apa pun; yang sah menambah stok sebagai batch baru.
    const stokAwal = (await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === a)!.stok;
    await expect(c.jalankan(c.laila, "terima", id, { nota_id: notas[0].id, baris: [{ baris_id: idA, jumlah: 100, ed: "10/26" }] })).rejects.toEqual(galat("ED_TIDAK_SAH"));
    expect((await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === a)!.stok).toBe(stokAwal);
    await c.jalankan(c.laila, "terima", id, { nota_id: notas[0].id, baris: [{ baris_id: idA, jumlah: 95, ed: "12/27" }] });
    const sesudahTerima = (await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === a)!;
    expect(sesudahTerima.stok).toBe(stokAwal + 95);
    const [bt] = await c.tx.select().from(batch).where(and(eq(batch.obatId, a), sql`${batch.noBatch} like 'AMB2611%'`));
    expect(bt).toMatchObject({ noBatch: "AMB2611A", ed: "2027-12-31", hargaBeli: 260 });
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("dibelanjakan");
    const hasilAkhir = await c.jalankan(c.laila, "terima", id, { nota_id: notas[1].id, baris: [{ baris_id: idO, jumlah: 30, ed: "01/28" }] });
    expect(hasilAkhir.tahap).toBe("selesai");
    await expect(c.jalankan(c.laila, "terima", id, { nota_id: notas[1].id, baris: [{ baris_id: idO, jumlah: 30, ed: "01/28" }] })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));

    const d = (await detailBerkas(c.tx, c.k, id))!;
    expect(d.riwayat.map((r) => r.apa.replace(/Rp [\d.]+/g, "Rp"))).toEqual([
      "PB-2611-01 · Membuat pengajuan",
      "PB-2611-01 · Mengajukan Rp",
      "PB-2611-01 · Menyetujui Rp · 1 disetujui, 1 dikurangi, 0 ditunda",
      "PB-2611-01 · Mencatat nota NT-2611-01 Apotek Sejahtera · Rp · dana belanja",
      "PB-2611-01 · Mencatat nota NT-2611-02 PBF Kimia Raya · Rp · dana belanja · semua sudah dibeli",
      "PB-2611-01 · Menerima barang NT-2611-01; stok bertambah",
      "PB-2611-01 · Menerima barang NT-2611-02; stok bertambah",
    ]);
    expect(d.riwayat[0].pelaku).toBe("Ns. Laila");
    expect(d.nilai).toMatchObject({ nota: 35_600 });
    expect(d.tagBayar).toEqual({ teks: "Dana belanja · lunas", warna: "ok" });
    const [{ n }] = await c.tx.select({ n: sql<number>`count(*)::int` }).from(catatanAktivitas).where(and(eq(catatanAktivitas.objekId, id), eq(catatanAktivitas.objekJenis, "berkas_belanja")));
    expect(n).toBe(7);
  }));

  it("terima dengan no. batch kemasan: batch memakai nomor itu, nomor yang ada + ED sama bertambah, ED beda ditolak, kosong otomatis", () => dalamKlinik(async (c) => {
    const { id, a, o } = await ajukanDuaObat(c);
    const putusan = (await barisDi(c.tx, id)).map((b) => ({ baris_id: b.id, putusan: "setuju" }));
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan });
    const baris = await barisDi(c.tx, id);
    const idA = baris.find((b) => b.obatId === a)!.id, idO = baris.find((b) => b.obatId === o)!.id;
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Sejahtera", sumber: "dana_belanja", baris: [{ baris_id: idA, jumlah: 100, harga: 260 }, { baris_id: idO, jumlah: 60, harga: 300 }] });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    const batchA = (noBatch: string) => c.tx.select().from(batch).where(and(eq(batch.obatId, a), eq(batch.noBatch, noBatch)));
    const terima = (isi: { a: Record<string, unknown>; o?: Record<string, unknown> }) => c.jalankan(c.laila, "terima", id, {
      nota_id: n.id, baris: [{ baris_id: idA, jumlah: 100, ed: "12/27", ...isi.a }, { baris_id: idO, jumlah: 60, ed: "12/27", ...isi.o }],
    });
    const stok = async () => (await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === a)!.stok;

    // Batch LOT9 sudah ada (ED 12/27): ED beda ditolak tanpa mengubah stok.
    const [lama] = await c.tx.insert(batch).values({ klinikId: c.k, obatId: a, noBatch: "LOT9", ed: "2027-12-31", hargaBeli: 111 }).returning({ id: batch.id });
    const stokAwal = await stok();
    await expect(terima({ a: { no_batch: "LOT9", ed: "01/28" } })).rejects.toMatchObject({ kode: "OPNAME_TIDAK_SAH", message: "No. batch LOT9 sudah ada dengan ED lain. Periksa kemasan." });
    expect(await stok()).toBe(stokAwal);
    await expect(terima({ a: { no_batch: "X".repeat(31) } })).rejects.toEqual(galat("DATA_TIDAK_SAH"));

    // ED sama: stok masuk ke batch lama, harga beli batch lama tetap, tidak ada batch kedua; obat tanpa no. batch tetap otomatis.
    await terima({ a: { no_batch: " LOT9 " } });
    expect(await stok()).toBe(stokAwal + 100);
    expect(await batchA("LOT9")).toHaveLength(1);
    expect((await batchA("LOT9"))[0]).toMatchObject({ id: lama.id, hargaBeli: 111 });
    const [bo] = await c.tx.select().from(batch).where(and(eq(batch.obatId, o), sql`${batch.noBatch} like 'SET2611%'`));
    expect(bo).toMatchObject({ noBatch: "SET2611A" });
  }));

  it("ajukan menolak draf kosong; baris jumlah 0 dibuang; kembalikan wajib alasan lalu perawat memperbaiki", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    const again = await c.jalankan(c.laila, "rutin", "baru");
    expect(again).toMatchObject({ id, sudahAda: true });
    await expect(c.jalankan(c.laila, "ajukan", id)).rejects.toEqual(galat("BELANJA_KOSONG"));
    const a = await c.obatId("Ambroksol"), o = await c.obatId("Setirizin");
    await c.jalankan(c.laila, "tambah", id, { obat_id: a, qty: 50 });
    await c.jalankan(c.laila, "tambah", id, { obat_id: o, qty: 0 });
    await c.jalankan(c.laila, "ajukan", id);
    expect((await barisDi(c.tx, id)).filter((b) => !b.dihapus)).toHaveLength(1);
    await expect(c.jalankan(c.laila, "ubah", id, { baris_id: crypto.randomUUID(), qty: 1 })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));

    await expect(c.jalankan(c.wisnu, "kembalikan", id, { alasan: "  " })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await c.jalankan(c.wisnu, "kembalikan", id, { alasan: "Melebihi sisa anggaran" });
    const [b] = await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b).toMatchObject({ tahap: "draf", alasanTolak: "Melebihi sisa anggaran" });
    await c.jalankan(c.laila, "ajukan", id);
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].alasanTolak).toBeNull();
  }));

  it("batalkan: draf dan diajukan bisa dibatalkan perawat, tahap lain ditolak; tidak ada hapus dan komitmen tidak berubah", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await expect(c.jalankan(c.wisnu, "batalkan", id)).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await c.jalankan(c.laila, "batalkan", id, { alasan: "salah susun" });
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("dibatalkan");
    expect(await barisDi(c.tx, id)).toHaveLength(2);
    await expect(c.jalankan(c.laila, "batalkan", id)).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).komitmen).toBe(0);
    const aktivitas = await c.tx.select().from(catatanAktivitas).where(eq(catatanAktivitas.objekId, id));
    expect(aktivitas.some((a) => a.apa.includes("Membatalkan pengajuan: salah susun"))).toBe(true);
    // draf yang belum diajukan juga bisa dibatalkan
    const draf = await c.jalankan(c.laila, "rutin", "baru");
    await c.jalankan(c.laila, "batalkan", draf.id);
    const disetujui = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", disetujui.id, { pin: PIN, putusan: [] });
    await expect(c.jalankan(c.laila, "batalkan", disetujui.id)).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
  }));

  it("setuju semua tunda ditolak; menyetujui melebihi sisa anggaran tidak diblokir", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    const baris = await barisDi(c.tx, id);
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: baris.map((b) => ({ baris_id: b.id, putusan: "tunda" })) })).rejects.toEqual(galat("TIDAK_ADA_YANG_DISETUJUI"));
    await c.tx.execute(sql`update obat set harga_beli_acuan = 900000 where klinik_id = ${c.k}`);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).sisa).toBeLessThan(0);
  }));
});

describe("batas persetujuan pimpinan", () => {
  it("tanpa_batas_pimpinan_atau_di_bawahnya_langsung_disetujui_tanpa_tahap_pimpinan", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: 1_000_000_000, pin: PIN });
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("disetujui");
  }));

  it("hanya_keuangan_mengubah_batas_dan_nilai_tak_sah_ditolak", () => dalamKlinik(async (c) => {
    await expect(c.jalankan(c.laila, "batas", "baru", { batas_pimpinan: 5, pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.wisnu, "batas", "baru", { batas_pimpinan: 0, pin: PIN })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.wisnu, "batas", "baru", { ambang_sisa: -1, pin: PIN })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
  }));
});

describe("penerima giliran", () => {
  it("menyebut orangnya bila satu pemegang paket, dan teleponnya untuk pengingat", () => dalamKlinik(async (c) => {
    await c.tx.update(pengguna).set({ telepon: "0812-3456-7890" }).where(and(eq(pengguna.klinikId, c.k), eq(pengguna.username, "wisnu")));
    const p = await penerimaPerTahap(c.tx, c.k);
    expect(p.diajukan).toMatchObject({ telepon: "0812-3456-7890" });
    expect(p.diajukan?.nama).toBeTruthy();
    expect(p.draf?.peran).toBeTruthy();
  }));
});

describe("Beranda: menunggu orang lain", () => {
  it("memuat berkas yang bukan giliran sesi ini, dengan tautan WhatsApp bila pemegang giliran punya nomor", () => dalamKlinik(async (c) => {
    await c.tx.update(pengguna).set({ telepon: "0812-3456-7890" }).where(and(eq(pengguna.klinikId, c.k), eq(pengguna.username, "wisnu")));
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    await c.jalankan(c.laila, "saran", id);
    await c.jalankan(c.laila, "ajukan", id);
    const lailaMelihat = await menungguOrangLain(c.tx, c.laila);
    expect(lailaMelihat.find((b) => b.id === id)).toMatchObject({ ket: "menunggu persetujuan keuangan" });
    expect(lailaMelihat.find((b) => b.id === id)?.ingatkan).toMatch(/^https:\/\/wa\.me\/62812/);
    expect((await menungguOrangLain(c.tx, c.wisnu)).some((b) => b.id === id)).toBe(false); // giliran Keuangan sendiri
  }));
});

describe("Beranda Keuangan: kotak cari", () => {
  it("menemukan pengajuan menurut judul dan tempat beli menurut nama", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    const hasil = await cariKeuangan(c.tx, c.wisnu, "Belanja rutin");
    expect(hasil.nota.some((n) => n.id === id)).toBe(true);
    expect(await cariKeuangan(c.tx, c.wisnu, "zzzz-tidak-ada")).toEqual({ nota: [], pemasok: [] });
  }));
});

describe("pemisahan tugas dan PIN", () => {
  it("pengaju tidak boleh menyetujui usulannya sendiri bila ada >= 2 pengguna aktif", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    // Laila diberi hak menyetujui: tetap ditolak karena dialah pengaju.
    const lailaPenyetuju: SesiAksi = { ...c.laila, izin: { ...c.laila.izin, persetujuan_pesanan: "setujui" } };
    await expect(c.jalankan(lailaPenyetuju, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("SETUJUI_SENDIRI"));
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("diajukan");
  }));

  it("fasilitas satu pengguna: boleh, ditandai disetujui sendiri di berkas dan riwayat", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.tx.update(pengguna).set({ aktif: false }).where(eq(pengguna.id, c.wisnu.penggunaId));
    const lailaPenyetuju: SesiAksi = { ...c.laila, izin: { ...c.laila.izin, persetujuan_pesanan: "setujui" } };
    await c.jalankan(lailaPenyetuju, "setujui", id, { pin: PIN, putusan: [] });
    const [b] = await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b).toMatchObject({ tahap: "disetujui", disetujuiSendiri: true });
    expect((await detailBerkas(c.tx, c.k, id))!.riwayat.at(-1)!.apa).toContain("disetujui sendiri");
  }));

  it("yang mencatat nota tidak boleh menerima barangnya (>= 2 pengguna)", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const baris = await barisDi(c.tx, id);
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek X", sumber: "dana_belanja", baris: baris.map((b) => ({ baris_id: b.id, jumlah: b.qty, harga: 100 })) });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    const wisnuTerima: SesiAksi = { ...c.wisnu, izin: { ...c.wisnu.izin, terima: "kerjakan" } };
    await expect(c.jalankan(wisnuTerima, "terima", id, { nota_id: n.id, baris: baris.map((b) => ({ baris_id: b.id, jumlah: b.qty, ed: "12/27" })) })).rejects.toEqual(galat("TERIMA_SENDIRI"));
  }));

  it("PIN: tanpa PIN, bentuk salah, dan PIN salah ditolak tanpa mengubah berkas; 5 salah mengunci", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    const tahap = async () => (await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap;
    await expect(c.jalankan(c.wisnu, "setujui", id, { putusan: [] })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: "12ab56", putusan: [] })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: "000000", putusan: [] })).rejects.toMatchObject({ kode: "PIN_SALAH", status: 403, message: "PIN salah. Sisa 4 percobaan." });
    expect(await tahap()).toBe("diajukan");
    for (let i = 0; i < 3; i++) await expect(c.jalankan(c.wisnu, "setujui", id, { pin: "000000", putusan: [] })).rejects.toEqual(galat("PIN_SALAH"));
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: "000000", putusan: [] })).rejects.toEqual(galat("PIN_TERKUNCI"));
    // Terkunci: PIN benar pun ditolak sampai 15 menit lewat.
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] })).rejects.toEqual(galat("PIN_TERKUNCI"));
    expect(await tahap()).toBe("diajukan");
    const [log] = await c.tx.select().from(catatanAktivitas).where(and(eq(catatanAktivitas.klinikId, c.k), sql`${catatanAktivitas.apa} like 'PIN salah%'`));
    expect(log.apa).not.toContain("000000");
    const lewat = new Date(SEKARANG.getTime() + 16 * 60_000);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] }, lewat);
    expect(await tahap()).toBe("disetujui");
  }));

  it("PIN benar mengosongkan hitungan salah", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await expect(c.jalankan(c.wisnu, "setujui", id, { pin: "000000", putusan: [] })).rejects.toEqual(galat("PIN_SALAH"));
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const [u] = await c.tx.select({ gagal: pengguna.pinGagal }).from(pengguna).where(eq(pengguna.id, c.wisnu.penggunaId));
    expect(u.gagal).toBe(0);
  }));

  it("nota bernilai >= ambang besar butuh PIN; di bawahnya cukup dialog", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const [b1, b2] = await barisDi(c.tx, id);
    await expect(c.jalankan(c.wisnu, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", baris: [{ baris_id: b1.id, jumlah: 100, harga: 10_000 }] })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", pin: PIN, baris: [{ baris_id: b1.id, jumlah: 100, harga: 10_000 }] });
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", baris: [{ baris_id: b2.id, jumlah: 60, harga: 100 }] });
  }));
});

describe("batas wilayah dan bentuk isi", () => {
  it("klinik lain tidak melihat berkas dan tidak bisa menjalankan aksinya", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    const lain = crypto.randomUUID();
    expect(await detailBerkas(c.tx, lain, id)).toBeNull();
    expect((await daftarBerkas(c.tx, lain, c.wisnu.izin, { status: "semua", halaman: 1 })).total).toBe(0);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", halaman: 1 })).total).toBe(1);
    const penyusup: SesiAksi = { ...c.wisnu, klinikId: lain };
    await expect(c.jalankan(penyusup, "kembalikan", id, { alasan: "x" })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    await expect(c.jalankan(c.laila, "ajukan", "bukan-uuid")).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    await expect(c.jalankan(c.laila, "tidak-ada", id)).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
    expect(await ringkasanAnggaran(c.tx, lain, SEKARANG)).toMatchObject({ adaAnggaran: false, anggaran: 0, terpakai: 0 });
  }));

  it("isi permintaan yang salah bentuk ditolak", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    await expect(c.jalankan(c.laila, "tambah", id, { obat_id: "x", qty: 1 })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.laila, "tambah", id, { obat_id: crypto.randomUUID(), qty: -1 })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.laila, "tambah", id, { obat_id: crypto.randomUUID(), qty: 1.5 })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.laila, "tambah", id, "bukan objek")).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.laila, "tambah", id, { obat_id: crypto.randomUUID(), qty: 1 })).rejects.toEqual(galat("TIDAK_DITEMUKAN"));
  }));
});

describe("draf: saran SEDIA ✦, ubah, hapus, reset", () => {
  it("jumlah saran persis dari rumus pesan; mendesak = Hampir habis", () => dalamKlinik(async (c) => {
    const stok = await bacaStokObat(c.k, SEKARANG, c.tx);
    const saran = await saranBelanja(c.tx, c.k, SEKARANG);
    const amx = saran.find((s) => s.nama.startsWith("Amoksisilin 500"))!;
    const s = stok.find((x) => x.obatId === amx.obatId)!;
    expect(amx.kelompok).toBe("mendesak");
    expect(amx.jumlah).toBe(jumlahSaran({ isiSampai: s.isiSampai, titikPesan: s.titikPesan, stokTersedia: s.stok, d: s.harian }));
    expect(saran.filter((x) => x.kelompok === "mendesak").every((x) => stok.find((y) => y.obatId === x.obatId)!.status === "Hampir habis")).toBe(true);
  }));

  it("tanggal belanja gabungan boleh dipilih 0 sampai 14 hari, di luar itu ditolak", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    await expect(c.jalankan(c.laila, "saran", id, { hari: 15 })).rejects.toBeTruthy();
    await c.jalankan(c.laila, "saran", id, { hari: 14 });
    const [b] = await c.tx.select({ tenggat: berkasBelanja.tenggat }).from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b.tenggat).toBe("2026-11-16"); // SEKARANG 2 Nov + 14 hari
  }));

  it("jadwalkan dari saran, ubah, hapus, reset (obat tambahan perawat tetap)", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "rutin", "baru");
    await c.jalankan(c.laila, "saran", id);
    const baris = await barisDi(c.tx, id);
    expect(baris.length).toBeGreaterThan(0);
    expect(baris.every((b) => b.asal === "sedia" && b.qty === b.qtyAwal && b.qty > 0)).toBe(true);
    const [b0, b1] = baris;
    await c.jalankan(c.laila, "ubah", id, { baris_id: b0.id, qty: b0.qty + 10 });
    await c.jalankan(c.laila, "hapus", id, { baris_id: b1.id });
    const tambahan = await c.obatId("Parasetamol");
    const sudah = baris.some((b) => b.obatId === tambahan);
    if (!sudah) await c.jalankan(c.laila, "tambah", id, { obat_id: tambahan, qty: 40 });
    await c.jalankan(c.laila, "reset", id);
    const sesudah = await barisDi(c.tx, id);
    expect(sesudah.find((b) => b.id === b0.id)!.qty).toBe(b0.qtyAwal);
    expect(sesudah.find((b) => b.id === b1.id)!.dihapus).toBe(false);
    if (!sudah) expect(sesudah.find((b) => b.obatId === tambahan)).toMatchObject({ asal: "perawat", qty: 40 });
    // Setelah diajukan, obat itu tidak disarankan lagi ke berkas lain.
    await c.jalankan(c.laila, "ajukan", id);
    const lagi = saranBaru(await saranBelanja(c.tx, c.k, SEKARANG));
    expect(lagi.some((s) => baris.some((b) => b.obatId === s.obatId))).toBe(false);
  }));

  it("pengajuan mendesak dari saran: tenggat hari ini", () => dalamKlinik(async (c) => {
    const { id } = await c.jalankan(c.laila, "mendesak", "baru");
    const [b] = await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b).toMatchObject({ jenis: "mendesak", tahap: "draf", tenggat: "2026-11-02" });
    expect(b.judul).toMatch(/^Belanja mendesak · \d+ obat$/);
    expect((await detailBerkas(c.tx, c.k, id))!.riwayat[1]).toMatchObject({ pelaku: "SEDIA ✦", sedia: true });
  }));

  it("minta keuangan membeli: berkas mendesak langsung tahap Diajukan", () => dalamKlinik(async (c) => {
    const a = await c.obatId("Ambroksol");
    const { id, tahap } = await c.jalankan(c.laila, "minta_mendesak", "baru", { alasan: "diare 4 orang malam ini", baris: [{ obat_id: a, qty: 30 }] });
    expect(tahap).toBe("diajukan");
    const [b] = await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id));
    expect(b.judul).toBe("Mendesak · Ambroksol");
    expect((await barisDi(c.tx, id))[0]).toMatchObject({ qty: 30, alasan: "diare 4 orang malam ini" });
  }));
});

describe("belanja: pesan, tidak tersedia", () => {
  it("dipesan lalu tidak tersedia; semua baris tuntas + ada nota → Dibelanjakan", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const [b1, b2] = await barisDi(c.tx, id);
    await c.jalankan(c.wisnu, "pesan", id, { baris_id: b1.id, tempat: "PBF Kimia Raya" });
    expect((await barisDi(c.tx, id)).find((b) => b.id === b1.id)).toMatchObject({ status: "dipesan", tempatPesan: "PBF Kimia Raya" });
    await expect(c.jalankan(c.wisnu, "pesan", id, { baris_id: b1.id, tempat: "Lain" })).rejects.toEqual(galat("TAHAP_TIDAK_SESUAI"));
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "PBF Kimia Raya", sumber: "dana_belanja", baris: [{ baris_id: b2.id, jumlah: b2.qty, harga: 300 }] });
    const hasil = await c.jalankan(c.wisnu, "tidak_tersedia", id, { baris_id: b1.id });
    expect(hasil.tahap).toBe("dibelanjakan");
  }));
});

describe("belanja tanpa nota", () => {
  it("semua baris Tidak tersedia tanpa nota: berkas tetap Disetujui", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    for (const b of await barisDi(c.tx, id)) await c.jalankan(c.wisnu, "tidak_tersedia", id, { baris_id: b.id });
    expect((await c.tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, id)))[0].tahap).toBe("disetujui");
  }));
});

describe("talangan", () => {
  const isi = async (c: Konteks, jumlah = 20) => ({
    tempat_beli: "Apotek Al-Falah", alasan: "Diare 4 orang, malam",
    baris: [{ obat_id: await c.obatId("Setirizin"), jumlah, harga: 300, ed: "06/28" }],
  });

  it("perawat membayar dulu: stok langsung bertambah, tercatat sebagai terpakai; Keuangan mengganti dengan PIN", () => dalamKlinik(async (c) => {
    const o = await c.obatId("Setirizin");
    const stokAwal = (await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === o)!.stok;
    const { id, tahap } = await c.jalankan(c.laila, "talangan", "baru", await isi(c));
    expect(tahap).toBe("talangan");
    expect((await bacaStokObat(c.k, SEKARANG, c.tx)).find((s) => s.obatId === o)!.stok).toBe(stokAwal + 20);
    expect(await ringkasanAnggaran(c.tx, c.k, SEKARANG)).toMatchObject({ terpakai: 6000, komitmen: 0 });
    const d = (await detailBerkas(c.tx, c.k, id))!;
    expect(d.tagBayar).toEqual({ teks: "Talangan · belum diganti", warna: "warn" });
    expect(d.berkas.judul).toBe("Talangan · Setirizin");
    const [t] = await c.tx.select().from(talangan).where(eq(talangan.notaId, d.nota[0].id));
    expect(t).toMatchObject({ nilai: 6000, dibayarOleh: c.laila.penggunaId, digantiCara: null });

    await expect(c.jalankan(c.laila, "ganti", id, { nota_id: d.nota[0].id, cara: "tunai", pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.wisnu, "ganti", id, { nota_id: d.nota[0].id, cara: "tunai" })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    const hasil = await c.jalankan(c.wisnu, "ganti", id, { nota_id: d.nota[0].id, cara: "transfer", pin: PIN });
    expect(hasil.tahap).toBe("selesai");
    expect((await c.tx.select().from(talangan).where(eq(talangan.id, t.id)))[0]).toMatchObject({ digantiCara: "transfer", digantiOleh: c.wisnu.penggunaId });
    expect((await detailBerkas(c.tx, c.k, id))!.tagBayar).toEqual({ teks: "Talangan · sudah diganti", warna: "ok" });
    await expect(c.jalankan(c.wisnu, "ganti", id, { nota_id: d.nota[0].id, cara: "tunai", pin: PIN })).rejects.toEqual(galat("SUDAH_DITANDAI"));
  }));

  it("batas talangan: melebihi batas ditolak, tanpa batas boleh; mengubah batas butuh PIN dan hak Keuangan", () => dalamKlinik(async (c) => {
    await expect(c.jalankan(c.laila, "batas", "baru", { batas: 1000, pin: PIN })).rejects.toEqual(galat("TIDAK_ADA_IZIN"));
    await expect(c.jalankan(c.wisnu, "batas", "baru", { batas: 5000 })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await c.jalankan(c.wisnu, "batas", "baru", { batas: 5000, pin: PIN });
    await expect(c.jalankan(c.laila, "talangan", "baru", await isi(c))).rejects.toEqual(galat("MELEBIHI_BATAS_TALANGAN"));
    expect(await c.tx.select().from(nota).where(eq(nota.klinikId, c.k))).toHaveLength(0);
    await c.jalankan(c.wisnu, "batas", "baru", { batas: null, pin: PIN });
    await c.jalankan(c.laila, "talangan", "baru", await isi(c));
  }));

  it("ED talangan yang lewat ditolak", () => dalamKlinik(async (c) => {
    const badan = await isi(c);
    badan.baris[0].ed = "11/26";
    await expect(c.jalankan(c.laila, "talangan", "baru", badan)).rejects.toEqual(galat("ED_TIDAK_SAH"));
  }));

  it("nota bersumber talangan di berkas rutin: ditandai belum diganti, bisa diganti kapan saja", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const baris = await barisDi(c.tx, id);
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "Apotek Z", sumber: "talangan", baris: baris.map((b) => ({ baris_id: b.id, jumlah: b.qty, harga: 100 })) });
    const d = (await detailBerkas(c.tx, c.k, id))!;
    expect(d.tagBayar).toEqual({ teks: "Talangan · belum diganti", warna: "warn" });
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", talanganBelumDiganti: true, halaman: 1 })).total).toBe(1);
    await c.jalankan(c.wisnu, "ganti", id, { nota_id: d.nota[0].id, cara: "tunai", pin: PIN });
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", talanganBelumDiganti: true, halaman: 1 })).total).toBe(0);
  }));
});

describe("koreksi nota", () => {
  it("nilai lama tetap; selisih jadi baris koreksi; terpakai mengikuti; butuh PIN", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    await c.jalankan(c.wisnu, "setujui", id, { pin: PIN, putusan: [] });
    const baris = await barisDi(c.tx, id);
    await c.jalankan(c.wisnu, "nota", id, { tempat_beli: "X", sumber: "dana_belanja", baris: baris.map((b) => ({ baris_id: b.id, jumlah: b.qty, harga: 100 })) });
    const [n] = await c.tx.select().from(nota).where(eq(nota.berkasId, id));
    expect(n.nilai).toBe(16_000);
    await expect(c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: 15_000, alasan: "salah ketik" })).rejects.toEqual(galat("PIN_DIPERLUKAN"));
    await expect(c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: 15_000, alasan: " ", pin: PIN })).rejects.toEqual(galat("DATA_TIDAK_SAH"));
    await expect(c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: 16_000, alasan: "sama", pin: PIN })).rejects.toEqual(galat("BELANJA_TIDAK_SAH"));
    await c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: 15_000, alasan: "salah ketik", pin: PIN });
    await c.jalankan(c.wisnu, "koreksi", id, { nota_id: n.id, nilai: 15_500, alasan: "salah lagi", pin: PIN });
    expect((await ringkasanAnggaran(c.tx, c.k, SEKARANG)).terpakai).toBe(15_500);
    const d = (await detailBerkas(c.tx, c.k, id))!;
    expect(d.nota[0]).toMatchObject({ nilai: 16_000 });
    expect(d.nota[0].koreksi.map((k) => [k.no, k.nilai])).toEqual([[`${n.no}-K1`, -1000], [`${n.no}-K2`, 500]]);
    // Nota asli tidak bisa diubah langsung (trigger), dan koreksi tidak mengubah jumlah nota.
    await expect(c.tx.execute(sql`update nota set nilai = 1 where id = ${n.id}`)).rejects.toMatchObject({ cause: { message: expect.stringMatching(/koreksi/) } });
  }));
});

describe("daftar berkas", () => {
  it("saringan status, jenis, cari, giliran; urutan terbaru dulu; 8 per halaman", () => dalamKlinik(async (c) => {
    const { id } = await ajukanDuaObat(c);
    const talanganBaru = await c.jalankan(c.laila, "talangan", "baru", { tempat_beli: "Apotek Al-Falah", alasan: "x", baris: [{ obat_id: await c.obatId("Parasetamol"), jumlah: 10, harga: 150, ed: "06/28" }] });
    const semua = await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", halaman: 1 });
    expect(semua.baris.map((b) => b.id)).toEqual([talanganBaru.id, id]);
    // Keuangan: kedua berkas menunggu dia (diajukan, talangan). Perawat: tidak ada.
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "anda", halaman: 1 })).total).toBe(2);
    expect((await daftarBerkas(c.tx, c.k, c.laila.izin, { status: "anda", halaman: 1 })).total).toBe(0);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "selesai", halaman: 1 })).total).toBe(0);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", jenis: "talangan", halaman: 1 })).total).toBe(1);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", cari: "ambroksol", halaman: 1 })).baris.map((b) => b.id)).toEqual([id]);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", cari: "NT-2611-01", halaman: 1 })).baris.map((b) => b.id)).toEqual([talanganBaru.id]);
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", cari: "%", halaman: 1 })).total).toBe(0); // simbol dibaca apa adanya
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", periode: "2000-01-01", halaman: 1 })).total).toBe(0); // tahun anggaran lama tidak berisi berkas ini
    const nilai = semua.baris.find((b) => b.id === talanganBaru.id)!;
    expect(nilai).toMatchObject({ nilai: 1500, tagBayar: { teks: "Talangan · belum diganti" } });
    expect((await daftarBerkas(c.tx, c.k, c.wisnu.izin, { status: "semua", halaman: 2 })).baris).toHaveLength(0);
  }));
});
