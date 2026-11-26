import Image from "next/image";
import { redirect } from "next/navigation";
import { daftarAkunDemo } from "../../server/auth/akunDemo";
import { ambilSesi } from "../../server/auth/sesi";
import FormMasuk from "./form";
import Sorotan from "./sorotan";
import "../../styles/masuk.css";

export const metadata = { title: "Masuk ke SEDIA" };

export default async function Masuk() {
  if (await ambilSesi()) redirect("/beranda");
  const akunDemo = await daftarAkunDemo();
  return (
    <main className="msk">
      <div className="msk-kartu">
        <section className="msk-kiri">
          <Image src="/logo-sedia.svg" alt="SEDIA" width={118} height={36} priority className="msk-merek" />
          <div className="msk-isi">
            <h1>Masuk ke SEDIA</h1>
            <p className="mut">Gunakan nama pengguna dan kata sandi dari klinik Anda.</p>
            <FormMasuk akunDemo={akunDemo} />
          </div>
          <div className="msk-kaki kecil mut">UKK Asrama Putri STDI</div>
        </section>
        <Sorotan />
      </div>
    </main>
  );
}
