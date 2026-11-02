import { redirect } from "next/navigation";
import { ambilSesi } from "../../server/auth/sesi";
import FormMasuk from "./form";

export const metadata = { title: "Masuk ke SEDIA" };

export default async function Masuk() {
  if (await ambilSesi()) redirect("/stok"); // [ASUMSI] Q31: Hari ini arrives in Rencana 3
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 16 }}>
      <div className="card" style={{ width: "100%", maxWidth: 380 }}>
        <h2>Masuk ke SEDIA</h2>
        <FormMasuk />
      </div>
    </main>
  );
}
