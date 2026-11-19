"use client";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { cariHalaman } from "../../lib/halaman";
import { tumpukBaru, type IsiLaci, type JenisProfil } from "../../lib/tumpukLaci";
import { LaciKatalog } from "../katalog/LaciKatalog";
import { ProfilOrang } from "../mahasiswi/ProfilOrang";

type BukaLaci = (isi: IsiLaci, dariLaci: boolean) => void;
const KonteksLaci = createContext<{ buka: BukaLaci; tutup: () => void } | null>(null);
const DalamLaci = createContext(false);

const JUDUL_LACI: Record<JenisProfil, string> = { obat: "Obat", penyakit: "Penyakit", pemasok: "Pemasok", orang: "Profil" };
const TUJUAN: Record<JenisProfil, { halaman: string; href: (id: string) => string }> = {
  obat: { halaman: "katalog", href: (id) => `/katalog?tab=obat&pilih=${encodeURIComponent(id)}` },
  penyakit: { halaman: "katalog", href: (id) => `/katalog?tab=penyakit&pilih=${encodeURIComponent(id)}` },
  pemasok: { halaman: "katalog", href: (id) => `/katalog?tab=pemasok&pilih=${encodeURIComponent(id)}` },
  orang: { halaman: "mahasiswi", href: (id) => `/mahasiswi?buka=${encodeURIComponent(id)}` },
};

/** The one shared profile drawer. `halamanBoleh` = the user's paket pages: "Buka di ..." hides when its target page is not in it. */
export function LaciProfil({ halamanBoleh, children }: { halamanBoleh: readonly string[]; children: React.ReactNode }) {
  const [tumpuk, setTumpuk] = useState<IsiLaci[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const tutup = () => setTumpuk([]);
  useEffect(() => {
    if (!tumpuk.length) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setTumpuk([]); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [tumpuk.length]);

  const atas = tumpuk.at(-1);
  const tujuan = atas && TUJUAN[atas.jenis];
  const sudahDiTujuan = tujuan && pathname.startsWith(`/${tujuan.halaman}`);
  const tombolBuka = tujuan && !sudahDiTujuan && halamanBoleh.includes(tujuan.halaman) ? { label: `Buka di ${cariHalaman(tujuan.halaman)!.label}`, href: tujuan.href(atas.id) } : null;

  return (
    <KonteksLaci value={{ buka: (isi, dariLaci) => setTumpuk((t) => tumpukBaru(t, isi, dariLaci)), tutup }}>
      {children}
      {atas && (
        <>
          <div className="tirai" onClick={tutup} />
          <aside className="laci" role="dialog" aria-modal="true" aria-label="Profil">
            {atas.jenis !== "orang" && (
              <div className="laci-h">
                {tumpuk.length > 1 && <button onClick={() => setTumpuk((t) => t.slice(0, 1))}>‹ Kembali</button>}
                <span className="judul">{JUDUL_LACI[atas.jenis]}</span>
                {tombolBuka && <button onClick={() => { tutup(); router.push(tombolBuka.href); }}>{tombolBuka.label}</button>}
                <button className="x" aria-label="Tutup" onClick={tutup} autoFocus>✕</button>
              </div>
            )}
            <div className="laci-b">
              <DalamLaci value>
                {atas.jenis === "orang"
                  // key: laci baru untuk orang lain memuat ulang profil, bukan memakai keadaan orang sebelumnya
                  ? <ProfilOrang key={atas.id} nomor={atas.id} kembali={tumpuk.length > 1 ? () => setTumpuk((t) => t.slice(0, 1)) : undefined} bukaDi={tombolBuka ?? undefined} />
                  : <LaciKatalog key={`${atas.jenis}:${atas.id}`} jenis={atas.jenis} id={atas.id} />}
              </DalamLaci>
            </div>
          </aside>
        </>
      )}
    </KonteksLaci>
  );
}

/** A name that opens the profile drawer. Explicit on purpose: no automatic name detection in page text. */
export function NamaProfil({ jenis, id, children }: { jenis: JenisProfil; id: string; children: string }) {
  const buka = useBukaLaci();
  if (!buka) return <>{children}</>; // outside the frame (public screens): plain text
  return <button type="button" className="nama-profil" onClick={() => buka({ jenis, id, nama: children })}>{children}</button>;
}

/** Membuka laci dari komponen mana pun di dalam kerangka; null di luar kerangka. Dari dalam laci, yang baru ditumpuk. */
export function useBukaLaci(): ((isi: IsiLaci) => void) | null {
  const laci = useContext(KonteksLaci);
  const dalamLaci = useContext(DalamLaci);
  return laci ? (isi) => laci.buka(isi, dalamLaci) : null;
}
export const useTutupLaci = (): (() => void) => useContext(KonteksLaci)?.tutup ?? (() => {});
