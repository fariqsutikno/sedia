"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BENTUK_KODE, cariIcd, galatKode, PROMPT_ICD, type SaranIcd } from "../../lib/icd";
import { toast } from "../belanja/kirim";
import { Toast } from "../belanja/Toast";
import { useSimpan, type ObatPaket } from "./FormKatalog";

type Awal = { id?: string; kode: string; nama: string; medis: string; pemicu: string; paket: { obatId: string; jumlah: number }[] };
type Galat = Partial<Record<"kode" | "nama" | "medis", string>>;
const JUMLAH_BAWAAN_PAKET = 6;
const URL_ICD_WHO = "https://icd.who.int/browse10/2019/en";
const URL_DAFTAR = "/katalog?tab=penyakit";

const salinPrompt = () => navigator.clipboard?.writeText(PROMPT_ICD).then(() => toast("Prompt tersalin."), () => toast("Gagal menyalin; blok teksnya lalu salin manual."))
  ?? toast("Gagal menyalin; blok teksnya lalu salin manual.");

/**
 * Nama & kode (dengan saran ICD-10), kata keluhan pemicu, dan paket saran obat. Obat keras tidak ada di pilihan (aturan tetap).
 * Kode tidak bisa diubah sesudah dibuat. `kodeAda`: semua kode klinik (termasuk arsip), untuk galat "sudah ada" dan tag di saran.
 */
export function FormPenyakit({ awal, baru, obat, kodeAda = [] }: { awal: Awal; baru?: boolean; obat: ObatPaket[]; kodeAda?: string[] }) {
  const simpan = useSimpan("penyakit", "penyakit");
  const router = useRouter();
  const [f, setF] = useState(awal);
  const [galat, setGalat] = useState<Galat>({});
  const [saranTerbuka, setSaranTerbuka] = useState(false);
  const [kataSaran, setKataSaran] = useState<string[]>([]);
  const kodeRef = useRef<HTMLInputElement>(null);
  const namaRef = useRef<HTMLInputElement>(null);
  const medisRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { (baru ? kodeRef : namaRef).current?.focus(); }, [baru]);

  const saran = baru && saranTerbuka ? cariIcd(f.kode) : [];
  const tanpaSaran = baru && saranTerbuka && f.kode.trim() !== "" && !saran.length && !BENTUK_KODE.test(f.kode.trim().toUpperCase());
  const nama = (id: string) => obat.find((o) => o.id === id);
  const ubahJumlah = (id: string, n: number) => setF({ ...f, paket: f.paket.map((p) => (p.obatId === id ? { ...p, jumlah: Math.max(1, Math.floor(n) || 1) } : p)) });
  const sisa = obat.filter((o) => !f.paket.some((p) => p.obatId === o.id));
  const ubahTeks = (k: "nama" | "medis" | "pemicu", v: string) => { setF({ ...f, [k]: v }); if (k !== "pemicu" && galat[k]) setGalat({ ...galat, [k]: undefined }); };

  const pakaiSaran = (s: SaranIcd) => {
    setF({ ...f, kode: s.kode, medis: s.medis, nama: f.nama.trim() ? f.nama : s.nama, pemicu: f.pemicu.trim() ? f.pemicu : s.kata });
    setKataSaran(s.kata.split(" ").filter(Boolean));
    setGalat({});
    setSaranTerbuka(false);
    namaRef.current?.focus();
  };
  const tambahKata = (k: string) => { setF({ ...f, pemicu: `${f.pemicu.trim()} ${k}`.trim() }); };
  const kataBelum = kataSaran.filter((k) => !f.pemicu.split(/\s+/).includes(k));

  const periksa = (): Galat => {
    const g: Galat = {};
    if (baru) { const e = galatKode(f.kode, kodeAda); if (e) g.kode = e; }
    if (!f.nama.trim()) g.nama = "Isi nama penyakit seperti yang diucapkan mahasiswi.";
    if (!f.medis.trim()) g.medis = "Isi nama medisnya. Biasanya terisi dari kode.";
    return g;
  };
  const kirim = () => {
    const g = periksa();
    setGalat(g);
    const pertama = g.kode ? kodeRef : g.nama ? namaRef : g.medis ? medisRef : null;
    if (pertama) { pertama.current?.focus(); return; }
    const kode = f.kode.trim().toUpperCase();
    void simpan(baru ? "tambah" : "ubah", { id: f.id, kode, nama: f.nama, medis: f.medis, pemicu: f.pemicu, paket: f.paket.map((p) => ({ obat_id: p.obatId, jumlah: p.jumlah })) }, baru ? kode : false);
  };
  const tekanKunci = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (saranTerbuka) { setSaranTerbuka(false); return; }
    if (baru) router.push(URL_DAFTAR); else (formRef.current?.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
  };
  const tekanKode = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && saran.length && !BENTUK_KODE.test(f.kode.trim().toUpperCase())) { e.preventDefault(); pakaiSaran(saran[0]); }
  };

  return (
    <form ref={formRef} className="kt-form kt-form-penyakit" noValidate onKeyDown={tekanKunci} onSubmit={(e) => { e.preventDefault(); kirim(); }}>
      <section className="kt-bagian">
        <h3 id="kt-bag-nama">Nama &amp; kode</h3>
        {baru ? <div className="field"><label htmlFor="kt-kode">Kode ICD-10</label>
          <input id="kt-kode" ref={kodeRef} value={f.kode} placeholder="Ketik keluhan, nama, atau kode" autoComplete="off" aria-invalid={!!galat.kode} aria-describedby="kt-kode-bantu kt-kode-galat"
            onChange={(e) => { setF({ ...f, kode: e.target.value }); setSaranTerbuka(true); setGalat({ ...galat, kode: undefined }); }}
            onBlur={() => { const k = f.kode.trim().toUpperCase(); if (BENTUK_KODE.test(k)) setF((a) => ({ ...a, kode: k })); }} onKeyDown={tekanKode} />
          <p id="kt-kode-galat" className="kt-galat" role="alert">{galat.kode}</p>
          {(saran.length > 0 || tanpaSaran) && <div className="kt-saran" role="group" aria-label="Saran dari daftar bantu">
            {saran.map((s) => <button key={s.kode} type="button" className="kt-saran-butir" onClick={() => pakaiSaran(s)}>
              <b>{s.kode}</b><span>{s.nama}<br /><span className="small muted">{s.medis}</span></span>{kodeAda.includes(s.kode) && <span className="tag t-abu">sudah ada</span>}</button>)}
            {tanpaSaran && <p className="small muted">Tidak ada di daftar bantu. Cek di buku/situs ICD-10, lalu ketik kodenya.</p>}</div>}
          <p id="kt-kode-bantu" className="small muted">Ketik &quot;gatal&quot;, &quot;cacar&quot;, atau &quot;J06&quot; lalu pilih. Nama medis ikut terisi. Kode tidak bisa diubah sesudah dibuat.</p></div>
          : <div className="field"><span className="kt-label">Kode ICD-10</span><b className="kt-kode-tetap">{f.kode}</b><p className="small muted">Kode tidak bisa diubah sesudah dibuat, karena kunjungan lama menyimpan kodenya.</p></div>}
        <div className="field"><label htmlFor="kt-pnm">Nama di UKK</label>
          <input id="kt-pnm" ref={namaRef} value={f.nama} onChange={(e) => ubahTeks("nama", e.target.value)} placeholder="mis. Batuk pilek" aria-invalid={!!galat.nama} aria-describedby="kt-pnm-galat" />
          <p id="kt-pnm-galat" className="kt-galat" role="alert">{galat.nama}</p>
          <p className="small muted">Nama yang diucapkan mahasiswi dan dicari perawat. Pendek, tanpa istilah medis.</p></div>
        <div className="field"><label htmlFor="kt-pmd">Nama medis</label>
          <input id="kt-pmd" ref={medisRef} value={f.medis} onChange={(e) => ubahTeks("medis", e.target.value)} placeholder="mis. ISPA" aria-invalid={!!galat.medis} aria-describedby="kt-pmd-galat" />
          <p id="kt-pmd-galat" className="kt-galat" role="alert">{galat.medis}</p>
          <p className="small muted">Nama resmi untuk laporan &amp; surat rujukan.</p></div>
        {baru && <details className="kt-panduan"><summary>Cara mengisi kode ICD-10</summary>
          <ol><li>Ketik keluhan atau nama penyakit di kolom kode, pilih dari saran.</li>
            <li>Tidak ada di saran: cari di <a href={URL_ICD_WHO} target="_blank" rel="noopener">ICD-10 WHO</a>, ambil kode 3–4 karakter (mis. B01.9).</li>
            <li>Ragu? Pakai <b>R69 Belum pasti</b> dulu, perbaiki setelah diagnosis jelas.</li></ol>
          <p className="small muted">Mau menyusun banyak sekaligus? Tanyakan ke asisten AI dengan prompt ini, lalu cek ulang kodenya:</p>
          <pre className="kt-prompt">{PROMPT_ICD}</pre>
          <button type="button" className="btn sm" onClick={salinPrompt}>Salin prompt</button></details>}
      </section>

      <section className="kt-bagian">
        <h3 id="kt-bag-kata"><span className="tag t-ai">✦ SEDIA</span> Kata keluhan pemicu</h3>
        <p className="small muted">Kalau keluhan memuat kata ini, penyakit ini disarankan paling depan di Pemeriksaan.</p>
        <div className="field"><input id="kt-pmc" aria-label="Kata keluhan pemicu" value={f.pemicu} onChange={(e) => setF({ ...f, pemicu: e.target.value })} placeholder="mis. batuk pilek meler" />
          <p className="small muted">Kata yang biasa diucapkan mahasiswi, dipisah spasi. Hindari kata umum seperti “sakit”.</p>
          {kataBelum.length > 0 && <div className="row kt-kata-saran"><span className="small muted">Saran:</span>{kataBelum.map((k) => <button key={k} type="button" className="tag t-ai" onClick={() => tambahKata(k)}>+ {k}</button>)}</div>}</div>
      </section>

      <section className="kt-bagian">
        <h3 id="kt-bag-paket">Paket saran obat</h3>
        <p className="small muted">Muncul sebagai saran SEDIA ✦ di Pemeriksaan. Diatur di sini saja.</p>
        {f.paket.length ? f.paket.map((p) => (
          <div key={p.obatId} className="between kt-paket"><span>{nama(p.obatId)?.nama ?? "Obat"}</span>
            <span className="row"><input type="number" min={1} value={p.jumlah} aria-label={`Jumlah ${nama(p.obatId)?.nama ?? ""}`} onChange={(e) => ubahJumlah(p.obatId, Number(e.target.value))} /><span className="small muted">{nama(p.obatId)?.satuan}</span>
              <button type="button" className="btn sm" aria-label={`Hapus ${nama(p.obatId)?.nama ?? "obat"}`} onClick={() => setF({ ...f, paket: f.paket.filter((x) => x.obatId !== p.obatId) })}>Hapus</button></span></div>
        )) : <p className="small muted">Belum ada paket. Perawat memilih obat sendiri.</p>}
        <select aria-label="Tambah obat ke paket" value="" onChange={(e) => { if (e.target.value) setF({ ...f, paket: [...f.paket, { obatId: e.target.value, jumlah: JUMLAH_BAWAAN_PAKET }] }); }}>
          <option value="">+ Tambah obat…</option>{sisa.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}</select>
        <p className="small muted">Obat keras tidak bisa masuk paket saran.</p>
      </section>

      <div className="kt-simpan"><button className="btn pri">{baru ? "Tambah penyakit" : "Simpan"}</button><Toast /></div>
    </form>
  );
}
