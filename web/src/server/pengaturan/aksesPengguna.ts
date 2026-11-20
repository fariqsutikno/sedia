import { and, count, desc, eq, gt, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { klinik } from "../../db/schema/klinik";
import { paket, pengguna, sesi } from "../../db/schema/orang";
import { pengaturanVersi } from "../../db/schema/pengaturan";
import { aturHak, cariHak, galatNamaLengkap, galatUsername, hakKosong, rapikanUsername } from "../../lib/akses";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { bersihkanIzin, izinEfektif, type IzinPenuh } from "../auth/izin";
import { izinPenggunaAktif } from "../auth/pemegang";
import { bacaBatasUang } from "../belanja/batas";
import { hashSandi } from "../auth/sandi";
import { buatSandiSementara } from "../auth/sandiSementara";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { bolehMengubah } from "./simpan";

export type SesiAkses = { klinikId: string; penggunaId: string; izin: IzinPenuh };
export const KUNCI_VERSI_AKSES = "pengguna";
/** Penanda di `sesudah` Catatan aktivitas yang dibaca pola Perlu dicek (satu sumber: nama kejadian). */
export const KEJADIAN_AKUN_DIBUAT = "akun_dibuat";
export const KEJADIAN_SANDI_DIATUR_ULANG = "sandi_diatur_ulang";
export const KEJADIAN_PERAN_DIUBAH = "peran_diubah";
export const KEJADIAN_PIMPINAN_HABIS = "pimpinan_habis";
export const KEJADIAN_HAK_PIMPINAN_TANPA_PIMPINAN = "hak_pimpinan_diubah_tanpa_pimpinan";
/** Batas aksi per pengelola: tiap tambah/atur ulang sandi memakai argon2, jadi tidak boleh dipakai menguras server. */
const MAKS_AKSI = 30;
const JENDELA_AKSI_MENIT = 10;
const tolak = (pesan: string) => new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan });
/** Peran bawaan yang membaca angka rupiah (model lembaga menyembunyikannya dari yang lain). */
const PERAN_LIHAT_RUPIAH = ["keuangan", "pimpinan"];
const PESAN_USERNAME_TERPAKAI = "Nama pengguna ini tidak bisa dipakai. Coba yang lain.";

async function wajibKelola(conn: typeof db, s: SesiAkses): Promise<void> {
  if (!bolehMengubah(s.izin, "keuangan")) throw new GalatSedia("TIDAK_ADA_IZIN");
  const [{ n }] = await conn.select({ n: count() }).from(catatanAktivitas).where(and(
    eq(catatanAktivitas.klinikId, s.klinikId), eq(catatanAktivitas.penggunaId, s.penggunaId), eq(catatanAktivitas.jenis, "Hak akses"),
    gt(catatanAktivitas.waktu, sql`now() - make_interval(mins => ${JENDELA_AKSI_MENIT}::int)`)));
  if (n >= MAKS_AKSI) throw new GalatSedia("TERLALU_SERING");
}

/**
 * Satu pintu semua perubahan akses: hanya pemegang hak mengatur pengguna; pengguna klinik dikunci supaya dua perubahan tidak saling menyalip;
 * sesudah perubahan, tidak boleh ada hak yang kehilangan pemegang terakhir, dan pelaku tidak boleh kehilangan hak mengaturnya sendiri.
 */
async function ubahAkses<T>(conn: typeof db, s: SesiAkses, kerjakan: (tx: Tx) => Promise<T>): Promise<T> {
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    await tx.select({ id: klinik.id }).from(klinik).where(eq(klinik.id, s.klinikId)).for("update");
    const sebelum = await izinPenggunaAktif(tx, s.klinikId);
    const hasil = await kerjakan(tx);
    const sesudah = await izinPenggunaAktif(tx, s.klinikId);
    const habis = sebelum.some((o) => cariHak("pimpinan")!.dipegang(o.izin)) && !sesudah.some((o) => cariHak("pimpinan")!.dipegang(o.izin));
    const kosong = hakKosong(sebelum.map((p) => p.izin), sesudah.map((p) => p.izin), (await bacaBatasUang(tx, s.klinikId)).pimpinan !== null);
    if (kosong.length) throw tolak(`Hak "${kosong[0]}" harus dipegang minimal satu pengguna aktif.`);
    const diriSesudah = sesudah.find((p) => p.id === s.penggunaId);
    if (!diriSesudah || !bolehMengubah(diriSesudah.izin, "keuangan")) throw tolak("Anda tidak bisa mencabut hak mengatur pengguna dari diri sendiri.");
    // Boleh hanya bila batas pimpinan tidak diatur (kosong di atas ditolak); jejaknya jelas dan masuk Perlu dicek.
    if (habis) await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId: null, apa: "Pemegang hak pimpinan terakhir dinonaktifkan atau dicabut: tidak ada lagi Pimpinan aktif", sesudah: { kejadian: KEJADIAN_PIMPINAN_HABIS }, waktu: sql`clock_timestamp()` });
    return hasil;
  });
}

/**
 * Hak pimpinan (memberi, mencabut, atau memindahkan orang ke/dari peran yang memegangnya) hanya boleh diubah pemegang hak itu selama ada:
 * yang diawasi tidak mengangkat dirinya jadi pengawas. Tanpa pemegang boleh, dengan jejak yang masuk Perlu dicek.
 */
async function jagaHakPimpinan(tx: Tx, s: SesiAkses): Promise<void> {
  const pemegang = (await izinPenggunaAktif(tx, s.klinikId)).filter((o) => cariHak("pimpinan")!.dipegang(o.izin));
  if (pemegang.length && !pemegang.some((o) => o.id === s.penggunaId)) throw new GalatSedia("HAK_PIMPINAN_DIKUNCI");
  if (!pemegang.length) await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId: null, apa: "Hak pimpinan diubah tanpa ada Pimpinan aktif", sesudah: { kejadian: KEJADIAN_HAK_PIMPINAN_TANPA_PIMPINAN }, waktu: sql`clock_timestamp()` });
}
const hakPimpinanDi = (izin: unknown): boolean => cariHak("pimpinan")!.dipegang(izinEfektif([bersihkanIzin(izin)], {}));

async function ambilPengguna(tx: Tx, klinikId: string, id: string) {
  const [p] = await tx.select().from(pengguna).where(and(eq(pengguna.id, id), eq(pengguna.klinikId, klinikId))).for("update");
  if (!p) throw new GalatSedia("TIDAK_DITEMUKAN");
  return p;
}
async function ambilPeran(tx: Tx, klinikId: string, id: string) {
  const [p] = await tx.select().from(paket).where(and(eq(paket.id, id), eq(paket.klinikId, klinikId))).for("update");
  if (!p) throw new GalatSedia("TIDAK_DITEMUKAN");
  return p;
}
const cabutSesi = (tx: Tx, penggunaId: string) =>
  tx.update(sesi).set({ revokedAt: sql`now()`, updatedAt: sql`now()`, version: sql`${sesi.version} + 1` }).where(and(eq(sesi.penggunaId, penggunaId), sql`${sesi.revokedAt} is null`));
const catat = (tx: Tx, s: SesiAkses, objekId: string, apa: string, sebelum?: unknown, sesudah?: unknown) =>
  catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Hak akses", objekJenis: "pengguna", objekId, apa, sebelum, sesudah, waktu: sql`clock_timestamp()` });

export type SandiBaru = { id: string; sandiSementara: string };

/** Pengguna baru dengan sandi sementara acak. Sandi hanya ada di balasan ini; yang disimpan hanya hash-nya. */
export async function tambahPengguna(conn: typeof db, s: SesiAkses, badan: unknown): Promise<SandiBaru> {
  await wajibKelola(conn, s);
  const m = Masukan.dari(badan ?? {});
  const nama = m.teks("nama").trim().replace(/\s+/g, " ");
  const username = rapikanUsername(m.teks("username"));
  const paketId = m.uuid("paket_id");
  const galat = galatNamaLengkap(nama) ?? galatUsername(username);
  if (galat) throw tolak(galat);
  const sandiSementara = buatSandiSementara();
  const passwordHash = await hashSandi(sandiSementara);
  const id = await ubahAkses(conn, s, async (tx) => {
    const peran = await ambilPeran(tx, s.klinikId, paketId);
    // Masuk mencari nama pengguna di semua klinik dan butuh tepat satu cocok; pesan sama agar keberadaan di klinik lain tidak terbaca.
    const [{ n }] = await tx.select({ n: count() }).from(pengguna).where(sql`lower(${pengguna.username}) = ${username}`);
    if (n > 0) throw tolak(PESAN_USERNAME_TERPAKAI);
    const [baru] = await tx.insert(pengguna).values({ klinikId: s.klinikId, nama, username, passwordHash, wajibGantiSandi: true, paketId: peran.id, createdBy: s.penggunaId, lihatRupiah: PERAN_LIHAT_RUPIAH.includes(peran.kunci ?? "") }).returning({ id: pengguna.id });
    await catat(tx, s, baru.id, `Pengguna ${nama} ditambahkan sebagai ${peran.nama}`, undefined, { peran: peran.nama, kejadian: KEJADIAN_AKUN_DIBUAT });
    return baru.id;
  });
  return { id, sandiSementara };
}

/** Atur ulang sandi orang lain (bukan diri sendiri: sesi sendiri ikut berakhir dan sandi barunya tak akan terbaca). Semua sesinya berakhir. */
export async function aturUlangSandi(conn: typeof db, s: SesiAkses, badan: unknown): Promise<SandiBaru> {
  await wajibKelola(conn, s);
  const id = Masukan.dari(badan ?? {}).uuid("id");
  if (id === s.penggunaId) throw tolak("Sandi sendiri tidak diatur ulang dari sini.");
  const sandiSementara = buatSandiSementara();
  const passwordHash = await hashSandi(sandiSementara);
  await ubahAkses(conn, s, async (tx) => {
    const p = await ambilPengguna(tx, s.klinikId, id);
    await tx.update(pengguna).set({ passwordHash, wajibGantiSandi: true, gagalMasuk: 0, terkunciSampai: null, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` }).where(eq(pengguna.id, id));
    await cabutSesi(tx, id);
    await catat(tx, s, id, `Sandi ${p.nama} diatur ulang; semua sesinya berakhir`, undefined, { kejadian: KEJADIAN_SANDI_DIATUR_ULANG });
  });
  return { id, sandiSementara };
}

export async function ubahPeran(conn: typeof db, s: SesiAkses, badan: unknown): Promise<void> {
  await wajibKelola(conn, s);
  const m = Masukan.dari(badan ?? {});
  const id = m.uuid("id"), paketId = m.uuid("paket_id");
  await ubahAkses(conn, s, async (tx) => {
    const [p, peran] = [await ambilPengguna(tx, s.klinikId, id), await ambilPeran(tx, s.klinikId, paketId)];
    if (p.paketId === peran.id) return;
    const [asal] = p.paketId ? await tx.select({ izin: paket.izin }).from(paket).where(eq(paket.id, p.paketId)) : [];
    if (hakPimpinanDi(peran.izin) || hakPimpinanDi(asal?.izin)) await jagaHakPimpinan(tx, s);
    const [lama] = p.paketId ? await tx.select({ nama: paket.nama }).from(paket).where(eq(paket.id, p.paketId)) : [];
    await tx.update(pengguna).set({ paketId: peran.id, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` }).where(eq(pengguna.id, id));
    await catat(tx, s, id, `${p.nama}: peran ${lama?.nama ?? "—"} → ${peran.nama}`, { peran: lama?.nama }, { peran: peran.nama, kejadian: KEJADIAN_PERAN_DIUBAH });
  });
}

/** Nonaktif tidak menghapus: riwayat tetap atas nama orang itu. Sesinya berakhir; diri sendiri tidak bisa dinonaktifkan. */
export async function aturAktif(conn: typeof db, s: SesiAkses, badan: unknown): Promise<void> {
  await wajibKelola(conn, s);
  const m = Masukan.dari(badan ?? {});
  const id = m.uuid("id");
  const aktif = m.pilihan("aktif", ["ya", "tidak"]) === "ya";
  if (id === s.penggunaId && !aktif) throw tolak("Anda tidak bisa menonaktifkan diri sendiri.");
  await ubahAkses(conn, s, async (tx) => {
    const p = await ambilPengguna(tx, s.klinikId, id);
    if (p.aktif === aktif) return;
    await tx.update(pengguna).set({ aktif, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengguna.version} + 1` }).where(eq(pengguna.id, id));
    if (!aktif) await cabutSesi(tx, id);
    await catat(tx, s, id, `${p.nama} ${aktif ? "diaktifkan lagi" : "dinonaktifkan"}`);
  });
}

/** Centang satu hak untuk satu peran. Menulis hak peran, satu versi di Riwayat versi (salinan hak semua peran), dan Catatan aktivitas. */
export async function aturHakPeran(conn: typeof db, s: SesiAkses, badan: unknown, sekarang: Date): Promise<void> {
  await wajibKelola(conn, s);
  const m = Masukan.dari(badan ?? {});
  const peranId = m.uuid("paket_id");
  const h = cariHak(m.teks("hak"));
  if (!h) throw new GalatSedia("DATA_TIDAK_SAH");
  const nyala = m.pilihan("nyala", ["ya", "tidak"]) === "ya";
  await ubahAkses(conn, s, async (tx) => {
    const peran = await ambilPeran(tx, s.klinikId, peranId);
    const lama = izinEfektif([bersihkanIzin(peran.izin)], {});
    if (h.dipegang(lama) === nyala) return;
    if (h.id === "pimpinan") await jagaHakPimpinan(tx, s);
    const baru = aturHak(lama, h, nyala);
    await tx.update(paket).set({ izin: baru, diubahDariBawaan: true, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${paket.version} + 1` }).where(eq(paket.id, peran.id));
    const semua = await tx.select({ nama: paket.nama, izin: paket.izin }).from(paket).where(eq(paket.klinikId, s.klinikId)).orderBy(paket.nama);
    const apa = `${peran.nama}: ${h.judul} ${nyala ? "diberikan" : "dicabut"}`;
    const [{ terakhir }] = await tx.select({ terakhir: sql<number>`coalesce(max(${pengaturanVersi.nomor}), 0)` }).from(pengaturanVersi).where(and(eq(pengaturanVersi.klinikId, s.klinikId), eq(pengaturanVersi.kunci, KUNCI_VERSI_AKSES)));
    await tx.insert(pengaturanVersi).values({ klinikId: s.klinikId, kunci: KUNCI_VERSI_AKSES, nomor: terakhir + 1, berlakuMulai: hariIni(sekarang), isi: Object.fromEntries(semua.map((p) => [p.nama, p.nama === peran.nama ? baru : bersihkanIzin(p.izin)])), apa, oleh: s.penggunaId, createdBy: s.penggunaId });
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Pengaturan", objekJenis: `pengaturan:${KUNCI_VERSI_AKSES}`, objekId: null, apa: `Pengguna & hak · ${apa}`, sebelum: lama, sesudah: baru });
  });
}

export async function bacaRiwayatAkses(conn: typeof db | Tx, klinikId: string) {
  const rows = await conn.select({ v: pengaturanVersi, oleh: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengaturanVersi)
    .leftJoin(pengguna, eq(pengguna.id, pengaturanVersi.oleh)).where(and(eq(pengaturanVersi.klinikId, klinikId), eq(pengaturanVersi.kunci, KUNCI_VERSI_AKSES))).orderBy(desc(pengaturanVersi.nomor));
  return rows.map(({ v, oleh, lengkap }) => ({ nomor: v.nomor, berlakuMulai: v.berlakuMulai, apa: v.apa, oleh: oleh ?? lengkap }));
}
