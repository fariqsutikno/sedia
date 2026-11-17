import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { pengaturan, pengaturanVersi } from "../../db/schema/pengaturan";
import {
  CARA_ANTRE, cariBagian, KUNCI_TERSIMPAN, MAKS_TEKS_JALAN, TAMPIL_TV, nilaiTarif, npwpSah, wakilSah, type KunciTersimpan, type NilaiPengaturan, type Pemilik,
} from "../../lib/pengaturan";
import { rp } from "../../lib/format";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { bacaNilai } from "./baca";

export type SesiPengaturan = Pelaku & { izin: IzinPenuh };
const MAKS_PILIHAN = 40;
const MAKS_TEKS = 120;
const MAKS_ALAMAT = 200;
const tolak = (pesan: string) => new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan });

/** Pemilik bagian (data hak, bukan nama peran): keuangan = menyetujui belanja, perawat = mengerjakan pemeriksaan. */
export const bolehMengubah = (izin: IzinPenuh, pemilik: Pemilik): boolean =>
  pemilik === "keuangan" ? levelCukup(izin.persetujuan_pesanan, "setujui") : pemilik === "perawat" ? levelCukup(izin.pemeriksaan, "kerjakan") : false;

const daftarTeks = (m: Masukan, kunci: string, minimal = 0): string[] => {
  const daftar = m.teksDaftar(kunci).map((t) => t.trim());
  if (daftar.length < minimal || daftar.length > MAKS_PILIHAN || daftar.some((t) => !t || t.length > MAKS_TEKS) || new Set(daftar).size !== daftar.length) throw new GalatSedia("DATA_TIDAK_SAH");
  return daftar;
};
const petaTarif = (m: Masukan, kunci: string): Record<string, number> => {
  const hasil: Record<string, number> = {};
  for (const [k, v] of m.peta(kunci)) hasil[k] = nilaiTarif(v);
  return hasil;
};

type Baca = { baru: unknown; aksi: string; ringkas: (lama: unknown, baru: unknown) => string };
const diff = (lama: string[], baru: string[]): string => {
  const tambah = baru.filter((x) => !lama.includes(x));
  const buang = lama.filter((x) => !baru.includes(x));
  return tambah.length ? `— → ${tambah.join(", ")}` : `${buang.join(", ")} → —`;
};
const diffPeta = (lama: Record<string, number>, baru: Record<string, number>): string => {
  const k = Object.keys(baru).find((x) => (lama[x] ?? 0) !== baru[x]) ?? "";
  return `${k}: ${rp(lama[k] ?? 0)} → ${rp(baru[k] ?? 0)}`;
};

const BACA: Record<KunciTersimpan, (m: Masukan, lama: NilaiPengaturan) => Baca> = {
  wakil: (m, lama) => {
    const maks = wakilSah(m.mentah("maks"));
    if (maks === null) throw tolak("Isi 1 sampai 20.");
    return { baru: { maks }, aksi: "Ubah jumlah maksimal", ringkas: () => `${lama.wakil.maks} → ${maks}` };
  },
  rujukan: (m, lama) => { const b = daftarTeks(m, "daftar", 1); return { baru: b, aksi: b.length > lama.rujukan.length ? "Tambah pilihan" : "Hapus pilihan", ringkas: () => diff(lama.rujukan, b) }; },
  aturan: (m, lama) => { const b = daftarTeks(m, "daftar", 1); return { baru: b, aksi: b.length > lama.aturan.length ? "Tambah pilihan" : "Hapus pilihan", ringkas: () => diff(lama.aturan, b) }; },
  tindakan: (m, lama) => { const b = daftarTeks(m, "daftar"); return { baru: b, aksi: b.length > lama.tindakan.length ? "Tambah pilihan" : "Hapus pilihan", ringkas: () => diff(lama.tindakan, b) }; },
  bhp: (m, lama) => { const b = petaTarif(m, "bhp"); return { baru: b, aksi: "Versi baru BHP", ringkas: () => `BHP ${diffPeta(lama.bhp, b)}` }; },
  jasa: (m, lama) => {
    const dasar = nilaiTarif(m.mentah("dasar"));
    const tindakan = petaTarif(m, "tindakan");
    return { baru: { dasar, tindakan }, aksi: "Versi baru tarif jasa", ringkas: () => (dasar !== lama.jasa.dasar ? `Tarif jasa per kunjungan: ${rp(lama.jasa.dasar)} → ${rp(dasar)}` : `Tarif jasa ${diffPeta(lama.jasa.tindakan, tindakan)}`) };
  },
  antre: (m, lama) => {
    const baru = { cara: m.pilihan("cara", CARA_ANTRE), judulTv: m.teks("judul_tv", { kosong: true }).trim(), tampil: m.pilihan("tampil", TAMPIL_TV), teksJalan: m.teks("teks_jalan", { kosong: true }).trim() };
    if (baru.judulTv.length > MAKS_TEKS || baru.teksJalan.length > MAKS_TEKS_JALAN) throw new GalatSedia("DATA_TIDAK_SAH");
    const a = lama.antre;
    return { baru, aksi: "Ubah cara antre & layar TV", ringkas: () => [baru.cara !== a.cara && `Cara: ${a.cara} → ${baru.cara}`, baru.judulTv !== a.judulTv && `Judul TV: ${a.judulTv || "—"} → ${baru.judulTv || "—"}`, baru.tampil !== a.tampil && `Tampil: ${a.tampil} → ${baru.tampil}`, baru.teksJalan !== a.teksJalan && "Teks berjalan diubah"].filter(Boolean).join("; ") };
  },
  ukk: (m, lama) => {
    const nama = m.teks("nama").trim();
    const alamat = m.teks("alamat", { kosong: true }).trim();
    const npwp = m.teks("npwp", { kosong: true }).replace(/\D/g, "");
    if (nama.length > MAKS_TEKS || alamat.length > MAKS_ALAMAT) throw new GalatSedia("DATA_TIDAK_SAH");
    if (npwp && !npwpSah(npwp)) throw tolak("NPWP harus 15 atau 16 angka.");
    return { baru: { nama, alamat, npwp }, aksi: "Ubah data UKK", ringkas: () => [nama !== lama.ukk.nama && `Nama: ${lama.ukk.nama || "—"} → ${nama}`, alamat !== lama.ukk.alamat && `Alamat: ${lama.ukk.alamat || "—"} → ${alamat || "—"}`, npwp !== lama.ukk.npwp && `NPWP: ${lama.ukk.npwp || "—"} → ${npwp || "—"}`].filter(Boolean).join("; ") };
  },
};

/**
 * Simpan satu bagian: hanya pemiliknya (hak di data), isi divalidasi, nilai sama = tidak menulis apa pun.
 * Menulis nilai, satu versi baru (berlaku mulai hari ini), dan satu baris Catatan aktivitas, dalam satu transaksi.
 */
export async function simpanBagian(conn: typeof db, s: SesiPengaturan, kunci: string, badan: unknown, sekarang: Date): Promise<boolean> {
  if (!(KUNCI_TERSIMPAN as readonly string[]).includes(kunci)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const bagian = cariBagian(kunci)!;
  if (!bolehMengubah(s.izin, bagian.pemilik)) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const lama = await bacaNilai(tx, s.klinikId);
    const { baru, aksi, ringkas } = BACA[kunci as KunciTersimpan](m, lama);
    const sebelum = lama[kunci as KunciTersimpan];
    if (JSON.stringify(sebelum) === JSON.stringify(baru)) return false;
    const apa = ringkas(sebelum, baru);
    const [ada] = await tx.select({ nomor: pengaturan.nomorVersi }).from(pengaturan).where(and(eq(pengaturan.klinikId, s.klinikId), eq(pengaturan.kunci, kunci))).for("update");
    const nomor = (ada?.nomor ?? 0) + 1;
    if (ada) await tx.update(pengaturan).set({ isi: baru, nomorVersi: nomor, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengaturan.version} + 1` }).where(and(eq(pengaturan.klinikId, s.klinikId), eq(pengaturan.kunci, kunci)));
    else await tx.insert(pengaturan).values({ klinikId: s.klinikId, kunci, isi: baru, nomorVersi: nomor, createdBy: s.penggunaId });
    await tx.insert(pengaturanVersi).values({ klinikId: s.klinikId, kunci, nomor, berlakuMulai: hariIni(sekarang), isi: baru, apa, oleh: s.penggunaId, createdBy: s.penggunaId });
    if (kunci === "ukk") {
      const u = baru as NilaiPengaturan["ukk"];
      await tx.update(klinik).set({ nama: u.nama, alamat: u.alamat || null, npwp: u.npwp || null, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${klinik.version} + 1` }).where(eq(klinik.id, s.klinikId));
    }
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Pengaturan", objekJenis: `pengaturan:${kunci}`, objekId: null, apa: `${bagian.judul} · ${aksi}: ${apa}`, sebelum, sesudah: baru });
    return true;
  });
}

