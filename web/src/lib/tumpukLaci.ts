export type JenisProfil = "obat" | "penyakit" | "pemasok" | "orang";
export type IsiLaci = { jenis: JenisProfil; id: string; nama: string };

/** Dari halaman = laci baru; dari dalam laci = ditumpuk (maks 2, yang ketiga menggantikan kedua). */
export function tumpukBaru(tumpuk: IsiLaci[], isi: IsiLaci, dariLaci: boolean): IsiLaci[] {
  return dariLaci && tumpuk.length ? [tumpuk[0], isi] : [isi];
}
