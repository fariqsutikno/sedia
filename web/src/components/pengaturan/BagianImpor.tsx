import { desc, eq, and } from "drizzle-orm";
import { db } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { pengguna } from "../../db/schema/orang";
import { cariHak } from "../../lib/akses";
import type { JenisImpor } from "../../lib/impor/bidang";
import { ZONA_KLINIK } from "../../lib/zona";
import { levelCukup } from "../../server/auth/izin";
import { ambilSesi } from "../../server/auth/sesi";
import { bacaPengguna, namaPemegangHak } from "../../server/pengaturan/pengguna";
import { ImporData, type RiwayatImpor } from "./ImporData";

const RIWAYAT_MAKS = 20;
const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const hakPasien = cariHak("kesehatan")!, hakStok = cariHak("stok")!;

/** Pesan kunci per jenis impor, atau null bila pembaca boleh. Pasien memakai hak data pasien, sisanya hak stok-kerjakan (sama dengan Katalog). */
export async function kunciImpor(pasienBoleh: boolean, stokBoleh: boolean, klinikId: string): Promise<Record<JenisImpor, string | null>> {
  if (pasienBoleh && stokBoleh) return { pasien: null, stok: null, katalog: null, pemasok: null };
  const daftar = await bacaPengguna(db, klinikId);
  const pesan = (boleh: boolean, h: typeof hakPasien) => {
    const nama = namaPemegangHak(daftar, h.dipegang).join(" atau ");
    return boleh ? null : `Impor ini hanya untuk pemegang hak "${h.judul}"${nama ? ` (${nama})` : ""}.`;
  };
  const stok = pesan(stokBoleh, hakStok);
  return { pasien: pesan(pasienBoleh, hakPasien), stok, katalog: stok, pemasok: stok };
}

export async function BagianImpor() {
  const sesi = (await ambilSesi())!;
  const terkunci = await kunciImpor(levelCukup(sesi.izin.pasien, "kerjakan"), levelCukup(sesi.izin.stok, "kerjakan"), sesi.klinikId);
  const rows = await db.select({ a: catatanAktivitas, oleh: pengguna.nama }).from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, sesi.klinikId), eq(catatanAktivitas.objekJenis, "impor"))).orderBy(desc(catatanAktivitas.waktu)).limit(RIWAYAT_MAKS);
  const riwayat: RiwayatImpor[] = rows.map(({ a, oleh }) => ({ id: a.id, waktu: WAKTU.format(a.waktu), apa: a.apa, oleh: oleh ?? "SEDIA" }));
  return <ImporData terkunci={terkunci} riwayat={riwayat} />;
}
