import { and, eq, sql } from "drizzle-orm";
import QRCode from "qrcode";
import { db, type Tx } from "../../db";
import { nomorDokumen } from "../../db/schema/audit";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { kunjungan, kunjunganObat, pasien, suratKunjungan } from "../../db/schema/pasien";
import { ZONA_KLINIK } from "../../lib/zona";
import { namaPenyakit } from "../katalog/penyakit";
import { formatNomorSurat, namaSamar, ringkasVital, type JenisSurat, type Vital } from "../../lib/rumus/pemeriksaan";
import { hariIni } from "../../lib/rumus/stok";
import type { Pelaku } from "../belanja/dasar";

type Conn = Tx | typeof db;
const LEBAR_QR_PX = 256;
const TARGET_CEK = "/cek/";

export type SuratData = {
  jenis: JenisSurat; nomor: string | null; kode: string | null; tanggal: string; jam: string; hari: number | null; penyakit: string | null; tujuan: string; alasan: string;
  orang: { nama: string; nomorIdentitas: string; jenis: "mahasiswi" | "pegawai" | "tamu"; unit: string; angkatan: number | null; kamar: string | null; tempatTglLahir: string; alamat: string; alergi: string[] };
  keluhan: string; vital: string; penanganan: string; perawat: string; qr: string | null;
};

/** Nomor urut per jenis per bulan, naik atomik. Dipanggil saat kunjungan selesai dengan hasil istirahat atau rujuk. */
export async function terbitkanSurat(tx: Tx, p: Pelaku, kunjunganId: string, jenis: JenisSurat, sekarang: Date): Promise<string> {
  const periode = hariIni(sekarang).slice(0, "YYYY-MM".length);
  const [r] = await tx.insert(nomorDokumen).values({ klinikId: p.klinikId, jenis: `surat-${jenis}`, periode, terakhir: 1 }).onConflictDoUpdate({
    target: [nomorDokumen.klinikId, nomorDokumen.jenis, nomorDokumen.periode],
    set: { terakhir: sql`${nomorDokumen.terakhir} + 1`, updatedAt: sql`now()`, version: sql`${nomorDokumen.version} + 1` },
  }).returning({ terakhir: nomorDokumen.terakhir });
  const nomor = formatNomorSurat(jenis, periode, r.terakhir);
  await tx.insert(suratKunjungan).values({ klinikId: p.klinikId, kunjunganId, jenis, nomor, terbit: sekarang, createdBy: p.penggunaId });
  return nomor;
}

const jamPendek = (d: Date) => new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: ZONA_KLINIK }).replace(":", ".");

/** Surat yang sudah terbit, lengkap dengan QR ke halaman cek keaslian. `asal` = alamat publik aplikasi. */
export async function bacaSurat(conn: Conn, klinikId: string, kunjunganId: string, asal: string): Promise<SuratData | null> {
  const [s] = await conn.select({ s: suratKunjungan, k: kunjungan, o: pasien, perawat: pengguna.nama }).from(suratKunjungan)
    .innerJoin(kunjungan, eq(kunjungan.id, suratKunjungan.kunjunganId)).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
    .leftJoin(pengguna, eq(pengguna.id, kunjungan.perawatId))
    .where(and(eq(suratKunjungan.klinikId, klinikId), eq(suratKunjungan.kunjunganId, kunjunganId)));
  if (!s) return null;
  const daftarObat = await conn.select({ nama: obat.nama, jumlah: kunjunganObat.jumlah }).from(kunjunganObat).innerJoin(obat, eq(obat.id, kunjunganObat.obatId)).where(eq(kunjunganObat.kunjunganId, kunjunganId));
  const { k, o } = s;
  const kodeUtama = k.kodePenyakit?.[0];
  const namaUtama = kodeUtama ? (await namaPenyakit(conn, klinikId, [kodeUtama])).get(kodeUtama) : undefined;
  return {
    jenis: s.s.jenis, nomor: s.s.nomor, kode: s.s.kodeCek, tanggal: hariIni(s.s.terbit), jam: jamPendek(s.s.terbit), hari: k.hariSurat,
    penyakit: kodeUtama && namaUtama ? `${namaUtama} (${kodeUtama})` : null, tujuan: k.rujukTujuan ?? "", alasan: k.alasanRujuk ?? "",
    orang: {
      nama: o.nama, nomorIdentitas: o.nomorIdentitas, jenis: o.jenis, unit: o.unit, angkatan: o.angkatan, kamar: [o.asrama, o.kamar].filter(Boolean).join(" ") || null,
      tempatTglLahir: [o.tempatLahir, o.tanggalLahir].filter(Boolean).join(", "), alamat: o.alamat ?? "", alergi: o.alergi ?? [],
    },
    keluhan: k.keluhan ?? "", vital: ringkasVital((k.vital as Vital | null) ?? {}),
    penanganan: [daftarObat.map((d) => `${d.nama} ${Number(d.jumlah)}`).join(", "), (k.tindakan ?? []).join(", ")].filter(Boolean).join("; "),
    perawat: s.perawat ?? "", qr: await QRCode.toString(`${asal}${TARGET_CEK}${s.s.kodeCek}`, { type: "svg", width: LEBAR_QR_PX, errorCorrectionLevel: "M", margin: 0 }),
  };
}

/** Untuk halaman publik cek keaslian: tanpa isi klinis, nama disamarkan. */
export async function cekSurat(kode: string, conn: Conn = db): Promise<{ nomor: string; nama: string; terbit: string } | null> {
  const [r] = await conn.select({ nomor: suratKunjungan.nomor, nama: pasien.nama, terbit: suratKunjungan.terbit }).from(suratKunjungan)
    .innerJoin(kunjungan, eq(kunjungan.id, suratKunjungan.kunjunganId)).innerJoin(pasien, eq(pasien.id, kunjungan.pasienId))
    .where(eq(suratKunjungan.kodeCek, kode));
  return r ? { nomor: r.nomor, nama: namaSamar(r.nama), terbit: hariIni(r.terbit) } : null;
}
