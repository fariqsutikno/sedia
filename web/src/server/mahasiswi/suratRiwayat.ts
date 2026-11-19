import { and, eq, sql } from "drizzle-orm";
import { db, type Tx } from "../../db";
import { jejakSurat, kunjungan, suratKunjungan } from "../../db/schema/pasien";
import { nomorDenganRevisi, statusSurat, type AksiSurat } from "../../lib/rumus/pemeriksaan";
import { catatAktivitas } from "../audit/catat";
import { GalatSedia } from "../galat";
import { cariPasienByNomor } from "../pasien/pasien";
import { perluKlinis, type SesiMahasiswi } from "./hak";

type Conn = Tx | typeof db;
export type Gagal = { galat: Record<string, string> };

const APA_AKSI = { batal: "Batalkan", revisi: "Terbitkan revisi" } as const;
const NAMA_SURAT = { SK: "istirahat", RJ: "rujukan" } as const;
const labelStatus = (s: { status: "berlaku" | "batal"; revisi: number }) => (s.status === "batal" ? "Dibatalkan" : s.revisi ? `Revisi ${s.revisi}` : "Berlaku");

/**
 * Batalkan surat atau terbitkan revisi dari riwayat pasien. Batal = status (baris jejak), bukan hapus; revisi bernomor sama dengan akhiran -R{n}.
 * Surat dicari lewat kunjungan milik pasien `nomor` di klinik sesi, sehingga id kunjungan klinik lain atau pasien lain tidak pernah cocok.
 */
export async function ubahSurat(sesi: SesiMahasiswi, nomor: string, kunjunganId: string, aksi: AksiSurat, alasan: string, conn: Conn = db): Promise<Gagal | { status: "berlaku" | "batal"; revisi: number; nomor: string }> {
  perluKlinis(sesi, "kerjakan");
  if (!(aksi in APA_AKSI)) throw new GalatSedia("DATA_TIDAK_SAH");
  if (!alasan.trim()) return { galat: { alasan: "Alasan wajib diisi." } };
  return (conn as typeof db).transaction(async (tx) => {
    const p = await cariPasienByNomor(sesi.klinikId, nomor, tx);
    if (!p) throw new GalatSedia("TIDAK_DITEMUKAN");
    const [s] = await tx.select({ id: suratKunjungan.id, jenis: suratKunjungan.jenis, nomor: suratKunjungan.nomor }).from(suratKunjungan)
      .innerJoin(kunjungan, eq(kunjungan.id, suratKunjungan.kunjunganId))
      .where(and(eq(suratKunjungan.klinikId, sesi.klinikId), eq(suratKunjungan.kunjunganId, kunjunganId), eq(kunjungan.pasienId, p.id)))
      .for("update", { of: suratKunjungan }); // dua perawat serentak: yang kedua menunggu lalu melihat status terbaru
    if (!s) throw new GalatSedia("TIDAK_DITEMUKAN");
    const sebelum = statusSurat(await tx.select({ aksi: jejakSurat.aksi, revisi: jejakSurat.revisi }).from(jejakSurat).where(eq(jejakSurat.suratId, s.id)));
    if (sebelum.status === "batal") throw new GalatSedia("PEMERIKSAAN_TIDAK_SAH", { pesan: "Surat ini sudah dibatalkan, tidak bisa diubah lagi." });
    const revisi = aksi === "revisi" ? sebelum.revisi + 1 : sebelum.revisi;
    await tx.insert(jejakSurat).values({ klinikId: sesi.klinikId, suratId: s.id, aksi, revisi, alasan: alasan.trim(), createdBy: sesi.penggunaId, createdAt: sql`clock_timestamp()` });
    const sesudah = { status: aksi === "batal" ? "batal" as const : "berlaku" as const, revisi };
    await catatAktivitas(tx, {
      klinikId: sesi.klinikId, penggunaId: sesi.penggunaId, jenis: "Surat", objekJenis: "surat", objekId: s.id, isiKlinis: true,
      apa: `${APA_AKSI[aksi]} surat ${NAMA_SURAT[s.jenis]} · ${p.nomorIdentitas}`, alasan: alasan.trim(), sebelum: labelStatus(sebelum), sesudah: labelStatus(sesudah),
    });
    return { ...sesudah, nomor: nomorDenganRevisi(s.nomor, revisi) };
  });
}
