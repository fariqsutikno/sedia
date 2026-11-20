import { redirect } from "next/navigation";
import { ambilSesi } from "../../server/auth/sesi";
import FormGantiSandi from "./form";

export const metadata = { title: "Ganti kata sandi" };

export default async function GantiSandi() {
  const sesi = await ambilSesi();
  if (!sesi) redirect("/masuk");
  if (!sesi.wajibGantiSandi) redirect("/beranda");
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 16 }}>
      <div className="card" style={{ width: "100%", maxWidth: 380 }}>
        <h2>Ganti kata sandi Anda</h2>
        <p className="small muted">Kata sandi yang Anda terima bersifat sementara dan diketahui orang yang membuatkan akun Anda. Buat kata sandi baru yang hanya Anda yang tahu, lalu lanjutkan.</p>
        <FormGantiSandi />
      </div>
    </main>
  );
}
