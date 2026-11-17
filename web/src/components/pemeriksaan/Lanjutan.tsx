"use client";
import { useState } from "react";
import { aturanAwal, KODE_PENYAKIT } from "../../lib/acuanPemeriksaan";
import { alergiKena, kapanLalu, KONDISI } from "../../lib/rumus/pemeriksaan";
import { tglPendek } from "../../lib/tanggal";
import type { DrafTampil, ObatPilih, TerakhirBerobat } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { ZONA_KLINIK } from "../../lib/zona";

type Pilihan = { mode: "belum" | "baru" | "lanjut"; kondisi: (typeof KONDISI)[number] | null };
const NAMA_KODE = Object.fromEntries(KODE_PENYAKIT.map((k) => [k.kode, k.nama]));
const HASIL_TEKS: Record<string, string> = { kembali: "kembali beraktivitas", istirahat: "istirahat", rujuk: "dirujuk", cukup: "cukup obat", datang: "diminta datang" };

/** Kotak Lanjutan (pemeriksaan.md §3.9, §8.5): kunjungan terakhir berkode paling lama 30 hari. Jawaban hanya mengisi kode, keluhan, dan obat. */
export function Lanjutan({ terakhir, draf, ubah, katalog, alergi, aturan }: {
  terakhir: TerakhirBerobat; draf: DrafTampil; ubah: (p: Partial<DrafTampil>) => void; katalog: ObatPilih[]; alergi: string[]; aturan: string[];
}) {
  const [pilih, setPilih] = useState<Pilihan>({ mode: "belum", kondisi: null });
  const tgl = tglPendek(new Date(terakhir.tanggal).toLocaleDateString("en-CA", { timeZone: ZONA_KLINIK }));
  const kapan = kapanLalu(terakhir.hariLalu, tgl);
  const utama = terakhir.kode[0];
  const namaPenyakit = NAMA_KODE[utama] ?? utama;
  const obatLalu = terakhir.obat.map((o) => `${o.nama} ${o.jumlah}`).join(", ") || "Tidak ada";
  const ringkas = <><b>{namaPenyakit}</b> ({utama}) · {obatLalu} · {terakhir.hasil ? HASIL_TEKS[terakhir.hasil] : "kembali beraktivitas"}</>;
  const sudahAda = new Set(draf.obat.map((o) => o.obatId));
  const bisaDipakai = terakhir.obat.filter((o) => {
    const k = katalog.find((x) => x.id === o.obatId);
    return k && k.golongan !== "keras" && !alergiKena(alergi, k.nama) && !sudahAda.has(k.id);
  });

  function jawab(kondisi: Pilihan["kondisi"]) {
    setPilih({ mode: "lanjut", kondisi });
    ubah({ kode: draf.kode.includes(utama) ? draf.kode : [utama, ...draf.kode], keluhan: `Lanjutan ${namaPenyakit.toLowerCase()} (${tgl})${kondisi ? `: ${kondisi.toLowerCase()}` : ""}` });
    if (kondisi) toast("Penyakit disalin. Obat pilih lagi.");
  }
  function pakaiLagi() {
    ubah({ obat: [...draf.obat, ...bisaDipakai.map((o) => ({ obatId: o.obatId, jumlah: o.jumlah, aturan: aturanAwal(katalog.find((x) => x.id === o.obatId)!.satuan, aturan) }))] });
    toast("Penyakit & obat disalin dari kunjungan lalu. Cek lagi sebelum selesai.");
  }
  function bukanLanjutan() {
    setPilih({ mode: "baru", kondisi: null });
    ubah({ kode: draf.kode.filter((k) => k !== utama), keluhan: "" });
  }

  if (pilih.mode === "baru") return (
    <div className="note">Keluhan baru, bukan lanjutan {tgl}. <button type="button" className="btn ghost sm" onClick={() => setPilih({ mode: "belum", kondisi: null })}>Ubah</button></div>
  );
  if (pilih.mode === "belum") return (
    <div className="note n-info pm-lanjut" aria-label="Lanjutan kunjungan">
      <div className="between"><b>Lanjutan kunjungan {tgl}?</b><span className="small muted">{kapan}</span></div>
      <div><span className="muted">Kemarin</span> {ringkas}</div>
      <div className="row"><button type="button" className="btn sm pri" onClick={() => jawab(null)}>Ya, lanjutan</button>
        <button type="button" className="btn sm" onClick={bukanLanjutan}>Bukan, keluhan baru</button></div>
    </div>
  );
  return (
    <div className="note n-info pm-lanjut" aria-label="Lanjutan kunjungan">
      <div className="between"><span><span className="chip c-info">Lanjutan</span> dari {kapan}</span>
        <button type="button" className="btn ghost sm" onClick={bukanLanjutan}>Bukan lanjutan</button></div>
      <div><span className="muted">Kemarin</span> {ringkas}</div>
      <div className="row"><span className="muted">Kondisi sekarang</span>
        {KONDISI.map((k) => <button key={k} type="button" aria-pressed={pilih.kondisi === k} className={`btn sm${pilih.kondisi === k ? " pri" : ""}`} onClick={() => jawab(k)}>{k}</button>)}</div>
      <div className="row"><span className="muted">Obat kemarin</span> {obatLalu}
        {terakhir.obat.length > 0 && (bisaDipakai.length ? <button type="button" className="btn sm" onClick={pakaiLagi}>Pakai lagi</button> : <span className="chip c-ok">Sudah ditambahkan</span>)}</div>
      {pilih.kondisi === "Memburuk" && <p className="note n-bad">Memburuk setelah diobati: pertimbangkan rujuk.</p>}
    </div>
  );
}
