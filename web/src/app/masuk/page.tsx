import { redirect } from "next/navigation";
import { daftarAkunDemo } from "../../server/auth/akunDemo";
import { ambilSesi } from "../../server/auth/sesi";
import FormMasuk from "./form";
import "../../styles/masuk.css";

export const metadata = { title: "Masuk ke SEDIA" };

export default async function Masuk() {
  if (await ambilSesi()) redirect("/beranda");
  const akunDemo = await daftarAkunDemo();
  return (
    <main className="msk">
      <div className="msk-kartu">
        <section className="msk-kiri">
          <div className="msk-merek">SEDIA</div>
          <div className="msk-isi">
            <h1>Masuk ke SEDIA</h1>
            <p className="mut">Gunakan nama pengguna dan kata sandi dari klinik Anda.</p>
            <FormMasuk akunDemo={akunDemo} />
          </div>
        </section>
        <aside className="msk-kanan" aria-hidden="true">
          <h2>Stok obat terbaca lebih awal</h2>
          <p>Perkiraan kebutuhan obat, pemeriksaan, dan belanja klinik asrama dalam satu tempat.</p>
        </aside>
      </div>
    </main>
  );
}
