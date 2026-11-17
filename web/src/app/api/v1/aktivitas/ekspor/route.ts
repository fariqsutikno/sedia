import { db } from "../../../../../db";
import { KUNCI_JENIS, type KunciJenis } from "../../../../../lib/aktivitas";
import { keCsv } from "../../../../../lib/rumus/laporan";
import { levelCukup } from "../../../../../server/auth/izin";
import { bacaAktivitas, catatEkspor } from "../../../../../server/aktivitas/baca";
import { bungkus } from "../../../../../server/http";
import { ZONA_KLINIK } from "../../../../../lib/zona";

const WAKTU = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const RAHASIA = "(rahasia)";

/**
 * GET /aktivitas/ekspor?q&orang&jenis&dari&sampai: CSV dari saringan yang sama dengan halaman, dibuat di server supaya isi klinis
 * tidak pernah sampai ke pembaca tanpa hak (kolom Sebelum/Sesudah berisi "(rahasia)"). Pengunduhan dicatat atas nama pengguna.
 */
export const GET = bungkus({}, async ({ req, sesi }) => {
  const u = new URL(req.url).searchParams;
  const jenis = (KUNCI_JENIS as readonly string[]).includes(u.get("jenis") ?? "") ? (u.get("jenis") as KunciJenis) : "";
  const lihatKlinis = levelCukup(sesi!.izin.pasien, "lihat");
  const { baris } = await db.transaction(async (tx) => {
    const hasil = await bacaAktivitas(tx as never, sesi!.klinikId, lihatKlinis, { q: u.get("q") ?? "", orang: u.get("orang") ?? "", jenis, dari: u.get("dari") ?? "", sampai: u.get("sampai") ?? "" });
    await catatEkspor(tx as never, sesi!.klinikId, sesi!.penggunaId, hasil.baris.length);
    return hasil;
  });
  const csv = keCsv(["Waktu", "Oleh", "Jenis", "Apa", "Sebelum", "Sesudah", "Alasan"], baris.map((b) => [WAKTU.format(b.waktu), b.orang, b.jenis, b.apa, b.tersembunyi ? RAHASIA : (b.sebelum ?? ""), b.tersembunyi ? RAHASIA : (b.sesudah ?? ""), b.alasan ?? ""]));
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="catatan-aktivitas.csv"', "Cache-Control": "no-store" } });
});
