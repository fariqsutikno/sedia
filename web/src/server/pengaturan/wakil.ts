import { wakilSah, type NilaiPengaturan } from "../../lib/pengaturan";
import type { Masukan } from "../belanja/masukan";
import { GalatSedia } from "../galat";
import type { ObatWakil } from "./obatWakil";
import type { Baca } from "./simpan";

const tolak = (pesan: string) => new GalatSedia("PENGATURAN_TIDAK_SAH", { pesan });

/** Daftar efektif: null (belum pernah diatur) = semua obat bebas. */
export const obatWakilEfektif = (ids: string[] | null, obatKlinik: ObatWakil[]): string[] => ids ?? obatKlinik.filter((o) => o.golongan === "bebas").map((o) => o.id);

/**
 * Tanpa kunci `obat` daftar lama dipertahankan. Id harus obat klinik ini dan bukan obat keras (tidak ada pelimpahan dokter);
 * daftar yang sama dengan yang berlaku tidak mengubah apa pun.
 */
function obatBaru(m: Masukan, lama: string[] | null, obatKlinik: ObatWakil[]): string[] | null {
  if (m.mentah("obat") === undefined) return lama;
  const daftar = m.teksDaftar("obat");
  const tidakSah = daftar.some((id) => { const o = obatKlinik.find((x) => x.id === id); return !o || o.golongan === "keras"; });
  if (tidakSah || new Set(daftar).size !== daftar.length) throw tolak("Obat keras atau obat yang tidak dikenal tidak bisa dipilih.");
  const berlaku = obatWakilEfektif(lama, obatKlinik);
  return daftar.length === berlaku.length && daftar.every((id) => berlaku.includes(id)) ? lama : daftar;
}

/** Bagian "Diambilkan teman": jumlah paling banyak per obat dan obat yang boleh. */
export function bacaWakil(m: Masukan, lama: NilaiPengaturan, obatKlinik: ObatWakil[]): Baca {
  const maks = wakilSah(m.mentah("maks"));
  if (maks === null) throw tolak("Isi 1 sampai 20.");
  const obat = obatBaru(m, lama.wakil.obat, obatKlinik);
  const nama = (ids: string[] | null) => obatWakilEfektif(ids, obatKlinik).map((id) => obatKlinik.find((o) => o.id === id)?.nama ?? id);
  const ubahMaks = maks !== lama.wakil.maks;
  const selisihObat = () => {
    const [sebelum, sesudah] = [nama(lama.wakil.obat), nama(obat)];
    const tambah = sesudah.filter((x) => !sebelum.includes(x));
    const buang = sebelum.filter((x) => !sesudah.includes(x));
    return tambah.length ? `— → ${tambah.join(", ")}` : `${buang.join(", ")} → —`;
  };
  return {
    baru: { maks, obat }, aksi: ubahMaks ? "Ubah jumlah maksimal" : "Ubah obat yang boleh",
    ringkas: () => [ubahMaks && `${lama.wakil.maks} → ${maks}`, obat !== lama.wakil.obat && selisihObat()].filter(Boolean).join("; "),
  };
}
