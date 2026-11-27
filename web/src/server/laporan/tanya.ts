import { petakanPertanyaan, TEMPLAT, type HasilPetakan } from "../../lib/rumus/laporan";
import { jawabJson, modelTeksTersedia } from "../layananLuar/modelTeks";
import type { PanggilModel } from "../layananLuar/bacaNota";

/**
 * Tanya laporan (AI-7): model memetakan pertanyaan ke satu dari templat laporan; angka tetap dari query server.
 * Urutan penjaga: aturan privasi (kamar/nama/siapa) tanpa keluar server → model → kata kunci bila model tak tersedia atau gagal.
 */
const MAKS_HURUF_PERTANYAAN = 300;
const MAKS_TOKEN_JAWABAN = 100;
const MAKS_CATATAN_PETAKAN = 200;
const KUNCI_TAK_ADA = "tidak_ada";
const KUNCI_TEMPLAT: readonly string[] = TEMPLAT.map((t) => t.kunci);

const SKEMA = {
  type: "object",
  properties: { kunci: { type: "string", enum: [...KUNCI_TEMPLAT, KUNCI_TAK_ADA] } },
  required: ["kunci"],
  additionalProperties: false,
} as const;

const PETUNJUK = [
  "Kamu memetakan pertanyaan pengelola unit kesehatan kampus di Indonesia ke SATU templat laporan.",
  `Jawab hanya JSON {"kunci": ...}. Bila tidak ada templat yang menjawab pertanyaan itu, isi "${KUNCI_TAK_ADA}". Jangan mengarang kunci.`,
  "Periode ditentukan pengguna di layar, jadi abaikan kata waktu. Pertanyaan bisa informal atau salah ketik.",
  "Templat:",
  ...TEMPLAT.map((t) => `- ${t.kunci}: ${t.arti}`),
].join("\n");

// ponytail: cache dalam proses; hilang saat server mulai ulang. Cukup untuk satu klinik, ganti tabel bila jadi multi-klinik.
const sudahDipetakan = new Map<string, HasilPetakan>();

export async function petakanTanya(pertanyaan: string, panggil?: PanggilModel): Promise<HasilPetakan> {
  const kataKunci = petakanPertanyaan(pertanyaan);
  if ("tolak" in kataKunci && kataKunci.tolak === "orang") return kataKunci;
  if (!panggil && !modelTeksTersedia()) return kataKunci;

  const kunciCache = pertanyaan.trim().toLowerCase().slice(0, MAKS_HURUF_PERTANYAAN);
  const ada = sudahDipetakan.get(kunciCache);
  if (ada) return ada;
  try {
    const jawaban = await jawabJson({ petunjuk: PETUNJUK, teks: kunciCache, skema: SKEMA, maksToken: MAKS_TOKEN_JAWABAN }, panggil) as { kunci?: unknown };
    const hasil: HasilPetakan | null = jawaban.kunci === KUNCI_TAK_ADA ? { tolak: "tak_dikenal" }
      : KUNCI_TEMPLAT.includes(jawaban.kunci as string) ? { kunci: jawaban.kunci as (typeof TEMPLAT)[number]["kunci"] } : null;
    if (!hasil) return kataKunci;
    if (sudahDipetakan.size >= MAKS_CATATAN_PETAKAN) sudahDipetakan.clear();
    sudahDipetakan.set(kunciCache, hasil);
    return hasil;
  } catch {
    return kataKunci;
  }
}
