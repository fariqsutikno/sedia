import { db } from "../../db";
import { bacaAlasanUtama, tulisNarasi } from "../../server/belanja/narasi";

/** Kotak "Kenapa bulan ini berbeda" di atas Draf (AI-8). Dibungkus Suspense oleh halaman supaya panggilan model tidak menahan halaman. */
export async function NarasiUsulan({ klinikId, obatHampirHabis }: { klinikId: string; obatHampirHabis: string[] }) {
  const teks = await tulisNarasi(await bacaAlasanUtama(db, klinikId, obatHampirHabis));
  if (!teks) return null;
  return <div className="ai" style={{ marginBottom: 16 }}><div className="lbl">KENAPA BULAN INI BERBEDA</div>{teks}</div>;
}
