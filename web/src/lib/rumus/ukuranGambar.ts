const KEPALA_PNG = "89504e470d0a1a0a";
const OFFSET_LEBAR_PNG = 16;
const OFFSET_TINGGI_PNG = 20;
const PENANDA_AWAL = 0xff;
const PENANDA_SOF_PERTAMA = 0xc0;
const PENANDA_SOF_TERAKHIR = 0xcf;
const PENANDA_DHT = 0xc4;
const PENANDA_JPG = 0xc8;
const PENANDA_DAC = 0xcc;
const PENANDA_BUKAN_SOF = [PENANDA_DHT, PENANDA_JPG, PENANDA_DAC];
const PENANDA_SOI = 0xd8;
const PENANDA_EOI = 0xd9;
const AWAL_JPEG = 2;
const OFFSET_TINGGI_SOF = 5;
const OFFSET_LEBAR_SOF = 7;
const PANJANG_PENANDA = 2;
const BYTE_UINT32 = 4;

export type UkuranGambar = { lebar: number; tinggi: number };

/** Ukuran piksel PNG atau JPEG dari isinya; null bila bukan salah satunya atau terpotong. Tanpa dependensi gambar. */
export function ukuranGambar(isi: Uint8Array): UkuranGambar | null {
  const b = Buffer.from(isi.buffer, isi.byteOffset, isi.byteLength);
  if (b.subarray(0, KEPALA_PNG.length / 2).toString("hex") === KEPALA_PNG) {
    return b.length > OFFSET_TINGGI_PNG + BYTE_UINT32 ? { lebar: b.readUInt32BE(OFFSET_LEBAR_PNG), tinggi: b.readUInt32BE(OFFSET_TINGGI_PNG) } : null;
  }
  if (b[0] !== PENANDA_AWAL || b[1] !== PENANDA_SOI) return null;
  let i = AWAL_JPEG;
  while (i + OFFSET_LEBAR_SOF + 1 < b.length) {
    if (b[i] !== PENANDA_AWAL) return null;
    const penanda = b[i + 1];
    if (penanda === PENANDA_EOI) return null;
    if (penanda >= PENANDA_SOF_PERTAMA && penanda <= PENANDA_SOF_TERAKHIR && !PENANDA_BUKAN_SOF.includes(penanda)) {
      return { lebar: b.readUInt16BE(i + OFFSET_LEBAR_SOF), tinggi: b.readUInt16BE(i + OFFSET_TINGGI_SOF) };
    }
    i += PANJANG_PENANDA + b.readUInt16BE(i + PANJANG_PENANDA);
  }
  return null;
}
