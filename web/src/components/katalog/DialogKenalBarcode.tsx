"use client";
import { useState } from "react";
import { tampilBarcode } from "../../lib/barcode";
import { cocokKata } from "../../lib/katalog";
import { kirim } from "../mahasiswi/kirim";
import { Isian, Modal } from "../mahasiswi/Modal";

export const PESAN_MINTA_HAK = "Minta perawat pemegang hak stok menautkan barcode ini.";

/** Barcode hasil pindai yang belum tertaut: pilih obatnya lalu tautkan. `kode` mentah dari pemindai; server yang menormalkan. */
export function DialogKenalBarcode({ kode, pilihan, bolehSimpan, saatTertaut, onTutup }: {
  kode: string; pilihan: { id: string; nama: string }[]; bolehSimpan: boolean; saatTertaut: (obatId: string) => void; onTutup: () => void;
}) {
  const [cari, setCari] = useState("");
  const [dipilih, setDipilih] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const tampil = pilihan.filter((o) => !cari.trim() || cocokKata(cari, o.nama));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!dipilih) return;
    setSibuk(true); setGalat("");
    const r = await kirim("POST", "/api/v1/katalog/barcode/tambah", { obat_id: dipilih, kode });
    setSibuk(false);
    if (!r.ok) { setGalat(r.pesan); return; }
    saatTertaut(dipilih);
  }

  return (
    <Modal judul="Barcode belum dikenal" tutup={onTutup}>
      <form onSubmit={simpan} className="st">
        <p>Barcode <b className="kode">{tampilBarcode(kode)}</b> belum tertaut ke obat mana pun. Ini obat apa?</p>
        {bolehSimpan ? (
          <>
            <Isian label="Cari obat" untuk="kenal-barcode-cari">
              <input id="kenal-barcode-cari" type="search" autoComplete="off" value={cari} onChange={(e) => setCari(e.target.value)} />
            </Isian>
            <div className="st" role="radiogroup" aria-label="Pilih obat">
              {tampil.length ? tampil.map((o) => (
                <label key={o.id} className="row"><input type="radio" name="kenal-barcode-obat" checked={dipilih === o.id} onChange={() => { setDipilih(o.id); setGalat(""); }} />{o.nama}</label>
              )) : <p className="small muted">Tidak ada obat yang cocok.</p>}
            </div>
            {galat && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat}</span>}
          </>
        ) : <p className="note">{PESAN_MINTA_HAK}</p>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={onTutup}>{bolehSimpan ? "Batal" : "Tutup"}</button>
          {bolehSimpan && <button className="btn pri" disabled={sibuk || !dipilih}>Simpan</button>}
        </div>
      </form>
    </Modal>
  );
}
