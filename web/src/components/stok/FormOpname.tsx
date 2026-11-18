"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angka } from "../../lib/format";
import { ALASAN_SELISIH, LINGKUP_OPNAME, MAKS_CATATAN, NAMA_ALASAN, NAMA_LINGKUP, type AlasanSelisih, type LingkupOpname } from "../../lib/opname";
import { adaSelisih, edTeks, selisihBaris } from "../../lib/rumus/opname";
import { kirimKe, toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";

/** Satu batch yang harus dihitung. Tanpa harga: perawat tidak melihat rupiah. */
export type BatchHitungan = { batchId: string; obat: string; noBatch: string; ed: string; lokasi: Exclude<LingkupOpname, "semua">; satuan: string; jumlah: number };
type Hasil = { diLemari: number; alasan: AlasanSelisih | null; catatan: string };

const bulatNol = (n: number) => Math.max(0, Math.floor(n));

export function FormOpname({ batch, judul, tambahan }: { batch: BatchHitungan[]; judul: string; tambahan: boolean }) {
  const router = useRouter();
  const [lingkup, setLingkup] = useState<LingkupOpname>("semua");
  const [hasil, setHasil] = useState<Record<string, Hasil>>({});
  const [indeks, setIndeks] = useState(0);
  const [cari, setCari] = useState("");
  const [ketik, setKetik] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  const daftar = batch.filter((b) => lingkup === "semua" || b.lokasi === lingkup);
  const i = Math.min(indeks, Math.max(0, daftar.length - 1));
  const b = daftar[i];
  const pencarian = cari.trim().toLowerCase();
  const terlihat = daftar.filter((x) => !pencarian || `${x.obat} ${x.noBatch}`.toLowerCase().includes(pencarian));

  const dihitung = daftar.filter((x) => hasil[x.batchId]);
  const beda = (x: BatchHitungan) => !!hasil[x.batchId] && adaSelisih({ menurutCatatan: x.jumlah, diLemari: hasil[x.batchId].diLemari });
  const jumlahBeda = daftar.filter(beda).length;
  const tanpaAlasan = daftar.filter((x) => beda(x) && !hasil[x.batchId].alasan).length;
  const belum = daftar.length - dihitung.length;
  const siap = daftar.length > 0 && belum === 0 && tanpaAlasan === 0 && !mengirim;

  const buka = (n: number) => { setIndeks(Math.min(Math.max(0, n), daftar.length - 1)); setKetik(null); };
  const tulis = (x: BatchHitungan, diLemari: number) =>
    setHasil((h) => ({ ...h, [x.batchId]: { diLemari, alasan: diLemari === x.jumlah ? null : h[x.batchId]?.alasan ?? null, catatan: h[x.batchId]?.catatan ?? "" } }));
  const ubah = (x: BatchHitungan, teks: string) => {
    setKetik(teks);
    if (!/^\d+$/.test(teks.trim())) { setHasil((h) => Object.fromEntries(Object.entries(h).filter(([id]) => id !== x.batchId))); return; } // kosong atau bukan angka: kembali belum dihitung
    tulis(x, bulatNol(Number(teks)));
  };
  const ubahLingkup = (l: LingkupOpname) => { setLingkup(l); setIndeks(0); setKetik(null); };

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
    <section className="card op-kartu" aria-label={judul}>
      <h2>{judul}</h2>
      <p className="small muted">{tambahan ? "Opname tambahan · di luar jadwal. " : "Boleh dikerjakan lebih awal. "}Selisih disetujui Keuangan; stok berubah setelah itu.</p>
      <div className="seg" role="group" aria-label="Lingkup">
        {LINGKUP_OPNAME.map((l) => <button key={l} type="button" className={lingkup === l ? "on" : ""} aria-pressed={lingkup === l} onClick={() => ubahLingkup(l)}>{l === "semua" ? "Semua" : NAMA_LINGKUP[l]}</button>)}
      </div>
      <div className="op-kemajuan"><div className="between"><span><b>{dihitung.length}</b> dari {daftar.length} batch dihitung</span>
        {jumlahBeda > 0 ? <b className="op-kuning">{jumlahBeda} selisih</b> : <span className="muted">belum ada selisih</span>}</div>
        <progress max={Math.max(1, daftar.length)} value={dihitung.length} aria-label="Kemajuan hitung" /></div>
      <div className="op-isi">
        <div className="op-daftar">
          <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari obat atau batch…" aria-label="Cari batch" />
          <ul>{terlihat.length ? terlihat.map((x) => (
            <li key={x.batchId}><button type="button" className={x.batchId === b?.batchId ? "on" : ""} aria-current={x.batchId === b?.batchId} onClick={() => buka(daftar.indexOf(x))}>
              <span><b>{x.obat}</b><span className="small muted">{x.noBatch}{hasil[x.batchId] ? ` · ${hasil[x.batchId].diLemari}` : ""}</span></span>
              <i className={`op-titik ${!hasil[x.batchId] ? "belum" : beda(x) ? "beda" : "cocok"}`} aria-hidden="true" /></button></li>
          )) : <li className="muted">Tidak ada.</li>}</ul>
        </div>
        {b && (
          <div className="op-lembar">
            <p className="small muted">Batch {i + 1} dari {daftar.length} · {NAMA_LINGKUP[b.lokasi]}</p>
            <h3>{b.obat}</h3>
            <p className="small muted">{b.noBatch} · ED {edTeks(b.ed)}</p>
            <p className="small muted">Menurut catatan</p>
            <p className="op-besar">{angka(b.jumlah)} {b.satuan}</p>
            <p className="small muted">Yang ada di lemari</p>
            <div className="op-pencacah">
              <button type="button" className="btn" aria-label="Kurangi" onClick={() => tulis(b, bulatNol((hasil[b.batchId]?.diLemari ?? b.jumlah) - 1))}>−</button>
              <input inputMode="numeric" value={nilai} onChange={(e) => ubah(b, e.target.value)} aria-label="Jumlah di lemari" />
              <button type="button" className="btn" aria-label="Tambah" onClick={() => tulis(b, (hasil[b.batchId]?.diLemari ?? b.jumlah) + 1)}>+</button>
            </div>
            {hasil[b.batchId] && <p><span className={`tag ${sel === 0 ? "t-ok" : sel < 0 ? "t-merah" : "t-biru"}`}>{sel === 0 ? "Cocok" : sel < 0 ? `Kurang ${angka(-sel)}` : `Lebih ${angka(sel)}`}</span></p>}
            {beda(b) && (
              <div className="op-alasan"><b>Kenapa beda?</b>
                <div className="row" role="group" aria-label="Alasan selisih">{ALASAN_SELISIH.map((a) => (
                  <button key={a} type="button" className={`btn sm${hasil[b.batchId].alasan === a ? " pri" : ""}`} aria-pressed={hasil[b.batchId].alasan === a}
                    onClick={() => setHasil((h) => ({ ...h, [b.batchId]: { ...h[b.batchId], alasan: a } }))}>{NAMA_ALASAN[a]}</button>))}</div>
                <input value={hasil[b.batchId].catatan} maxLength={MAKS_CATATAN} placeholder="Catatan singkat (boleh kosong)" aria-label="Catatan singkat"
                  onChange={(e) => setHasil((h) => ({ ...h, [b.batchId]: { ...h[b.batchId], catatan: e.target.value } }))} /></div>
            )}
            <div className="row op-nav">
              <button type="button" className="btn" disabled={i === 0} onClick={() => buka(i - 1)}>‹ Sebelumnya</button>
              {!hasil[b.batchId] && <button type="button" className="btn pri" onClick={() => { tulis(b, b.jumlah); buka(i + 1); }}>✓ Cocok, lanjut</button>}
              <button type="button" className={`btn${hasil[b.batchId] ? " pri" : ""}`} disabled={i === daftar.length - 1} onClick={() => buka(i + 1)}>Berikutnya ›</button>
            </div>
          </div>
        )}
      </div>
      <div className="between op-bilah">
        <span className="small muted">{belum > 0 ? `${belum} batch belum dihitung` : tanpaAlasan > 0 ? `${tanpaAlasan} selisih belum ada alasan` : "Siap diajukan"}</span>
        <button type="button" className="btn pri" disabled={!siap} onClick={ajukan}>{jumlahBeda > 0 ? `Ajukan ${jumlahBeda} selisih ke keuangan` : "Simpan hasil opname"}</button>
      </div>
      <Toast />
    </section>
  );
}
