"use client";
import { useState } from "react";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi } from "./kirim";

function DialogBatal({ berkasId, judul, diajukan, tutup }: { berkasId: string; judul: string; diajukan: boolean; tutup: () => void }) {
  const [alasan, setAlasan] = useState("");
  return (
    <DialogAksi judul="Batalkan pengajuan?" perluPin={false} onTutup={tutup}
      akibat={`"${judul}" tidak akan diproses.${diajukan ? " Keuangan tidak lagi melihatnya di antrean." : ""} Pengajuan tetap tercatat sebagai Dibatalkan; SEDIA bisa menyusun usulan baru.`}
      tombol={[{ label: "Ya, batalkan", kelas: "bl-bahaya", sukses: "Pengajuan dibatalkan.", kirim: () => kirimAksi(berkasId, "batalkan", { alasan: alasan.trim() || undefined }) }]}>
      <div className="field"><label htmlFor="batal-alasan">Alasan (boleh dikosongkan)</label>
        <input id="batal-alasan" value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="mis. salah susun, dobel dengan pengajuan lain" /></div>
    </DialogAksi>
  );
}

/** Perawat membatalkan pengajuan yang masih draf atau belum diputus keuangan. */
export function BatalkanBerkas({ berkasId, judul, tahap }: { berkasId: string; judul: string; tahap: "draf" | "diajukan" }) {
  return <TombolDialog kelas="bl-teks" label="Batalkan pengajuan" dialog={(tutup) => <DialogBatal berkasId={berkasId} judul={judul} diajukan={tahap === "diajukan"} tutup={tutup} />} />;
}
