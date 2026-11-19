"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { nilaiTarif, tambahPilihan, buangPilihan } from "../../lib/pengaturan";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

export const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";
export const PESAN_GAGAL ="Terjadi masalah di sistem. Coba lagi sebentar lagi.";
const TOAST_SIMPAN = "Tersimpan. Tercatat di Catatan aktivitas.";
const LANGKAH_TARIF = 500;

/** POST ke API pengaturan. Mengembalikan true bila berhasil; galat server jadi toast. */
async function kirim(url: string, badan: object): Promise<{ ok: boolean; berubah: boolean }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    const isi = await r.json().catch(() => null);
    if (!r.ok) { toast(isi?.error?.pesan ?? PESAN_GAGAL); return { ok: false, berubah: false }; }
    return { ok: true, berubah: isi?.berubah ?? true };
  } catch { toast(PESAN_GAGAL); return { ok: false, berubah: false }; }
}
export function usePenyimpan() {
  const router = useRouter();
  return async (url: string, badan: object) => {
    const h = await kirim(url, badan);
    if (h.ok && h.berubah) toast(TOAST_SIMPAN);
    if (h.ok) router.refresh();
    return h.ok;
  };
}

/** Daftar pilihan (rujukan, aturan pakai, tindakan): pil dengan ✕, baris Tambah. Duplikat dan kosong diabaikan tanpa pesan. */
export function DaftarPilihan({ kunci, daftar, boleh, label }: { kunci: string; daftar: string[]; boleh: boolean; label: string }) {
  const simpan = usePenyimpan();
  const [baru, setBaru] = useState("");
  const ubah = (d: string[]) => simpan(`/api/v1/pengaturan/${kunci}`, { daftar: d });
  return (
    <div className="pg-isi-daftar">
      <div className="pg-pil">{daftar.map((t) => (
        <span key={t} className="pg-pilitem">{t}{boleh && <button type="button" aria-label={`Hapus ${t}`} onClick={() => ubah(buangPilihan(daftar, t))}>✕</button>}</span>
      ))}</div>
      {boleh && (
        <div className="pg-tambah-baris"><input value={baru} onChange={(e) => setBaru(e.target.value)} aria-label={label} placeholder="Tambah…"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ubah(tambahPilihan(daftar, baru)).then(() => setBaru("")); } }} />
          <button type="button" className="btn" onClick={() => ubah(tambahPilihan(daftar, baru)).then(() => setBaru(""))}>Tambah</button></div>
      )}
      <Toast />
    </div>
  );
}

/** Tabel tarif per tindakan (BHP, atau jasa dengan baris "Setiap kunjungan"). Simpan saat fokus lepas bila beda; nilai tak sah jadi 0. */
export function FormTarif({ kunci, tindakan, nilai, dasar, boleh }: { kunci: "bhp" | "jasa"; tindakan: string[]; nilai: Record<string, number>; dasar?: number; boleh: boolean }) {
  const simpan = usePenyimpan();
  const [isi, setIsi] = useState<Record<string, string>>(Object.fromEntries(tindakan.map((t) => [t, String(nilai[t] ?? 0)])));
  const [pokok, setPokok] = useState(String(dasar ?? 0));
  const petaBaru = () => Object.fromEntries(tindakan.map((t) => [t, nilaiTarif(isi[t])]));
  const kirimTarif = (peta: Record<string, number>, pokokBaru: number) => simpan(`/api/v1/pengaturan/${kunci}`, kunci === "bhp" ? { bhp: peta } : { dasar: pokokBaru, tindakan: peta });
  return (
    <div className="tbl pg-tarif"><table><thead><tr><th>{kunci === "bhp" ? "Tindakan" : "Untuk"}</th><th className="r">{kunci === "bhp" ? "BHP per tindakan" : "Tarif acuan"}</th></tr></thead>
      <tbody>
        {kunci === "jasa" && <tr><td>Setiap kunjungan</td><td className="r"><input type="number" min={0} step={LANGKAH_TARIF} className="pg-angka" aria-label="Tarif per kunjungan" value={pokok} disabled={!boleh}
          onChange={(e) => setPokok(e.target.value)} onBlur={() => kirimTarif(petaBaru(), nilaiTarif(pokok))} /></td></tr>}
        {tindakan.map((t) => (
          <tr key={t}><td>{kunci === "jasa" ? "+ " : ""}{t}</td><td className="r"><input type="number" min={0} step={LANGKAH_TARIF} className="pg-angka" aria-label={`${kunci === "bhp" ? "BHP" : "Tarif"} ${t}`} value={isi[t]} disabled={!boleh}
            onChange={(e) => setIsi({ ...isi, [t]: e.target.value })} onBlur={() => kirimTarif(petaBaru(), nilaiTarif(pokok))} /></td></tr>
        ))}
      </tbody></table><Toast /></div>
  );
}
