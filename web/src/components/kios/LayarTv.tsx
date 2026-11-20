"use client";
import { useEffect, useRef, useState } from "react";
import { teksHijriah } from "../../lib/rumus/hijriah";
import { DENTANG_DURASI_DETIK, DENTANG_GAIN_AKHIR, DENTANG_GAIN_AWAL, DENTANG_NADA, JEDA_UCAP_MS, kalimatPanggilan, LAJU_UCAP, MENIT_PER_ORANG, RUANG_PERIKSA } from "../../lib/rumus/kios";
import { hariIni } from "../../lib/rumus/stok";
import { ZONA_KLINIK } from "../../lib/zona";
import type { Layar } from "../../server/kios/layar";

const LEBAR = 1920;
const TINGGI = 1080;
const SEGAR_MS = 3000;
const DURASI_KEDIP_MS = 3000;
const JEDA_JAM_MS = 10_000;
const GILIR_INFO_MS = 8000;
const INFO_TETAP: readonly (readonly [string, string])[] = [
  ["Jam buka", "Senin–Kamis 07.30–15.00 · Jumat 07.30–11.00"], ["Darurat", "Di luar jam buka: hubungi musyrifah asrama"],
  ["Kesehatan", "Minum air putih minimal 8 gelas sehari"], ["Kesehatan", "Demam lebih dari 3 hari? Segera periksa"],
  ["Antrean", "Dipanggil 2 kali tidak datang → dilewati"], ["Surat", "Surat keterangan sakit bisa dicek keasliannya lewat QR"],
];
const KUNCI_SUARA = "sedia-tv-suara";
const STATUS_SESI_HABIS = 401;
const jamTeks = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK }).replace(":", ".");
const tanggalTeks = (d: Date) => d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONA_KLINIK });

const bacaPreferensiSuara = () => { try { return localStorage.getItem(KUNCI_SUARA) === "1"; } catch { return false; } };
const simpanPreferensiSuara = (nyala: boolean) => { try { localStorage.setItem(KUNCI_SUARA, nyala ? "1" : "0"); } catch { /* penyimpanan diblokir: preferensi tak tersimpan */ } };

function bunyikanDentang(audio: AudioContext) {
  for (const { frekuensiHz, mulaiDetik } of DENTANG_NADA) {
    const osilator = audio.createOscillator(), gain = audio.createGain();
    osilator.frequency.value = frekuensiHz;
    osilator.connect(gain); gain.connect(audio.destination);
    const mulai = audio.currentTime + mulaiDetik;
    gain.gain.setValueAtTime(DENTANG_GAIN_AWAL, mulai);
    gain.gain.exponentialRampToValueAtTime(DENTANG_GAIN_AKHIR, mulai + DENTANG_DURASI_DETIK);
    osilator.start(mulai); osilator.stop(mulai + DENTANG_DURASI_DETIK);
  }
}

/** Layar TV antrean (antrean-tv.md): kanvas 1920×1080 diskalakan ke jendela, hanya nomor; berkedip saat ada panggilan baru. */
export function LayarTv({ awal }: { awal: Layar }) {
  const [d, setD] = useState(awal);
  const [skala, setSkala] = useState(1);
  const [sekarang, setSekarang] = useState(() => new Date());
  const [giliran, setGiliran] = useState(0);
  const [kedip, setKedip] = useState(false);
  const terakhir = useRef(`${awal.dipanggil?.nomor}:${awal.dipanggil?.kali}`);
  const [suaraNyala, setSuaraNyala] = useState(false);
  const [sudahDisentuh, setSudahDisentuh] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const timerUcap = useRef<ReturnType<typeof setTimeout>>(undefined);
  const suaraAktif = useRef(false);
  useEffect(() => { suaraAktif.current = suaraNyala && sudahDisentuh; }, [suaraNyala, sudahDisentuh]);
  // Dibaca setelah hidrasi (server tak punya localStorage) supaya HTML awal sama.
  useEffect(() => { queueMicrotask(() => setSuaraNyala(bacaPreferensiSuara())); }, []);
  useEffect(() => () => { clearTimeout(timerUcap.current); window.speechSynthesis?.cancel(); void audio.current?.close().catch(() => {}); }, []);

  // Klik adalah sentuhan pengguna yang diwajibkan peramban sebelum audio boleh berbunyi.
  const ketukSuara = () => {
    const nyala = sudahDisentuh ? !suaraNyala : true;
    try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch { /* tanpa audio: ucapan tetap dicoba */ }
    setSudahDisentuh(true); setSuaraNyala(nyala); simpanPreferensiSuara(nyala);
  };

  const umumkan = (nomor: string) => {
    try { if (audio.current) bunyikanDentang(audio.current); } catch { /* dentang gagal: lanjut ke ucapan */ }
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      clearTimeout(timerUcap.current);
      timerUcap.current = setTimeout(() => {
        try {
          const ucapan = new SpeechSynthesisUtterance(kalimatPanggilan(nomor));
          ucapan.lang = "id-ID"; ucapan.rate = LAJU_UCAP;
          ucapan.voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("id")) ?? null;
          synth.speak(ucapan);
        } catch { /* ucapan gagal: abaikan */ }
      }, JEDA_UCAP_MS);
    } catch { /* tanpa speechSynthesis */ }
  };

  useEffect(() => {
    const ukur = () => setSkala(Math.min(window.innerWidth / LEBAR, window.innerHeight / TINGGI));
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);
  useEffect(() => {
    const t = setInterval(async () => {
      const res = await fetch("/api/v1/antrean/layar").catch(() => null);
      if (res?.status === STATUS_SESI_HABIS) { window.location.reload(); return; } // server mengalihkan ke halaman masuk
      const r = await res?.json().catch(() => null);
      if (!r?.layar) return; // sambungan putus: tetap tampilkan keadaan terakhir
      const kunci = `${r.layar.dipanggil?.nomor}:${r.layar.dipanggil?.kali}`;
      if (kunci !== terakhir.current && r.layar.dipanggil) {
        setKedip(true); setTimeout(() => setKedip(false), DURASI_KEDIP_MS);
        if (suaraAktif.current) umumkan(r.layar.dipanggil.nomor);
      }
      terakhir.current = kunci;
      setD(r.layar);
    }, SEGAR_MS);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { const t = setInterval(() => setSekarang(new Date()), JEDA_JAM_MS); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => setGiliran((i) => i + 1), GILIR_INFO_MS); return () => clearInterval(t); }, []);

  const daftarInfo = d.teksJalan ? [["Info", d.teksJalan] as const, ...INFO_TETAP] : INFO_TETAP;
  const kini = d.dipanggil;
  const masuk = d.cara === "masuk";
  return (
    <div className="tv-latar">
      <div className="tv-kanvas" style={{ transform: `scale(${skala})` }}>
        <header className="tv-atas"><div className="tv-unit">{d.unit}</div>
          <div className="tv-jam"><b>{jamTeks(sekarang)}</b><span>{tanggalTeks(sekarang)}</span>{d.hijriah.tampil && <span>{teksHijriah(hariIni(sekarang), d.hijriah.geser)}</span>}</div></header>
        <div className="tv-isi">
          <section className={`tv-kini${kini?.darurat ? " tv-darurat" : ""}${kedip ? " tv-kedip" : ""}`} aria-label="Nomor dipanggil">
            <span className="tv-label">{masuk ? "Tanpa nomor antrean" : kini ? "Nomor dipanggil" : "Belum ada panggilan"}</span><b className="tv-nomor">{masuk ? "Silakan masuk" : kini?.nomor ?? "—"}</b>{kini && !masuk && <span className="tv-kapsul">{kini.inisial ? `${kini.inisial} · ` : ""}silakan ke {RUANG_PERIKSA}</span>}</section>
          <div className="tv-kanan">
            <section className="tv-kartu" aria-label="Berikutnya"><h2>Berikutnya</h2>
              {d.berikutnya.length ? d.berikutnya.map((b, i) => <div key={b.nomor} className={`tv-baris${b.darurat ? " tv-merah" : i === 0 ? " tv-pertama" : ""}`}><b>{b.nomor}</b>{b.inisial && <small>{b.inisial}</small>}{b.darurat && <small>darurat</small>}</div>) : <div className="tv-baris tv-kosong"><b>Tidak ada</b></div>}</section>
            <section className="tv-kartu tv-angka"><div><b>{d.menunggu}</b><span>masih menunggu</span></div><div><b>±{d.menunggu * MENIT_PER_ORANG}</b><span>menit tunggu</span></div></section>
          </div>
        </div>
        <footer className="tv-bawah"><span className="tv-tag">{daftarInfo[giliran % daftarInfo.length][0]}</span><span className="tv-info" key={giliran}>{daftarInfo[giliran % daftarInfo.length][1]}</span><small>Layar ini hanya menampilkan nomor</small></footer>
      </div>
      <button type="button" className="tv-suara" aria-pressed={suaraNyala && sudahDisentuh} onClick={ketukSuara}>
        {suaraNyala && !sudahDisentuh ? "Ketuk untuk menyalakan suara" : `Suara: ${suaraNyala ? "nyala" : "mati"}`}
      </button>
    </div>
  );
}
