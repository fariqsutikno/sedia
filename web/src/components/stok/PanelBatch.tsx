"use client";
import { useEffect, useState } from "react";
import { angka } from "../../lib/format";
import { NAMA_GOLONGAN } from "../../lib/katalog";
import { hariKeEd } from "../../lib/rumus/stok";
import { tglPendek } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";
import type { KartuWire } from "../../server/stok/wire"; // type only
import { AksiStok, type BatchPilihan } from "./DialogStok";
import { ED_DEKAT_HARI, edSisa, edTeks, type BarisStok } from "./kalimat";

const GALAT = "Terjadi masalah di sistem. Coba lagi sebentar lagi.";
const RIWAYAT_HARI = 7;
const RIWAYAT_MAKS = 8;
const PERSEN = 100;
const MS_HARI = 86_400_000;
const AKTIF = ["SIAP_PAKAI", "PERLU_DIPAKAI_DULU"];

/** Batch and 7-day movement for one medicine, read from the kartu-stok API (the per-row "Kartu stok" button is gone). */
const KELAS_GOLONGAN = { bebas: "t-ok", bebas_terbatas: "t-biru", keras: "t-merah" } as const;

export function PanelBatch({ obat, tutup, bisaKerjakan }: { obat: BarisStok; tutup: () => void; bisaKerjakan: boolean }) {
  const [kartu, setKartu] = useState<KartuWire | null>(null);
  const [galat, setGalat] = useState(false);
  const [versi, setVersi] = useState(0); // naik setelah dialog berhasil: muat ulang batch

  useEffect(() => {
    const ac = new AbortController();
    fetch(`/api/v1/obat/${obat.obatId}/kartu-stok`, { signal: ac.signal })
      .then(async (r) => (r.ok ? setKartu(await r.json()) : setGalat(true)))
      .catch(() => { if (!ac.signal.aborted) setGalat(true); });
    return () => ac.abort();
  }, [obat.obatId, versi]);

  const sekarang = new Date();
  const pilihanBatch = (b: KartuWire["batches"][number]): BatchPilihan => ({ batchId: b.id, obatId: obat.obatId, obat: obat.nama, noBatch: b.no_batch, ed: b.ed, satuan: obat.satuan, jumlah: Number(b.sisa) });
  const batch = (kartu?.batches ?? []).filter((b) => Number(b.sisa) > 0 || b.status === "KARANTINA");
  const pertama = batch.find((b) => AKTIF.includes(b.status));
  const bisaDipilih = batch.filter((b) => b.status !== "KARANTINA" && Number(b.sisa) > 0).map(pilihanBatch);
  const maks = Math.max(...batch.map((b) => Number(b.sisa)), 1);
  const batasRiwayat = sekarang.getTime() - RIWAYAT_HARI * MS_HARI;
  const gerak = (kartu?.baris ?? []).filter((r) => Date.parse(r.tanggal) >= batasRiwayat).reverse().slice(0, RIWAYAT_MAKS);

  return (
    <div className="st">
      <div className="sp" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <div>
          <h2><NamaProfil jenis="obat" id={obat.obatId}>{obat.nama}</NamaProfil></h2>
          <div className="row" style={{ marginTop: 4 }}>
            <span className={`tag ${KELAS_GOLONGAN[obat.golonganObat]}`}>{NAMA_GOLONGAN[obat.golonganObat]}</span>
            {obat.golongan === "oot" && <span className="tag t-kuning">OOT</span>}
            <span className="kecil mut">{[obat.rak, obat.isi || obat.satuan].filter(Boolean).join(" · ")}</span>
          </div>
        </div>
        <button className="btn sm tutup-hp" onClick={tutup}>Tutup</button>
      </div>
      <div className="kotak3">
        <div><span className="kecil mut">Sisa</span><b>{angka(obat.stok)}</b><span className="kecil mut">{obat.satuan}</span></div>
        <div><span className="kecil mut">Cukup</span><b>{Number.isFinite(obat.hariCukup) ? `±${Math.floor(obat.hariCukup)}` : "—"}</b><span className="kecil mut">hari</span></div>
        <div><span className="kecil mut">Terpakai</span><b>{angka(obat.harian)}</b><span className="kecil mut">{obat.satuan}/hari</span></div>
      </div>
      {bisaKerjakan && bisaDipilih.length > 0 && (
        <div className="ps-batch-aksi">
          <AksiStok mode="koreksi" label="Koreksi jumlah" pilihan={bisaDipilih} sesudah={() => setVersi((v) => v + 1)} />
          <AksiStok mode="rusak" label="Lapor rusak / ED" pilihan={bisaDipilih} sesudah={() => setVersi((v) => v + 1)} />
        </div>
      )}
      {obat.status === "Hampir habis" && <div className="ai"><div className="lbl">SEDIA ✦</div>Masuk usulan belanja berikutnya. Jangan tunggu belanja rutin.</div>}
      {galat && <p className="small" role="alert" style={{ color: "var(--danger)" }}>{GALAT}</p>}
      {!kartu && !galat && <p className="small mut">Memuat batch…</p>}
      {kartu && (
        <>
          <h3>Batch <span className="kecil mut">· yang kedaluwarsa duluan diambil dulu</span></h3>
          <div className="st8">
            {batch.map((b) => {
              const lewat = b.status !== "KARANTINA" && hariKeEd(b.ed, sekarang) < 0;
              const dekat = !lewat && hariKeEd(b.ed, sekarang) <= ED_DEKAT_HARI;
              return (
                <div key={b.id} className={`batch${lewat ? " lewat" : ""}${b === pertama ? " dulu" : ""}`}>
                  <div className="sp">
                    <b>{b.no_batch}</b>
                    {b.status === "KARANTINA" ? <span className="tag t-abu">Karantina</span> : lewat ? <span className="tag t-merah">Lewat ED</span> : b === pertama ? <span className="tag t-biru">Ambil dulu</span> : null}
                  </div>
                  <div className="sp">
                    <span>{angka(Number(b.sisa))} {obat.satuan}</span>
                    <span className={lewat || dekat ? "tebal" : "mut"} style={lewat ? { color: "var(--danger)" } : dekat ? { color: "var(--warning)" } : undefined}>ED {edTeks(b.ed)} · {edSisa(b.ed, sekarang)}</span>
                  </div>
                  <div className="bar"><i style={{ width: `${(Number(b.sisa) / maks) * PERSEN}%` }} /></div>
                  {bisaKerjakan && (lewat || b.status === "KARANTINA") && (
                    <div className="ps-batch-aksi">
                      {b.status === "KARANTINA"
                        ? <AksiStok mode="kembali" label="Kembalikan ke stok" pilihan={[pilihanBatch(b)]} sesudah={() => setVersi((v) => v + 1)} />
                        : <AksiStok mode="karantina" label="Pindah ke karantina" pilihan={[pilihanBatch(b)]} sesudah={() => setVersi((v) => v + 1)} />}
                    </div>
                  )}
                </div>
              );
            })}
            {batch.length === 0 && <p className="small mut">Tidak ada batch bersisa.</p>}
          </div>
          <div>
            <h3>Keluar-masuk {RIWAYAT_HARI} hari</h3>
            {gerak.map((r, i) => {
              const jml = Number(r.masuk) - Number(r.keluar);
              return (
                <div key={i} className="mini">
                  <span className="mut" style={{ width: 64, whiteSpace: "nowrap" }}>{tglPendek(r.tanggal.split("T")[0])}</span>
                  <span style={{ flex: 1 }}>{r.keterangan}</span>
                  <b style={{ color: jml > 0 ? "var(--success)" : "var(--danger)" }}>{jml > 0 ? "+" : "−"}{angka(Math.abs(jml))}</b>
                  <span className="mut" style={{ width: 72, textAlign: "right" }}>sisa {angka(Number(r.sisa))}</span>
                </div>
              );
            })}
            {gerak.length === 0 && <p className="small mut">Belum ada pergerakan stok.</p>}
          </div>
        </>
      )}
    </div>
  );
}
