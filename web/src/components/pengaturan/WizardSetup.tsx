"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { kirim } from "../mahasiswi/kirim";

/** `bisa` = pembaca boleh mengerjakan langkah ini; `pemegang` = siapa yang boleh, untuk pesan kunci. `isi` dirender server. */
export type LangkahWizard = { no: number; judul: string; siap: boolean; bisa: boolean; pemegang: string; isi: ReactNode };

/** Setup awal bertahap: chip langkah, Kembali, Lewati dulu, Lanjut. Status Siap/Belum dihitung server dari data; Lewati hanya soal tampilan di sini. */
export function WizardSetup({ langkah }: { langkah: LangkahWizard[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [lewat, setLewat] = useState<number[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const l = langkah[i];
  const siap = langkah.filter((x) => x.siap).length;
  const akhir = i === langkah.length - 1;
  const dilewati = (no: number) => lewat.includes(no);
  const pindah = (ke: number, tandaLewat = false) => { if (tandaLewat) setLewat((p) => [...new Set([...p, l.no])]); setI(ke); };

  async function selesai() {
    setSibuk(true);
    const r = await kirim("POST", "/api/v1/pengaturan/setup");
    setSibuk(false);
    toast(r.ok ? "Setup awal ditandai selesai. Langkah yang belum siap bisa dikerjakan nanti. Tercatat di Catatan aktivitas." : r.pesan);
    if (r.ok) router.refresh();
  }
  return (
    <div className="pg-akses">
      <div className="between"><b>{siap} dari {langkah.length} siap</b><span className="small muted">{lewat.length ? `${lewat.length} dilewati · ` : ""}Dihitung dari data yang sudah ada. Boleh lompat atau lewati dulu.</span></div>
      <progress max={langkah.length} value={siap} aria-label="Kemajuan setup" className="pg-bar" />
      <div className="pg-lgk">{langkah.map((x, k) => (
        <button key={x.no} type="button" className={k === i ? "on" : undefined} aria-current={k === i ? "step" : undefined} onClick={() => setI(k)}>
          <span className="no">{x.siap ? "✓" : dilewati(x.no) ? "–" : x.no}</span><span>{x.judul}</span></button>))}</div>
      <div className="pg-grup">
        <div className="between"><h3>{l.no}. {l.judul}</h3>
          <span className={`tag ${l.siap ? "t-ok" : dilewati(l.no) ? "t-abu" : "t-kuning"}`}>{l.siap ? "Siap" : dilewati(l.no) ? "Dilewati" : "Belum"}</span></div>
        {l.isi}
        {!l.bisa && <p className="pg-kunci">Langkah ini dikerjakan {l.pemegang}. Boleh dilewati dulu.</p>}
      </div>
      <div className="between">
        <button type="button" className="btn" disabled={i === 0} onClick={() => pindah(i - 1)}>Kembali</button>
        <div className="row">
          {!akhir && <button type="button" className="btn" onClick={() => pindah(i + 1, !l.siap)}>Lewati dulu</button>}
          {akhir ? <button type="button" className="btn pri" disabled={sibuk} onClick={selesai}>{sibuk ? "Menyimpan…" : "Selesai setup"}</button>
            : <button type="button" className="btn pri" disabled={!l.bisa || !l.siap} onClick={() => pindah(i + 1)}>Lanjut</button>}
        </div>
      </div>
      <Toast />
    </div>
  );
}
