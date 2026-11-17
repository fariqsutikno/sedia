import { GalatSedia } from "../galat";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAKS_BARIS = 200;
const MAKS_TEKS = 500;
const tidakSah = () => new GalatSedia("DATA_TIDAK_SAH");

/** Pembaca isi permintaan: bentuk salah apa pun → DATA_TIDAK_SAH. Kunci snake_case, uang bilangan bulat. */
export class Masukan {
  private constructor(private readonly isi: Record<string, unknown>) {}

  static dari(badan: unknown): Masukan {
    if (!badan || typeof badan !== "object" || Array.isArray(badan)) throw tidakSah();
    return new Masukan(badan as Record<string, unknown>);
  }

  teks(kunci: string, o: { kosong?: boolean } = {}): string {
    const v = this.isi[kunci];
    if (typeof v !== "string" || v.length > MAKS_TEKS) throw tidakSah();
    if (!o.kosong && !v.trim()) throw tidakSah();
    return v;
  }
  teksOpsional(kunci: string): string | undefined {
    return this.isi[kunci] === undefined || this.isi[kunci] === null ? undefined : this.teks(kunci, { kosong: true });
  }
  bulat(kunci: string): number {
    const v = this.isi[kunci];
    if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0) throw tidakSah();
    return v;
  }
  bulatOpsional(kunci: string): number | undefined {
    return this.isi[kunci] === undefined || this.isi[kunci] === null ? undefined : this.bulat(kunci);
  }
  uuid(kunci: string): string {
    const v = this.isi[kunci];
    if (typeof v !== "string" || !UUID.test(v)) throw tidakSah();
    return v;
  }
  uuidOpsional(kunci: string): string | undefined {
    return this.isi[kunci] === undefined || this.isi[kunci] === null ? undefined : this.uuid(kunci);
  }
  pilihan<T extends string>(kunci: string, daftar: readonly T[]): T {
    const v = this.isi[kunci];
    if (!daftar.includes(v as T)) throw tidakSah();
    return v as T;
  }
  daftar<T>(kunci: string, baca: (m: Masukan) => T): T[] {
    const v = this.isi[kunci];
    if (!Array.isArray(v) || v.length > MAKS_BARIS) throw tidakSah();
    return v.map((x) => baca(Masukan.dari(x)));
  }
  /** Objek bersarang sebagai Masukan lain. */
  objek(kunci: string): Masukan {
    return Masukan.dari(this.isi[kunci]);
  }
  /** Objek berisi nilai bebas (mis. tarif per tindakan); nilai dikembalikan mentah untuk divalidasi pemanggil. */
  peta(kunci: string): [string, unknown][] {
    const v = this.isi[kunci];
    if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).length > MAKS_BARIS) throw tidakSah();
    return Object.entries(v);
  }
  teksDaftar(kunci: string): string[] {
    const v = this.isi[kunci];
    if (!Array.isArray(v) || v.length > MAKS_BARIS || v.some((x) => typeof x !== "string" || x.length > MAKS_TEKS)) throw tidakSah();
    return v as string[];
  }
  /** Nilai mentah untuk PIN dan angka-atau-null; PIN tidak pernah disimpan atau dicatat. */
  mentah(kunci: string): unknown {
    return this.isi[kunci];
  }
}
