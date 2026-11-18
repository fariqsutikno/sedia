"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function GalatHalaman({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="card kosong" role="alert">
      <h2>Halaman ini gagal dimuat</h2>
      <p>Ada masalah di sistem. Data Anda aman. Coba lagi sebentar lagi.</p>
      <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
        <button type="button" className="btn pri" onClick={() => retry()}>Coba lagi</button>
        <Link className="btn" href="/beranda">Ke Beranda</Link>
      </div>
    </div>
  );
}
