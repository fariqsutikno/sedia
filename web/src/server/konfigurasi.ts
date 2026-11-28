import { resolve } from "node:path";

/** Satu-satunya tempat env milik penyimpanan berkas dan layanan baca foto dibaca (DB: src/db/env.ts). */
const DIR_DATA_BAWAAN = "./data";

/** Folder induk berkas unggahan (env SEDIA_DATA_DIR; bawaan ./data, sudah di-.gitignore). Dibaca tiap panggilan agar tes bisa mengganti. */
export const dirData = (): string => resolve(process.env.SEDIA_DATA_DIR || DIR_DATA_BAWAAN);

/** OCR foto nota dan label ada di worker Python (POST /ocr, token yang sama). null = belum diisi, baca foto otomatis nonaktif. */
export const konfigurasiOcr = (): { url: string; token: string } | null => {
  const url = process.env.SEDIA_WORKER_URL?.trim();
  const token = process.env.SEDIA_WORKER_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
};

/** Sandi akun demo lomba (env SEDIA_DEMO_LOGIN=1 + SEDIA_DEMO_PASSWORD); null = mati. Hanya dipakai di server, tidak pernah dikirim ke browser. */
export const sandiDemo = (): string | null => (process.env.SEDIA_DEMO_LOGIN === "1" ? process.env.SEDIA_DEMO_PASSWORD || null : null);

/** Model teks untuk Tanya laporan dan narasi, lewat endpoint kompatibel OpenAI (mis. 9router: http://localhost:20128/v1). null = mati, fitur memakai cadangan. */
export const konfigurasiModelTeks = (): { url: string; kunci: string | null; model: string } | null => {
  const url = process.env.SEDIA_LLM_URL?.trim();
  const model = process.env.SEDIA_LLM_MODEL?.trim();
  return url && model ? { url: url.replace(/\/+$/, ""), kunci: process.env.SEDIA_LLM_KEY?.trim() || null, model } : null;
};

/** Alamat demo yang dibuka tombol "Coba sekarang" di landing (env SEDIA_DEMO_URL). */
export const urlDemo = (): string => process.env.SEDIA_DEMO_URL?.trim() || "https://demo.selalusedia.web.id";
