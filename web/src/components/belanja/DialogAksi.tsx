"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PANJANG_PIN } from "../../lib/aturanBelanja";
import { kirimAksi, toast, type HasilAksi } from "./kirim";
import "../../styles/notaFoto.css";

export type Tombol = {
  label: string; kelas?: string; nonaktif?: boolean;
  /** Mengapa tombol mati, dalam kalimat awam; tampil di atas tombol selama `nonaktif`. */
  alasan?: string;
  /** Mengirim aksi; `pin` terisi bila dialog meminta PIN. Mengembalikan hasil API. */
  kirim: (pin: string) => Promise<HasilAksi>;
  sukses: string;
  /** Dipanggil sesudah berhasil, sebelum dialog menutup (mis. pindah ke berkas baru). */
  sesudah?: (h: Extract<HasilAksi, { ok: true }>) => void;
};

/**
 * Dialog konfirmasi tingkat 1 dan 2 (04-fitur-tambahan.md §2): kalimat akibat, isian khusus aksi (children),
 * dan PIN bila `perluPin`. Tertutup lewat Batal atau Esc, tidak lewat klik latar (belanja.md §3.0).
 * Fokus awal ke isian pertama; Enter di isian menjalankan tombol bila hanya ada satu; judul dan tombol tetap terlihat saat isi digulir.
 */
const ISIAN_PERTAMA = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not(:disabled), select:not(:disabled), textarea:not(:disabled)";
export function DialogAksi({ judul, akibat, perluPin, tombol, onTutup, lebar, kelas, fokusAwal = true, children }: {
  judul: string; akibat?: React.ReactNode; perluPin: boolean; tombol: Tombol[]; onTutup: () => void; lebar?: boolean; /** Kelas tambahan pada kotak dialog, untuk ukuran khusus satu halaman. */ kelas?: string; /** false = fokus ke kotak dialog, bukan isian pertama (dialog panjang yang isian pertamanya di bawah). */ fokusAwal?: boolean; children?: React.ReactNode;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const idPin = useId();
  const pinSiap = !perluPin || pin.length === PANJANG_PIN;
  const kotak = useRef<HTMLDivElement>(null);
  const alasanMati = tombol.find((t) => t.nonaktif && t.alasan)?.alasan ?? (!pinSiap ? `Masukkan PIN ${PANJANG_PIN} angka.` : null);

  useEffect(() => { ((fokusAwal ? kotak.current?.querySelector<HTMLElement>(ISIAN_PERTAMA) : null) ?? kotak.current)?.focus(); }, [fokusAwal]);

  function tekan(e: React.KeyboardEvent) {
    if (e.key === "Escape" && !sibuk) { e.stopPropagation(); onTutup(); return; }
    const sasaran = e.target as HTMLElement;
    const utama = tombol[0];
    if (e.key === "Enter" && tombol.length === 1 && sasaran.tagName === "INPUT" && (sasaran as HTMLInputElement).type !== "file" && !sibuk && !utama.nonaktif && pinSiap) {
      e.preventDefault();
      void jalankan(utama);
    }
  }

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

  // Di body, bukan di tempat tombolnya: induk bertumpuk (mis. bilah sticky) bisa menaruh dialog di bawah kepala halaman.
  return createPortal(
    <div className="modal-bg">
      <div ref={kotak} tabIndex={-1} className={`modal bl-dialog ${lebar ? "bl-lebar" : ""} ${kelas ?? ""}`} role="dialog" aria-modal="true" aria-label={judul} onKeyDown={tekan}>
        <h2>{judul}</h2>
        <div className="bl-dialog-isi">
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
        </div>
        <div className="bl-dialog-bawah">
          {alasanMati && <p className="small muted bl-alasan" role="status">{alasanMati}</p>}
          <div className="row bl-dialog-aksi">
            <button type="button" className="btn" onClick={onTutup} disabled={sibuk}>Batal</button>
            {tombol.map((t) => (
              <button key={t.label} type="button" className={`btn ${t.kelas ?? "pri"}`} disabled={sibuk || t.nonaktif || !pinSiap} onClick={() => jalankan(t)}>{sibuk ? "Menyimpan…" : t.label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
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
