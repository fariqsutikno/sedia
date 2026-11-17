import type { Metadata } from "next";
import { cekSurat } from "../../../server/pemeriksaan/surat";
import { tglLengkap } from "../../../lib/tanggal";

export const metadata: Metadata = { title: "Cek keaslian surat", robots: { index: false, follow: false } };

/** Halaman publik tujuan QR di surat. Alamatnya memuat kode acak (bukan nomor surat); isinya hanya nomor, nama disamarkan, dan tanggal terbit. */
export default async function Cek({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const r = await cekSurat(kode);
  return (
    <main style={{ maxWidth: 480, margin: "48px auto", padding: 16 }}>
      <h1>Cek keaslian surat</h1>
      {r ? <p><b>ASLI</b> · {r.nomor} · a.n. {r.nama} · terbit {tglLengkap(r.terbit)}</p> : <p><b>Tidak ditemukan.</b> Surat ini tidak tercatat di SEDIA.</p>}
    </main>
  );
}
