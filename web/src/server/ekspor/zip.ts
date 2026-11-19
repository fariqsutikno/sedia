/* eslint-disable no-magic-numbers -- format biner ZIP: angka tanda tangan, versi, dan panjang bidang ditentukan spesifikasi PKWARE. */
import { crc32, deflateRawSync } from "node:zlib";

export type BerkasZip = { nama: string; isi: string };
const TANDA_LOKAL = 0x04034b50, TANDA_PUSAT = 0x02014b50, TANDA_AKHIR = 0x06054b50;
const VERSI = 20, NAMA_UTF8 = 0x0800, METODE_DEFLATE = 8;

/** Waktu dan tanggal gaya DOS (resolusi 2 detik), dipakai kepala ZIP. */
const waktuDos = (d: Date): [number, number] => [(d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate()];

/** ZIP satu berkas dari beberapa teks UTF-8, tanpa pustaka (zlib bawaan Node). Cukup untuk CSV; bukan ZIP64. */
export function buatZip(berkas: readonly BerkasZip[], sekarang: Date): Buffer {
  const [jam, tanggal] = waktuDos(sekarang);
  const bagian: Buffer[] = [], pusat: Buffer[] = [];
  let posisi = 0;
  for (const b of berkas) {
    const nama = Buffer.from(b.nama, "utf8"), mentah = Buffer.from(b.isi, "utf8"), padat = deflateRawSync(mentah), crc = crc32(mentah);
    const lokal = Buffer.alloc(30);
    [[0, TANDA_LOKAL, 4], [4, VERSI, 2], [6, NAMA_UTF8, 2], [8, METODE_DEFLATE, 2], [10, jam, 2], [12, tanggal, 2], [14, crc, 4], [18, padat.length, 4], [22, mentah.length, 4], [26, nama.length, 2]]
      .forEach(([at, nilai, lebar]) => (lebar === 4 ? lokal.writeUInt32LE(nilai >>> 0, at) : lokal.writeUInt16LE(nilai, at)));
    const kepala = Buffer.alloc(46);
    [[0, TANDA_PUSAT, 4], [4, VERSI, 2], [6, VERSI, 2], [8, NAMA_UTF8, 2], [10, METODE_DEFLATE, 2], [12, jam, 2], [14, tanggal, 2], [16, crc, 4], [20, padat.length, 4], [24, mentah.length, 4], [28, nama.length, 2], [42, posisi, 4]]
      .forEach(([at, nilai, lebar]) => (lebar === 4 ? kepala.writeUInt32LE(nilai >>> 0, at) : kepala.writeUInt16LE(nilai, at)));
    bagian.push(lokal, nama, padat);
    pusat.push(kepala, nama);
    posisi += lokal.length + nama.length + padat.length;
  }
  const daftarPusat = Buffer.concat(pusat);
  const akhir = Buffer.alloc(22);
  akhir.writeUInt32LE(TANDA_AKHIR, 0);
  akhir.writeUInt16LE(berkas.length, 8);
  akhir.writeUInt16LE(berkas.length, 10);
  akhir.writeUInt32LE(daftarPusat.length, 12);
  akhir.writeUInt32LE(posisi, 16);
  return Buffer.concat([...bagian, daftarPusat, akhir]);
}
