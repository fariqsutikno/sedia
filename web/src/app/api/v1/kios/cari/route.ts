import { db } from "../../../../../db";
import { Masukan } from "../../../../../server/belanja/masukan";
import { bacaJson, bungkus, json, wajibIzin } from "../../../../../server/http";
import { batasiCariKios } from "../../../../../server/kios/batasLaju";
import { cariUntukKios } from "../../../../../server/kios/kios";

const MAKS_BADAN_BYTE = 1_024;

/** POST /kios/cari {nim}: orang aktif untuk konfirmasi di kios; null bila tidak ada. */
export const POST = bungkus({}, async ({ req, sesi, ip }) => {
  wajibIzin(sesi, "pemeriksaan", "kerjakan");
  batasiCariKios(`${sesi!.penggunaId}|${ip}`, new Date()); // sebelum apa pun: semua percobaan dihitung
  const m = Masukan.dari(await bacaJson(req, MAKS_BADAN_BYTE).catch(() => undefined));
  const hasil = await cariUntukKios(db, sesi!.klinikId, m.teks("nim", { kosong: true }), new Date());
  return json({ orang: hasil && { pasien_id: hasil.pasienId, nama: hasil.nama, kamar: hasil.kamar, nomor: hasil.nomor } });
});
