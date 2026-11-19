"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { NamaProfil } from "../shell/LaciProfil";
import { CatatNota } from "./CatatNota";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";
import { STATUS_BELI_LABEL, STATUS_BELI_WARNA } from "./label";
import { bacaTempat, PilihTempat, type Tempat } from "./PilihTempat";

export type BarisBelanja = {
  id: string; obatId: string; nama: string; satuan: string; qtyDisetujui: number; harga: number;
  status: keyof typeof STATUS_BELI_LABEL; tempatPesan: string | null; noNota: string | null;
};

function Pesan({ b, berkasId, tempat, tutup }: { b: BarisBelanja; berkasId: string; tempat: Tempat[]; tutup: () => void }) {
  const [id, setId] = useState("");
  const [lain, setLain] = useState("");
  const t = bacaTempat(tempat, id, lain);
  return (
    <DialogAksi judul={`Pesan ${b.nama}`} perluPin={false} onTutup={tutup} akibat="Obat tidak ada di tempat langsung? Pesan supaya didatangkan."
      tombol={[{ label: "Simpan pesanan", nonaktif: !t, sukses: "Pesanan tercatat.", kirim: () => kirimAksi(berkasId, "pesan", { baris_id: b.id, tempat: t?.nama }) }]}>
      <PilihTempat tempat={tempat} nilai={id} lain={lain} onUbah={(n, l) => { setId(n); setLain(l); }} label="Dipesan di" />
    </DialogAksi>
  );
}

/** Tahap Disetujui, Keuangan: daftar belanja per obat, pesan, tidak tersedia, catat nota. */
export function Belanja({ berkasId, baris, tempat, namaPembayar, bisaKerja }: { berkasId: string; baris: BarisBelanja[]; tempat: Tempat[]; namaPembayar: string; bisaKerja: boolean }) {
  const belum = baris.filter((b) => b.status === "belum" || b.status === "dipesan");
  return (
    <div className="stack">
      {bisaKerja && <p className="small muted">Beli di apotek mana saja. Habis di satu apotek? Coba apotek lain, atau pesan supaya didatangkan.</p>}
      <div className="bl-daftar">
        {baris.map((b) => (
          <div key={b.id} className="bl-obr bl-belanja">
            <div className="bl-obr-nama"><b><NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></b>
              <div className="small muted">{b.status === "dibeli" ? b.noNota : b.status === "dipesan" ? `dipesan di ${b.tempatPesan}` : `${rp(b.harga)}/${b.satuan}`}</div></div>
            <div className="bl-uang">{b.qtyDisetujui} {b.satuan}</div>
            <span className={`tag ${STATUS_BELI_WARNA[b.status]}`}>{STATUS_BELI_LABEL[b.status]}</span>
            {bisaKerja && (b.status === "belum" || b.status === "dipesan") && (
              <div className="row">
                {b.status === "belum" && <TombolDialog kecil label="Pesan / minta didatangkan" dialog={(tutup) => <Pesan b={b} berkasId={berkasId} tempat={tempat} tutup={tutup} />} />}
                <TombolDialog kecil label="Tidak tersedia" dialog={(tutup) => (
                  <DialogAksi judul={`${b.nama} tidak tersedia`} perluPin={false} onTutup={tutup} akibat="Obat ini ditunda dan ikut pengajuan berikutnya."
                    tombol={[{ label: "Ya, tidak tersedia", sukses: `${b.nama} tidak tersedia; ikut pengajuan berikutnya.`, kirim: () => kirimAksi(berkasId, "tidak_tersedia", { baris_id: b.id }) }]} />
                )} />
              </div>
            )}
          </div>
        ))}
      </div>
      {bisaKerja && (
        <div className="bl-aksi">
          <div>{belum.length ? `${belum.length} obat belum dibeli` : "Semua sudah dibeli"}</div>
          <TombolDialog label="Catat nota" kelas="pri" nonaktif={!belum.length} dialog={(tutup) => <CatatNota berkasId={berkasId} baris={belum} tempat={tempat} namaPembayar={namaPembayar} tutup={tutup} />} />
        </div>
      )}
    </div>
  );
}
