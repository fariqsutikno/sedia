"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Ikon } from "../shell/Ikon";

const JEDA_KETIK_MS = 250;
type Param = { status: string; jenis?: string; periode?: string; q?: string; talangan?: boolean };

/** Cari, pilihan status (children), lalu dua select; URL adalah keadaannya (mengubah saringan kembali ke halaman 1). */
export function SaringBerkas({ param, tahunTersedia, bukaId, children }: { param: Param; tahunTersedia: { mulai: string; nama: string }[]; bukaId?: string; children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [teks, setTeks] = useState(param.q ?? "");
  const terkirim = useRef(param.q ?? "");
  const href = (u: Partial<Param>) => {
    const p = { ...param, ...u };
    const qs = new URLSearchParams();
    if (p.status !== "jalan") qs.set("status", p.status);
    if (p.jenis) qs.set("jenis", p.jenis);
    if (p.periode) qs.set("periode", p.periode);
    if (p.q) qs.set("q", p.q);
    if (p.talangan) qs.set("talangan", "1");
    if (bukaId) qs.set("buka", bukaId);
    return qs.size ? `${path}?${qs}` : path;
  };
  useEffect(() => {
    if (teks.trim() === terkirim.current) return;
    const t = setTimeout(() => { terkirim.current = teks.trim(); router.replace(href({ q: teks.trim() || undefined })); }, JEDA_KETIK_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya ketikan yang memulai ulang jeda
  }, [teks]);
  return (
    <>
      <div className="cari bl-cari">
        <Ikon nama="magnifying-glass" ukuran={20} className="ico" />
        <input type="search" placeholder="No. pengajuan, obat, nota, apotek…" aria-label="Cari pengajuan" id="qBerkas" value={teks} onChange={(e) => setTeks(e.target.value)} />
      </div>
      {children}
      <div className="bl-saring">
        <select aria-label="Jenis" value={param.jenis ?? ""} onChange={(e) => router.push(href({ jenis: e.target.value || undefined }))}>
          <option value="">Semua jenis</option><option value="rutin">Belanja rutin</option><option value="mendesak">Belanja mendesak</option><option value="talangan">Talangan</option>
        </select>
        <select aria-label="Tahun" value={param.periode ?? ""} onChange={(e) => router.push(href({ periode: e.target.value || undefined }))}>
          <option value="">Semua tahun</option>{tahunTersedia.map((t) => <option key={t.mulai} value={t.mulai}>{t.nama}</option>)}
        </select>
      </div>
    </>
  );
}
