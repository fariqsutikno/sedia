import { eq, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { barcodeObat, batch, mutasiStok, obat } from "../../db/schema/obat";
import { pemasok } from "../../db/schema/pengadaan";
import {
  ABAIKAN_BIDANG, BIDANG_BARU, angkaDariTeks, bersihkanBarisBaru, edDariTeks, galatPemetaanBaru, golonganDariTeks, jenisPemasokDariTeks, pecahBarcode, type BarisMentah, type JenisImporBaru,
} from "../../lib/impor/bidang";
import { normalkanBarcode, tampilBarcode } from "../../lib/barcode";
import { MAKS_NO_BATCH } from "../../lib/aturanBelanja";
import { angkaHp, hpSah, bersihTeks, NAMA_GOLONGAN, NAMA_JENIS } from "../../lib/katalog";
import { IMPOR_BARIS_MAKS, IMPOR_BYTE_MAKS, bacaCsv } from "../../lib/mahasiswi/impor";
import { npwpSah } from "../../lib/pengaturan";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas, type JenisAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import { GalatSedia } from "../galat";
import { perbaruiStatusBatch } from "../stok/mutasi";

export type SesiImpor = { klinikId: string; penggunaId: string; izin: IzinPenuh };
type Conn = Tx | typeof db;
export type StatusImpor = "baru" | "sama" | "diperbarui" | "duplikat" | "bentrok" | "ditolak";
export type BarisImpor = { baris: number; kunci: string; nama: string; status: StatusImpor; keterangan: string };
export type PratinjauImpor = { galatPemetaan: string[] } | { jumlah: Record<StatusImpor, number>; baris: BarisImpor[] };
/** Kunci baris -> mana yang dipakai untuk baris bentrok. */
export type KeputusanImpor = Record<string, "file" | "sedia">;
export type RingkasImpor = { baru: number; diperbarui: number; bentrokDipakaiFile: number; bentrokPertahankanSedia: number; ditolak: number; duplikat: number; barcode: number };

const BARIS_PRATINJAU_MAKS = 1000;
const MAKS_NAMA = 120;
const MAKS_SATUAN = 30;
const MAKS_HARGA = 1_000_000_000;
const MAKS_JUMLAH = 10_000_000;
const MAKS_LAMA_KIRIM_HARI = 60;
const DESIMAL_JUMLAH = 100; // mutasi_stok.jumlah numeric(12,2)
const JENIS_AKTIVITAS: Record<JenisImporBaru, JenisAktivitas> = { stok: "Penerimaan", katalog: "Katalog", pemasok: "Katalog" };
const NAMA_JENIS_IMPOR: Record<JenisImporBaru, string> = { stok: "stok awal per batch", katalog: "katalog obat", pemasok: "pemasok" };
export const JENIS_IMPOR_BARU = ["stok", "katalog", "pemasok"] as const satisfies readonly JenisImporBaru[];

/** Satu baris yang sudah dinilai. `tulis` hanya ada bila ada yang berubah; dijalankan untuk baru/diperbarui, dan untuk bentrok bila dipilih "file". */
type Rencana = { b: BarisImpor; tulis?: (tx: Tx) => Promise<void>; barcode?: number };
type Penilai = (tx: Conn, s: SesiImpor, baris: BarisMentah[], sekarang: Date) => Promise<(b: BarisMentah, n: number) => Rencana>;

const dasar = (n: number, kunci: string, nama: string) => ({ baris: n + 2, kunci, nama }); // baris 1 = judul kolom, seperti di Excel
const lewat = (d: ReturnType<typeof dasar>, status: StatusImpor, keterangan: string, tulis?: Rencana["tulis"]): Rencana => ({ b: { ...d, status, keterangan }, tulis });
const sama = (a: unknown, b: unknown) => (a ?? "") === (b ?? "");
const angkaBulat = (t: string | undefined, maks: number): number | null | undefined => { if (t === undefined) return undefined; const n = angkaDariTeks(t); return n === null || !Number.isInteger(n) || n > maks ? null : n; };

type Selisih = { kolom: string; label: string; lama: string; baru: string; keras: boolean };
/** Bandingkan satu kolom: file kosong tidak menghapus; SEDIA kosong yang diisi file = pembaruan biasa; beda dengan isi SEDIA = bentrok bila `keras`. */
function bedaKolom(daftar: Selisih[], kolom: string, label: string, lama: string | number | null | undefined, baru: string | number | undefined, keras: boolean) {
  if (baru === undefined || sama(lama, baru)) return;
  daftar.push({ kolom, label, lama: String(lama ?? ""), baru: String(baru), keras: keras && lama != null && lama !== "" });
}
const ketSelisih = (d: Selisih[]) => d.map((x) => `${x.label}: ${x.lama || "—"} → ${x.baru}`).join("; ");
const nilaiSelisih = (d: Selisih[]) => Object.fromEntries(d.map((x) => [x.kolom, x.baru]));
const putusan = (d: Selisih[], d0: ReturnType<typeof dasar>, tulis: Rencana["tulis"]): Rencana => {
  const keras = d.filter((x) => x.keras);
  return keras.length ? lewat(d0, "bentrok", `Beda dengan SEDIA (SEDIA → file). ${ketSelisih(keras)}`, tulis) : lewat(d0, "diperbarui", ketSelisih(d), tulis);
};

/** Sel barcode -> kode normal tanpa ganda; `tidakSah` memuat teks asli kode yang gagal dinormalkan. */
function kodeDariSel(sel: string | undefined): { kode: string[]; tidakSah: string | null } {
  const kode = new Set<string>();
  for (const mentah of pecahBarcode(sel ?? "")) {
    const normal = normalkanBarcode(mentah);
    if (!normal) return { kode: [], tidakSah: mentah };
    kode.add(normal);
  }
  return { kode: [...kode], tidakSah: null };
}

const nilaiKatalog: Penilai = async (tx, s) => {
  const daftarObat = await tx.select().from(obat).where(eq(obat.klinikId, s.klinikId));
  const ada = new Map(daftarObat.map((o) => [bersihTeks(o.nama).toLowerCase(), o]));
  const namaPerId = new Map(daftarObat.map((o) => [o.id, o.nama]));
  // kode -> nama pemilik; diisi dari SEDIA lalu bertambah oleh baris berkas yang diterima, supaya kode ganda dalam berkas ketahuan.
  const pemilikKode = new Map((await tx.select().from(barcodeObat).where(eq(barcodeObat.klinikId, s.klinikId))).map((k) => [k.kode, namaPerId.get(k.obatId) ?? ""]));
  const terlihat = new Map<string, number>();
  return (b, n) => {
    const nama = b.nama ? bersihTeks(b.nama) : "";
    const d0 = dasar(n, "", nama);
    const kunci = nama.toLowerCase();
    const galat = !nama ? "Nama obat kosong." : nama.length > MAKS_NAMA ? `Nama paling panjang ${MAKS_NAMA} karakter.`
      : !b.golongan ? "Golongan kosong." : !golonganDariTeks(b.golongan) ? `Golongan "${b.golongan}" tidak dikenal (bebas, bebas terbatas, keras).`
      : !b.satuan ? "Satuan kosong." : b.satuan.length > MAKS_SATUAN ? "Satuan terlalu panjang." : angkaBulat(b.hargaAcuan, MAKS_HARGA) === null ? "Harga beli tidak sah." : null;
    const dk = { ...d0, kunci };
    if (galat) return lewat(dk, "ditolak", galat);
    if (terlihat.has(kunci)) return lewat(dk, "duplikat", `Muncul lagi di baris ${terlihat.get(kunci)}; dipakai sekali`);
    terlihat.set(kunci, n + 2);
    const golongan = golonganDariTeks(b.golongan)!, harga = angkaBulat(b.hargaAcuan, MAKS_HARGA) ?? undefined;
    const lama = ada.get(kunci);
    const { kode, tidakSah } = kodeDariSel(b.barcode);
    if (tidakSah) return lewat(dk, "ditolak", `Barcode ${tidakSah} tidak sah`);
    const dipakai = kode.find((k) => pemilikKode.has(k) && pemilikKode.get(k) !== (lama?.nama ?? null));
    if (dipakai) return lewat(dk, "ditolak", `Barcode ${tampilBarcode(dipakai)} sudah dipakai ${pemilikKode.get(dipakai)}`);
    const kodeBaru = kode.filter((k) => !pemilikKode.has(k));
    kodeBaru.forEach((k) => pemilikKode.set(k, lama?.nama ?? nama));
    const tulisKode = (t: Tx, obatId: string) => kodeBaru.length ? t.insert(barcodeObat).values(kodeBaru.map((k) => ({ klinikId: s.klinikId, createdBy: s.penggunaId, obatId, kode: k }))).then(() => undefined) : Promise.resolve();
    const ketKode = `Barcode baru: ${kodeBaru.map(tampilBarcode).join(", ")}`;
    if (!lama) {
      const ket = `${b.satuan} · ${NAMA_GOLONGAN[golongan]}${kodeBaru.length ? ` · ${ketKode}` : ""}`;
      return { ...lewat(dk, "baru", ket, async (t) => {
        const [baru] = await t.insert(obat).values({ klinikId: s.klinikId, createdBy: s.penggunaId, nama, golonganObat: golongan, satuanJual: b.satuan, zatAktif: b.zatAktif ?? null, kekuatan: b.kekuatan ?? null, bentuk: b.bentuk ?? null, hargaBeliAcuan: harga ?? null }).returning({ id: obat.id });
        await tulisKode(t, baru.id);
      }), barcode: kodeBaru.length };
    }
    const beda: Selisih[] = [];
    bedaKolom(beda, "golonganObat", "Golongan", NAMA_GOLONGAN[lama.golonganObat], NAMA_GOLONGAN[golongan], true);
    bedaKolom(beda, "satuanJual", "Satuan", lama.satuanJual, b.satuan, true);
    bedaKolom(beda, "zatAktif", "Zat aktif", lama.zatAktif, b.zatAktif, true);
    bedaKolom(beda, "kekuatan", "Kekuatan", lama.kekuatan, b.kekuatan, true);
    bedaKolom(beda, "bentuk", "Bentuk", lama.bentuk, b.bentuk, true);
    bedaKolom(beda, "hargaBeliAcuan", "Harga acuan", lama.hargaBeliAcuan, harga, false);
    if (!beda.length && !kodeBaru.length) return lewat(dk, "sama", "Sama dengan SEDIA");
    const nilai = nilaiSelisih(beda);
    const tulis = async (t: Tx) => {
      if (beda.length) await t.update(obat).set({ ...nilai, ...(nilai.golonganObat && { golonganObat: golongan }), ...(nilai.hargaBeliAcuan && { hargaBeliAcuan: harga }), updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${obat.version} + 1` }).where(eq(obat.id, lama.id));
      await tulisKode(t, lama.id);
    };
    // Barcode baru bersifat lunak: tidak pernah membuat bentrok.
    const rencana = beda.length ? putusan(beda, dk, tulis) : lewat(dk, "diperbarui", ketKode, tulis);
    if (beda.length && kodeBaru.length) rencana.b.keterangan += `; ${ketKode}`;
    return { ...rencana, barcode: kodeBaru.length };
  };
};

const nilaiPemasok: Penilai = async (tx, s) => {
  const ada = new Map((await tx.select().from(pemasok).where(eq(pemasok.klinikId, s.klinikId))).map((p) => [bersihTeks(p.nama).toLowerCase(), p]));
  const terlihat = new Map<string, number>();
  return (b, n) => {
    const nama = b.nama ? bersihTeks(b.nama) : "";
    const kunci = nama.toLowerCase();
    const dk = { ...dasar(n, kunci, nama) };
    const hp = angkaHp(b.telepon ?? ""), npwp = (b.npwp ?? "").replace(/\D/g, ""), jenis = b.jenis ? jenisPemasokDariTeks(b.jenis) : undefined;
    const lama = angkaBulat(b.lamaKirim, MAKS_LAMA_KIRIM_HARI), minimal = angkaBulat(b.minOrder, MAKS_HARGA);
    const galat = !nama ? "Nama pemasok kosong." : nama.length > MAKS_NAMA ? `Nama paling panjang ${MAKS_NAMA} karakter.` : !jenis ? `Jenis "${b.jenis ?? ""}" tidak dikenal (PBF, Apotek, Program).`
      : !hpSah(hp) ? "No. HP harus diawali 08, 10–13 angka." : npwp && !npwpSah(npwp) ? "NPWP harus 15 atau 16 angka." : lama === null ? `Lama kirim 0–${MAKS_LAMA_KIRIM_HARI} hari.` : minimal === null ? "Minimal belanja tidak sah." : null;
    if (galat) return lewat(dk, "ditolak", galat);
    if (terlihat.has(kunci)) return lewat(dk, "duplikat", `Muncul lagi di baris ${terlihat.get(kunci)}; dipakai sekali`);
    terlihat.set(kunci, n + 2);
    const sedia = ada.get(kunci);
    if (!sedia) {
      return lewat(dk, "baru", NAMA_JENIS[jenis!], async (t) => {
        await t.insert(pemasok).values({ klinikId: s.klinikId, createdBy: s.penggunaId, nama, jenis: jenis!, alamat: b.alamat ?? null, teleponWa: hp || null, npwp: npwp || null, lamaKirimHari: lama ?? null, minOrder: minimal ?? null });
      });
    }
    const beda: Selisih[] = [];
    bedaKolom(beda, "jenis", "Jenis", NAMA_JENIS[sedia.jenis], NAMA_JENIS[jenis!], true);
    bedaKolom(beda, "teleponWa", "No. HP", sedia.teleponWa, hp || undefined, true);
    bedaKolom(beda, "npwp", "NPWP", sedia.npwp, npwp || undefined, true);
    bedaKolom(beda, "alamat", "Alamat", sedia.alamat, b.alamat, false);
    bedaKolom(beda, "lamaKirimHari", "Lama kirim", sedia.lamaKirimHari, lama ?? undefined, false);
    bedaKolom(beda, "minOrder", "Minimal belanja", sedia.minOrder, minimal ?? undefined, false);
    if (!beda.length) return lewat(dk, "sama", "Sama dengan SEDIA");
    const nilai = nilaiSelisih(beda);
    return putusan(beda, dk, (t) => t.update(pemasok).set({
      ...(nilai.jenis && { jenis: jenis! }), ...(nilai.teleponWa && { teleponWa: hp }), ...(nilai.npwp && { npwp }), ...(nilai.alamat && { alamat: b.alamat }),
      ...(nilai.lamaKirimHari && { lamaKirimHari: lama }), ...(nilai.minOrder && { minOrder: minimal }), updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pemasok.version} + 1`,
    }).where(eq(pemasok.id, sedia.id)).then(() => undefined));
  };
};

const nilaiStok: Penilai = async (tx, s, baris, sekarang) => {
  const daftarObat = new Map((await tx.select({ id: obat.id, nama: obat.nama }).from(obat).where(eq(obat.klinikId, s.klinikId))).map((o) => [bersihTeks(o.nama).toLowerCase(), o]));
  const sisa = sql<string>`coalesce(sum(${mutasiStok.jumlah}), 0)`;
  const batchAda = await tx.select({ b: batch, sisa }).from(batch).leftJoin(mutasiStok, eq(mutasiStok.batchId, batch.id)).where(eq(batch.klinikId, s.klinikId)).groupBy(batch.id);
  const adaPer = new Map(batchAda.map(({ b, sisa: j }) => [`${b.obatId}|${b.noBatch.toLowerCase()}`, { b, sisa: Number(j) }]));
  const hari = hariIni(sekarang);
  const terlihat = new Map<string, number>();
  return (b, n) => {
    const namaObat = b.obat ? bersihTeks(b.obat) : "";
    const noBatch = b.noBatch ?? "";
    const o = daftarObat.get(namaObat.toLowerCase());
    const d0 = dasar(n, `${noBatch}`, namaObat);
    const ed = b.ed ? edDariTeks(b.ed) : null, jumlah = b.jumlah ? angkaDariTeks(b.jumlah) : null, harga = angkaBulat(b.hargaBeli, MAKS_HARGA);
    const galat = !namaObat ? "Nama obat kosong." : !o ? "Obat belum ada di Katalog. Impor katalog obat dulu." : !noBatch ? "No. batch kosong." : noBatch.length > MAKS_NO_BATCH ? "No. batch terlalu panjang."
      : !ed ? "ED tidak sah (contoh 2027-09 atau 09/2027)." : jumlah === null || jumlah > MAKS_JUMLAH || Math.round(jumlah * DESIMAL_JUMLAH) !== jumlah * DESIMAL_JUMLAH ? `Jumlah harus angka 0–${MAKS_JUMLAH.toLocaleString("id-ID")} (maks 2 desimal).` : harga === null ? "Harga beli tidak sah." : null;
    const dk = { ...d0, kunci: `${namaObat.toLowerCase()}|${noBatch.toLowerCase()}`, nama: `${namaObat} · batch ${noBatch}` };
    if (galat) return lewat(dk, "ditolak", galat);
    const kunci = `${o!.id}|${noBatch.toLowerCase()}`;
    if (terlihat.has(kunci)) return lewat(dk, "duplikat", `Batch muncul lagi di baris ${terlihat.get(kunci)}; dipakai sekali`);
    terlihat.set(kunci, n + 2);
    const j = jumlah!, ringkas = `ED ${ed} · ${j.toLocaleString("id-ID")}`;
    const lama = adaPer.get(kunci);
    if (!lama) {
      return lewat(dk, "baru", `${ringkas}. Batch baru`, async (t) => {
        const [bb] = await t.insert(batch).values({ klinikId: s.klinikId, createdBy: s.penggunaId, obatId: o!.id, noBatch, ed: ed!, hargaBeli: harga ?? null, status: ed! < hari ? "KEDALUWARSA" : j === 0 ? "HABIS" : "SIAP_PAKAI" }).returning({ id: batch.id });
        if (j > 0) await t.insert(mutasiStok).values({ klinikId: s.klinikId, createdBy: s.penggunaId, batchId: bb.id, jenis: "masuk", jumlah: String(j), dokumenJenis: "impor", dokumenId: null });
      });
    }
    const beda: Selisih[] = [];
    bedaKolom(beda, "ed", "ED", lama.b.ed, ed!, true);
    bedaKolom(beda, "hargaBeli", "Harga beli", lama.b.hargaBeli, harga ?? undefined, true);
    bedaKolom(beda, "jumlah", "Jumlah", lama.sisa, j, true);
    if (!beda.length) return lewat(dk, "sama", "Sama dengan SEDIA");
    const selisih = Math.round((j - lama.sisa) * DESIMAL_JUMLAH) / DESIMAL_JUMLAH;
    return putusan(beda, dk, async (t) => {
      await t.update(batch).set({ ed: ed!, ...(harga != null && { hargaBeli: harga }), updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${batch.version} + 1` }).where(eq(batch.id, lama.b.id));
      if (selisih !== 0) await t.insert(mutasiStok).values({ klinikId: s.klinikId, createdBy: s.penggunaId, batchId: lama.b.id, jenis: "penyesuaian", jumlah: String(selisih), dokumenJenis: "impor", dokumenId: null });
    });
  };
};

const PENILAI: Record<JenisImporBaru, Penilai> = { stok: nilaiStok, katalog: nilaiKatalog, pemasok: nilaiPemasok };

function wajibHak(s: SesiImpor): void {
  // Stok, katalog, dan pemasok dikerjakan pemegang hak stok-kerjakan (sama dengan Katalog); data pasien punya jalur sendiri (hak pasien-kerjakan).
  if (!levelCukup(s.izin.stok, "kerjakan")) throw new GalatSedia("TIDAK_ADA_IZIN");
}

async function hitung(conn: Conn, s: SesiImpor, jenis: JenisImporBaru, csv: string, pemetaan: readonly string[], sekarang: Date): Promise<{ galatPemetaan: string[] } | { rencana: Rencana[] }> {
  if (csv.length > IMPOR_BYTE_MAKS) throw new GalatSedia("DATA_TIDAK_SAH");
  const [header, ...isi] = bacaCsv(csv);
  const bidang = BIDANG_BARU[jenis];
  if (!header || isi.length > IMPOR_BARIS_MAKS || pemetaan.length !== header.length || pemetaan.some((id) => id !== ABAIKAN_BIDANG && !bidang.some((b) => b.id === id))) throw new GalatSedia("DATA_TIDAK_SAH");
  const galat = galatPemetaanBaru(pemetaan, bidang);
  if (galat.length) return { galatPemetaan: galat };
  const baris = isi.map((sel) => bersihkanBarisBaru(sel, pemetaan));
  const nilai = await PENILAI[jenis](conn, s, baris, sekarang);
  return { rencana: baris.map((b, n) => nilai(b, n)) };
}

export async function pratinjauImporBaru(conn: typeof db, s: SesiImpor, jenis: JenisImporBaru, csv: string, pemetaan: readonly string[], sekarang: Date): Promise<PratinjauImpor> {
  wajibHak(s);
  const h = await hitung(conn, s, jenis, csv, pemetaan, sekarang);
  if ("galatPemetaan" in h) return h;
  const jumlah: Record<StatusImpor, number> = { baru: 0, sama: 0, diperbarui: 0, duplikat: 0, bentrok: 0, ditolak: 0 };
  for (const { b } of h.rencana) jumlah[b.status]++;
  return { jumlah, baris: h.rencana.map((r) => r.b).filter((b) => b.status !== "sama").slice(0, BARIS_PRATINJAU_MAKS) };
}

/**
 * Menerapkan baris sah; ditolak dan duplikat dilewati. Bentrok harus dipilih satu per satu lebih dulu dan tidak pernah menimpa tanpa pilihan "file".
 * Hasil dihitung ulang di dalam transaksi, bukan dipercaya dari pratinjau. Satu catatan aktivitas merangkum impor (isi dan angka, tanpa data pribadi).
 */
export async function terapkanImporBaru(conn: typeof db, s: SesiImpor, jenis: JenisImporBaru, csv: string, pemetaan: readonly string[], keputusan: KeputusanImpor, sekarang: Date): Promise<RingkasImpor> {
  wajibHak(s);
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const h = await hitung(tx, s, jenis, csv, pemetaan, sekarang);
    if ("galatPemetaan" in h) throw new GalatSedia("DATA_TIDAK_SAH");
    if (h.rencana.some(({ b }) => b.status === "bentrok" && !keputusan[b.kunci])) throw new GalatSedia("DATA_TIDAK_SAH");
    const ringkas: RingkasImpor = { baru: 0, diperbarui: 0, bentrokDipakaiFile: 0, bentrokPertahankanSedia: 0, ditolak: 0, duplikat: 0, barcode: 0 };
    for (const { b, tulis, barcode } of h.rencana) {
      if (b.status === "baru" || b.status === "diperbarui") { await tulis!(tx); ringkas[b.status]++; ringkas.barcode += barcode ?? 0; }
      else if (b.status === "bentrok") { if (keputusan[b.kunci] === "file") { await tulis!(tx); ringkas.bentrokDipakaiFile++; ringkas.barcode += barcode ?? 0; } else ringkas.bentrokPertahankanSedia++; }
      else if (b.status === "ditolak" || b.status === "duplikat") ringkas[b.status]++;
    }
    if (jenis === "stok") await perbaruiStatusBatch(tx, s.klinikId, sekarang);
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: JENIS_AKTIVITAS[jenis], objekJenis: "impor", objekId: null,
      apa: `Impor ${NAMA_JENIS_IMPOR[jenis]}: ${ringkas.baru} baru, ${ringkas.diperbarui} diperbarui, ${ringkas.bentrokDipakaiFile} bentrok memakai file${ringkas.barcode ? `, ${ringkas.barcode} barcode` : ""}`, sesudah: ringkas });
    return ringkas;
  });
}

export const hitungPerubahan = (r: RingkasImpor): number => r.baru + r.diperbarui + r.bentrokDipakaiFile;
