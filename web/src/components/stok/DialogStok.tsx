"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { angka } from "../../lib/format";
import { ALASAN_SELISIH, MAKS_CATATAN, MAKS_JUMLAH_PENGAJUAN, NAMA_ALASAN, type AlasanSelisih } from "../../lib/opname";
import { edTeks } from "../../lib/rumus/opname";
import { kirimKe } from "../belanja/kirim";
import { Isian, Modal } from "../mahasiswi/Modal";

/** Satu batch yang bisa dipilih di dialog. Tanpa harga: perawat tidak melihat rupiah. */
export type BatchPilihan = { batchId: string; obatId: string; obat: string; noBatch: string; ed: string; satuan: string; jumlah: number };
export type ModeStok = "rusak" | "koreksi" | "karantina" | "kembali";

const LEBAR_DIALOG = 460;
const ALASAN_AWAL: Record<ModeStok, AlasanSelisih | null> = { rusak: "rusak", koreksi: null, karantina: "kedaluwarsa", kembali: null };
const JUDUL: Record<ModeStok, string> = { rusak: "Lapor rusak / ED", koreksi: "Koreksi jumlah", karantina: "Pindah ke karantina", kembali: "Kembalikan dari karantina" };
const PENJELASAN: Record<ModeStok, string> = {
  rusak: "Obat keluar dari stok setelah disetujui orang kedua (Keuangan).",
  koreksi: "Selisih diajukan ke Keuangan. Obat tetap boleh diberikan selama menunggu.",
  karantina: "Batch keluar dari stok yang bisa dipakai. Bisa dikembalikan kapan saja.",
  kembali: "Batch dihitung kembali sebagai stok yang bisa dipakai.",
};
const LABEL_KIRIM: Record<ModeStok, string> = { rusak: "Ajukan ke Keuangan", koreksi: "Ajukan ke Keuangan", karantina: "Pindah ke karantina", kembali: "Kembalikan ke stok" };
const ALAMAT: Record<ModeStok, string> = { rusak: "ajukan", koreksi: "ajukan", karantina: "karantina", kembali: "kembalikan" };

const bilanganBulat = (teks: string): number | null => (/^\d+$/.test(teks.trim()) ? Number(teks) : null);

/** Pesan di bawah isian jumlah, bahasa awam; null bila boleh. */
function galatJumlah(mode: ModeStok, teks: string, b: BatchPilihan | undefined): string | null {
  if (!teks.trim() || !b) return null;
  const n = bilanganBulat(teks);
  if (n === null) return "Isi dengan bilangan bulat, tanpa koma.";
  if (n > MAKS_JUMLAH_PENGAJUAN) return "Jumlahnya terlalu besar.";
  if (mode === "rusak" && n < 1) return "Isi jumlah yang rusak, minimal 1.";
  if (mode === "rusak" && n > b.jumlah) return `Tidak boleh lebih dari isi batch (${angka(b.jumlah)} ${b.satuan}).`;
  if (mode === "koreksi" && n === b.jumlah) return "Sama dengan catatan, jadi tidak ada yang perlu dikoreksi.";
  return null;
}

function kalimatSelesai(mode: ModeStok, b: BatchPilihan, jumlah: number | null): string {
  if (mode === "rusak") return `Laporan ${b.obat} batch ${b.noBatch} (${angka(jumlah ?? 0)} ${b.satuan}) diajukan ke Keuangan. Stok berkurang setelah disetujui.`;
  if (mode === "koreksi") return `Koreksi ${b.obat} batch ${b.noBatch} diajukan ke Keuangan. Sampai disetujui, stok tetap seperti catatan dan obat tetap boleh diberikan.`;
  if (mode === "karantina") return `Batch ${b.noBatch} dipindah ke karantina dan tidak ikut stok yang bisa dipakai. Bisa dikembalikan dari panel batch.`;
  return `Batch ${b.noBatch} dikembalikan ke stok.`;
}

/**
 * Dialog Lapor rusak / ED, Koreksi jumlah, Pindah ke karantina, dan Kembalikan (stok.md §3.8). Isian pertama fokus, Enter mengirim, Esc menutup.
 * Berhasil → layar "selesai" yang menyebut langkah berikutnya, bukan toast yang cepat hilang.
 */
export function DialogStok({ mode, pilihan, batchAwal, tutup, sesudah }: { mode: ModeStok; pilihan: BatchPilihan[]; batchAwal?: string; tutup: () => void; sesudah?: () => void }) {
  const router = useRouter();
  const id = useId();
  const awal = pilihan.find((b) => b.batchId === batchAwal) ?? pilihan[0];
  const [obatId, setObatId] = useState(awal?.obatId ?? "");
  const [batchId, setBatchId] = useState(awal?.batchId ?? "");
  const [jumlah, setJumlah] = useState("");
  const [alasan, setAlasan] = useState<AlasanSelisih | null>(ALASAN_AWAL[mode]);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [selesai, setSelesai] = useState<string | null>(null);

  const obatUnik = [...new Map(pilihan.map((b) => [b.obatId, b.obat])).entries()];
  const batchObat = pilihan.filter((b) => b.obatId === obatId);
  const b = pilihan.find((x) => x.batchId === batchId);
  const n = bilanganBulat(jumlah);
  const pakaiJumlah = mode === "rusak" || mode === "koreksi";
  const pakaiAlasan = mode !== "kembali";
  const galatAngka = pakaiJumlah ? galatJumlah(mode, jumlah, b) : null;
  const penghalang = !b ? "Pilih batch dulu."
    : pakaiJumlah && !jumlah.trim() ? "Isi jumlahnya dulu."
    : galatAngka ? "Perbaiki jumlahnya dulu."
    : pakaiAlasan && !alasan ? "Pilih alasan dulu."
    : null;

  const ubahObat = (nilai: string) => { setObatId(nilai); setBatchId(pilihan.find((x) => x.obatId === nilai)!.batchId); setGalat(null); };

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (penghalang || sibuk || !b) return;
    setSibuk(true); setGalat(null);
    const h = await kirimKe(`/api/v1/stok/${ALAMAT[mode]}`, {
      ...(pakaiJumlah ? { jenis: mode, jumlah: n } : {}), batch_id: b.batchId, ...(pakaiAlasan ? { alasan, catatan } : {}),
    });
    setSibuk(false);
    if (!h.ok) { setGalat(h.pesan); return; }
    setSelesai(kalimatSelesai(mode, b, n));
    sesudah?.();
    router.refresh();
  }

  if (selesai) {
    return (
      <Modal judul={JUDUL[mode]} tutup={tutup} lebar={LEBAR_DIALOG}>
        <p className="note ps-sukses" role="status">{selesai}</p>
        <div className="ps-aksi"><button type="button" className="btn pri" autoFocus onClick={tutup}>Selesai</button></div>
      </Modal>
    );
  }
  return (
    <Modal judul={JUDUL[mode]} tutup={tutup} lebar={LEBAR_DIALOG}>
      <form className="ps-dialog" onSubmit={kirim} noValidate>
        <div className="kecil mut">{PENJELASAN[mode]}</div>
        {pilihan.length === 0 && <p className="note n-warn">Tidak ada batch yang bisa dipilih.</p>}
        {obatUnik.length > 1 ? (
          <Isian label="Obat" untuk={`${id}-obat`}>
            <select id={`${id}-obat`} value={obatId} onChange={(e) => ubahObat(e.target.value)}>{obatUnik.map(([oid, nama]) => <option key={oid} value={oid}>{nama}</option>)}</select>
          </Isian>
        ) : b && <div><div className="ps-label">Obat</div><b>{b.obat}</b></div>}
        {mode === "karantina" || mode === "kembali" ? (
          b && <div><div className="ps-label">Batch</div><b>{b.noBatch}</b> <span className="mut">· ED {edTeks(b.ed)} · {angka(b.jumlah)} {b.satuan}</span></div>
        ) : (
          <Isian label="Batch" untuk={`${id}-batch`}>
            <select id={`${id}-batch`} value={batchId} onChange={(e) => { setBatchId(e.target.value); setGalat(null); }}>
              {batchObat.map((x) => <option key={x.batchId} value={x.batchId}>{x.noBatch} · ED {edTeks(x.ed)} · catatan {angka(x.jumlah)} {x.satuan}</option>)}
            </select>
          </Isian>
        )}
        {pakaiJumlah && b && (
          <Isian label={mode === "rusak" ? "Jumlah rusak" : "Jumlah yang ada di lemari sekarang"} untuk={`${id}-jumlah`} galat={galatAngka ?? undefined}
            bantu={mode === "rusak" ? `Isi batch ini ${angka(b.jumlah)} ${b.satuan}.` : `Menurut catatan ${angka(b.jumlah)} ${b.satuan}. Hitung dulu yang ada di lemari.`}>
            <div className="ps-jumlah">
              <input id={`${id}-jumlah`} type="number" inputMode="numeric" min={0} step={1} max={mode === "rusak" ? b.jumlah : MAKS_JUMLAH_PENGAJUAN} value={jumlah} aria-invalid={!!galatAngka}
                onChange={(e) => { setJumlah(e.target.value); setGalat(null); }} />
              <span className="mut">{b.satuan}</span>
            </div>
          </Isian>
        )}
        {pakaiAlasan && (
          <div className="field">
            <span className="ps-label" id={`${id}-alasan`}>Alasan</span>
            <div className="ps-pil" role="group" aria-labelledby={`${id}-alasan`}>
              {ALASAN_SELISIH.map((a) => <button key={a} type="button" className={alasan === a ? "on" : ""} aria-pressed={alasan === a} onClick={() => setAlasan(a)}>{NAMA_ALASAN[a]}</button>)}
            </div>
          </div>
        )}
        {pakaiAlasan && (
          <Isian label="Catatan (boleh kosong)" untuk={`${id}-catatan`}>
            <input id={`${id}-catatan`} type="text" value={catatan} maxLength={MAKS_CATATAN} placeholder="Mis. 1 strip basah kena bocor" onChange={(e) => setCatatan(e.target.value)} />
          </Isian>
        )}
        {galat && <p className="note n-bad" role="alert">{galat}</p>}
        <div className="ps-aksi">
          {penghalang && <span className="kecil mut ps-alasan-nonaktif">{penghalang}</span>}
          <button type="button" className="btn" onClick={tutup} disabled={sibuk}>Batal</button>
          <button type="submit" className="btn pri" disabled={!!penghalang || sibuk}>{sibuk ? "Mengirim…" : LABEL_KIRIM[mode]}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Tombol yang membuka DialogStok. `kepala` = tombol putih di hero (.hbtn). */
export function AksiStok({ mode, label, pilihan, batchAwal, kepala, kelas = "", sesudah }: {
  mode: ModeStok; label: string; pilihan: BatchPilihan[]; batchAwal?: string; kepala?: boolean; kelas?: string; sesudah?: () => void;
}) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button type="button" className={kepala ? "hbtn" : `btn sm ${kelas}`} onClick={() => setBuka(true)}>{label}</button>
      {buka && <DialogStok mode={mode} pilihan={pilihan} batchAwal={batchAwal} tutup={() => setBuka(false)} sesudah={sesudah} />}
    </>
  );
}
