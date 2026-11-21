"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cocokBarcode, normalkanBarcode } from "../../lib/barcode";
import { angka } from "../../lib/format";
import { ALASAN_SELISIH, LINGKUP_OPNAME, MAKS_CATATAN, NAMA_ALASAN, NAMA_LINGKUP, type AlasanSelisih, type LingkupOpname } from "../../lib/opname";
import { adaSelisih, edTeks, selisihBaris } from "../../lib/rumus/opname";
import { kirimKe, toast } from "../belanja/kirim";
import { DialogKenalBarcode } from "../katalog/DialogKenalBarcode";
import { Ikon } from "../shell/Ikon";
import { KameraPindai } from "../shell/KameraPindai";
import { NamaProfil } from "../shell/LaciProfil";
import { Toast } from "../belanja/Toast";

/** Satu batch yang harus dihitung. Tanpa harga: perawat tidak melihat rupiah. */
export type BatchHitungan = { batchId: string; obatId: string; obat: string; noBatch: string; ed: string; lokasi: Exclude<LingkupOpname, "semua">; satuan: string; jumlah: number; barcode: string[] };
type Hasil = { diLemari: number; alasan: AlasanSelisih | null; catatan: string };

const bulatNol = (n: number) => Math.max(0, Math.floor(n));
const PERSEN = 100;

export function FormOpname({ batch, judul, tambahan, bisaTautkan }: { batch: BatchHitungan[]; judul: string; tambahan: boolean; bisaTautkan: boolean }) {
  const router = useRouter();
  const [lingkup, setLingkup] = useState<LingkupOpname>("semua");
  const [hasil, setHasil] = useState<Record<string, Hasil>>({});
  const [indeks, setIndeks] = useState(0);
  const [cari, setCari] = useState("");
  const [ketik, setKetik] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const [kamera, setKamera] = useState(false);
  const [kodeAsing, setKodeAsing] = useState<string | null>(null);
  const cariUlang = useRef<string | null>(null);

  const daftar = batch.filter((b) => lingkup === "semua" || b.lokasi === lingkup);
  const i = Math.min(indeks, Math.max(0, daftar.length - 1));
  const b = daftar[i];
  const pencarian = cari.trim().toLowerCase();
  const terlihat = daftar.filter((x) => !pencarian || `${x.obat} ${x.noBatch}`.toLowerCase().includes(pencarian) || cocokBarcode(cari, x.barcode));

  const dihitung = daftar.filter((x) => hasil[x.batchId]);
  const beda = (x: BatchHitungan) => !!hasil[x.batchId] && adaSelisih({ menurutCatatan: x.jumlah, diLemari: hasil[x.batchId].diLemari });
  const jumlahBeda = daftar.filter(beda).length;
  const tanpaAlasan = daftar.filter((x) => beda(x) && !hasil[x.batchId].alasan).length;
  const belum = daftar.length - dihitung.length;
  const siap = daftar.length > 0 && belum === 0 && tanpaAlasan === 0 && !mengirim;

  const statusTitik = (x: BatchHitungan) => (!hasil[x.batchId] ? "belum" : beda(x) ? "beda" : "cocok");
  const buka = (n: number) => { setIndeks(Math.min(Math.max(0, n), daftar.length - 1)); setKetik(null); };
  const tulis = (x: BatchHitungan, diLemari: number) =>
    setHasil((h) => ({ ...h, [x.batchId]: { diLemari, alasan: diLemari === x.jumlah ? null : h[x.batchId]?.alasan ?? null, catatan: h[x.batchId]?.catatan ?? "" } }));
  const ubah = (x: BatchHitungan, teks: string) => {
    setKetik(teks);
    if (!/^\d+$/.test(teks.trim())) { setHasil((h) => Object.fromEntries(Object.entries(h).filter(([id]) => id !== x.batchId))); return; } // kosong atau bukan angka: kembali belum dihitung
    tulis(x, bulatNol(Number(teks)));
  };
  const ubahLingkup = (l: LingkupOpname) => { setLingkup(l); setIndeks(0); setKetik(null); };

  /** Barcode sah yang tepat satu batch: buka batchnya; tak dikenal di daftar mana pun: tawarkan menautkan ke obat. */
  const cariBarcode = (kode: string) => {
    if (normalkanBarcode(kode) === null) return;
    const cocok = daftar.filter((x) => cocokBarcode(kode, x.barcode));
    if (cocok.length === 1) buka(daftar.indexOf(cocok[0]));
    else if (!batch.some((x) => cocokBarcode(kode, x.barcode))) setKodeAsing(kode.trim());
  };
  const dariKamera = (kode: string) => { setKamera(false); setCari(kode); cariBarcode(kode); };
  useEffect(() => { // sesudah tautan baru dan data segar, cari ulang kodenya
    const kode = cariUlang.current;
    cariUlang.current = null;
    if (kode) cariBarcode(kode);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya bereaksi pada data batch baru
  }, [batch]);

  const ajukan = async () => {
    setMengirim(true);
    const h = await kirimKe("/api/v1/opname/ajukan", {
      lingkup, tambahan: tambahan ? "ya" : "tidak",
      hitungan: daftar.map((x) => ({
        batch_id: x.batchId, menurut_catatan: x.jumlah, di_lemari: hasil[x.batchId].diLemari,
        alasan: beda(x) ? hasil[x.batchId].alasan : null, catatan: beda(x) ? hasil[x.batchId].catatan : "",
      })),
    });
    setMengirim(false);
    if (!h.ok) { toast(h.pesan); return; }
    toast(jumlahBeda > 0 ? `${jumlahBeda} selisih diajukan ke Keuangan. Stok berubah setelah disetujui.` : "Hasil opname disimpan. Semua cocok.");
    router.push("/stok?bagian=riwayat");
    router.refresh();
  };

  if (batch.length === 0) return <section className="card"><h2>{judul}</h2><p className="muted">Belum ada batch di lemari untuk dihitung.</p></section>;
  const nilai = b ? ketik ?? String(hasil[b.batchId]?.diLemari ?? b.jumlah) : "";
  const sel = b && hasil[b.batchId] ? selisihBaris({ menurutCatatan: b.jumlah, diLemari: hasil[b.batchId].diLemari }) : 0;

  return (
    <section className="card op-kartu st" aria-label={judul}>
      <div className="sp">
        <div><h2>{judul}</h2><div className="kecil mut">{tambahan ? "Opname tambahan · di luar jadwal. " : "Boleh dikerjakan lebih awal. "}Selisih disetujui Keuangan; stok berubah setelah itu.</div></div>
        <div className="seg op-lingkup" role="group" aria-label="Lingkup">
          {LINGKUP_OPNAME.map((l) => <button key={l} type="button" className={lingkup === l ? "on" : ""} aria-pressed={lingkup === l} onClick={() => ubahLingkup(l)}>{l === "semua" ? "Semua" : NAMA_LINGKUP[l]}</button>)}
        </div>
      </div>
      <div><div className="sp kecil"><span><b>{dihitung.length}</b> dari {daftar.length} batch dihitung</span>
        {jumlahBeda > 0 ? <b className="op-kuning">{jumlahBeda} selisih</b> : <span>belum ada selisih</span>}</div>
        <div className="op-prog" role="progressbar" aria-label="Kemajuan hitung" aria-valuemin={0} aria-valuemax={daftar.length} aria-valuenow={dihitung.length}><i style={{ width: `${(dihitung.length / Math.max(1, daftar.length)) * PERSEN}%` }} /></div></div>
      <div className="op-isi">
        <div className="op-daftar">
          <div className="op-cari"><Ikon nama="magnifying-glass" ukuran={20} className="ico" /><input type="search" value={cari} onChange={(e) => setCari(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); cariBarcode(cari); } }} placeholder="Cari obat, batch, atau barcode…" aria-label="Cari batch" autoComplete="off" /></div>
          <button type="button" className="btn sm" aria-expanded={kamera} onClick={() => setKamera((k) => !k)}>{kamera ? "Tutup kamera" : "Pindai barcode"}</button>
          {kamera && <KameraPindai langsung saatTerbaca={dariKamera} petunjuk="Arahkan barcode kemasan obat ke kamera" pesanCadangan="ketik kode" />}
          <ul>{terlihat.length ? terlihat.map((x) => (
            <li key={x.batchId}><button type="button" className={x.batchId === b?.batchId ? "on" : ""} aria-current={x.batchId === b?.batchId} onClick={() => buka(daftar.indexOf(x))}>
              <span><b>{x.obat}</b><span className="kecil mut">{x.noBatch}{hasil[x.batchId] ? ` · ${hasil[x.batchId].diLemari}` : ""}</span></span>
              <i className={`op-titik ${statusTitik(x)}`} aria-hidden="true" /></button></li>
          )) : <li className="kosong">Tidak ada.</li>}</ul>
        </div>
        {b && (
          <div className="op-lembar st">
            <div className="kecil mut">Batch {i + 1} dari {daftar.length} · {NAMA_LINGKUP[b.lokasi]}</div>
            <div><h3><NamaProfil jenis="obat" id={b.obatId}>{b.obat}</NamaProfil></h3><div className="mut">{b.noBatch} · ED {edTeks(b.ed)}</div></div>
            <div className="mut">Menurut catatan</div>
            <div className="op-besar">{angka(b.jumlah)} <span className="mut">{b.satuan}</span></div>
            <div className="st8 op-tengah"><span className="kecil mut">Yang ada di lemari</span>
              <div className="op-pencacah">
                <button type="button" aria-label="Kurangi" onClick={() => tulis(b, bulatNol((hasil[b.batchId]?.diLemari ?? b.jumlah) - 1))}>−</button>
                <input inputMode="numeric" value={nilai} onChange={(e) => ubah(b, e.target.value)} aria-label="Jumlah di lemari" />
                <button type="button" aria-label="Tambah" onClick={() => tulis(b, (hasil[b.batchId]?.diLemari ?? b.jumlah) + 1)}>+</button>
              </div>
              {hasil[b.batchId] && <span className={`tag ${sel === 0 ? "t-ok" : sel < 0 ? "t-merah" : "t-biru"}`}>{sel === 0 ? "Cocok" : sel < 0 ? `Kurang ${angka(-sel)}` : `Lebih ${angka(sel)}`}</span>}
            </div>
            {beda(b) && (
              <div className="st8 op-alasan"><b>Kenapa beda?</b>
                <div className="op-pil" role="group" aria-label="Alasan selisih">{ALASAN_SELISIH.map((a) => (
                  <button key={a} type="button" className={hasil[b.batchId].alasan === a ? "on" : ""} aria-pressed={hasil[b.batchId].alasan === a}
                    onClick={() => setHasil((h) => ({ ...h, [b.batchId]: { ...h[b.batchId], alasan: a } }))}>{NAMA_ALASAN[a]}</button>))}</div>
                <input value={hasil[b.batchId].catatan} maxLength={MAKS_CATATAN} placeholder="Catatan singkat (boleh kosong)" aria-label="Catatan singkat"
                  onChange={(e) => setHasil((h) => ({ ...h, [b.batchId]: { ...h[b.batchId], catatan: e.target.value } }))} /></div>
            )}
            <div className="row op-nav">
              <button type="button" className="btn" disabled={i === 0} onClick={() => buka(i - 1)}>‹ Sebelumnya</button>
              {!hasil[b.batchId] && <button type="button" className="btn ok" onClick={() => { tulis(b, b.jumlah); buka(i + 1); }}>✓ Cocok, lanjut</button>}
              <button type="button" className={`btn${hasil[b.batchId] ? " pri" : ""}`} disabled={i === daftar.length - 1} onClick={() => buka(i + 1)}>Berikutnya ›</button>
            </div>
            <div className="row op-titik-baris" aria-hidden="true">{daftar.map((x) => <i key={x.batchId} className={`op-titik kecil ${x.batchId === b.batchId ? "kini" : statusTitik(x)}`} />)}</div>
          </div>
        )}
      </div>
      <div className="op-aksi"><span className="kecil mut">{belum > 0 ? `${belum} batch belum dihitung` : tanpaAlasan > 0 ? `${tanpaAlasan} selisih belum ada alasan` : "Siap diajukan"}</span>
        <button type="button" className="btn pri" disabled={!siap} onClick={ajukan}>{jumlahBeda > 0 ? `Ajukan ${jumlahBeda} selisih ke keuangan` : "Simpan hasil opname"}</button></div>
      {kodeAsing && <DialogKenalBarcode kode={kodeAsing} pilihan={[...new Map(batch.map((x) => [x.obatId, { id: x.obatId, nama: x.obat }])).values()]} bolehSimpan={bisaTautkan}
        saatTertaut={() => { cariUlang.current = kodeAsing; setKodeAsing(null); router.refresh(); }} onTutup={() => setKodeAsing(null)} />}
      <Toast />
    </section>
  );
}
