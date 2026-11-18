"use client";
import { useState } from "react";
import { aturanAwal } from "../../lib/acuanPemeriksaan";
import { alergiKena, kapanLalu, KONDISI } from "../../lib/rumus/pemeriksaan";
import { tglPendek } from "../../lib/tanggal";
import type { DrafTampil, ObatPilih, TerakhirBerobat } from "../../server/pemeriksaan/halaman";
import { toast } from "../belanja/kirim";
import { ZONA_KLINIK } from "../../lib/zona";

type Pilihan = { mode: "belum" | "baru" | "lanjut"; kondisi: (typeof KONDISI)[number] | null };
const HASIL_TEKS: Record<string, string> = { kembali: "kembali beraktivitas", istirahat: "istirahat", rujuk: "dirujuk", cukup: "cukup obat", datang: "diminta datang" };

/** Kotak Lanjutan (pemeriksaan.md §3.9, §8.5): kunjungan terakhir berkode paling lama 30 hari. Jawaban hanya mengisi kode, keluhan, dan obat. */
export function Lanjutan({ namaKode, terakhir, draf, ubah, katalog, alergi, aturan }: {
  namaKode: Readonly<Record<string, string>>; terakhir: TerakhirBerobat; draf: DrafTampil; ubah: (p: Partial<DrafTampil>) => void; katalog: ObatPilih[]; alergi: string[]; aturan: string[];
}) {
  const [pilih, setPilih] = useState<Pilihan>({ mode: "belum", kondisi: null });
  const tgl = tglPendek(new Date(terakhir.tanggal).toLocaleDateString("en-CA", { timeZone: ZONA_KLINIK }));
  const kapan = kapanLalu(terakhir.hariLalu, tgl);
  const utama = terakhir.kode[0];
  const namaPenyakit = namaKode[utama] ?? utama;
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
    <div className="row"><span className="small muted">Keluhan baru, bukan lanjutan {tgl}.</span> <button type="button" className="btn ghost sm" onClick={() => setPilih({ mode: "belum", kondisi: null })}>Ubah</button></div>
  );
  if (pilih.mode === "belum") return (
    <div className="pm-lj" aria-label="Lanjutan kunjungan">
      <div className="pm-sp"><b>Lanjutan kunjungan {tgl}?</b><span className="small muted">{kapan}</span></div>
      <div className="pm-lj-g">
        <span className="l">Kemarin</span><span className="pm-ringkas">{ringkas}</span>
        <span className="l">Jawab</span>
        <div className="row"><button type="button" className="btn sm" onClick={() => jawab(null)}>Ya, lanjutan</button>
          <button type="button" className="btn sm" onClick={bukanLanjutan}>Bukan, keluhan baru</button></div>
      </div>
    </div>
  );
  return (
    <div className="pm-lj" aria-label="Lanjutan kunjungan">
      <div className="pm-sp"><span><span className="tag t-biru">Lanjutan</span> <span className="small muted">dari {kapan}</span></span>
        <button type="button" className="btn ghost sm" onClick={bukanLanjutan}>Bukan lanjutan</button></div>
      <div className="pm-lj-g">
        <span className="l">Kemarin</span><span className="pm-ringkas">{ringkas}</span>
        <span className="l">Kondisi sekarang</span>
        <div className="row">{KONDISI.map((k) => <button key={k} type="button" aria-pressed={pilih.kondisi === k} className={`pm-chipq${pilih.kondisi === k ? " on" : ""}`} onClick={() => jawab(k)}>{k}</button>)}</div>
        <span className="l">Obat kemarin</span>
        <div className="pm-sp"><span className="pm-ringkas">{obatLalu}</span>
          {terakhir.obat.length > 0 && (bisaDipakai.length ? <button type="button" className="btn sm" onClick={pakaiLagi}>Pakai lagi</button> : <span className="tag t-ok">Sudah ditambahkan</span>)}</div>
      </div>
      {pilih.kondisi === "Memburuk" && <div className="pm-peringatan small">Memburuk setelah diobati: pertimbangkan rujuk (bagian 4).</div>}
    </div>
  );
}
