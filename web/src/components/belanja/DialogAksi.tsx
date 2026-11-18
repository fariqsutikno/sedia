"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { PANJANG_PIN } from "../../lib/aturanBelanja";
import { kirimAksi, toast, type HasilAksi } from "./kirim";

export type Tombol = {
  label: string; kelas?: string; nonaktif?: boolean;
  /** Mengirim aksi; `pin` terisi bila dialog meminta PIN. Mengembalikan hasil API. */
  kirim: (pin: string) => Promise<HasilAksi>;
  sukses: string;
  /** Dipanggil sesudah berhasil, sebelum dialog menutup (mis. pindah ke berkas baru). */
  sesudah?: (h: Extract<HasilAksi, { ok: true }>) => void;
};

/**
 * Dialog konfirmasi tingkat 1 dan 2 (04-fitur-tambahan.md §2): kalimat akibat, isian khusus aksi (children),
 * dan PIN bila `perluPin`. Tertutup hanya lewat tombolnya (belanja.md §3.0).
 */
export function DialogAksi({ judul, akibat, perluPin, tombol, onTutup, children }: {
  judul: string; akibat?: React.ReactNode; perluPin: boolean; tombol: Tombol[]; onTutup: () => void; children?: React.ReactNode;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const idPin = useId();
  const pinSiap = !perluPin || pin.length === PANJANG_PIN;

  async function jalankan(t: Tombol) {
    setSibuk(true);
    setGalat(null);
    const h = await t.kirim(pin);
    setSibuk(false);
    if (!h.ok) { setGalat(h.pesan); return; }
    toast(t.sukses);
    t.sesudah?.(h);
    onTutup();
    router.refresh();
  }

  return (
    <div className="modal-bg">
      <div className="modal bl-dialog" role="dialog" aria-modal="true" aria-label={judul}>
        <h2>{judul}</h2>
        {akibat && <p className="muted">{akibat}</p>}
        {children}
        {perluPin && (
          <div className="field bl-pin">
            <label htmlFor={idPin}>PIN ({PANJANG_PIN} angka)</label>
            <input id={idPin} type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={PANJANG_PIN} value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
          </div>
        )}
        {galat && <p className="note n-bad" role="alert">{galat}</p>}
        <div className="row bl-dialog-aksi">
          <button type="button" className="btn" onClick={onTutup} disabled={sibuk}>Batal</button>
          {tombol.map((t) => (
            <button key={t.label} type="button" className={`btn ${t.kelas ?? "pri"}`} disabled={sibuk || t.nonaktif || !pinSiap} onClick={() => jalankan(t)}>{t.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** `kepala` = tombol putih di kepala halaman (.hbtn), selain itu tombol biasa. */
const kelasTombol = (kepala: boolean | undefined, kecil: boolean | undefined, kelas: string) => (kepala ? "hbtn" : `btn ${kecil ? "sm" : ""} ${kelas}`);

/** Tombol yang membuka DialogAksi; isi dialog dibuat lewat `dialog(tutup)`. */
export function TombolDialog({ label, kelas = "", kecil, kepala, nonaktif, dialog }: {
  label: string; kelas?: string; kecil?: boolean; kepala?: boolean; nonaktif?: boolean; dialog: (tutup: () => void) => React.ReactNode;
}) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button type="button" className={kelasTombol(kepala, kecil, kelas)} disabled={nonaktif} onClick={() => setBuka(true)}>{label}</button>
      {buka && dialog(() => setBuka(false))}
    </>
  );
}

/** Aksi tingkat 0: langsung kirim, lalu toast dan muat ulang. */
export function TombolLangsung({ label, id, aksi, badan, sukses, kelas = "", kecil, kepala, nonaktif, sesudah }: {
  label: string; id: string; aksi: string; badan?: object; sukses?: string; kelas?: string; kecil?: boolean; kepala?: boolean; nonaktif?: boolean;
  sesudah?: (h: Extract<HasilAksi, { ok: true }>) => void;
}) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  return (
    <button type="button" className={kelasTombol(kepala, kecil, kelas)} disabled={sibuk || nonaktif} onClick={async () => {
      setSibuk(true);
      const h = await kirimAksi(id, aksi, badan);
      setSibuk(false);
      if (!h.ok) { toast(h.pesan); return; }
      if (sukses) toast(sukses);
      sesudah?.(h);
      router.refresh();
    }}>{label}</button>
  );
}
