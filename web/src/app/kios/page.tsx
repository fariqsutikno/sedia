import { db } from "../../db";
import { Kios } from "../../components/kios/Kios";
import { levelCukup } from "../../server/auth/izin";
import { wajibHalaman } from "../../server/auth/halaman";
import { jumlahMenunggu } from "../../server/kios/kios";
import { bacaNilai } from "../../server/pengaturan/baca";
import "../../styles/kios.css";

// Layar publik di luar kerangka (tanpa menu). Perangkat kios masuk dengan akun yang berhak mengerjakan pemeriksaan.
export default async function Layar() {
  const sesi = await wajibHalaman("kios");
  if (!levelCukup(sesi.izin.pemeriksaan, "kerjakan")) return <main className="ks-kanvas"><p>Akun ini belum boleh mengoperasikan kios.</p></main>;
  const { antre } = await bacaNilai(db, sesi.klinikId);
  if (antre.cara === "masuk") return <main className="ks-kanvas"><p>Antrean memakai cara “Langsung masuk”: silakan masuk, perawat akan memindai KTM Anda.</p></main>;
  return <Kios unit={antre.judulTv || sesi.klinikNama} menunggu={await jumlahMenunggu(db, sesi.klinikId, new Date())} />;
}
