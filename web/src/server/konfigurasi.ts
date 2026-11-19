import { resolve } from "node:path";

/** Satu-satunya tempat env milik penyimpanan berkas dan layanan baca foto dibaca (DB: src/db/env.ts). */
const DIR_DATA_BAWAAN = "./data";

/** Folder induk berkas unggahan (env SEDIA_DATA_DIR; bawaan ./data, sudah di-.gitignore). Dibaca tiap panggilan agar tes bisa mengganti. */
export const dirData = (): string => resolve(process.env.SEDIA_DATA_DIR || DIR_DATA_BAWAAN);

/** Kunci layanan baca foto nota (env ANTHROPIC_API_KEY); null = belum diisi, fitur baca otomatis nonaktif. */
export const kunciBacaFoto = (): string | null => process.env.ANTHROPIC_API_KEY?.trim() || null;
