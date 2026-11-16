"use client";
import { useState } from "react";
import { kirim } from "./kirim";
import { Isian, Modal } from "./Modal";
import { LABEL_STATUS, NADA_STATUS, type ProfilWire } from "./tipe";

const AKIBAT = {
  aktif: "Muncul lagi di pencarian Pemeriksaan dan kios.",
  alumni: "Tidak muncul di Pemeriksaan dan kios. Riwayat tetap tersimpan.",
  nonaktif: "Tidak muncul di Pemeriksaan dan kios selama cuti. Riwayat tetap tersimpan.",
} as const;

export function DialogStatus({ p, baru, tutup, selesai }: { p: ProfilWire; baru: keyof typeof LABEL_STATUS; tutup: () => void; selesai: (pesan: string) => void }) {
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  async function ubah() {
    setSibuk(true);
    const r = await kirim("POST", `/api/v1/mahasiswi/${encodeURIComponent(p.nomor)}/status`, { status: baru, alasan });
    setSibuk(false);
    if (r.ok) selesai(`Status ${p.nama}: ${LABEL_STATUS[baru]}. Tercatat.`);
    else setGalat(r.isian?.alasan ?? r.pesan);
  }
  return (
    <Modal judul={`Ubah status ${p.nama}?`} tutup={tutup} lebar={480}>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className={`chip ${NADA_STATUS[p.status]}`}>{LABEL_STATUS[p.status]}</span> → <span className={`chip ${NADA_STATUS[baru]}`}>{LABEL_STATUS[baru]}</span>
      </div>
      <div className="note n-info" style={{ marginBottom: 8 }}>{AKIBAT[baru]}</div>
      <Isian label="Alasan (wajib, masuk Catatan aktivitas)" untuk="ds-alasan" galat={galat}>
        <textarea id="ds-alasan" value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="mis. lulus wisuda Okt 2026 / cuti akademik semester ganjil" />
      </Isian>
      <div className="row" style={{ justifyContent: "flex-end", marginTop: 12 }}>
        <button className="btn" onClick={tutup}>Batal</button>
        <button className="btn pri" onClick={ubah} disabled={!alasan.trim() || sibuk}>Ubah status</button>
      </div>
    </Modal>
  );
}
