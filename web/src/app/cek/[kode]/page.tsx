import type { Metadata } from "next";
import { cekSurat } from "../../../server/pemeriksaan/surat";
import { tglLengkap } from "../../../lib/tanggal";

export const metadata: Metadata = { title: "Cek keaslian surat", robots: { index: false, follow: false } };

/** Halaman publik tujuan QR di surat. Alamatnya memuat kode acak (bukan nomor surat); isinya hanya nomor, nama disamarkan, tanggal terbit, dan status. */
export default async function Cek({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const r = await cekSurat(kode);
  return (
    <main style={{ maxWidth: 480, margin: "48px auto", padding: 16 }}>
      <h1>Cek keaslian surat</h1>
      {!r ? <p><b>Tidak ditemukan.</b> Surat ini tidak tercatat di SEDIA.</p> : (
        <>
          <p><b style={{ color: r.status === "batal" ? "#B3261E" : undefined }}>{r.status === "batal" ? "DIBATALKAN" : r.revisi ? `ASLI · REVISI ${r.revisi}` : "ASLI"}</b> · {r.nomor} · a.n. {r.nama} · terbit {tglLengkap(r.terbit)}</p>
          {r.status === "batal" && <p>Surat ini sudah dibatalkan oleh Unit Kesehatan Kampus dan tidak berlaku lagi.</p>}
          {r.status === "berlaku" && r.revisi > 0 && <p>Surat ini pernah direvisi. Yang berlaku adalah revisi {r.revisi}; cetakan lama dengan QR yang sama tetap tercatat.</p>}
        </>
      )}
    </main>
  );
}
