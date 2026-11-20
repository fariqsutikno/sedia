"use client";
import { useState } from "react";
import { rp } from "../../lib/format";
import { DialogAksi, TombolDialog } from "./DialogAksi";
import { kirimAksi, toast } from "./kirim";
import { LihatFotoNota } from "./LihatFotoNota";

/** Keuangan mengganti uang perawat untuk satu nota talangan (PIN). `rincian` (kartu Talangan di Anggaran) memberi dialog bentuk prototipe Anggaran. */
export function GantiTalangan({ berkasId, notaId, nilai, pembayar, rincian }: { berkasId: string; notaId: string; nilai: number; pembayar: string; rincian?: string }) {
  const [cara, setCara] = useState<"transfer" | "tunai">("transfer");
  return (
    <>
    <LihatFotoNota notaId={notaId} />
    <TombolDialog label={`Ganti ${rp(nilai)}`} kelas="pri" dialog={(tutup) => (
      <DialogAksi kelas={rincian ? "ag-dialog" : undefined} judul={rincian ? `Ganti talangan ${rp(nilai)}` : "Ganti uang talangan"} perluPin onTutup={tutup}
        akibat={<>{rincian ?? `Mengganti ${rp(nilai)} kepada ${pembayar}. Tidak bisa dibatalkan.`} Bila nilainya di atas batas pimpinan, penggantian diteruskan ke pimpinan dulu dan uang diganti sesudah disetujui.</>}
        tombol={[{ label: rincian ? "Sudah diganti" : `Ganti ${rp(nilai)}`, sukses: `Talangan diganti. ${pembayar} diberi tahu.`, kirim: (pin) => kirimAksi(berkasId, "ganti", { nota_id: notaId, cara, pin }),
          sesudah: (h) => { if (h.tahap === "menunggu_pimpinan") toast("Di atas batas pimpinan: diteruskan ke pimpinan. Uang diganti sesudah disetujui."); } }]}>
        {rincian ? (
          <div className="field"><label htmlFor="cara-ganti">Cara mengganti</label>
            <select id="cara-ganti" value={cara} onChange={(e) => setCara(e.target.value as "transfer" | "tunai")}><option value="transfer">Transfer</option><option value="tunai">Tunai</option></select></div>
        ) : (
          <div className="radio-row" role="radiogroup" aria-label="Cara ganti">
            {(["transfer", "tunai"] as const).map((c) => <label key={c}><input type="radio" name="cara" checked={cara === c} onChange={() => setCara(c)} />{c === "transfer" ? "Transfer" : "Tunai"}</label>)}
          </div>
        )}
      </DialogAksi>
    )} />
    </>
  );
}

export function KoreksiNota({ berkasId, notaId, no, nilai }: { berkasId: string; notaId: string; no: string; nilai: number }) {
  const [benar, setBenar] = useState(String(nilai));
  const [alasan, setAlasan] = useState("");
  const angka = Number.parseInt(benar, 10);
  return (
    <TombolDialog kecil label="Koreksi nota" dialog={(tutup) => (
      <DialogAksi judul={`Koreksi nota ${no}`} perluPin onTutup={tutup}
        akibat={`Nilai sekarang ${rp(nilai)} tidak dihapus; tetap tampil. Selisih masuk anggaran sebagai baris koreksi.`}
        tombol={[{ label: "Simpan koreksi", nonaktif: !alasan.trim() || !Number.isInteger(angka) || angka < 0 || angka === nilai, sukses: "Koreksi tercatat. Nilai lama tetap terlihat.",
          kirim: (pin) => kirimAksi(berkasId, "koreksi", { nota_id: notaId, nilai: angka, alasan, pin }) }]}>
        <div className="field"><label htmlFor="nilai-benar">Nilai benar menurut nota (Rp)</label><input id="nilai-benar" type="number" min={0} value={benar} onChange={(e) => setBenar(e.target.value)} /></div>
        <div className="field"><label htmlFor="alasan-koreksi">Alasan (wajib)</label><textarea id="alasan-koreksi" rows={2} placeholder="mis. salah ketik 1 angka" value={alasan} onChange={(e) => setAlasan(e.target.value)} /></div>
      </DialogAksi>
    )} />
  );
}

const PILIHAN_BATAS: { nilai: number | null; label: string; ket: string }[] = [
  { nilai: null, label: "Tidak dibatasi", ket: "Semua talangan boleh; keuangan memeriksa sesudahnya" },
  { nilai: 100_000, label: "Rp 100.000", ket: "" }, { nilai: 250_000, label: "Rp 250.000", ket: "" }, { nilai: 500_000, label: "Rp 500.000", ket: "" },
];

/** Kapsul di kepala Belanja berisi batas talangan sekarang; tiga batas sekaligus diubah dari Anggaran. */
export function BatasTalangan({ batas }: { batas: number | null }) {
  const [pilih, setPilih] = useState<number | null>(batas);
  return (
    <TombolDialog kepala label={`Batas talangan: ${batas === null ? "tidak dibatasi" : rp(batas)}`} dialog={(tutup) => (
      <DialogAksi judul="Batas talangan tanpa persetujuan" perluPin onTutup={tutup}
        akibat="Belanja mendesak di bawah batas boleh dibayar perawat dulu, lalu diganti. Di atasnya, perawat minta persetujuan dulu."
        tombol={[{ label: "Simpan", sukses: "Batas disimpan.", kirim: (pin) => kirimAksi("baru", "batas", { batas: pilih, pin }) }]}>
        <div className="stack" role="radiogroup" aria-label="Batas talangan">
          {PILIHAN_BATAS.map((p) => (
            <label key={p.label} className={`opt${pilih === p.nilai ? " on" : ""}`}><input type="radio" name="batas" checked={pilih === p.nilai} onChange={() => setPilih(p.nilai)} /><span><b>{p.label}</b>{p.ket && <span className="small muted bl-opt-ket">{p.ket}</span>}</span></label>
          ))}
        </div>
      </DialogAksi>
    )} />
  );
}
