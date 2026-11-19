"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BarisAntre, BarisSelesai } from "../../server/pemeriksaan/halaman";
import { ZONA_KLINIK } from "../../lib/zona";
import { toast } from "../belanja/kirim";
import { kirimKabari } from "./kirimWali";
import { useBukaLaci } from "../shell/LaciProfil";
import { DialogSurat } from "./DialogSurat";
import { kirimPeriksa } from "./kirim";

type Tab = "menunggu" | "selesai" | "dilewati";
const TIP: Record<Tab, string> = {
  menunggu: "Sudah ambil nomor, belum dipanggil. Urut menurut nomor.",
  selesai: "Sudah diperiksa hari ini. Ketuk untuk melihat atau mencetak ulang surat.",
  dilewati: "Dipanggil 2 kali tidak datang. Bisa dipanggil lagi kapan saja.",
};
const jamPendek = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: ZONA_KLINIK }).replace(":", ".");

/** Panel Antrean hari ini (pemeriksaan.md §3.3). Aksi memanggil API lalu menyegarkan halaman. */
export function PanelAntrean({ menunggu, dilewati, selesai, sedang, namaKode }: {
  menunggu: BarisAntre[]; dilewati: BarisAntre[]; selesai: BarisSelesai[]; sedang: BarisAntre | null; namaKode: Record<string, string>;
}) {
  const router = useRouter();
  const buka = useBukaLaci();
  const [tab, setTab] = useState<Tab>("menunggu");
  const [suratId, setSuratId] = useState<string | null>(null);
  const teratas = menunggu[0];

  async function kabariWali(kunjunganId: string) {
    const h = await kirimKabari(`/api/v1/pemeriksaan/kabari/${kunjunganId}`, {});
    if (!h.ok) { toast(h.pesan); return; }
    window.open(h.tautan, "_blank", "noopener,noreferrer");
    toast(`WhatsApp ke ${h.wali} dibuka. Kirim pesannya dari sana.`);
  }
  async function kerjakan(aksi: string, id: string, pesan?: string) {
    if (await kirimPeriksa(aksi, { antrean_id: id })) { if (pesan) toast(pesan); router.refresh(); }
  }
  const jumlah: Record<Tab, number> = { menunggu: menunggu.length, selesai: selesai.length, dilewati: dilewati.length };

  return (
    <section className="card st pm-antre" aria-label="Antrean hari ini">
      <div className="between"><h2>Antrean hari ini</h2>
        {teratas && !sedang && <button type="button" className="btn pri sm" onClick={() => kerjakan("panggil", teratas.id, `Memanggil ${teratas.nomor} · ${teratas.orang.nama}`)}>Panggil {teratas.nomor}</button>}</div>
      {sedang && <div className="pm-sedang"><b className="small">SEDANG DIPERIKSA</b><div>{sedang.nomor} · {sedang.orang.nama}</div></div>}
      <div className="seg" role="tablist">
        {(["menunggu", "selesai", "dilewati"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} title={TIP[t]} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)} <span className="n">{jumlah[t]}</span></button>
        ))}
      </div>
      <div className="st8">
      {tab === "menunggu" && (menunggu.length ? menunggu.map((b, i) => (
        <div key={b.id} className="pm-baris">
          <button type="button" className="pm-baris-isi" onClick={() => kerjakan("panggil", b.id, `Memanggil ${b.nomor} · ${b.orang.nama}`)}>
            <span className={`pm-no${i === 0 && !sedang ? " pm-no-atas" : ""}`}>{b.nomor}</span>
            <span><b>{b.orang.nama}</b>{b.orang.alergi.length > 0 && <> <span className="tag t-merah">alergi</span></>}
              <span className="small muted pm-blok">{b.keperluan} · {b.menit} mnt</span></span>
          </button>
          <button type="button" className="btn ghost sm" title="Dipanggil tidak datang" onClick={() => kerjakan("lewati", b.id, `${b.nomor} dilewati. Ada di tab Dilewati; bisa dipanggil lagi.`)}>Lewati</button>
        </div>
      )) : <p className="pm-ket">Tidak ada yang menunggu.</p>)}
      {tab === "selesai" && selesai.map((s) => (
        <div key={s.id} className="pm-baris"><span className="pm-ok" aria-hidden>✓</span>
          <div className="pm-selesai-isi">
            <button type="button" className="pm-baris-isi" disabled={s.jenis === "tamu"} onClick={() => buka?.({ jenis: "orang", id: s.nomorIdentitas, nama: s.nama })}><span><b>{s.nama}</b><span className="small muted pm-blok">{jamPendek(s.jam)} · {s.kode.map((c) => namaKode[c] ?? c).join(", ")}{s.surat ? " · surat" : ""}{s.rujuk ? " · dirujuk" : ""}</span></span></button>
            {(s.surat || s.rujuk || s.kabari) && <div className="row pm-aksi-baris">
              {(s.surat || s.rujuk) && <button type="button" className="btn sm" onClick={() => setSuratId(s.id)}>Cetak ulang surat</button>}
              {s.kabari && <button type="button" className="btn sm" onClick={() => kabariWali(s.id)}>Kabari wali (WhatsApp)</button>}</div>}
          </div></div>
      ))}
      {tab === "dilewati" && (dilewati.length ? dilewati.map((b) => (
        <div key={b.id} className="pm-baris"><span><b>{b.nomor}</b> <button type="button" className="nama-profil" onClick={() => buka?.({ jenis: "orang", id: b.orang.nomorIdentitas, nama: b.orang.nama })}>{b.orang.nama}</button><span className="small muted pm-blok">dipanggil 2×, tidak datang</span></span>
          <button type="button" className="btn sm" onClick={() => kerjakan("panggil", b.id, `Memanggil ${b.nomor} · ${b.orang.nama}`)}>Panggil lagi</button></div>
      )) : <p className="pm-ket">Tidak ada.</p>)}
      </div>
    {suratId && <DialogSurat kunjunganId={suratId} tutup={() => setSuratId(null)} />}
    </section>
  );
}
