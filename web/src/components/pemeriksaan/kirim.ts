import { kirimKe, toast } from "../belanja/kirim";

/** POST ke /api/v1/pemeriksaan/{aksi}; galat server jadi toast dan hasil null. */
export async function kirimPeriksa(aksi: string, badan: object): Promise<boolean> {
  const h = await kirimKe(`/api/v1/pemeriksaan/${aksi}`, badan);
  if (!h.ok) toast(h.pesan);
  return h.ok;
}
