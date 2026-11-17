import { db } from "../../db";
import { LayarTv } from "../../components/kios/LayarTv";
import { wajibHalaman } from "../../server/auth/halaman";
import { bacaLayar } from "../../server/kios/layar";
import "../../styles/tv.css";

// Layar publik di luar kerangka: hanya nomor (konsep §8). Tidak ada nama, NIM, kamar, atau keluhan di data yang dikirim.
export default async function Layar() {
  const sesi = await wajibHalaman("antrean-tv");
  return <LayarTv awal={await bacaLayar(db, sesi.klinikId, new Date())} />;
}
