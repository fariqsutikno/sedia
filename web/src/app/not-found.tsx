import Link from "next/link";

export default function HalamanTidakAda() {
  return (
    <main style={{ maxWidth: 560, margin: "64px auto", padding: "0 20px" }}>
      <div className="card kosong">
        <h2>Halaman tidak ditemukan</h2>
        <p>Alamatnya mungkin salah atau halamannya sudah dipindah.</p>
        <Link className="btn pri" href="/beranda">Ke Beranda</Link>
      </div>
    </main>
  );
}
