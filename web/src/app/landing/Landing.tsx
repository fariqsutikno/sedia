import { JENIS_LAYANAN } from "@/server/landing/daftarTunggu";
import { FormDaftarTunggu } from "./FormDaftarTunggu";

// [ASUMSI] Halaman sementara: teks dari docs/mockup/landing/landing.html. Tampilan penuh (hero biru, tab, harga) menyusul dari mockup.
export function Landing() {
  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "48px 16px" }}>
      <h1>SIM klinik lengkap, dibantu AI.</h1>
      <p>SEDIA belum diluncurkan penuh. Gabung daftar tunggu untuk kabar paling awal, termasuk harganya.</p>
      <FormDaftarTunggu jenisLayanan={[...JENIS_LAYANAN]} />
    </main>
  );
}
