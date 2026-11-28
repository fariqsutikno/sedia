"use client";
import { useState } from "react";

type Status = "diam" | "kirim" | "sukses" | "gagal";

export function FormDaftarTunggu({ jenisLayanan }: { jenisLayanan: string[] }) {
  const [status, setStatus] = useState<Status>("diam");
  const [nama, setNama] = useState("");

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const sumber = new URLSearchParams(location.search).get("sumber") ?? undefined;
    setNama(String(f.get("nama") ?? "").trim());
    setStatus("kirim");
    const r = await fetch("/api/v1/landing/prospek", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama: f.get("nama"), fasilitas: f.get("fasilitas"), jenisLayanan: f.get("jenisLayanan"), wa: f.get("wa"), kota: f.get("kota"), izin: f.get("izin") === "on", sumber }),
    }).catch(() => null);
    setStatus(r?.ok ? "sukses" : "gagal");
  }

  if (status === "sukses") return <p role="status">Terima kasih, {nama}. Anda sudah masuk daftar tunggu.</p>;
  return (
    <form onSubmit={kirim} style={{ display: "grid", gap: 12 }}>
      <label>Nama Anda<input name="nama" required autoComplete="name" /></label>
      <label>Nama klinik<input name="fasilitas" required autoComplete="organization" /></label>
      <label>Jenis layanan kesehatan
        <select name="jenisLayanan" required defaultValue="">
          <option value="" disabled>Pilih</option>
          {jenisLayanan.map((j) => <option key={j}>{j}</option>)}
        </select>
      </label>
      <label>Nomor WhatsApp<input name="wa" required inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" /></label>
      <label>Kota<input name="kota" required autoComplete="address-level2" /></label>
      <label><input type="checkbox" name="izin" required /> Saya bersedia dihubungi tim SEDIA lewat WhatsApp tentang peluncuran dan penawaran. Data saya tidak dibagikan ke pihak lain.</label>
      <button type="submit" disabled={status === "kirim"}>Gabung daftar tunggu</button>
      {status === "gagal" && <p role="alert">Belum terkirim. Periksa isian dan nomor WhatsApp, lalu coba lagi.</p>}
    </form>
  );
}
