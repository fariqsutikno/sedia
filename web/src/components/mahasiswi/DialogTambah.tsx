"use client";
import { useEffect, useState } from "react";
import { Ikon } from "../shell/Ikon";
import { KameraPindai } from "../shell/KameraPindai";
import { useBukaLaci } from "../shell/LaciProfil";
import { ASRAMA, DAFTAR_ALERGI, DAFTAR_HUBUNGAN, GOLONGAN_DARAH, HUBUNGAN, PRODI, formatHp, formatNim, pecahNim, rapikanNama, tanpaSapaan } from "../../lib/mahasiswi/identitas";
import { validasiMahasiswi, type InputMahasiswi } from "../../lib/mahasiswi/validasi";
import { keWire } from "../../lib/mahasiswi/wire";
import { AWALAN_KARTU } from "./kartuBerobat";
import { kirim } from "./kirim";
import { Isian, Modal } from "./Modal";

const TAHUN_PILIHAN = 6; // tahun ini dan lima sebelumnya
type Ya = "" | "ya" | "tidak";
type Jawab = "" | "tidak" | "ada";
const daftarDari = (teks: string) => [...new Set(teks.split(",").map((s) => s.trim()).filter(Boolean))];

const LANGKAH = ["Identitas", "Tempat tinggal", "Kesehatan", "Kontak"] as const;
const LANGKAH_AKHIR = LANGKAH.length;
const LANGKAH_KESEHATAN = 3;
const LANGKAH_KONTAK = LANGKAH_AKHIR;
/** Galat milik langkah mana: menentukan ke mana "Lanjut" dan "Ke isian pertama" mengarahkan. */
const langkahDari = (kunci: string): number =>
  kunci === "hp" || kunci.startsWith("wali") ? LANGKAH_KONTAK : ["alergi", "kondisiKronis", "golonganDarah"].includes(kunci) ? LANGKAH_KESEHATAN : ["diAsrama", "asrama", "kamar", "alamat"].includes(kunci) ? 2 : 1;
const idIsian = (kunci: string) => `t-${kunci.startsWith("wali") ? kunci.replace("wali.0.", "wali-") : kunci}`;

type Form = { nim: string; nama: string; tanggalLahir: string; tempatLahir: string; prodi: string; angkatan: string; diAsrama: boolean; asrama: string; kamar: string; alamat: string; hp: string; golonganDarah: string };
const AWAL: Form = { nim: "", nama: "", tanggalLahir: "", tempatLahir: "", prodi: PRODI[0].nama, angkatan: "", diAsrama: true, asrama: ASRAMA[0].nama, kamar: "", alamat: "", hp: "", golonganDarah: "" };

/** Tambah pasien dengan validasi §8.1 langsung di browser; server memeriksa ulang dengan aturan yang sama. */
export function DialogTambah({ tutup, selesai }: { tutup: () => void; selesai: (nomor: string, nama: string) => void }) {
  const buka = useBukaLaci();
  const [sekarang] = useState(() => new Date());
  const tahunIni = sekarang.getFullYear();
  const [f, setF] = useState<Form>({ ...AWAL, angkatan: String(tahunIni) });
  const [alergi, setAlergi] = useState<{ pilih: Jawab; teks: string }>({ pilih: "", teks: "" });
  const [kronis, setKronis] = useState<{ pilih: Jawab; teks: string }>({ pilih: "", teks: "" });
  const [wali, setWali] = useState({ hubungan: "Ibu", nama: "", hp: "", setuju: "" as Ya });
  const [disentuh, setDisentuh] = useState<Set<string>>(new Set());
  const [kamera, setKamera] = useState(false);
  const [dicek, setDicek] = useState<{ nim: string; nomor: string; nama: string } | null>(null);
  const kembar = dicek?.nim === f.nim ? dicek : null; // hasil cek untuk NIM lain sudah usang
  const [galatServer, setGalatServer] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [langkah, setLangkah] = useState(1);
  const [tercapai, setTercapai] = useState(1);

  const set = <K extends keyof typeof AWAL>(k: K, v: (typeof AWAL)[K]) => setF((x) => ({ ...x, [k]: v }));
  const sentuh = (k: string) => setDisentuh((s) => new Set(s).add(k));
  const dalamBentuk = (d: { pilih: Jawab; teks: string }) => (d.pilih === "tidak" ? [] : d.pilih === "ada" && daftarDari(d.teks).length ? daftarDari(d.teks) : null);

  const masukan: InputMahasiswi = {
    nim: f.nim, nama: rapikanNama(f.nama), tanggalLahir: f.tanggalLahir, tempatLahir: f.tempatLahir, prodi: f.prodi, angkatan: Number(f.angkatan) || null,
    diAsrama: f.diAsrama, asrama: f.asrama, kamar: f.kamar.toUpperCase(), alamat: f.alamat, hp: f.hp, golonganDarah: f.golonganDarah,
    alergi: dalamBentuk(alergi), kondisiKronis: dalamBentuk(kronis),
    wali: [{ hubungan: wali.hubungan, nama: tanpaSapaan(wali.nama), hp: wali.hp, setujuDikabari: wali.setuju === "" ? null : wali.setuju === "ya" }],
  };
  // Galat form memakai kunci `wali.0.x`; di sini wali hanya satu.
  const galatBentuk = validasiMahasiswi(masukan, sekarang);
  const galat = { ...galatBentuk, ...galatServer };
  const urutan = Object.keys(galat);
  const sah = urutan.length === 0 && !kembar;
  const tampilGalat = (k: string) => (disentuh.has(k) ? galat[k] : galatServer[k]);

  // NIM kembar: dicek ke server begitu bentuknya sah (mahasiswi.md §5.3).
  useEffect(() => {
    if (!pecahNim(f.nim)) return;
    let batal = false;
    kirim<{ nomor: string; nama: string }>("GET", `/api/v1/mahasiswi/${encodeURIComponent(f.nim)}`).then((r) => { if (!batal) setDicek(r.ok ? { nim: f.nim, ...r.isi } : null); });
    return () => { batal = true; };
  }, [f.nim]);

  function ubahNim(v: string) {
    const nim = formatNim(v);
    const p = pecahNim(nim);
    setF((x) => ({ ...x, nim, ...(p ? { prodi: p.prodi.nama, angkatan: String(p.angkatan) } : {}) })); // terisi dari NIM begitu sah
    setGalatServer({});
  }
  const galatDi = (n: number) => urutan.filter((k) => langkahDari(k) === n);
  const tertahan = (n: number) => galatDi(n).length > 0 || (n === 1 && !!kembar);
  function ke(n: number, kunci?: string) {
    setLangkah(n); setTercapai((t) => Math.max(t, n));
    if (kunci) setTimeout(() => document.getElementById(idIsian(kunci))?.focus(), 0); // tunggu langkah tujuan tampil
  }
  function lanjut() {
    if (tertahan(langkah)) { setDisentuh((s) => new Set([...s, ...galatDi(langkah)])); const k = galatDi(langkah)[0] ?? "nim"; document.getElementById(idIsian(k))?.focus(); return; }
    ke(langkah + 1);
  }
  function keIsianPertama() {
    const k = urutan[0] ?? "nim";
    setDisentuh(new Set(urutan));
    ke(langkahDari(k), k);
  }
  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (langkah < LANGKAH_AKHIR) return lanjut();
    if (!sah) return keIsianPertama();
    setSibuk(true); setPesan("");
    const r = await kirim<{ nomor: string }>("POST", "/api/v1/mahasiswi", keWire(masukan));
    setSibuk(false);
    if (r.ok) { selesai(r.isi.nomor, masukan.nama); return; }
    setPesan(r.pesan);
    if (r.isian) { setGalatServer(r.isian); const k = Object.keys(r.isian)[0]; if (k) ke(langkahDari(k), k); }
  }

  const teks = (k: keyof typeof AWAL, label: string, o: { tipe?: string; bantu?: string; ubah?: (v: string) => void; ph?: string } = {}) => (
    <Isian label={label} untuk={`t-${k}`} galat={tampilGalat(k)} bantu={o.bantu}>
      <input id={`t-${k}`} type={o.tipe ?? "text"} value={f[k] as string} placeholder={o.ph} aria-invalid={!!tampilGalat(k)}
        onChange={(e) => (o.ubah ?? ((v: string) => set(k, v as never)))(e.target.value)} onBlur={() => sentuh(k)} />
    </Isian>
  );
  const jawaban = (nama: string, label: string, d: { pilih: Jawab; teks: string }, setD: (v: { pilih: Jawab; teks: string }) => void, k: string, saran?: string[]) => (
    <fieldset className="fm-tanya">
      <legend className="small muted">{label}</legend>
      <div className="radio-row">
        {([["tidak", "Tidak ada"], ["ada", "Ada"]] as const).map(([v, l]) => (
          <label key={v}><input id={d.pilih !== "ada" && v === "tidak" ? `t-${k}` : undefined} type="radio" name={nama} checked={d.pilih === v} onChange={() => { setD({ ...d, pilih: v }); sentuh(k); }} /> {l}</label>
        ))}
      </div>
      {d.pilih === "ada" && <input id={`t-${k}`} type="text" list={saran ? `${nama}-s` : undefined} placeholder="pisahkan dengan koma" value={d.teks} onChange={(e) => setD({ ...d, teks: e.target.value })} onBlur={() => sentuh(k)} />}
      {saran && <datalist id={`${nama}-s`}>{saran.map((s) => <option key={s} value={s} />)}</datalist>}
      {tampilGalat(k) && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{tampilGalat(k)}</span>}
    </fieldset>
  );
  
  const sisa = urutan.length + (kembar ? 1 : 0);
  return (
    <Modal judul="Tambah pasien" tutup={tutup} lebar={640} tanpaTutup>
      <form onSubmit={simpan} noValidate className="fm">
        <ol className="fm-langkah" aria-label="Langkah pengisian">
          {LANGKAH.map((nama, i) => {
            const n = i + 1;
            const tanda = n < langkah ? (tertahan(n) ? "!" : "✓") : n;
            return (
              <li key={nama}>
                <button type="button" className="fm-lg" aria-current={n === langkah ? "step" : undefined} data-selesai={n < langkah && !tertahan(n)} data-galat={n < langkah && tertahan(n)}
                  disabled={n > tercapai} onClick={() => ke(n)}>
                  <span className="fm-no" aria-hidden>{tanda}</span><span className="fm-nama">{nama}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {langkah === 1 && (
          <fieldset className="fm-seksi">
            <legend>Langkah 1 dari {LANGKAH_AKHIR} · Identitas</legend>
            <p className="small muted" style={{ margin: 0 }}>Biasanya lewat impor tiap semester. Ini untuk yang belum ada di data akademik.</p>
            <div className="row" style={{ alignItems: "flex-end" }}>
              <div style={{ flex: 1 }}>{teks("nim", "NIM", { ph: "2026.03.4001", ubah: ubahNim, bantu: "Format tahun masuk.kode prodi.nomor urut. Prodi dan angkatan terisi dari NIM." })}</div>
              <button type="button" className="btn" aria-expanded={kamera} onClick={() => setKamera((k) => !k)} title="Pindai KTM dengan kamera, atau arahkan pemindai USB lalu kodenya masuk ke kolom NIM"><Ikon nama="scan" ukuran={18} /> {kamera ? "Tutup kamera" : "Pindai KTM"}</button>
            </div>
            {kamera && <KameraPindai langsung saatTerbaca={(kode) => { ubahNim(kode.replace(new RegExp(`^${AWALAN_KARTU}`, "i"), "")); setKamera(false); document.getElementById("t-nama")?.focus(); }} />}
            {kembar && (
              <p className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700, margin: 0 }}>
                NIM sudah dipakai {kembar.nama}. <button type="button" className="btn sm ghost" onClick={() => { tutup(); buka?.({ jenis: "orang", id: kembar.nomor, nama: kembar.nama }); }}>Buka profilnya</button>
              </p>
            )}
            {teks("nama", "Nama lengkap", { bantu: "Tanpa gelar atau sapaan." })}
            <div className="fm-dua">
              {teks("tanggalLahir", "Tanggal lahir", { tipe: "date" })}{teks("tempatLahir", "Tempat lahir (disarankan)")}
            </div>
            <div className="fm-dua">
              <Isian label="Program studi" untuk="t-prodi" galat={tampilGalat("prodi")}>
                <select id="t-prodi" value={f.prodi} onChange={(e) => set("prodi", e.target.value)} onBlur={() => sentuh("prodi")}>{PRODI.map((p) => <option key={p.kode}>{p.nama}</option>)}</select>
              </Isian>
              <Isian label="Angkatan" untuk="t-angkatan" galat={tampilGalat("angkatan")}>
                <select id="t-angkatan" value={f.angkatan} onChange={(e) => set("angkatan", e.target.value)} onBlur={() => sentuh("angkatan")}>
                  {Array.from({ length: TAHUN_PILIHAN }, (_, i) => tahunIni - i).map((t) => <option key={t}>{t}</option>)}
                </select>
              </Isian>
            </div>
          </fieldset>
        )}

        {langkah === 2 && (
          <fieldset className="fm-seksi">
            <legend>Langkah 2 dari {LANGKAH_AKHIR} · Tempat tinggal</legend>
            <label className="fm-cek"><input type="checkbox" checked={f.diAsrama} onChange={(e) => set("diAsrama", e.target.checked)} /> Tinggal di asrama</label>
            {f.diAsrama && (
              <div className="fm-dua">
                <Isian label="Asrama" untuk="t-asrama" galat={tampilGalat("asrama")}>
                  <select id="t-asrama" value={f.asrama} onChange={(e) => set("asrama", e.target.value)}>{ASRAMA.map((a) => <option key={a.huruf}>{a.nama}</option>)}</select>
                </Isian>
                {teks("kamar", "Kamar", { ph: "mis. B-12" })}
              </div>
            )}
            {teks("alamat", "Alamat asal (disarankan)", { ph: "Jl. …, Kec. …, Kab. …" })}
          </fieldset>
        )}

        {langkah === LANGKAH_KESEHATAN && (
          <fieldset className="fm-seksi">
            <legend>Langkah 3 dari {LANGKAH_AKHIR} · Kesehatan</legend>
            {jawaban("alergi", "Alergi obat", alergi, setAlergi, "alergi", DAFTAR_ALERGI)}
            {jawaban("kronis", "Kondisi kronis", kronis, setKronis, "kondisiKronis")}
            <Isian label="Golongan darah (disarankan)" untuk="t-golonganDarah">
              <select id="t-golonganDarah" value={f.golonganDarah} onChange={(e) => set("golonganDarah", e.target.value)}><option value="">—</option>{GOLONGAN_DARAH.map((g) => <option key={g}>{g}</option>)}</select>
            </Isian>
          </fieldset>
        )}

        {langkah === LANGKAH_KONTAK && (
          <fieldset className="fm-seksi">
            <legend>Langkah 4 dari {LANGKAH_AKHIR} · Kontak</legend>
            {teks("hp", "HP pasien", { tipe: "tel", ph: "08xx-xxxx-xxxx", ubah: (v) => set("hp", formatHp(v)) })}
            <div className="fm-dua">
              <Isian label="Hubungan wali" untuk="t-wali-hubungan" galat={tampilGalat("wali.0.hubungan")}>
                <select id="t-wali-hubungan" value={wali.hubungan} onChange={(e) => setWali({ ...wali, hubungan: e.target.value })}>{DAFTAR_HUBUNGAN.map((h) => <option key={h}>{h}</option>)}</select>
              </Isian>
              <Isian label={`Nama wali${HUBUNGAN[wali.hubungan] ? ` (${HUBUNGAN[wali.hubungan]} …)` : ""}`} untuk="t-wali-nama" galat={tampilGalat("wali.0.nama")}>
                <input id="t-wali-nama" type="text" placeholder="Nama tanpa sapaan" value={wali.nama} onChange={(e) => setWali({ ...wali, nama: e.target.value })} onBlur={() => { setWali({ ...wali, nama: tanpaSapaan(wali.nama) }); sentuh("wali.0.nama"); }} />
              </Isian>
            </div>
            <Isian label="No. HP / WhatsApp wali" untuk="t-wali-hp" galat={tampilGalat("wali.0.hp")}>
              <input id="t-wali-hp" type="tel" placeholder="08xx-xxxx-xxxx" value={wali.hp} onChange={(e) => setWali({ ...wali, hp: formatHp(e.target.value) })} onBlur={() => sentuh("wali.0.hp")} />
            </Isian>
            <fieldset className="fm-tanya">
              <legend className="small muted">Pasien setuju UKK mengabari wali bila dirujuk atau darurat</legend>
              <div className="radio-row">
                {([["ya", "Ya"], ["tidak", "Tidak"]] as const).map(([v, l]) => <label key={v}><input id={v === "ya" ? "t-wali-setujuDikabari" : undefined} type="radio" name="setuju" checked={wali.setuju === v} onChange={() => { setWali({ ...wali, setuju: v }); sentuh("wali.0.setujuDikabari"); }} /> {l}</label>)}
              </div>
              {tampilGalat("wali.0.setujuDikabari") && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{tampilGalat("wali.0.setujuDikabari")}</span>}
            </fieldset>
          </fieldset>
        )}

        {pesan && <p className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700, margin: 0 }}>{pesan}</p>}
        <div className="between fm-aksi">
          <span className="small muted">
            {langkah < LANGKAH_AKHIR ? `Langkah ${langkah} dari ${LANGKAH_AKHIR}` : sah ? "Semua isian wajib sudah sah." : <>Masih {sisa} isian belum sah. <button type="button" className="btn sm ghost" onClick={keIsianPertama}>Ke isian pertama</button></>}
          </span>
          <span className="row">
            {langkah === 1 ? <button type="button" className="btn" onClick={tutup}>Batal</button> : <button type="button" className="btn" onClick={() => ke(langkah - 1)}>Kembali</button>}
            {langkah < LANGKAH_AKHIR ? <button type="button" className="btn pri" onClick={lanjut}>Lanjut</button> : <button className="btn pri" disabled={!sah || sibuk}>Simpan</button>}
          </span>
        </div>
      </form>
    </Modal>
  );
}
