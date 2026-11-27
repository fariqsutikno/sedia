"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatNim, nimDariKode } from "../../lib/mahasiswi/identitas";
import { MENIT_PER_ORANG } from "../../lib/rumus/kios";
import { KameraPindai } from "../shell/KameraPindai";

type Nomor = { nomor: string; urutan: number; dipanggil: boolean; darurat: boolean; menunggu: number; sudahAda: boolean };
type Orang = { pasien_id: string; nama: string; kamar: string | null; nomor: Nomor | null };
type Layar = "awal" | "pindai" | "cari" | "konfirmasi" | "keperluan" | "nomor" | "darurat";

const KEMBALI_DETIK = 10;
const DETIK_MS = 1000;
const DIAM_KEMBALI_MS = 30_000; // layar yang ditinggalkan tidak boleh menampilkan nama orang lain terus-menerus
const KARAKTER_SEBELUM_PRODI = 4;
const NIM_MAKS = 10;
const NIM_PINDAI = 10;
const JEDA_PINDAI_MS = 100;
const SEGAR_MS = 10_000;
const STATUS_BELUM_MASUK = 401;
const STATUS_TERLALU_SERING = 429;
const GALAT_NIM = "NIM tidak ditemukan";
const GALAT_SERING = "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
const GALAT_PUTUS = "Kios belum tersambung. Coba lagi sebentar atau panggil perawat.";
const GALAT_NOMOR = "Nomor belum bisa dibuat. Coba lagi atau panggil perawat.";
const KEPERLUAN = [["Berobat", "Sakit, ingin diperiksa"], ["Kontrol", "Diminta kembali perawat"], ["Surat keterangan", "Butuh surat dari UKK"], ["Darurat", "Sesak, pingsan, nyeri hebat"]] as const;
const PAPAN = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"] as const;
const tokenCsrf = () => document.cookie.split("; ").find((c) => /^(__Host-)?sedia_csrf=/.test(c))?.split("=")[1] ?? "";

type Hasil<T> = { isi: T } | { galat: string };
/** Sesi akun perangkat habis (12 jam): muat ulang supaya server mengalihkan ke halaman masuk, bukan menampilkan galat yang menyesatkan. */
async function kirim<T>(url: string, badan: object, galatGagal: string): Promise<Hasil<T>> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": tokenCsrf() }, body: JSON.stringify(badan) });
    if (r.status === STATUS_BELUM_MASUK) { window.location.reload(); return { galat: GALAT_PUTUS }; }
    if (r.status === STATUS_TERLALU_SERING) return { galat: GALAT_SERING };
    return r.ok ? { isi: (await r.json()) as T } : { galat: galatGagal };
  } catch { return { galat: GALAT_PUTUS }; }
}
const jamTeks = () => new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(":", ".");

/** Kios ambil nomor (kios.md): tujuh layar, papan angka dan papan ketik fisik, pemindai USB (10 angka cepat + Enter), kembali otomatis. */
export function Kios({ unit, menunggu: menungguAwal }: { unit: string; menunggu: number }) {
  const [layar, setLayar] = useState<Layar>("awal");
  const [nim, setNim] = useState("");
  const [galat, setGalat] = useState("");
  const [aktivitas, setAktivitas] = useState(0);
  const [orang, setOrang] = useState<Orang | null>(null);
  const [teman, setTeman] = useState(false);
  const [nomor, setNomor] = useState<Nomor | null>(null);
  const [untuk, setUntuk] = useState("");
  const [mundur, setMundur] = useState(KEMBALI_DETIK);
  const [menunggu, setMenunggu] = useState(menungguAwal);
  const [jam, setJam] = useState(jamTeks);
  const sibuk = useRef(false);

  const awal = useCallback(() => { setLayar("awal"); setNim(""); setGalat(""); setOrang(null); setTeman(false); setNomor(null); }, []);
  useEffect(() => {
    const t = setInterval(async () => {
      setJam(jamTeks());
      const res = await fetch("/api/v1/kios/status").catch(() => null);
      if (res?.status === STATUS_BELUM_MASUK) { window.location.reload(); return; }
      const r = res?.ok ? await res.json().catch(() => null) : null;
      if (r) setMenunggu(r.menunggu);
    }, SEGAR_MS);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (layar !== "nomor" && layar !== "darurat") return;
    let sisa = KEMBALI_DETIK;
    const t = setInterval(() => { sisa -= 1; setMundur(sisa); if (sisa <= 0) awal(); }, DETIK_MS);
    return () => clearInterval(t);
  }, [layar, awal]);
  // Ditinggalkan di tengah jalan: kembali ke awal supaya nama orang tidak terpajang di layar umum.
  useEffect(() => {
    if (layar === "awal" || layar === "nomor" || layar === "darurat") return;
    const t = setTimeout(awal, DIAM_KEMBALI_MS);
    return () => clearTimeout(t);
  }, [layar, nim, aktivitas, awal]);
  useEffect(() => {
    const catat = () => setAktivitas((n) => n + 1);
    window.addEventListener("pointerdown", catat);
    return () => window.removeEventListener("pointerdown", catat);
  }, []);
  const bukaNomor = useCallback((n: Nomor, nama: string) => { setNomor(n); setUntuk(nama.split(" ")[0]); setMundur(KEMBALI_DETIK); setLayar(n.darurat ? "darurat" : "nomor"); }, []);

  const ambil = useCallback(async (o: Orang, keperluan: string, pengambil?: string) => {
    const h = await kirim<{ nomor: Nomor }>("/api/v1/kios/ambil", { pasien_id: o.pasien_id, keperluan, pengambil_id: pengambil }, GALAT_NOMOR);
    if ("galat" in h) { setGalat(h.galat); setLayar("cari"); setNim(""); return; }
    bukaNomor(h.isi.nomor, o.nama);
  }, [bukaNomor]);

  const temukan = useCallback(async (kata: string) => {
    if (sibuk.current) return;
    sibuk.current = true;
    const h = await kirim<{ orang: Orang | null }>("/api/v1/kios/cari", { nim: kata }, GALAT_NIM);
    sibuk.current = false;
    if ("galat" in h || !h.isi.orang) { setGalat("galat" in h ? h.galat : GALAT_NIM); setNim(""); setLayar("cari"); return; }
    const ketemu = h.isi.orang;
    setGalat("");
    if (ketemu.nomor) { bukaNomor(ketemu.nomor, ketemu.nama); return; }
    if (teman) { await ambil(ketemu, "Diwakilkan", orang?.pasien_id); return; }
    setOrang(ketemu); setLayar("konfirmasi");
  }, [teman, orang, ambil, bukaNomor]);

  // Papan ketik fisik di layar cari; pemindai USB (10 angka cepat lalu Enter) di layar lain.
  const penyangga = useRef<{ teks: string; waktu: number }>({ teks: "", waktu: 0 });
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (layar === "cari") {
        if (/^\d$/.test(e.key)) { setNim((n) => formatNim((n.replace(/\D/g, "") + e.key).slice(0, NIM_MAKS))); setGalat(""); }
        else if (e.key === "Backspace") setNim((n) => formatNim(n.replace(/[^0-9A-Z]/gi, "").slice(0, -1)));
        else if (e.key === "Enter") void temukan(nim);
        return;
      }
      const sekarang = Date.now();
      if (/^\d$/.test(e.key)) {
        const p = penyangga.current;
        penyangga.current = { teks: (sekarang - p.waktu <= JEDA_PINDAI_MS ? p.teks : "") + e.key, waktu: sekarang };
      } else if (e.key === "Enter") {
        const p = penyangga.current;
        if (p.teks.length === NIM_PINDAI && sekarang - p.waktu <= JEDA_PINDAI_MS) void temukan(formatNim(p.teks));
        penyangga.current = { teks: "", waktu: 0 };
      }
    };
    window.addEventListener("keydown", tombol);
    return () => window.removeEventListener("keydown", tombol);
  }, [layar, nim, temukan]);

  const tekan = (k: (typeof PAPAN)[number]) => {
    if (k === "⌫") setNim((n) => formatNim(n.replace(/[^0-9A-Z]/gi, "").slice(0, -1)));
    else if (k === "OK") void temukan(nim);
    else { setNim((n) => formatNim((n.replace(/[^0-9A-Z]/gi, "") + k).slice(0, NIM_MAKS))); setGalat(""); }
  };

  return (
    <div className="ks-kanvas">
      <header className="ks-hero"><b>{unit}</b><span>{jam} · {menunggu} menunggu</span></header>
      <section className={`ks-layar${layar === "darurat" ? " ks-darurat" : ""}`} aria-live="polite">
        {layar === "awal" && <>
          <h1>Ambil nomor antrean</h1><div className="ks-pindai">Arahkan KTM ke kamera</div>
          <button type="button" className="ks-besar pri" onClick={() => setLayar("pindai")}>Pindai KTM</button>
          <button type="button" className="ks-teks" onClick={() => { setNim(""); setTeman(false); setLayar("cari"); }}>KTM tertinggal? Ketik NIM</button>
          <p className="ks-ket">{menunggu} orang menunggu · ±{menunggu * MENIT_PER_ORANG} menit</p></>}
        {layar === "pindai" && <><h1>Memindai…</h1>
          <div className="ks-pindai ks-sapu"><KameraPindai langsung bacaAngkaKtm saatTerbaca={(kode) => void temukan(nimDariKode(kode))} /></div>
          <p className="ks-ket">Tidak terbaca? <button type="button" className="ks-teks" onClick={() => { setNim(""); setLayar("cari"); }}>Ketik NIM</button></p>
          <button type="button" className="ks-teks" onClick={awal}>Batal</button></>}
        {layar === "cari" && <>
          <h1>{teman ? "NIM teman" : "Ketik NIM"}</h1>
          <input className="ks-nim" readOnly value={nim} placeholder="2023.03.2532" aria-label="NIM" />
          {galat && <p className="ks-galat" role="alert">{galat}</p>}
          <div className="ks-papan">{PAPAN.map((k) => <button key={k} type="button" aria-label={k === "⌫" ? "Hapus" : undefined} className={k === "OK" ? "pri" : ""} onClick={() => tekan(k)}>{k}</button>)}
            <button type="button" className="ks-mb" aria-label="Kode prodi MB, Idad Lughawiy" onClick={() => { if (nim.replace(/\D/g, "").length === KARAKTER_SEBELUM_PRODI && !/[A-Z]/i.test(nim)) setNim(formatNim(`${nim.replace(/\D/g, "")}MB`)); }}>MB · Idad Lughawiy</button></div>
          <button type="button" className="ks-teks" onClick={awal}>Batal</button></>}
        {layar === "konfirmasi" && orang && <>
          <p className="ks-ket">Benar ini Anda?</p><div className="ks-nama">{orang.nama}</div><p className="ks-ket">Kamar {orang.kamar ?? "—"}</p>
          <div className="ks-baris"><button type="button" className="ks-btn" onClick={awal}>Bukan saya</button><button type="button" className="ks-btn pri" onClick={() => setLayar("keperluan")}>Ya, benar</button></div></>}
        {layar === "keperluan" && orang && <>
          <h1>Keperluan</h1>
          <div className="ks-keperluan">{KEPERLUAN.map(([k, ket]) => <button key={k} type="button" className={k === "Darurat" ? "merah" : ""} onClick={() => ambil(orang, k)}><b>{k}</b><span>{ket}</span></button>)}</div>
          <button type="button" className="ks-teks" onClick={() => { setTeman(true); setNim(""); setLayar("cari"); }}>Mengambilkan obat untuk teman</button></>}
        {layar === "nomor" && nomor && <>
          {nomor.sudahAda ? <p className="ks-kuning">Anda sudah punya nomor hari ini</p> : <h1>{teman ? `Nomor untuk ${untuk}` : "Nomor Anda"}</h1>}
          <div className="ks-karcis">{nomor.nomor}</div>
          <div className="ks-dua">{nomor.dipanggil ? <div><b>Sedang dipanggil</b><span>silakan masuk</span></div> : <><div><b>ke-{nomor.urutan}</b><span>urutan</span></div><div><b>±{nomor.urutan * MENIT_PER_ORANG} mnt</b><span>perkiraan</span></div></>}</div>
          <p className="ks-ket">Lihat layar TV. Nomor dipanggil dengan suara.</p>
          <button type="button" className="ks-btn" onClick={awal}>Selesai</button><p className="ks-hitung">Kembali otomatis dalam {Math.max(0, mundur)} detik</p></>}
        {layar === "darurat" && nomor && <>
          <h1 className="ks-merah">Perawat sudah dipanggil</h1><div className="ks-karcis ks-merah">{nomor.nomor}</div>
          <p className="ks-tegas">Ketuk pintu Ruang Periksa sekarang.<br />Tidak bisa berjalan? Minta teman memanggil.</p><p className="ks-hitung">Kembali otomatis dalam {Math.max(0, mundur)} detik</p></>}
      </section>
    </div>
  );
}
