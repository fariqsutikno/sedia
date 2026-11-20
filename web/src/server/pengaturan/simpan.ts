import { and, eq, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { klinik } from "../../db/schema/klinik";
import { pengaturan, pengaturanVersi } from "../../db/schema/pengaturan";
import {
  CARA_ANTRE, cariBagian, KUNCI_TERSIMPAN, MAKS_TEKS_JALAN, TAMPIL_TV, nilaiTarif, npwpSah, type KunciTersimpan, type NilaiPengaturan, type Pemilik,
} from "../../lib/pengaturan";
import { rp } from "../../lib/format";
import { bulanMulaiSah, NAMA_BULAN } from "../../lib/rumus/periode";
import { hariIni } from "../../lib/rumus/stok";
import { catatAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import type { Pelaku } from "../belanja/dasar";
import { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import { GESER_HIJRIAH, type GeserHijriah } from "../../lib/rumus/hijriah";
import { bacaNilai } from "./baca";
import { tanggalBerlakuPeriode } from "./periode";
import { bacaObatWakil } from "./obatWakil";
import { bacaWakil } from "./wakil";
import { kunciKopMilikKlinik } from "./kop";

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

export type Baca = { baru: unknown; /** hanya periode: berlaku langsung, bukan di tahun anggaran berikutnya */ sekarang?: boolean; aksi: string; ringkas: (lama: unknown, baru: unknown) => string };
const diff = (lama: string[], baru: string[]): string => {
  const tambah = baru.filter((x) => !lama.includes(x));
  const buang = lama.filter((x) => !baru.includes(x));
  return tambah.length ? `— → ${tambah.join(", ")}` : `${buang.join(", ")} → —`;
};
const diffPeta = (lama: Record<string, number>, baru: Record<string, number>): string => {
  const k = Object.keys(baru).find((x) => (lama[x] ?? 0) !== baru[x]) ?? "";
  return `${k}: ${rp(lama[k] ?? 0)} → ${rp(baru[k] ?? 0)}`;
};

const BACA: Record<Exclude<KunciTersimpan, "wakil">, (m: Masukan, lama: NilaiPengaturan, klinikId: string) => Baca> = {
  periode: (m, lama) => {
    const bulanMulai = m.mentah("bulan_mulai");
    if (!bulanMulaiSah(bulanMulai)) throw tolak("Pilih bulan mulai dari Januari sampai Desember.");
    return { baru: { bulanMulai }, sekarang: m.mentah("sekarang") === true, aksi: "Ubah bulan mulai", ringkas: () => `${NAMA_BULAN[lama.periode.bulanMulai - 1]} → ${NAMA_BULAN[bulanMulai - 1]}` };
  },
  rujukan: (m, lama) => { const b = daftarTeks(m, "daftar", 1); return { baru: b, aksi: b.length > lama.rujukan.length ? "Tambah pilihan" : "Hapus pilihan", ringkas: () => diff(lama.rujukan, b) }; },
  aturan: (m, lama) => { const b = daftarTeks(m, "daftar", 1); return { baru: b, aksi: b.length > lama.aturan.length ? "Tambah pilihan" : "Hapus pilihan", ringkas: () => diff(lama.aturan, b) }; },
  bhp: (m, lama) => { const b = { ...lama.bhp, ...petaTarif(m, "bhp") }; return { baru: b, aksi: "Versi baru BHP", ringkas: () => `BHP ${diffPeta(lama.bhp, b)}` }; },
  jasa: (m, lama) => {
    const dasar = nilaiTarif(m.mentah("dasar"));
    const tindakan = { ...lama.jasa.tindakan, ...petaTarif(m, "tindakan") };
    return { baru: { dasar, tindakan }, aksi: "Versi baru tarif jasa", ringkas: () => (dasar !== lama.jasa.dasar ? `Tarif jasa per kunjungan: ${rp(lama.jasa.dasar)} → ${rp(dasar)}` : `Tarif jasa ${diffPeta(lama.jasa.tindakan, tindakan)}`) };
  },
  antre: (m, lama) => {
    const baru = { cara: m.pilihan("cara", CARA_ANTRE), judulTv: m.teks("judul_tv", { kosong: true }).trim(), tampil: m.pilihan("tampil", TAMPIL_TV), teksJalan: m.teks("teks_jalan", { kosong: true }).trim() };
    if (baru.judulTv.length > MAKS_TEKS || baru.teksJalan.length > MAKS_TEKS_JALAN) throw new GalatSedia("DATA_TIDAK_SAH");
    const a = lama.antre;
    return { baru, aksi: "Ubah cara antre & layar TV", ringkas: () => [baru.cara !== a.cara && `Cara: ${a.cara} → ${baru.cara}`, baru.judulTv !== a.judulTv && `Judul TV: ${a.judulTv || "—"} → ${baru.judulTv || "—"}`, baru.tampil !== a.tampil && `Tampil: ${a.tampil} → ${baru.tampil}`, baru.teksJalan !== a.teksJalan && "Teks berjalan diubah"].filter(Boolean).join("; ") };
  },
  ukk: (m, lama, klinikId) => {
    // Kolom yang tidak dikirim tetap; satu formulir dan unggah kop memakai jalur yang sama.
    const teksAtauLama = (kunci: string, nilaiLama: string, maks = MAKS_TEKS) => {
      const t = m.teksOpsional(kunci)?.trim();
      if (t === undefined) return nilaiLama;
      if (t.length > maks) throw new GalatSedia("DATA_TIDAK_SAH");
      return t;
    };
    const l = lama.ukk;
    const nama = teksAtauLama("nama", l.nama);
    if (!nama) throw tolak("Isi nama UKK.");
    const npwp = m.teksOpsional("npwp") === undefined ? l.npwp : m.teks("npwp", { kosong: true }).replace(/\D/g, "");
    if (npwp && !npwpSah(npwp)) throw tolak("NPWP harus 15 atau 16 angka.");
    const kop = m.teksOpsional("kop") ?? l.kop;
    if (kop && !kunciKopMilikKlinik(klinikId, kop)) throw new GalatSedia("DATA_TIDAK_SAH");
    const baru: NilaiPengaturan["ukk"] = {
      nama, alamat: teksAtauLama("alamat", l.alamat, MAKS_ALAMAT), npwp,
      ttdNama: teksAtauLama("ttd_nama", l.ttdNama), ttdJabatan: teksAtauLama("ttd_jabatan", l.ttdJabatan), tahuNama: teksAtauLama("tahu_nama", l.tahuNama), tahuJabatan: teksAtauLama("tahu_jabatan", l.tahuJabatan), kop,
    };
    const baris = (judul: string, a: string, b: string) => a !== b && `${judul}: ${a || "—"} → ${b || "—"}`;
    return { baru, aksi: baru.kop !== l.kop ? "Ganti kop surat" : "Ubah data UKK", ringkas: () => [
      baris("Nama", l.nama, baru.nama), baris("Alamat", l.alamat, baru.alamat), baris("NPWP", l.npwp, baru.npwp),
      baris("Penanda tangan surat", l.ttdNama, baru.ttdNama), baris("Jabatan penanda tangan", l.ttdJabatan, baru.ttdJabatan), baris("Mengetahui (LPJ)", l.tahuNama, baru.tahuNama), baris("Jabatan mengetahui", l.tahuJabatan, baru.tahuJabatan),
      baru.kop !== l.kop && (baru.kop ? "Kop surat diganti" : "Kop surat kembali ke bawaan"),
    ].filter(Boolean).join("; ") };
  },
  kalender: (m, lama) => {
    const tampil = m.mentah("tampil");
    const geser = m.mentah("geser");
    if (typeof tampil !== "boolean" || !(GESER_HIJRIAH as readonly unknown[]).includes(geser)) throw new GalatSedia("DATA_TIDAK_SAH");
    const baru = { tampil, geser: geser as GeserHijriah };
    const l = lama.kalender;
    return { baru, aksi: "Ubah tanggal Hijriah", ringkas: () => [
      baru.tampil !== l.tampil && `Tampilkan Hijriah: ${l.tampil ? "ya" : "tidak"} → ${baru.tampil ? "ya" : "tidak"}`,
      baru.geser !== l.geser && `Penyesuaian: ${l.geser} → ${baru.geser} hari`,
    ].filter(Boolean).join("; ") };
  },
};

/**
 * Simpan satu bagian: hanya pemiliknya (hak di data), isi divalidasi, nilai sama = tidak menulis apa pun.
 * Menulis nilai, satu versi baru (berlaku mulai hari ini; periode anggaran: awal tahun anggaran berikutnya), dan satu baris Catatan aktivitas, dalam satu transaksi.
 */
export async function simpanBagian(conn: typeof db, s: SesiPengaturan, kunci: string, badan: unknown, sekarang: Date): Promise<boolean> {
  if (!(KUNCI_TERSIMPAN as readonly string[]).includes(kunci)) throw new GalatSedia("TIDAK_DITEMUKAN");
  const bagian = cariBagian(kunci)!;
  if (!bolehMengubah(s.izin, bagian.pemilik)) throw new GalatSedia("TIDAK_ADA_IZIN");
  const m = Masukan.dari(badan ?? {});
  return conn.transaction(async (trx) => {
    const tx = trx as unknown as Tx;
    const lama = await bacaNilai(tx, s.klinikId);
    const { baru, sekarang: berlakuLangsung, aksi, ringkas } = kunci === "wakil" ? bacaWakil(m, lama, await bacaObatWakil(tx, s.klinikId)) : BACA[kunci as Exclude<KunciTersimpan, "wakil">](m, lama, s.klinikId);
    const sebelum = lama[kunci as KunciTersimpan];
    if (JSON.stringify(sebelum) === JSON.stringify(baru) && !berlakuLangsung) return false;
    const apa = ringkas(sebelum, baru);
    const [ada] = await tx.select({ nomor: pengaturan.nomorVersi }).from(pengaturan).where(and(eq(pengaturan.klinikId, s.klinikId), eq(pengaturan.kunci, kunci))).for("update");
    const nomor = (ada?.nomor ?? 0) + 1;
    if (ada) await tx.update(pengaturan).set({ isi: baru, nomorVersi: nomor, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${pengaturan.version} + 1` }).where(and(eq(pengaturan.klinikId, s.klinikId), eq(pengaturan.kunci, kunci)));
    else await tx.insert(pengaturan).values({ klinikId: s.klinikId, kunci, isi: baru, nomorVersi: nomor, createdBy: s.penggunaId });
    const hari = hariIni(sekarang);
    // Bulan mulai baru berlaku di awal tahun anggaran berikutnya, atau langsung bila diminta dan tahun berjalan masih kosong; bagian lain berlaku hari ini.
    const berlakuMulai = kunci === "periode" ? await tanggalBerlakuPeriode(tx, s.klinikId, hari, (baru as { bulanMulai: number }).bulanMulai, berlakuLangsung === true) : hari;
    if (berlakuMulai === null) throw tolak("Tahun anggaran berjalan sudah berisi anggaran, nota, atau pencairan, jadi perubahan baru berlaku di tahun anggaran berikutnya.");
    await tx.insert(pengaturanVersi).values({ klinikId: s.klinikId, kunci, nomor, berlakuMulai, isi: baru, apa, oleh: s.penggunaId, createdBy: s.penggunaId });
    if (kunci === "ukk") {
      const u = baru as NilaiPengaturan["ukk"];
      await tx.update(klinik).set({ nama: u.nama, alamat: u.alamat || null, npwp: u.npwp || null, updatedBy: s.penggunaId, updatedAt: sql`now()`, version: sql`${klinik.version} + 1` }).where(eq(klinik.id, s.klinikId));
    }
    await catatAktivitas(tx, { klinikId: s.klinikId, penggunaId: s.penggunaId, jenis: "Pengaturan", objekJenis: `pengaturan:${kunci}`, objekId: null, apa: `${bagian.judul} · ${aksi}: ${apa}`, sebelum, sesudah: baru });
    return true;
  });
}

