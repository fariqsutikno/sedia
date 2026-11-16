import type { Tx } from "../index";
import { kunjungan, pasien, wali } from "../schema/pasien";
import { ASRAMA, PRODI } from "../../lib/mahasiswi/identitas";

// Deterministik (tanpa acak): isi dari indeks, supaya e2e dan demo selalu sama.
const DEPAN = ["Aisyah", "Fatimah", "Khadijah", "Maryam", "Zainab", "Hafshah", "Ummu", "Hilya", "Afifah", "Najwa", "Salsabila", "Nadia"];
const BELAKANG = ["Rahmawati", "Az-Zahra", "Nur", "Husna", "Ramadhani", "Salamah", "Fadilah", "Amalia", "Zahro", "Kamila"];
const ALERGI: (string[] | null)[] = [[], ["Parasetamol"], [], ["Amoksisilin", "Penisilin"], [], [], ["Ibuprofen"], [], null, []];
const KRONIS: (string[] | null)[] = [[], [], ["Asma ringan"], [], [], ["Maag kronis"], [], [], null, []];
const WALI = [["Ibu", "Halimah"], ["Ayah", "Slamet"], ["Ibu", "Siti Aminah"], ["Ayah", "Hasan"], ["Ibu", "Rukmini"]] as const;
const ALAMAT = ["Jl. Kenanga No. 1, Kec. Sumbersari, Jember", "Jl. Mawar No. 7, Kec. Patrang, Jember", "Dsn. Krajan, Kec. Tanggul, Jember", "Jl. Melati No. 3, Kec. Kaliwates, Jember"];
const PEGAWAI = [
  ["P-014", "Ustadzah Rahmah Lubis", "Dosen Ilmu Hadis"], ["P-021", "Siti Nurjanah", "Tendik Akademik"], ["P-033", "Fadilah Kamil", "Musyrifah Asrama Aisyah"],
  ["P-040", "Zulaikha Hanum", "Dosen Hukum Keluarga Islam"], ["P-052", "Aminah Sari", "Tendik Perpustakaan"],
] as const;

export const JUMLAH_MAHASISWI_CONTOH = 48;
const KUNJUNGAN_CONTOH: [number, string, "kembali" | "istirahat" | "rujuk" | "datang", number][] = [
  [0, "J06.9", "kembali", 40], [0, "K29.7", "istirahat", 12], [1, "R50.9", "istirahat", 25], [1, "J06.9", "kembali", 5], [4, "K30", "rujuk", 18], [7, "L30.9", "kembali", 60],
];

/** Mahasiswi, pegawai, wali, dan beberapa kunjungan untuk riwayat. Variasi sengaja: tanpa wali, tanpa alamat, belum setuju, alumni, nonaktif, belum menjawab alergi. */
export async function seedMahasiswi(tx: Tx, klinikId: string, perawatId: string, sekarang: Date): Promise<void> {
  const hari = 86_400_000;
  const orang = Array.from({ length: JUMLAH_MAHASISWI_CONTOH }, (_, i) => {
    const prodi = PRODI[i % PRODI.length];
    const angkatan = 2021 + (i % 5);
    const asrama = ASRAMA[i % ASRAMA.length];
    const nomor = `${angkatan}.${prodi.kode}.${String(1000 + i * 37).padStart(4, "0")}`;
    return {
      klinikId, jenis: "mahasiswi" as const, nomorIdentitas: nomor, nama: `${DEPAN[i % DEPAN.length]} ${BELAKANG[(i * 3) % BELAKANG.length]}`,
      unit: prodi.nama, angkatan, asrama: asrama.nama, kamar: `${asrama.huruf}-${1 + ((i * 5) % 24)}`, jenisKelamin: "p" as const,
      tanggalLahir: `${angkatan - 18 - (i % 3)}-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`,
      tempatLahir: ["Jember", "Lumajang", "Banyuwangi", "Probolinggo"][i % 4],
      alamat: i % 16 === 5 ? null : ALAMAT[i % ALAMAT.length], hp: `0812-${String(3300 + i).padStart(4, "0")}-${String(1000 + i * 11).padStart(4, "0")}`,
      golonganDarah: ["A", "B", "O", "AB"][i % 4], alergi: ALERGI[i % ALERGI.length], kondisiKronis: KRONIS[i % KRONIS.length],
      status: i % 17 === 16 ? ("alumni" as const) : i % 23 === 22 ? ("nonaktif" as const) : ("aktif" as const),
      sumber: i % 3 === 0 ? ("impor" as const) : ("manual" as const), terakhirDiimpor: i % 3 === 0 ? new Date(sekarang.getTime() - 60 * hari) : null,
    };
  });
  const dibuat = await tx.insert(pasien).values([
    ...orang,
    ...PEGAWAI.map(([nomor, nama, unit]) => ({ klinikId, jenis: "pegawai" as const, nomorIdentitas: nomor, nama, unit, jenisKelamin: "p" as const, status: "aktif" as const, sumber: "manual" as const })),
  ]).returning({ id: pasien.id, nim: pasien.nomorIdentitas, jenis: pasien.jenis });

  const dariNomor = new Map(dibuat.map((d) => [d.nim, d.id]));
  await tx.insert(wali).values(orang.flatMap((o, i) => {
    if (i % 11 === 10) return []; // tanpa kontak wali
    const [hubungan, nama] = WALI[i % WALI.length];
    const hp = `0813-${String(4400 + i).padStart(4, "0")}-${String(2000 + i * 13).padStart(4, "0")}`;
    const satu = { klinikId, pasienId: dariNomor.get(o.nomorIdentitas)!, hubungan, nama, hp, setujuDikabari: i % 6 !== 4 }; // sebagian belum setuju
    return i % 9 === 0 ? [{ ...satu, urutan: 1 }, { ...satu, urutan: 2, hubungan: "Paman", nama: "Hadi", hp: `0857-${String(5500 + i).padStart(4, "0")}-3030` }] : [{ ...satu, urutan: 1 }];
  }));

  await tx.insert(kunjungan).values(KUNJUNGAN_CONTOH.map(([i, kode, hasil, hariLalu], n) => ({
    klinikId, pasienId: dariNomor.get(orang[i].nomorIdentitas)!, perawatId, mulai: new Date(sekarang.getTime() - hariLalu * hari + n * 60_000), selesai: new Date(sekarang.getTime() - hariLalu * hari + n * 60_000 + 15 * 60_000),
    kodePenyakit: [kode], keluhan: "Keluhan contoh", tindakan: ["Observasi"], hasil, hariSurat: hasil === "istirahat" ? 1 + (n % 3) : null,
    rujukTujuan: hasil === "rujuk" ? "RS Citra Husada" : null, alasanRujuk: hasil === "rujuk" ? "Perlu pemeriksaan lanjutan" : null, status: "selesai" as const,
  })));
}
