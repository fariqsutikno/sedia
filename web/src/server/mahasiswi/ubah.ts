import { and, eq, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { pasien, wali } from "../../db/schema/pasien";
import { namaWali } from "../../lib/mahasiswi/identitas";
import { galatBlok, JENIS_KELAMIN_FASILITAS, validasiMahasiswi, type Blok, type GalatIsian, type InputMahasiswi } from "../../lib/mahasiswi/validasi";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { cariPasienByNomor, tambahPasien, type Pasien, type Wali } from "../pasien/pasien";
import { perluKlinis, type SesiMahasiswi } from "./hak";
import { APA_BLOK, nilaiTampil } from "./profil";

type Conn = Tx | typeof db;
/** Galat isian dikembalikan sebagai nilai (bukan dilempar) supaya route bisa mengirim daftar per isian. */
export type Gagal = { galat: GalatIsian };

const kosongJadiNull = (s: string) => s.trim() || null;

export async function tambahMahasiswi(sesi: SesiMahasiswi, i: InputMahasiswi, sekarang: Date, conn: Conn = db): Promise<Gagal | { nomor: string }> {
  perluKlinis(sesi, "kerjakan");
  const galat = validasiMahasiswi(i, sekarang);
  if (Object.keys(galat).length) return { galat };
  const baru = await (conn as typeof db).transaction((tx) => tambahPasien(sesi.klinikId, {
    jenis: "mahasiswi", nomorIdentitas: i.nim, nama: i.nama, unit: i.prodi, angkatan: i.angkatan,
    asrama: i.diAsrama ? i.asrama : null, kamar: i.diAsrama ? i.kamar : null, jenisKelamin: JENIS_KELAMIN_FASILITAS,
    tanggalLahir: i.tanggalLahir, tempatLahir: kosongJadiNull(i.tempatLahir), alamat: kosongJadiNull(i.alamat), hp: i.hp,
    golonganDarah: kosongJadiNull(i.golonganDarah), alergi: i.alergi, kondisiKronis: i.kondisiKronis, status: "aktif", sumber: "manual",
  }, i.wali.map((w) => ({ hubungan: w.hubungan, nama: w.nama, hp: w.hp, setujuDikabari: w.setujuDikabari! })), sesi.penggunaId, tx));
  return { nomor: baru.nomorIdentitas };
}

export function dariPasien(p: Pasien & { wali: Wali[] }): InputMahasiswi {
  return {
    nim: p.nomorIdentitas, nama: p.nama, tanggalLahir: p.tanggalLahir ?? "", tempatLahir: p.tempatLahir ?? "", prodi: p.unit, angkatan: p.angkatan,
    diAsrama: !!p.asrama, asrama: p.asrama ?? "", kamar: p.kamar ?? "", alamat: p.alamat ?? "", hp: p.hp ?? "", golonganDarah: p.golonganDarah ?? "",
    alergi: p.alergi, kondisiKronis: p.kondisiKronis,
    wali: p.wali.map((w) => ({ hubungan: w.hubungan, nama: w.nama, hp: w.hp, setujuDikabari: w.setujuDikabari })),
  };
}

/** Label -> nilai tampil per blok, untuk membandingkan dan untuk riwayat perubahan (§8.7). */
export function nilaiBlok(blok: Blok, i: InputMahasiswi): Record<string, string> {
  if (blok === "diri") return {
    Angkatan: nilaiTampil(i.angkatan), "Program studi": nilaiTampil(i.prodi), Asrama: nilaiTampil(i.diAsrama ? i.asrama : ""), Kamar: nilaiTampil(i.diAsrama ? i.kamar : ""),
    "Tanggal lahir": nilaiTampil(i.tanggalLahir), "Tempat lahir": nilaiTampil(i.tempatLahir), "Alamat rumah": nilaiTampil(i.alamat), "HP mahasiswi": nilaiTampil(i.hp),
  };
  if (blok === "kesehatan") return { "Alergi obat": nilaiTampil(i.alergi), "Golongan darah": nilaiTampil(i.golonganDarah), "Penyakit menahun": nilaiTampil(i.kondisiKronis) };
  return { "Kontak wali": i.wali.length ? i.wali.map((w) => `${namaWali(w)} ${w.hp}${w.setujuDikabari ? " (setuju dikabari)" : ""}`).join("; ") : "—" };
}

/**
 * Menyimpan satu blok (Data diri, Kesehatan, atau Kontak wali). Hanya bidang yang berubah dicatat, sebagai versi di Catatan aktivitas.
 * Wali tidak bisa dihapus (tabel wali menolak DELETE): daftar baru ditulis menimpa baris menurut urutan, dan tidak boleh lebih pendek.
 */
export async function ubahBlok(sesi: SesiMahasiswi, nomor: string, blok: Blok, bagian: Partial<InputMahasiswi>, sekarang: Date, conn: Conn = db): Promise<Gagal | { berubah: boolean }> {
  perluKlinis(sesi, "kerjakan"); // semua blok memuat data pribadi (PDP): hanya pemegang hak data pasien
  return (conn as typeof db).transaction(async (tx) => {
    const lama = await cariPasienByNomor(sesi.klinikId, nomor, tx);
    if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
    if (lama.jenis !== "mahasiswi") throw new GalatSedia("DATA_TIDAK_SAH"); // data pegawai tidak diubah dari halaman ini
    const sebelum = dariPasien(lama);
    const sesudah: InputMahasiswi = { ...sebelum, ...bagian };
    if (blok === "diri" && !sesudah.diAsrama) { sesudah.asrama = ""; sesudah.kamar = ""; }
    const galat = galatBlok(blok, validasiMahasiswi(sesudah, sekarang));
    if (blok === "wali" && sesudah.wali.length < lama.wali.length) galat.wali = "Kontak wali tidak bisa dihapus, hanya diubah.";
    if (Object.keys(galat).length) return { galat };

    const nilaiLama = nilaiBlok(blok, sebelum), nilaiBaru = nilaiBlok(blok, sesudah);
    const beda = Object.keys(nilaiBaru).filter((k) => nilaiLama[k] !== nilaiBaru[k]);
    if (!beda.length) return { berubah: false };

    const jejak = { updatedAt: sekarang, updatedBy: sesi.penggunaId, version: sql`${pasien.version} + 1` };
    if (blok === "diri") await tx.update(pasien).set({
      ...jejak, angkatan: sesudah.angkatan, unit: sesudah.prodi, asrama: sesudah.diAsrama ? sesudah.asrama : null, kamar: sesudah.diAsrama ? sesudah.kamar : null,
      tanggalLahir: sesudah.tanggalLahir, tempatLahir: kosongJadiNull(sesudah.tempatLahir), alamat: kosongJadiNull(sesudah.alamat), hp: sesudah.hp,
    }).where(eq(pasien.id, lama.id));
    else if (blok === "kesehatan") await tx.update(pasien).set({
      ...jejak, alergi: sesudah.alergi, kondisiKronis: sesudah.kondisiKronis, golonganDarah: kosongJadiNull(sesudah.golonganDarah),
    }).where(eq(pasien.id, lama.id));
    else await tulisWali(sesi, tx, lama, sesudah.wali, sekarang);

    await catatAktivitas(tx, {
      klinikId: sesi.klinikId, penggunaId: sesi.penggunaId, jenis: "Data pasien", objekJenis: "pasien", objekId: lama.id,
      apa: `${APA_BLOK[blok]} · ${lama.nomorIdentitas}`, isiKlinis: blok === "kesehatan",
      sebelum: Object.fromEntries(beda.map((k) => [k, nilaiLama[k]])), sesudah: Object.fromEntries(beda.map((k) => [k, nilaiBaru[k]])),
    });
    return { berubah: true };
  });
}

async function tulisWali(sesi: SesiMahasiswi, tx: Tx, p: Pasien & { wali: Wali[] }, baru: InputMahasiswi["wali"], sekarang: Date) {
  for (const [n, w] of baru.entries()) {
    const nilai = { hubungan: w.hubungan, nama: w.nama, hp: w.hp, setujuDikabari: w.setujuDikabari! };
    const ada = p.wali[n];
    if (ada) await tx.update(wali).set({ ...nilai, updatedAt: sekarang, updatedBy: sesi.penggunaId, version: sql`${wali.version} + 1` }).where(eq(wali.id, ada.id));
    else await tx.insert(wali).values({ ...nilai, klinikId: sesi.klinikId, pasienId: p.id, urutan: n + 1, createdBy: sesi.penggunaId });
  }
}

export const LABEL_STATUS = { aktif: "Aktif", alumni: "Alumni", nonaktif: "Nonaktif (cuti)" } as const;
export type StatusPasien = keyof typeof LABEL_STATUS;

/** Alasan wajib dan tercatat. Bebas arah antar aktif, alumni, nonaktif (mahasiswi.md §7). */
export async function ubahStatus(sesi: SesiMahasiswi, nomor: string, status: StatusPasien, alasan: string, sekarang: Date, conn: Conn = db): Promise<Gagal | { berubah: boolean }> {
  perluKlinis(sesi, "kerjakan");
  if (!(status in LABEL_STATUS)) throw new GalatSedia("DATA_TIDAK_SAH");
  if (!alasan.trim()) return { galat: { alasan: "Alasan wajib diisi." } };
  return (conn as typeof db).transaction(async (tx) => {
    const lama = await cariPasienByNomor(sesi.klinikId, nomor, tx);
    if (!lama) throw new GalatSedia("TIDAK_DITEMUKAN");
    if (lama.status === status) return { berubah: false };
    await tx.update(pasien).set({ status, updatedAt: sekarang, updatedBy: sesi.penggunaId, version: sql`${pasien.version} + 1` }).where(and(eq(pasien.id, lama.id), eq(pasien.klinikId, sesi.klinikId)));
    await catatAktivitas(tx, {
      klinikId: sesi.klinikId, penggunaId: sesi.penggunaId, jenis: "Data pasien", objekJenis: "pasien", objekId: lama.id,
      apa: `Ubah status · ${lama.nomorIdentitas}`, alasan: alasan.trim(), sebelum: LABEL_STATUS[lama.status], sesudah: LABEL_STATUS[status],
    });
    return { berubah: true };
  });
}
