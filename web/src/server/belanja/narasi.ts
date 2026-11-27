import { and, eq } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { faktorKelompok } from "../../db/schema/ai";
import { kelompokPenyakit } from "../../db/schema/obat";
import { narasiLolos, paragrafTemplat, type AlasanUtama } from "../../lib/rumus/narasiUsulan";
import type { PanggilModel } from "../layananLuar/bacaNota";
import { jawabJson, modelTeksTersedia } from "../layananLuar/modelTeks";

type Conn = Tx | typeof db;

/** Sama dengan ambang kalimat naik/turun di worker (faktor ≥ 1,10 atau ≤ 0,90, spek §14.6.2). */
const AMBANG_FAKTOR = 0.1;
const MAKS_KELOMPOK = 2;
const MAKS_OBAT = 3;
const PERSEN = 100;
const MAKS_TOKEN_JAWABAN = 300;
const MAKS_CATATAN_NARASI = 100;
const PENYEBAB_DI_ALASAN = /\(([^)]+)\)\s*$/; // worker menulis "Kasus {kelompok} diperkirakan naik 25% ({penyebab})"

const SKEMA = {
  type: "object", properties: { paragraf: { type: "string" } }, required: ["paragraf"], additionalProperties: false,
} as const;

const PETUNJUK = [
  "Tulis 2–3 kalimat Indonesia sederhana untuk perawat unit kesehatan, menjelaskan kenapa usulan belanja bulan ini berbeda.",
  "Pakai hanya fakta yang diberikan. Jangan menulis angka selain yang ada di masukan, salin persis.",
  "Jangan memakai kata teknis (forecast, model, AI). Jawab hanya JSON {\"paragraf\": ...}.",
].join(" ");

/** Kelompok penyakit yang diperkirakan naik/turun jelas oleh worker, ditambah obat yang hampir habis (nama dari pemanggil). */
export async function bacaAlasanUtama(conn: Conn, klinikId: string, obatHampirHabis: string[]): Promise<AlasanUtama[]> {
  const baris = await conn.select({ nama: kelompokPenyakit.nama, faktor: faktorKelompok.faktor, alasan: faktorKelompok.alasan })
    .from(faktorKelompok).innerJoin(kelompokPenyakit, eq(kelompokPenyakit.id, faktorKelompok.kelompokId))
    .where(and(eq(faktorKelompok.klinikId, klinikId), eq(faktorKelompok.tahap, "Perkiraan SEDIA")));
  const kelompok = baris
    .map((b) => ({ ...b, selisih: Number(b.faktor) - 1 }))
    .filter((b) => Math.abs(b.selisih) >= AMBANG_FAKTOR)
    .sort((a, b) => Math.abs(b.selisih) - Math.abs(a.selisih))
    .slice(0, MAKS_KELOMPOK)
    .map((b): AlasanUtama => ({
      jenis: b.selisih > 0 ? "kelompok_naik" : "kelompok_turun", kelompok: b.nama,
      persen: Math.round(Math.abs(b.selisih) * PERSEN), penyebab: PENYEBAB_DI_ALASAN.exec(b.alasan)?.[1] ?? null,
    }));
  const habis = obatHampirHabis.slice(0, MAKS_OBAT);
  return habis.length ? [...kelompok, { jenis: "hampir_habis", obat: habis }] : kelompok;
}

// ponytail: cache dalam proses per isi masukan; hilang saat server mulai ulang.
const sudahDitulis = new Map<string, string>();

/** Paragraf alasan; null bila tak ada yang dijelaskan. Model dulu, templat bila model mati, gagal, atau tak lolos cek angka. */
export async function tulisNarasi(alasan: AlasanUtama[], panggil?: PanggilModel): Promise<string | null> {
  if (!alasan.length) return null;
  if (!panggil && !modelTeksTersedia()) return paragrafTemplat(alasan);
  const masukan = JSON.stringify(alasan);
  const ada = sudahDitulis.get(masukan);
  if (ada) return ada;
  try {
    const { paragraf } = await jawabJson({ petunjuk: PETUNJUK, teks: masukan, skema: SKEMA, maksToken: MAKS_TOKEN_JAWABAN }, panggil) as { paragraf?: unknown };
    if (typeof paragraf !== "string" || !narasiLolos(paragraf, alasan)) return paragrafTemplat(alasan);
    if (sudahDitulis.size >= MAKS_CATATAN_NARASI) sudahDitulis.clear();
    sudahDitulis.set(masukan, paragraf.trim());
    return paragraf.trim();
  } catch {
    return paragrafTemplat(alasan);
  }
}
