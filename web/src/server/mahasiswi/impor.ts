import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { pasien, wali } from "../../db/schema/pasien";
import {
  BIDANG_IMPOR, IMPOR_BARIS_MAKS, IMPOR_BYTE_MAKS, bacaCsv, bersihkanBaris, galatPemetaan, hubunganDariTeks, prodiDariTeks, statusDariTeks,
  type BarisBersih, type Pemetaan,
} from "../../lib/mahasiswi/impor";
import { pecahNim } from "../../lib/mahasiswi/identitas";
import { galatHp, galatNama, galatNim, galatTanggalLahir, JENIS_KELAMIN_FASILITAS, type GalatIsian } from "../../lib/mahasiswi/validasi";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { perluKlinis, type SesiMahasiswi } from "./hak";
import { LABEL_STATUS } from "./ubah";

type Conn = Tx | typeof db;
export type StatusBaris = "baru" | "sama" | "diperbarui" | "duplikat" | "bentrok" | "ditolak";
export type BarisPratinjau = { baris: number; nim: string; nama: string; status: StatusBaris; keterangan: string; galat?: GalatIsian };
export type Keputusan = Record<string, "file" | "sedia">;
export type HasilPratinjau = { galatPemetaan: string[] } | { jumlah: Record<StatusBaris, number>; baris: BarisPratinjau[] };

const CHUNK = 500;
const BARIS_PRATINJAU_MAKS = 1000; // yang "sama" tidak ditampilkan; sisanya dipotong di sini
const ISIAN_WALI_DEFAULT = "Wali lain"; // file akademik jarang memuat hubungan; setuju dikabari tidak ada di file -> Tidak (aman)

/** Aturan yang sama dengan form (§8.2), hanya untuk isian yang dibawa file. Kamar, alergi, dan persetujuan tidak dari file. */
export function galatBaris(b: BarisBersih, hariIni: Date): GalatIsian {
  const g: GalatIsian = {};
  const taruh = (k: string, p?: string) => { if (p) g[k] = p; };
  taruh("nim", galatNim(b.nim ?? ""));
  taruh("nama", galatNama(b.nama ?? ""));
  taruh("tanggalLahir", galatTanggalLahir(b.tanggalLahir ?? "", hariIni));
  taruh("hp", galatHp(b.hp ?? ""));
  taruh("namaWali", (b.namaWali ?? "").length >= 2 ? undefined : "Isi nama wali.");
  taruh("hpWali", galatHp(b.hpWali ?? ""));
  const nim = pecahNim(b.nim ?? "");
  if (b.prodi) { const p = prodiDariTeks(b.prodi); taruh("prodi", !p ? "Prodi tidak dikenal." : nim && nim.prodi.kode !== p.kode ? "Tidak sama dengan kode prodi di NIM." : undefined); }
  if (b.angkatan) taruh("angkatan", nim && nim.angkatan !== Number(b.angkatan) ? "Tidak sama dengan tahun di NIM." : undefined);
  if (b.hubunganWali) taruh("hubunganWali", hubunganDariTeks(b.hubunganWali) ? undefined : "Hubungan wali tidak dikenal.");
  if (b.status) taruh("status", statusDariTeks(b.status) ? undefined : "Status tidak dikenal.");
  return g;
}

type Ada = { p: typeof pasien.$inferSelect; wali1: typeof wali.$inferSelect | undefined };
type Hitung = { b: BarisPratinjau; bersih: BarisBersih; ada?: Ada; ubah: Record<string, [string, string]> };

async function ambilAda(klinikId: string, nims: string[], conn: Conn): Promise<Map<string, Ada>> {
  const peta = new Map<string, Ada>();
  for (let i = 0; i < nims.length; i += CHUNK) {
    const ps = await conn.select().from(pasien).where(and(eq(pasien.klinikId, klinikId), inArray(pasien.nomorIdentitas, nims.slice(i, i + CHUNK))));
    const ws = ps.length ? await conn.select().from(wali).where(and(eq(wali.klinikId, klinikId), inArray(wali.pasienId, ps.map((p) => p.id)), eq(wali.urutan, 1))) : [];
    for (const p of ps) peta.set(p.nomorIdentitas, { p, wali1: ws.find((w) => w.pasienId === p.id) });
  }
  return peta;
}

/** Beda file vs SEDIA. `keras` = nama atau wali beda: perawat harus memilih (Bentrok). Sel kosong di file tidak menghapus isi SEDIA. */
function bandingkan(b: BarisBersih, a: Ada): { ubah: Record<string, [string, string]>; keras: string[] } {
  const ubah: Record<string, [string, string]> = {}, keras: string[] = [];
  const cek = (kunci: string, label: string, lama: string | null | undefined, baru: string | undefined, bentrok = false) => {
    if (!baru || (lama ?? "") === baru) return;
    ubah[kunci] = [lama ?? "—", baru];
    if (bentrok && lama) keras.push(label);
  };
  cek("nama", "Nama", a.p.nama, b.nama, true);
  cek("tanggalLahir", "Tanggal lahir", a.p.tanggalLahir, b.tanggalLahir);
  cek("tempatLahir", "Tempat lahir", a.p.tempatLahir, b.tempatLahir);
  cek("hp", "No. HP", a.p.hp, b.hp);
  cek("alamat", "Alamat", a.p.alamat, b.alamat);
  const prodi = b.prodi ? prodiDariTeks(b.prodi)?.nama : undefined;
  cek("unit", "Prodi", a.p.unit, prodi);
  cek("angkatan", "Angkatan", a.p.angkatan?.toString(), b.angkatan);
  const status = b.status ? statusDariTeks(b.status) : undefined;
  cek("status", "Status", a.p.status, status);
  cek("namaWali", "Nama wali", a.wali1?.nama, b.namaWali, true);
  cek("hpWali", "No. HP wali", a.wali1?.hp, b.hpWali, true);
  return { ubah, keras };
}

const ketUbah = (u: Record<string, [string, string]>) => Object.entries(u).map(([k, [l, n]]) =>
  k === "status" ? `Status: ${LABEL_STATUS[l as keyof typeof LABEL_STATUS] ?? l} → ${LABEL_STATUS[n as keyof typeof LABEL_STATUS]}` : `${NAMA_UBAH[k]} berubah`).join(", ");
const NAMA_UBAH: Record<string, string> = { nama: "Nama", tanggalLahir: "Tanggal lahir", tempatLahir: "Tempat lahir", hp: "No. HP", alamat: "Alamat", unit: "Prodi", angkatan: "Angkatan", namaWali: "Nama wali", hpWali: "No. HP wali" };

async function hitung(sesi: SesiMahasiswi, csv: string, pemetaan: Pemetaan, sekarang: Date, conn: Conn): Promise<{ galatPemetaan: string[] } | { hasil: Hitung[]; header: string[] }> {
  if (csv.length > IMPOR_BYTE_MAKS) throw new GalatSedia("DATA_TIDAK_SAH");
  const [header, ...isi] = bacaCsv(csv);
  if (!header || isi.length > IMPOR_BARIS_MAKS || pemetaan.length !== header.length) throw new GalatSedia("DATA_TIDAK_SAH");
  const valid = new Set<string>(BIDANG_IMPOR.map((b) => b.id));
  if (pemetaan.some((id) => id && !valid.has(id))) throw new GalatSedia("DATA_TIDAK_SAH");
  const galat = galatPemetaan(pemetaan);
  if (galat.length) return { galatPemetaan: galat };

  const bersih = isi.map((sel) => bersihkanBaris(sel, pemetaan));
  const ada = await ambilAda(sesi.klinikId, [...new Set(bersih.map((b) => b.nim).filter((n): n is string => !!n))], conn);
  const terlihat = new Map<string, number>();
  const hasil: Hitung[] = bersih.map((b, n) => {
    const baris = n + 2; // baris 1 = judul kolom, seperti di Excel
    const dasar = { baris, nim: b.nim ?? "", nama: b.nama ?? "" };
    const galatB = galatBaris(b, sekarang);
    if (Object.keys(galatB).length) return { b: { ...dasar, status: "ditolak", keterangan: Object.values(galatB).join(" "), galat: galatB }, bersih: b, ubah: {} };
    const pertama = terlihat.get(b.nim!);
    if (pertama) return { b: { ...dasar, status: "duplikat", keterangan: `NIM muncul lagi di baris ${pertama}; dipakai sekali` }, bersih: b, ubah: {} };
    terlihat.set(b.nim!, baris);
    const a = ada.get(b.nim!);
    if (!a) return { b: { ...dasar, status: "baru", keterangan: "Baru, belum ada di SEDIA" }, bersih: b, ubah: {} };
    if (a.p.jenis !== "mahasiswi") return { b: { ...dasar, status: "ditolak", keterangan: "NIM ini milik pegawai", galat: { nim: "NIM ini milik pegawai." } }, bersih: b, ubah: {} };
    const { ubah, keras } = bandingkan(b, a);
    if (!Object.keys(ubah).length) return { b: { ...dasar, status: "sama", keterangan: "Sama dengan SEDIA" }, bersih: b, ada: a, ubah };
    return keras.length
      ? { b: { ...dasar, status: "bentrok", keterangan: `${keras.join(", ")} beda dengan di SEDIA ("${a.p.nama}")` }, bersih: b, ada: a, ubah }
      : { b: { ...dasar, status: "diperbarui", keterangan: ketUbah(ubah) }, bersih: b, ada: a, ubah };
  });
  return { hasil, header };
}

export async function pratinjauImpor(sesi: SesiMahasiswi, csv: string, pemetaan: Pemetaan, sekarang: Date, conn: Conn = db): Promise<HasilPratinjau> {
  perluKlinis(sesi, "kerjakan");
  const h = await hitung(sesi, csv, pemetaan, sekarang, conn);
  if ("galatPemetaan" in h) return h;
  const jumlah: Record<StatusBaris, number> = { baru: 0, sama: 0, diperbarui: 0, duplikat: 0, bentrok: 0, ditolak: 0 };
  for (const { b } of h.hasil) jumlah[b.status]++;
  return { jumlah, baris: h.hasil.map((x) => x.b).filter((b) => b.status !== "sama").slice(0, BARIS_PRATINJAU_MAKS) };
}

const kolomPasien = (u: Record<string, [string, string]>) => ({
  ...(u.nama && { nama: u.nama[1] }), ...(u.tanggalLahir && { tanggalLahir: u.tanggalLahir[1] }), ...(u.tempatLahir && { tempatLahir: u.tempatLahir[1] }),
  ...(u.hp && { hp: u.hp[1] }), ...(u.alamat && { alamat: u.alamat[1] }), ...(u.unit && { unit: u.unit[1] }),
  ...(u.angkatan && { angkatan: Number(u.angkatan[1]) }), ...(u.status && { status: u.status[1] as keyof typeof LABEL_STATUS }),
});

/**
 * Menerapkan baris yang sah; yang ditolak dan duplikat dilewati. Bentrok harus dipilih satu per satu lebih dulu.
 * Kamar, alergi, dan persetujuan wali tidak pernah ditimpa. Hasil dihitung ulang di sini, bukan dipercaya dari pratinjau.
 */
export async function terapkanImpor(sesi: SesiMahasiswi, csv: string, pemetaan: Pemetaan, keputusan: Keputusan, sekarang: Date, conn: Conn = db) {
  perluKlinis(sesi, "kerjakan");
  return (conn as typeof db).transaction(async (tx) => {
    const h = await hitung(sesi, csv, pemetaan, sekarang, tx);
    if ("galatPemetaan" in h) throw new GalatSedia("DATA_TIDAK_SAH");
    const belum = h.hasil.filter(({ b }) => b.status === "bentrok" && !keputusan[b.nim]);
    if (belum.length) throw new GalatSedia("DATA_TIDAK_SAH");

    const baru = h.hasil.filter(({ b }) => b.status === "baru");
    for (let i = 0; i < baru.length; i += CHUNK) {
      const potong = baru.slice(i, i + CHUNK);
      const ps = await tx.insert(pasien).values(potong.map(({ bersih: b }) => ({
        klinikId: sesi.klinikId, createdBy: sesi.penggunaId, jenis: "mahasiswi" as const, nomorIdentitas: b.nim!, nama: b.nama!,
        unit: (b.prodi && prodiDariTeks(b.prodi)?.nama) || pecahNim(b.nim!)!.prodi.nama, angkatan: b.angkatan ? Number(b.angkatan) : pecahNim(b.nim!)!.angkatan,
        jenisKelamin: JENIS_KELAMIN_FASILITAS, tanggalLahir: b.tanggalLahir, tempatLahir: b.tempatLahir ?? null, alamat: b.alamat ?? null, hp: b.hp,
        status: (b.status && statusDariTeks(b.status)) || ("aktif" as const), sumber: "impor" as const, terakhirDiimpor: sekarang,
      }))).returning({ id: pasien.id, nim: pasien.nomorIdentitas });
      await tx.insert(wali).values(ps.map((p) => {
        const b = potong.find((x) => x.bersih.nim === p.nim)!.bersih;
        return { klinikId: sesi.klinikId, createdBy: sesi.penggunaId, pasienId: p.id, urutan: 1, hubungan: (b.hubunganWali && hubunganDariTeks(b.hubunganWali)) || ISIAN_WALI_DEFAULT, nama: b.namaWali!, hp: b.hpWali!, setujuDikabari: false };
      }));
    }

    let diperbarui = 0, bentrokDipakai = 0;
    for (const { b, bersih, ada, ubah } of h.hasil) {
      if (!ada) continue;
      const pakaiFile = b.status === "diperbarui" || (b.status === "bentrok" && keputusan[b.nim] === "file");
      if (b.status === "sama" || pakaiFile) await tx.update(pasien).set({ ...(pakaiFile ? kolomPasien(ubah) : {}), terakhirDiimpor: sekarang, updatedAt: sekarang, updatedBy: sesi.penggunaId, version: sql`${pasien.version} + 1` }).where(eq(pasien.id, ada.p.id));
      if (!pakaiFile) continue;
      diperbarui += b.status === "diperbarui" ? 1 : 0;
      bentrokDipakai += b.status === "bentrok" ? 1 : 0;
      if (ubah.namaWali || ubah.hpWali) {
        if (ada.wali1) await tx.update(wali).set({ nama: bersih.namaWali ?? ada.wali1.nama, hp: bersih.hpWali ?? ada.wali1.hp, updatedAt: sekarang, updatedBy: sesi.penggunaId, version: sql`${wali.version} + 1` }).where(eq(wali.id, ada.wali1.id));
        else await tx.insert(wali).values({ klinikId: sesi.klinikId, createdBy: sesi.penggunaId, pasienId: ada.p.id, urutan: 1, hubungan: ISIAN_WALI_DEFAULT, nama: bersih.namaWali!, hp: bersih.hpWali!, setujuDikabari: false });
      }
    }

    const ringkas = { baru: baru.length, diperbarui, bentrokDipakaiFile: bentrokDipakai, bentrokPertahankanSedia: h.hasil.filter(({ b }) => b.status === "bentrok").length - bentrokDipakai,
      ditolak: h.hasil.filter(({ b }) => b.status === "ditolak").length, duplikat: h.hasil.filter(({ b }) => b.status === "duplikat").length };
    await catatAktivitas(tx, {
      klinikId: sesi.klinikId, penggunaId: sesi.penggunaId, jenis: "Data pasien", objekJenis: "impor", objekId: null,
      apa: `Impor data akademik: ${ringkas.baru} baru, ${ringkas.diperbarui} diperbarui, ${ringkas.bentrokDipakaiFile} bentrok memakai file`, sesudah: ringkas,
    });
    return ringkas;
  });
}
