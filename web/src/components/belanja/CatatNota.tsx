"use client";
import { useEffect, useRef, useState } from "react";
import { AMBANG_PIN_RUPIAH } from "../../lib/aturanBelanja";
import { MAKS_MB_FOTO } from "../../lib/aturanFotoNota";
import { rp } from "../../lib/format";
import type { BarisBelanja } from "./Belanja";
import { DialogAksi } from "./DialogAksi";
import { kirimAksi, toast } from "./kirim";
import { bacaFotoNota, muatKonteksNota, unggahFoto, type BacaanFoto, type KonteksNota } from "./notaApi";
import { bacaTempat, LAIN, PilihTempat, type Tempat } from "./PilihTempat";
import "../../styles/notaFoto.css";

type Mode = "toko" | "obat" | "foto";
type Isian = { ada: boolean; jumlah: string; harga: string; hasilBaca: boolean };
type FotoTerpilih = { kunci: string; nama: string; pratinjau: string | null };
type Proses = "diam" | "unggah" | "baca";

const MODE_LABEL: [Mode, string][] = [["toko", "Tempat beli"], ["obat", "Obat"], ["foto", "✦ Foto nota"]];
const angka = (t: string) => Number.parseInt(t, 10) || 0;
const awalIsi = (baris: BarisBelanja[]): Record<string, Isian> =>
  Object.fromEntries(baris.map((b) => [b.id, { ada: false, jumlah: String(b.qtyDisetujui), harga: String(b.harga || ""), hasilBaca: false }]));

/** Pratinjau kecil lewat data URL (CSP halaman mengizinkan data:, bukan blob:). */
const bacaPratinjau = (file: File) => new Promise<string | null>((selesai) => {
  const pembaca = new FileReader();
  pembaca.onload = () => selesai(typeof pembaca.result === "string" ? pembaca.result : null);
  pembaca.onerror = () => selesai(null);
  pembaca.readAsDataURL(file);
});

function LampirFoto({ foto, proses, galat, onPilih, onLepas }: { foto: FotoTerpilih | null; proses: Proses; galat: string | null; onPilih: (f: File) => void; onLepas: () => void }) {
  const pilih = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPilih(f); };
  return (
    <div className="bl-foto-lampir">
      {foto?.pratinjau && (
        // eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal (data URL)
        <img className="bl-foto-mini" src={foto.pratinjau} alt="" />
      )}
      <div style={{ flex: 1, minWidth: 140 }}>
        <b className="small">Foto nota</b>
        <div className="small muted">{foto ? `${foto.nama} tersimpan bersama nota.` : `Disarankan, untuk bukti laporan. JPEG, PNG, atau WebP, maksimal ${MAKS_MB_FOTO} MB.`}</div>
      </div>
      <label className="btn sm">{foto ? "Ganti dengan kamera" : "Ambil foto"}<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pilih} disabled={proses !== "diam"} /></label>
      <label className="btn sm">Pilih berkas<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pilih} disabled={proses !== "diam"} /></label>
      {foto && <button type="button" className="btn sm" onClick={onLepas} disabled={proses !== "diam"}>Lepas foto</button>}
      {proses === "unggah" && <div className="bl-sibuk" role="status">Mengunggah foto…</div>}
      {galat && <p className="note n-bad" role="alert" style={{ flexBasis: "100%" }}>{galat}</p>}
    </div>
  );
}

/** Dialog Catat nota: tiga jalan masuk (Tempat beli, Obat, ✦ Foto nota), foto nota disimpan bersama nota, ✦ membaca foto lewat layanan luar. */
export function CatatNota({ berkasId, baris, tempat, namaPembayar, tutup }: { berkasId: string; baris: BarisBelanja[]; tempat: Tempat[]; namaPembayar: string; tutup: () => void }) {
  const [mode, setMode] = useState<Mode>("toko");
  const [id, setId] = useState("");
  const [lain, setLain] = useState("");
  const [sumber, setSumber] = useState<"dana_belanja" | "talangan">("dana_belanja");
  const [isi, setIsi] = useState(() => awalIsi(baris));
  const [foto, setFoto] = useState<FotoTerpilih | null>(null);
  const [proses, setProses] = useState<Proses>("diam");
  const [galatFoto, setGalatFoto] = useState<string | null>(null);
  const [bacaan, setBacaan] = useState<BacaanFoto | null>(null);
  const [konteks, setKonteks] = useState<KonteksNota | null | undefined>(undefined);
  const pilihFoto = useRef<HTMLInputElement>(null);

  useEffect(() => { let batal = false; void muatKonteksNota().then((k) => { if (!batal) setKonteks(k); }); return () => { batal = true; }; }, []);

  const atur = (bid: string, u: Partial<Isian>) => setIsi((s) => ({ ...s, [bid]: { ...s[bid], ...u } }));
  const ubahTempat = (n: string, l: string) => { setId(n); setLain(l); };
  /** Pindah jalan mengosongkan isian (foto yang sudah diunggah tetap melekat). */
  const pindah = (m: Mode) => { setMode(m); ubahTempat("", ""); setIsi(awalIsi(baris)); setBacaan(null); setGalatFoto(null); };

  const t = bacaTempat(tempat, id, lain);
  const dicentang = baris.filter((b) => isi[b.id].ada);
  const lengkap = dicentang.every((b) => angka(isi[b.id].jumlah) > 0 && angka(isi[b.id].harga) > 0);
  const total = dicentang.reduce((s, b) => s + angka(isi[b.id].jumlah) * angka(isi[b.id].harga), 0);
  const biasaDiSini = (b: BarisBelanja) => {
    const terakhir = konteks?.tempat_terakhir[b.obatId];
    if (!terakhir || !t) return false;
    return t.pemasokId ? terakhir.pemasok_id === t.pemasokId : terakhir.nama.toLowerCase() === t.nama.toLowerCase();
  };
  const urut = mode === "toko" ? [...baris].sort((a, b) => Number(biasaDiSini(b)) - Number(biasaDiSini(a))) : baris;
  const baca = konteks === undefined ? { siap: false as const, alasan: "Memeriksa layanan baca foto…" } : konteks?.baca_foto ?? { siap: false as const, alasan: "Layanan baca foto tidak terjangkau. Isi nota manual." };

  const alasanMati = proses !== "diam" ? "Tunggu foto selesai diproses."
    : !t ? "Pilih tempat beli dulu."
      : !dicentang.length ? "Centang obat yang ada di nota."
        : !lengkap ? "Isi jumlah dan harga untuk obat yang dicentang." : undefined;

  async function bacaFoto(kunci: string) {
    setProses("baca");
    const h = await bacaFotoNota(berkasId, kunci);
    setProses("diam");
    if (!h.ok) { setGalatFoto(h.pesan); return; }
    const b = h.isi;
    setIsi(Object.fromEntries(baris.map((x) => {
      const dibaca = b.baris.find((r) => r.baris_id === x.id);
      return [x.id, dibaca
        ? { ada: true, jumlah: String(dibaca.jumlah || x.qtyDisetujui), harga: String(dibaca.harga || x.harga || ""), hasilBaca: true }
        : { ada: false, jumlah: String(x.qtyDisetujui), harga: String(x.harga || ""), hasilBaca: false }];
    })));
    if (b.tempat?.pemasok_id) ubahTempat(b.tempat.pemasok_id, "");
    else if (b.tempat) ubahTempat(LAIN, b.tempat.nama);
    setBacaan(b);
    toast("✦ Nota dibaca. Periksa angka yang ditandai hijau.");
  }

  async function terimaFile(file: File) {
    setGalatFoto(null);
    setProses("unggah");
    const [h, pratinjau] = await Promise.all([unggahFoto(file), bacaPratinjau(file)]);
    setProses("diam");
    if (!h.ok) { setGalatFoto(h.pesan); return; }
    setFoto({ kunci: h.isi.kunci, nama: file.name, pratinjau });
    if (mode === "foto" && baca.siap) await bacaFoto(h.isi.kunci);
  }

  const kirim = async (pin: string) => {
    if (!t || !dicentang.length) return { ok: false as const, pesan: alasanMati ?? "Lengkapi nota dulu." };
    return kirimAksi(berkasId, "nota", {
      tempat_beli: t.nama, pemasok_id: t.pemasokId, sumber, pin, foto_kunci: foto?.kunci,
      baris: dicentang.map((b) => ({ baris_id: b.id, jumlah: angka(isi[b.id].jumlah), harga: angka(isi[b.id].harga) })),
    });
  };

  const tabel = (
    <div className="tbl bl-nota-tbl"><table>
      <thead><tr><th><span className="sr-only">Ada di nota</span></th><th>Obat</th><th className="r">Jumlah</th><th className="r">Harga satuan</th></tr></thead>
      <tbody>{urut.map((b) => {
        const r = isi[b.id];
        return (
          <tr key={b.id} className={r.ada ? "" : "bl-baris-mati"}>
            <td><label className="bl-cek"><input type="checkbox" aria-label={`Ada di nota ${b.nama}`} checked={r.ada} onChange={(e) => atur(b.id, { ada: e.target.checked })} /></label></td>
            <td>{b.nama}{mode === "toko" && biasaDiSini(b) && <span className="tag t-biru"> biasa dibeli di sini</span>}{b.status === "dipesan" && <span className="tag t-kuning"> dipesan di {b.tempatPesan}</span>}</td>
            <td className="r"><input type="number" min={0} disabled={!r.ada} className={r.hasilBaca ? "bl-ocr" : ""} aria-label={`Jumlah ${b.nama}`} value={r.jumlah} onChange={(e) => atur(b.id, { jumlah: e.target.value, hasilBaca: false })} /></td>
            <td className="r"><input type="number" min={0} disabled={!r.ada} className={r.hasilBaca ? "bl-ocr" : ""} aria-label={`Harga ${b.nama}`} value={r.harga} onChange={(e) => atur(b.id, { harga: e.target.value, hasilBaca: false })} /></td>
          </tr>
        );
      })}
      <tr><td /><td colSpan={2}><b>Total nota</b></td><td className="r"><b>{rp(total)}</b></td></tr></tbody>
    </table></div>
  );
  const catatanTabel = <p className="small muted">Centang hanya obat yang ada di nota ini. Sisanya tetap di daftar belanja, bisa dibeli di tempat lain.</p>;
  const bagianSumber = (
    <div className="field"><label htmlFor="sumber-nota">Dibayar dari</label>
      <select id="sumber-nota" value={sumber} onChange={(e) => setSumber(e.target.value as typeof sumber)}>
        <option value="dana_belanja">Dana belanja</option><option value="talangan">Talangan {namaPembayar}</option>
      </select></div>
  );
  const lampir = <LampirFoto foto={foto} proses={proses} galat={mode === "foto" ? null : galatFoto} onPilih={terimaFile} onLepas={() => { setFoto(null); setBacaan(null); }} />;

  return (
    <DialogAksi judul="Catat nota" lebar perluPin={total >= AMBANG_PIN_RUPIAH} onTutup={tutup}
      tombol={[{ label: "Simpan nota", nonaktif: !!alasanMati, alasan: alasanMati, sukses: "Nota tercatat.", kirim }]}
      akibat="Nota yang dicatat menambah terpakai di anggaran dan tidak bisa dihapus; salah ketik diperbaiki dengan koreksi.">
      <div className="bl-nota-mulai">
        <span className="small muted">Mulai dari:</span>
        <div className="seg" role="group" aria-label="Mulai dari">
          {MODE_LABEL.map(([m, label]) => <button key={m} type="button" className={mode === m ? "on" : ""} aria-pressed={mode === m} onClick={() => pindah(m)}>{label}</button>)}
        </div>
      </div>

      {mode === "toko" && (
        <>
          <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={ubahTempat} label="1. Beli di mana?" />
          {t && <div className="field"><span className="bl-langkah">2. Obat apa saja yang ada di nota ini?</span>{tabel}{catatanTabel}</div>}
          {t && bagianSumber}
          {t && lampir}
        </>
      )}
      {mode === "obat" && (
        <>
          <div className="field"><span className="bl-langkah">1. Obat apa saja yang dibeli?</span>{tabel}{catatanTabel}</div>
          <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={ubahTempat} label="2. Dibeli di mana?" />
          {bagianSumber}
          {lampir}
        </>
      )}
      {mode === "foto" && (
        <>
          <div className="bl-foto-mulai">
            <input ref={pilihFoto} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void terimaFile(f); }} />
            <button type="button" className="btn sm" disabled={!baca.siap || proses !== "diam"} aria-describedby="alasan-baca"
              onClick={() => (foto ? void bacaFoto(foto.kunci) : pilihFoto.current?.click())}>✦ Foto nota → isi otomatis</button>
            {proses === "baca"
              ? <div className="bl-sibuk" role="status">Membaca foto…</div>
              : proses === "unggah" ? <div className="bl-sibuk" role="status">Mengunggah foto…</div>
                : <span id="alasan-baca" className="small muted">{baca.siap ? "SEDIA membaca tempat, obat, jumlah, dan harga dari foto. Anda tinggal memeriksa." : baca.alasan}</span>}
            {galatFoto && <p className="note n-bad" role="alert">{galatFoto} Isian Anda tidak berubah.</p>}
          </div>
          {foto && <LampirFoto foto={foto} proses={proses} galat={null} onPilih={terimaFile} onLepas={() => { setFoto(null); setBacaan(null); }} />}
          {!foto && !baca.siap && lampir}
          {bacaan && (
            <>
              <div className="ai small">
                Dibaca dari foto. Kotak hijau = hasil baca; periksa sebelum simpan.{bacaan.catatan_harga ? ` ${bacaan.catatan_harga}` : ""}
                {bacaan.tidak_cocok.length > 0 && <div>Tidak dicocokkan ke pengajuan ini: {bacaan.tidak_cocok.join(", ")}. Centang manual bila perlu.</div>}
                {!bacaan.baris.length && <div>Tidak ada obat di pengajuan ini yang cocok dengan isi nota. Centang manual.</div>}
              </div>
              <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={ubahTempat} label="Tempat beli" />
              {tabel}{catatanTabel}{bagianSumber}
            </>
          )}
        </>
      )}
    </DialogAksi>
  );
}
