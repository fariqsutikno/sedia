"use client";
import { useEffect, useRef, useState } from "react";
import "../../styles/pemeriksaan.css"; // kertas surat dan gaya cetaknya dipakai bersama Pemeriksaan
import type { AksiSurat } from "../../lib/rumus/pemeriksaan";
import type { SuratData } from "../../server/pemeriksaan/surat";
import { LembarSurat } from "../pemeriksaan/LembarSurat";
import { kirim } from "./kirim";
import { Isian, Modal } from "./Modal";
import type { RiwayatWire } from "./tipe";

const kapan = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const KATA = {
  batal: { kerja: "membatalkan", tombol: "Batalkan surat", bantu: "Surat tidak dihapus. QR di cetakan lama tetap bisa dicek dan akan menampilkan \"dibatalkan\"." },
  revisi: { kerja: "menerbitkan revisi", tombol: "Terbitkan revisi", bantu: "Revisi memakai nomor yang sama dengan akhiran -R{n}. Cetakan lama tetap tercatat." },
} as const;
const PESAN_BERHASIL = { batal: "Surat dibatalkan. Tetap tersimpan; cek QR menampilkan \"dibatalkan\".", revisi: "Revisi terbit dengan nomor sama. Riwayat surat tercatat." } as const;

/** Dialog surat dari riwayat berobat (mahasiswi.md §5.6): lihat, cetak ulang, batalkan, terbitkan revisi. Hanya dibuka perawat. */
export function DialogSuratRiwayat({ nomor, r, tutup, diubah }: { nomor: string; r: RiwayatWire; tutup: () => void; diubah: (pesan: string) => void }) {
  const [surat, setSurat] = useState<SuratData | null>(null);
  const [galatMuat, setGalatMuat] = useState("");
  const [mode, setMode] = useState<"lihat" | AksiSurat>("lihat");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const isi = useRef<HTMLDivElement>(null);
  // Tombol yang ditekan hilang saat mode berganti; tanpa ini fokus jatuh ke body dan Esc berikutnya menutup laci, bukan dialog.
  useEffect(() => { if (mode === "lihat") isi.current?.querySelector<HTMLElement>(".dlg-aksi button")?.focus(); }, [mode]);
  const [muatKe, setMuatKe] = useState(0); // naik = surat dimuat ulang (setelah batal atau revisi)
  useEffect(() => {
    let batalMuat = false;
    kirim<{ surat: SuratData }>("GET", `/api/v1/pemeriksaan/surat/${r.id}`).then((j) => {
      if (batalMuat) return;
      if (j.ok) setSurat(j.isi.surat); else setGalatMuat(j.pesan);
    });
    return () => { batalMuat = true; };
  }, [r.id, muatKe]);

  const jenis = (surat?.jenis ?? r.surat?.jenis) === "RJ" ? "rujukan" : "istirahat";
  const batal = surat?.status === "batal";
  const aksi = mode === "lihat" ? null : KATA[mode];
  const bolehKirim = !!alasan.trim() && !sibuk;

  async function kirimAksi() {
    if (mode === "lihat" || !bolehKirim) return;
    setSibuk(true);
    const j = await kirim("POST", `/api/v1/mahasiswi/${encodeURIComponent(nomor)}/kunjungan/${r.id}/surat`, { aksi: mode, alasan });
    setSibuk(false);
    if (!j.ok) { setGalat(j.isian?.alasan ?? j.pesan); return; }
    diubah(PESAN_BERHASIL[mode]);
    setMode("lihat"); setAlasan(""); setGalat("");
    setMuatKe((n) => n + 1);
  }
  const kembali = () => { setMode("lihat"); setAlasan(""); setGalat(""); };

  return (
    <Modal judul={`Surat ${jenis}`} tutup={tutup} lebar={600} tanpaTutup
      kepala={surat && <span className={`tag ${batal ? "t-merah" : "t-ok"}`}>{batal ? "Dibatalkan" : surat.revisi ? `Berlaku · revisi ${surat.revisi}` : "Berlaku"}</span>}>
      <div ref={isi} className="dlg-isi">
      {galatMuat && <p className="note n-bad" role="alert">{galatMuat}</p>}
      {!surat && !galatMuat && <p className="muted">Memuat surat…</p>}
      {surat && (
        <>
          <div className="sj-bungkus"><LembarSurat s={surat} />{batal && <div className="cap-batal" aria-label="Surat ini dibatalkan">DIBATALKAN</div>}</div>
          {surat.jejak.length > 0 && (
            <details className="blok">
              <summary className="tebal">Riwayat surat ({surat.jejak.length})</summary>
              {surat.jejak.map((j, i) => (
                <div key={i} className="small pf-versi"><b>{j.apa}</b> <span className="muted">· {kapan.format(new Date(j.kapan))} · {j.oleh ?? "Sistem"}</span><div>Alasan: {j.alasan}</div></div>
              ))}
            </details>
          )}
          {aksi ? (
            <>
              <Isian label={`Alasan ${aksi.kerja} (wajib, tercatat)`} untuk="dsr-alasan" galat={galat} bantu={aksi.bantu.replace("{n}", String(surat.revisi + 1))}>
                <textarea id="dsr-alasan" autoFocus value={alasan} onChange={(e) => { setAlasan(e.target.value); setGalat(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void kirimAksi(); } }} placeholder="mis. salah tulis lama istirahat" />
              </Isian>
              {!alasan.trim() && <div className="small muted" id="dsr-sebab">Tombol aktif setelah alasan diisi.</div>}
              <div className="row" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="btn" onClick={kembali}>Batal</button>
                <button type="button" className="btn pri" disabled={!bolehKirim} aria-describedby={alasan.trim() ? undefined : "dsr-sebab"} onClick={kirimAksi}>{aksi.tombol}</button>
              </div>
            </>
          ) : (
            <div className="row dlg-aksi">
              {!batal && <button type="button" className="btn" onClick={() => setMode("batal")}>Batalkan surat</button>}
              {!batal && <button type="button" className="btn" onClick={() => setMode("revisi")}>Terbitkan revisi</button>}
              <button type="button" className="btn" onClick={tutup}>Tutup</button>
              {!batal && <button type="button" className="btn pri" onClick={() => window.print()}>Cetak ulang</button>}
            </div>
          )}
        </>
      )}
      </div>
    </Modal>
  );
}
