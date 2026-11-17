import { cekSurat } from "../../../server/pemeriksaan/surat";
import { tglLengkap } from "../../../lib/tanggal";

/** Halaman publik tujuan QR di surat: hanya nomor, nama disamarkan, dan tanggal terbit; tanpa isi klinis. */
export default async function Cek({ params }: { params: Promise<{ nomor: string[] }> }) {
  const nomor = (await params).nomor.map(decodeURIComponent).join("/");
  const r = await cekSurat(nomor);
  return (
    <main style={{ maxWidth: 480, margin: "48px auto", padding: 16 }}>
      <h1>Cek keaslian surat</h1>
      <p className="muted">{nomor}</p>
      {r ? <p><b>ASLI</b> · a.n. {r.nama} · terbit {tglLengkap(r.terbit)}</p> : <p><b>Tidak ditemukan.</b> Nomor ini tidak tercatat di SEDIA.</p>}
    </main>
  );
}
