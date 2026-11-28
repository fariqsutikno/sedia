import { sql } from "drizzle-orm";
import { db } from "../../db";
import { prospek } from "../../db/schema/prospek";
import { GalatSedia } from "../galat";

export const JENIS_LAYANAN = ["Klinik pratama", "UKK sekolah, pesantren, atau kampus", "Pos kesehatan perawat", "Lainnya"] as const;
const MAKS_TEKS = 120;
const POLA_WA = /^08\d{8,11}$/;
const POLA_SUMBER = /^[a-z0-9-]{1,60}$/;

export type Pendaftar = { nama: string; fasilitas: string; jenisLayanan: string; wa: string; kota: string; sumber: string };

/** 62812… dan +62 812… jadi 0812…; sama dengan normWa di mockup. */
export const normalWa = (v: string): string => {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("62")) d = "0" + d.slice(2);
  return d;
};

const teks = (v: unknown): string => {
  if (typeof v !== "string") throw new GalatSedia("DATA_TIDAK_SAH");
  const t = v.trim();
  if (!t || t.length > MAKS_TEKS) throw new GalatSedia("DATA_TIDAK_SAH");
  return t;
};

/** Memeriksa isi formulir; izin dihubungi wajib dicentang. Galat apa pun = DATA_TIDAK_SAH. */
export function periksaPendaftar(b: unknown): Pendaftar {
  const o = (b ?? {}) as Record<string, unknown>;
  if (o.izin !== true) throw new GalatSedia("DATA_TIDAK_SAH");
  const jenisLayanan = teks(o.jenisLayanan);
  const wa = normalWa(teks(o.wa));
  const sumber = typeof o.sumber === "string" && POLA_SUMBER.test(o.sumber) ? o.sumber : "langsung";
  if (!(JENIS_LAYANAN as readonly string[]).includes(jenisLayanan) || !POLA_WA.test(wa)) throw new GalatSedia("DATA_TIDAK_SAH");
  return { nama: teks(o.nama), fasilitas: teks(o.fasilitas), jenisLayanan, wa, kota: teks(o.kota), sumber };
}

/** Baru atau ulang: nomor yang sama memperbarui isian dan menaikkan hitungan. Status "Tidak lanjut" kembali ke "Baru" (PRD §7.3). */
export async function catatPendaftar(p: Pendaftar): Promise<{ baru: boolean }> {
  const [r] = await db.insert(prospek).values({ ...p, izinDihubungiPada: new Date() })
    .onConflictDoUpdate({
      target: prospek.wa,
      set: {
        nama: p.nama, fasilitas: p.fasilitas, jenisLayanan: p.jenisLayanan, kota: p.kota,
        jumlahPengajuan: sql`${prospek.jumlahPengajuan} + 1`, terakhirMengajukanPada: sql`now()`, izinDihubungiPada: sql`now()`,
        status: sql`case when ${prospek.status} = 'Tidak lanjut' then 'Baru' else ${prospek.status} end`,
      },
    })
    .returning({ jumlah: prospek.jumlahPengajuan });
  return { baru: r.jumlah === 1 };
}
