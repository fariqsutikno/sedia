"use client";
import { formatNpwp } from "../../lib/pengaturan";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAKS_NO_BATCH, PANJANG_ED, topengEd } from "../../lib/aturanBelanja";
import { bacaKodeKemasan, cariObatDariKode, MAKS_PANJANG_BARCODE, type BacaanKemasan } from "../../lib/barcode";
import { DialogKenalBarcode } from "../katalog/DialogKenalBarcode";
import { KameraPindai } from "../shell/KameraPindai";
import { rp } from "../../lib/format";
import { NamaProfil } from "../shell/LaciProfil";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";
import { LihatFotoNota } from "./LihatFotoNota";
import { bacaFotoLabel, perkecilFoto } from "./labelApi";
import "../../styles/notaFoto.css";

export type BarisTerima = { id: string; obatId: string; nama: string; satuan: string; qtyBeli: number };
export type NotaTerima = { id: string; no: string; tempatBeli: string; nilai: number; baris: BarisTerima[] };
export type NotaTerimaLengkap = NotaTerima & { npwpPemasok: string | null; adaFoto: boolean };
export type Pembeli = { nama: string; npwp: string | null };

export type KesiapanBacaLabel = { siap: true } | { siap: false; alasan: string };
type IsianBaris = { jumlah: string; ed: string; noBatch: string };
type CatatanBaris = { sibuk: boolean; pesan: string[] };

const PESAN_KODE_TAK_SAH = "Kode ini tidak terbaca sebagai barcode obat. Pindai ulang atau ketik kodenya.";
const YY_MULAI = 2;
const YY_AKHIR = 4;
const BB_MULAI = 5;
const BB_AKHIR = 7;

/** yyyy-mm-dd dari kemasan/label -> isian kolom ED (bb/tt). */
const edKolomDariIso = (iso: string) => `${iso.slice(BB_MULAI, BB_AKHIR)}/${iso.slice(YY_MULAI, YY_AKHIR)}`;

/** Foto label satu baris: input file kamera belakang; baca ✦ hanya mengisi usulan, tidak menyimpan. */
function TombolFotoLabel({ nama, siap, sibuk, saatFoto }: { nama: string; siap: boolean; sibuk: boolean; saatFoto: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden aria-label={`Berkas foto label ${nama}`} data-testid="foto-label-input"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) saatFoto(f); }} />
      <button type="button" className="btn sm" disabled={!siap || sibuk} aria-label={`Foto label ${nama}`} data-testid="foto-label" onClick={() => input.current?.click()}>
        {sibuk ? "Membaca…" : "Foto label"}
      </button>
    </>
  );
}

function KartuNota({ n, berkasId, barcode, bacaLabel, bolehSimpan }: {
  n: NotaTerimaLengkap; berkasId: string; barcode: Record<string, string[]>; bacaLabel: KesiapanBacaLabel; bolehSimpan: boolean;
}) {
  const router = useRouter();
  const [isi, setIsi] = useState<Record<string, IsianBaris>>(Object.fromEntries(n.baris.map((b) => [b.id, { jumlah: String(b.qtyBeli), ed: "", noBatch: "" }])));
  const [catatan, setCatatan] = useState<Record<string, CatatanBaris>>({});
  const [kodeKetik, setKodeKetik] = useState("");
  const [pesanPindai, setPesanPindai] = useState("");
  const [sorot, setSorot] = useState<string | null>(null);
  const [kameraBuka, setKameraBuka] = useState(false);
  const [takDikenal, setTakDikenal] = useState<BacaanKemasan | null>(null);
  const atur = (id: string, u: Partial<IsianBaris>) => setIsi((s) => ({ ...s, [id]: { ...s[id], ...u } }));
  const aturCatatan = (id: string, u: Partial<CatatanBaris>) => setCatatan((s) => ({ ...s, [id]: { ...(s[id] ?? { sibuk: false, pesan: [] }), ...u } }));
  const kandidat = n.baris.map((b) => ({ ...b, barcode: barcode[b.obatId] ?? [] }));
  const pilihanObat = [...new Map(n.baris.map((b) => [b.obatId, { id: b.obatId, nama: b.nama }])).values()];

  function isiDariKemasan(b: BarisTerima, bacaan: BacaanKemasan) {
    atur(b.id, { ...(bacaan.noBatch ? { noBatch: bacaan.noBatch.slice(0, MAKS_NO_BATCH) } : {}), ...(bacaan.ed ? { ed: edKolomDariIso(bacaan.ed) } : {}) });
    setSorot(b.id);
    // Barcode kemasan biasa (EAN-13) tak memuat ED: arahkan ke kolom ED, dan tawarkan Foto label sebagai pelengkap.
    const edKosong = !bacaan.ed && !isi[b.id].ed;
    setPesanPindai(edKosong ? `${b.nama} cocok. ED belum ada di barcode: ketik ED dari kemasan${bacaLabel.siap ? " atau tekan Foto label" : ""}.` : "");
    document.getElementById(edKosong ? `ed-${b.id}` : `diterima-${b.id}`)?.focus();
  }
  function cocokkan(teks: string) {
    const bacaan = bacaKodeKemasan(teks);
    setKodeKetik("");
    setKameraBuka(false);
    if (!bacaan) { setPesanPindai(PESAN_KODE_TAK_SAH); return; }
    const baris = cariObatDariKode(bacaan.kode, kandidat);
    if (baris) isiDariKemasan(baris, bacaan);
    else { setPesanPindai(""); setTakDikenal(bacaan); }
  }
  async function bacaLabelBaris(b: BarisTerima, file: File) {
    aturCatatan(b.id, { sibuk: true, pesan: [] });
    try {
      const h = await bacaFotoLabel(await perkecilFoto(file), b.obatId);
      if (!h.ok) { aturCatatan(b.id, { sibuk: false, pesan: [h.pesan] }); return; }
      atur(b.id, { ...(h.isi.noBatch ? { noBatch: h.isi.noBatch.slice(0, MAKS_NO_BATCH) } : {}), ...(h.isi.ed ? { ed: edKolomDariIso(h.isi.ed) } : {}) });
      aturCatatan(b.id, { sibuk: false, pesan: ["Terbaca dari foto. Periksa lalu perbaiki bila perlu.", ...h.isi.catatan] });
    } catch { aturCatatan(b.id, { sibuk: false, pesan: ["Foto belum bisa dibuka. Ambil ulang, atau isi manual."] }); }
  }
  const diterima = (id: string) => Number.parseInt(isi[id].jumlah, 10) || 0;
  const edKurang = n.baris.filter((b) => diterima(b.id) > 0 && isi[b.id].ed.length !== PANJANG_ED);
  const siap = edKurang.length === 0;
  return (
    <div className="card bl-toko">
      <div className="bl-toko-kepala">
        <div>
          <h3>{n.tempatBeli} · {n.no}</h3>
          <div className="small muted">{n.npwpPemasok ? `NPWP ${formatNpwp(n.npwpPemasok)}` : "NPWP pemasok belum diisi (Katalog › Pemasok)"}</div>
        </div>
        <div className="row"><span className="small muted">{rp(n.nilai)}</span><LihatFotoNota notaId={n.id} no={n.no} ada={n.adaFoto} /></div>
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (kodeKetik.trim()) cocokkan(kodeKetik); }}>
        <input type="text" autoComplete="off" maxLength={MAKS_PANJANG_BARCODE * 2} placeholder="Pindai / ketik barcode" aria-label="Pindai / ketik barcode" data-testid="kode-pindai"
          value={kodeKetik} onChange={(e) => { setKodeKetik(e.target.value); setPesanPindai(""); }} />
        <button type="button" className="btn sm" aria-expanded={kameraBuka} onClick={() => setKameraBuka((v) => !v)}>Kamera</button>
        {pesanPindai && <span className="small" role="alert">{pesanPindai}</span>}
      </form>
      {kameraBuka && <KameraPindai langsung saatTerbaca={cocokkan} petunjuk="Arahkan barcode kemasan obat ke kamera" pesanCadangan="ketik kode" />}
      {!bacaLabel.siap && <p className="small muted" role="status">Foto label belum bisa dipakai: {bacaLabel.alasan}</p>}
      {takDikenal && (
        <DialogKenalBarcode kode={takDikenal.kode} pilihan={pilihanObat} bolehSimpan={bolehSimpan} onTutup={() => setTakDikenal(null)}
          saatTertaut={(obatId) => {
            const baris = n.baris.find((b) => b.obatId === obatId);
            if (baris) isiDariKemasan(baris, takDikenal);
            setTakDikenal(null);
            router.refresh();
          }} />
      )}
      <div className="tbl bl-terima-tbl"><table>
        <thead><tr><th>Obat</th><th className="r">Di nota</th><th>Diterima</th><th>No. batch</th><th>ED</th><th>Label</th></tr></thead>
        <tbody>{n.baris.map((b) => (
          <tr key={b.id} data-testid="baris-terima" data-obat-id={b.obatId} aria-current={sorot === b.id || undefined} style={sorot === b.id ? { outline: "2px solid currentColor", outlineOffset: "-2px" } : undefined}>
            <td><NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></td><td className="r">{b.qtyBeli} {b.satuan}</td>
            <td><input id={`diterima-${b.id}`} type="number" min={0} max={b.qtyBeli} aria-label={`Diterima ${b.nama}`} value={isi[b.id].jumlah} onChange={(e) => atur(b.id, { jumlah: e.target.value })} /></td>
            <td><input type="text" maxLength={MAKS_NO_BATCH} placeholder="opsional" aria-label={`No. batch ${b.nama}`} value={isi[b.id].noBatch} onChange={(e) => atur(b.id, { noBatch: e.target.value })} /></td>
            <td><input id={`ed-${b.id}`} type="text" inputMode="numeric" placeholder="bb/tt" maxLength={PANJANG_ED} aria-label={`ED ${b.nama}`} value={isi[b.id].ed} onChange={(e) => atur(b.id, { ed: topengEd(e.target.value) })} /></td>
            <td>
              <TombolFotoLabel nama={b.nama} siap={bacaLabel.siap} sibuk={catatan[b.id]?.sibuk ?? false} saatFoto={(f) => void bacaLabelBaris(b, f)} />
              {catatan[b.id]?.pesan.map((p) => <div key={p} className="small muted" role="status">{p}</div>)}
            </td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className="bl-kanan-baris">
        {!siap && <span className="small muted" role="status">Isi ED (bulan/tahun, mis. 1228) untuk {edKurang.length <= 2 ? edKurang.map((b) => b.nama).join(" dan ") : `${edKurang.length} obat`}.</span>}
        <TombolDialog label="Terima & masukkan stok" kelas="pri" nonaktif={!siap} dialog={(tutup) => (
          <DialogAksi judul={`Terima ${n.no}`} perluPin={false} onTutup={tutup} akibat="Stok bertambah sesuai jumlah yang diterima, sebagai batch baru dengan ED yang Anda isi."
            tombol={[{ label: "Ya, terima", sukses: "Diterima. Stok bertambah.", kirim: () => kirimAksi(berkasId, "terima", {
              nota_id: n.id, baris: n.baris.map((b) => ({ baris_id: b.id, jumlah: diterima(b.id), ed: isi[b.id].ed, no_batch: isi[b.id].noBatch.trim() || undefined })),
            }) }]} />
        )} />
      </div>
    </div>
  );
}

/** Tahap Dibelanjakan, Perawat: cocokkan barang per nota, isi ED, masukkan ke stok. */
export function TerimaKlien({ berkasId, nota, pembeli, barcode, bacaLabel, bolehSimpan }: {
  berkasId: string; nota: NotaTerimaLengkap[]; pembeli: Pembeli; barcode: Record<string, string[]>; bacaLabel: KesiapanBacaLabel; bolehSimpan: boolean;
}) {
  return (
    <div className="stack">
      <p className="small muted">Yang membeli tidak menerima sendiri. Cocokkan jumlah, isi tanggal kedaluwarsa (bulan/tahun).</p>
      <p className="small muted bl-pembeli">Pembeli: {pembeli.nama} · {pembeli.npwp ? `NPWP ${formatNpwp(pembeli.npwp)}` : "NPWP lembaga belum diisi (Pengaturan › Data UKK)"}</p>
      {nota.map((n) => <KartuNota key={n.id} n={n} berkasId={berkasId} barcode={barcode} bacaLabel={bacaLabel} bolehSimpan={bolehSimpan} />)}
    </div>
  );
}
