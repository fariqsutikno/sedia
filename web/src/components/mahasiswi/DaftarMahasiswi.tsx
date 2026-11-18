"use client";
import { LABEL_FASILITAS } from "../../lib/fasilitas";
import "../../styles/mahasiswi.css";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBukaLaci } from "../shell/LaciProfil";
import { Ikon } from "../shell/Ikon";
import { ASRAMA, PRODI } from "../../lib/mahasiswi/identitas";
import { BARIS_PER_HALAMAN, PARAM_BAWAAN, STATUS_SARING, adaSaring, paramKeQuery, type ParamDaftar, type StatusSaring } from "../../lib/mahasiswi/param";
import { angka } from "../../lib/format";
import type { BarisOrang, Ringkasan } from "../../server/mahasiswi/daftar"; // type only
import { DialogImpor } from "./DialogImpor";
import { DialogPindai, PESAN_TIDAK_KETEMU } from "./DialogPindai";
import { DialogTambah } from "./DialogTambah";
import { useToast } from "./useToast";

export type RingkasanWire = Omit<Ringkasan, "imporTerakhir"> & { imporTerakhir: string | null };
const TAHUN_PILIHAN = 6; // tahun ini dan lima sebelumnya, cukup untuk mahasiswi aktif
const TUNDA_CARI_MS = 250;
const LABEL_STATUS: Record<StatusSaring, string> = { aktif: "Aktif", alumni: "Alumni", nonaktif: "Nonaktif", semua: "Semua" };
const PIL: { k: "alergi" | "kronis" | "belumSetuju" | "belumLengkap"; label: string }[] = [
  { k: "alergi", label: "Ada alergi" }, { k: "kronis", label: "Penyakit menahun" }, { k: "belumSetuju", label: "Belum setuju kabari wali" }, { k: "belumLengkap", label: "Data belum lengkap" },
];
const tgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });
const AKTIF_TOMBOL = { background: "var(--primary-tint)", borderColor: "var(--primary)" } as const;

function Label({ b }: { b: BarisOrang }) {
  return (
    <>
      {b.status === "alumni" && <span className="tag t-abu">Alumni</span>}
      {b.status === "nonaktif" && <span className="tag t-kuning">Nonaktif (cuti)</span>}
      {b.adaAlergi && <span className="tag t-merah">alergi</span>}
      {b.kronis.map((k) => <span key={k} className="tag t-kuning">{k}</span>)}
      {b.belumLengkap && <span className="tag t-kuning">belum lengkap</span>}
    </>
  );
}

export function DaftarMahasiswi({ param, baris, jumlah, ringkasan, bukaAwal }: { param: ParamDaftar; baris: BarisOrang[]; jumlah: number; ringkasan: RingkasanWire; bukaAwal?: string }) {
  const router = useRouter();
  const path = usePathname();
  const buka = useBukaLaci();
  const { tampil, node } = useToast();
  const [dialog, setDialog] = useState<"tambah" | "impor" | "pindai" | null>(null);
  const [tahunIni] = useState(() => new Date().getFullYear());
  const cariRef = useRef<HTMLInputElement>(null);
  const mhs = param.tab === "mahasiswi";

  const href = (u: Partial<ParamDaftar>) => { const q = paramKeQuery({ ...param, hal: 0, ...u }); return q ? `${path}?${q}` : path; };
  const ke = (u: Partial<ParamDaftar>) => router.push(href(u));

  // Pencarian: URL adalah keadaannya; ketikan ditunda lalu mengganti riwayat (tanpa tumpukan tombol kembali).
  const [teks, setTeks] = useState(param.cari);
  const terkirim = useRef(param.cari);
  useEffect(() => { if (param.cari !== terkirim.current) { terkirim.current = param.cari; setTeks(param.cari); } }, [param.cari]);
  useEffect(() => {
    if (teks.trim() === terkirim.current) return;
    const t = setTimeout(() => { terkirim.current = teks.trim(); router.replace(href({ cari: teks.trim() })); }, TUNDA_CARI_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya ketikan yang memulai ulang tundaan
  }, [teks]);

  useEffect(() => { // "/" memfokus kolom cari kecuali saat mengetik
    const tombol = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); cariRef.current?.focus(); }
    };
    document.addEventListener("keydown", tombol);
    return () => document.removeEventListener("keydown", tombol);
  }, []);

  const dibuka = useRef(false);
  useEffect(() => { // ?buka=NIM dari tombol "Buka di Mahasiswi" di laci
    if (!bukaAwal || dibuka.current) return;
    dibuka.current = true;
    buka?.({ jenis: "orang", id: bukaAwal, nama: bukaAwal });
    router.replace(path);
  }, [bukaAwal, buka, router, path]);

  const bukaOrang = (b: BarisOrang) => buka?.({ jenis: "orang", id: b.nomor, nama: b.nama });
  const awal = param.hal * BARIS_PER_HALAMAN;
  const akhir = Math.min(awal + BARIS_PER_HALAMAN, jumlah);
  const kartu: { k: "belumLengkap" | "belumSetuju" | "alergi" | "kronis"; n: number; teks: string; warna: string }[] = [
    { k: "belumLengkap", n: ringkasan.belumLengkap, teks: `belum lengkap · ${angka(ringkasan.tanpaWali)} tanpa kontak wali, ${angka(ringkasan.tanpaAlamat)} tanpa alamat`, warna: "var(--warning)" },
    { k: "belumSetuju", n: ringkasan.belumSetuju, teks: "belum setuju wali dikabari", warna: "var(--warning)" },
    { k: "alergi", n: ringkasan.beralergi, teks: "punya alergi obat", warna: "var(--primary-ink)" },
    { k: "kronis", n: ringkasan.berkronis, teks: "punya penyakit menahun", warna: "var(--primary-ink)" },
  ];

  return (
    <>
      {node}
      <div className="hero" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div>
          <h1>{LABEL_FASILITAS.orang}</h1>
          <p style={{ margin: "4px 0 0" }}>Buku induk: data diri, wali, alergi, riwayat, dan surat. Untuk melayani, buka Pemeriksaan.</p>
        </div>
        <div className="row">
          <div className="srch" style={{ flex: "1 1 280px" }}>
            <Ikon nama="magnifying-glass" ukuran={16} className="ico" />
            <input ref={cariRef} type="search" aria-label="Cari nama, NIM, atau kamar" placeholder="Cari nama, NIM, atau kamar… (tekan /)" value={teks} onChange={(e) => setTeks(e.target.value)} style={{ minHeight: 48 }} />
          </div>
          <button className="btn" onClick={() => setDialog("pindai")}>Pindai KTM</button>
          <button className="btn" onClick={() => setDialog("impor")}>Impor data akademik</button>
          <button className="btn" onClick={() => setDialog("tambah")}>+ Tambah</button>
        </div>
        <div className="small">
          {angka(ringkasan.aktif)} mahasiswi aktif · {angka(ringkasan.totalPegawai)} pegawai · impor terakhir {ringkasan.imporTerakhir ? tgl.format(new Date(ringkasan.imporTerakhir)) : "belum ada"}
        </div>
      </div>

      {mhs && (
        <div className="mhs-ringkas">
          {kartu.map((c) => (
            <button key={c.k} className={`card mhs-kartu${param[c.k] ? " on" : ""}`} aria-pressed={param[c.k]} onClick={() => ke({ status: "aktif", [c.k]: !param[c.k] })}>
              <span className="metric" style={{ color: c.warna }}>{angka(c.n)}</span><span className="small">{c.teks}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mhs-grid">
        <section className="card mhs-saring" aria-label="Saring">
          <div className="seg" role="tablist">
            {([["mahasiswi", "Mahasiswi", ringkasan.totalMahasiswi], ["pegawai", "Pegawai", ringkasan.totalPegawai]] as const).map(([t, l, n]) => (
              <button key={t} role="tab" aria-selected={param.tab === t} className={param.tab === t ? "on" : ""} onClick={() => ke({ ...PARAM_BAWAAN, cari: param.cari, tab: t })}>{l}<span className="n">{angka(n)}</span></button>
            ))}
          </div>
          <h3 style={{ margin: "0 0 8px" }}>Saring</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {mhs && <>
              <label className="field"><span className="small muted">Asrama</span>
                <select value={param.asrama} onChange={(e) => ke({ asrama: e.target.value })}><option value="">Semua</option>{ASRAMA.map((a) => <option key={a.huruf}>{a.nama}</option>)}</select></label>
              <label className="field"><span className="small muted">Angkatan</span>
                <select value={param.angkatan ?? ""} onChange={(e) => ke({ angkatan: Number(e.target.value) || null })}><option value="">Semua</option>
                  {Array.from({ length: TAHUN_PILIHAN }, (_, i) => tahunIni - i).map((t) => <option key={t}>{t}</option>)}</select></label>
              <label className="field"><span className="small muted">Program studi</span>
                <select value={param.prodi} onChange={(e) => ke({ prodi: e.target.value })}><option value="">Semua</option>{PRODI.map((p) => <option key={p.kode}>{p.nama}</option>)}</select></label>
            </>}
            <div><div className="small muted">Status</div>
              <div className="chips">{STATUS_SARING.map((s) => <button key={s} className={`chip${param.status === s ? " on" : ""}`} aria-pressed={param.status === s} onClick={() => ke({ status: s })}>{LABEL_STATUS[s]}</button>)}</div></div>
            {mhs && <div><div className="small muted">Tampilkan yang</div>
              <div className="chips">{PIL.map(({ k, label }) => <button key={k} className={`chip${param[k] ? " on" : ""}`} aria-pressed={param[k]} style={param[k] ? AKTIF_TOMBOL : undefined} onClick={() => ke({ [k]: !param[k] })}>{param[k] ? "✓ " : ""}{label}</button>)}</div></div>}
            {adaSaring(param) && <button className="btn sm ghost" onClick={() => { setTeks(""); terkirim.current = ""; ke({ ...PARAM_BAWAAN, tab: param.tab }); }}>Hapus saringan</button>}
          </div>
        </section>

        <section className="card" aria-label="Hasil">
          <div className="between"><h3 style={{ margin: 0 }}>{angka(jumlah)} {mhs ? "mahasiswi" : "pegawai"}</h3><span className="small muted">Ketuk nama untuk membuka profil</span></div>
          {!mhs && <div className="note n-info" style={{ margin: "8px 0" }}>Dosen, tendik, dan musyrifah. Berobat gratis, ditanggung kampus. Tamu tidak didaftarkan; hanya lewat Darurat.</div>}
          {baris.length === 0 ? <div className="note n-info" style={{ marginTop: 8 }}>{PESAN_TIDAK_KETEMU}</div> : (
            <div className="tbl" style={{ marginTop: 8 }}>
              <table className="rtable">
                <thead><tr><th>Nama</th><th>{mhs ? "NIM" : "Kode"}</th>{mhs ? <><th>Kamar</th><th className="hp-sembunyi">Prodi · angkatan</th></> : <th>Unit</th>}</tr></thead>
                <tbody>
                  {baris.map((b) => (
                    <tr key={b.nomor} className="mhs-baris" onClick={() => bukaOrang(b)}>
                      <td data-label="Nama"><button type="button" className="nama-profil" style={{ fontWeight: 700 }} onClick={(e) => { e.stopPropagation(); bukaOrang(b); }}>{b.nama}</button> <Label b={b} /></td>
                      <td data-label={mhs ? "NIM" : "Kode"} className="num">{b.nomor}</td>
                      {mhs ? <><td data-label="Kamar">{b.kamar ?? "—"}</td><td data-label="Prodi" className="hp-sembunyi small">{b.unit} · {b.angkatan ?? "—"}</td></> : <td data-label="Unit">{b.unit}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {jumlah > BARIS_PER_HALAMAN && (
            <div className="between" style={{ marginTop: 8 }}>
              <span className="small muted">{angka(awal + 1)}–{angka(akhir)} dari {angka(jumlah)}</span>
              <span className="row">
                <button className="btn sm" disabled={param.hal === 0} onClick={() => ke({ hal: param.hal - 1 })}>‹ Sebelumnya</button>
                <button className="btn sm" disabled={akhir >= jumlah} onClick={() => ke({ hal: param.hal + 1 })}>Berikutnya ›</button>
              </span>
            </div>
          )}
        </section>
      </div>

      {dialog === "pindai" && <DialogPindai tutup={() => setDialog(null)} />}
      {dialog === "impor" && <DialogImpor tutup={() => setDialog(null)} selesai={(p) => { setDialog(null); tampil(p); router.refresh(); }} />}
      {dialog === "tambah" && <DialogTambah tutup={() => setDialog(null)} selesai={(nomor, nama) => { setDialog(null); tampil(`${nama} tersimpan.`); router.refresh(); buka?.({ jenis: "orang", id: nomor, nama }); }} />}
    </>
  );
}
