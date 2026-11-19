"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ABAIKAN_BIDANG, BIDANG_BARU, galatPemetaanBaru, tebakPemetaanBaru, templatCsv, type JenisImpor } from "../../lib/impor/bidang";
import { GalatBerkas, bacaBerkasImpor } from "../../lib/impor/berkas";
import { ABAIKAN, BIDANG_IMPOR, IMPOR_BARIS_MAKS, bacaCsv, galatPemetaan, tebakPemetaan } from "../../lib/mahasiswi/impor";
import { kirim } from "../mahasiswi/kirim";

type Status = "baru" | "sama" | "diperbarui" | "duplikat" | "bentrok" | "ditolak";
type BarisPratinjau = { baris: number; kunci: string; nama: string; status: Status; keterangan: string };
type Pratinjau = { jumlah: Record<Status, number>; baris: BarisPratinjau[] };
type Berkas = { nama: string; csv: string; header: string[]; contoh: string[]; baris: number };
export type RiwayatImpor = { id: string; waktu: string; apa: string; oleh: string };

const LANGKAH = ["Pilih file", "Cocokkan kolom", "Pratinjau"];
const LABEL: Record<Status, [string, string]> = {
  baru: ["Baru", "t-biru"], sama: ["Sama", "t-ok"], diperbarui: ["Diperbarui", "t-kuning"], duplikat: ["Duplikat", "t-abu"], bentrok: ["Bentrok", "t-merah"], ditolak: ["Ditolak", "t-merah"],
};
const n = (x: number) => x.toLocaleString("id-ID");

type Konfigurasi = {
  judul: string; tombol: string; intro: string; bidang: readonly { id: string; label: string; wajib: boolean }[]; contoh: readonly string[];
  tebak: (h: string[]) => string[]; galat: (p: string[]) => string[]; api: string; kosong: string;
};
const KONFIGURASI: Record<JenisImpor, Konfigurasi> = {
  pasien: {
    judul: "Pasien (mahasiswi & pegawai)", tombol: "Pasien", intro: "Excel (.xlsx) atau CSV dari bagian akademik. Kunci: NIM (format 2023.03.2532: tahun masuk, kode prodi, nomor urut). Kamar, alergi, dan persetujuan tidak ada di file; tidak ditimpa.",
    bidang: BIDANG_IMPOR, contoh: ["2023.03.2532", "Aisyah Rahmawati", "2004-05-05", "Jember", "081233011011", "Jl. Kenanga No. 1", "HKI", "2023", "Halimah", "081233011012", "Ibu", "Aktif"],
    tebak: tebakPemetaan, galat: galatPemetaan, api: "/api/v1/mahasiswi/impor", kosong: ABAIKAN,
  },
  stok: {
    judul: "Stok awal per batch", tombol: "Stok awal per batch", intro: "Satu baris per batch: obat, no. batch, ED, jumlah, harga beli. Kunci: obat + no. batch. Obatnya harus sudah ada di Katalog.",
    bidang: BIDANG_BARU.stok, contoh: BIDANG_BARU.stok.map((b) => b.contoh), tebak: (h) => tebakPemetaanBaru(h, BIDANG_BARU.stok), galat: (p) => galatPemetaanBaru(p, BIDANG_BARU.stok), api: "/api/v1/impor/stok", kosong: ABAIKAN_BIDANG,
  },
  katalog: {
    judul: "Katalog obat", tombol: "Katalog obat", intro: "Daftar obat dengan satuan, golongan, dan harga beli acuan. Kunci: nama obat. Sel kosong tidak menghapus isi SEDIA.",
    bidang: BIDANG_BARU.katalog, contoh: BIDANG_BARU.katalog.map((b) => b.contoh), tebak: (h) => tebakPemetaanBaru(h, BIDANG_BARU.katalog), galat: (p) => galatPemetaanBaru(p, BIDANG_BARU.katalog), api: "/api/v1/impor/katalog", kosong: ABAIKAN_BIDANG,
  },
  pemasok: {
    judul: "Pemasok", tombol: "Pemasok", intro: "Tempat beli: nama, jenis, kontak, NPWP. Kunci: nama pemasok. Sel kosong tidak menghapus isi SEDIA.",
    bidang: BIDANG_BARU.pemasok, contoh: BIDANG_BARU.pemasok.map((b) => b.contoh), tebak: (h) => tebakPemetaanBaru(h, BIDANG_BARU.pemasok), galat: (p) => galatPemetaanBaru(p, BIDANG_BARU.pemasok), api: "/api/v1/impor/pemasok", kosong: ABAIKAN_BIDANG,
  },
};
const URUTAN: JenisImpor[] = ["pasien", "stok", "katalog", "pemasok"];

/** Impor Excel/CSV: pilih jenis, pilih berkas (atau tarik-lepas), cocokkan kolom, lihat pratinjau, putuskan bentrok, terapkan. Pratinjau dan hasil dihitung server. */
export function ImporData({ terkunci, jenisBoleh = URUTAN, riwayat }: { terkunci: Record<JenisImpor, string | null>; jenisBoleh?: readonly JenisImpor[]; riwayat?: RiwayatImpor[] }) {
  const [jenis, setJenis] = useState<JenisImpor>(jenisBoleh[0]);
  return (
    <div className="pg-akses">
      {jenisBoleh.length > 1 && <div className="pg-pilih" role="tablist" aria-label="Jenis data">{jenisBoleh.map((j) => <button key={j} type="button" role="tab" aria-selected={jenis === j} className={jenis === j ? "on" : undefined} onClick={() => setJenis(j)}>{KONFIGURASI[j].tombol}</button>)}</div>}
      {terkunci[jenis] ? <p className="pg-kunci">{terkunci[jenis]}</p> : <AlurImpor key={jenis} jenis={jenis} />}
      {riwayat && (
        <details className="pg-versi"><summary>Riwayat impor ({riwayat.length})</summary>
          {riwayat.length ? riwayat.map((r) => <div key={r.id} className="pg-riwayat-baris small"><span><b>{r.waktu}</b><div className="muted">{r.apa}</div></span><span className="muted">{r.oleh}</span></div>) : <p className="small muted">Belum ada impor.</p>}
        </details>)}
    </div>
  );
}

function AlurImpor({ jenis }: { jenis: JenisImpor }) {
  const router = useRouter();
  const k = KONFIGURASI[jenis];
  const [langkah, setLangkah] = useState(0);
  const [berkas, setBerkas] = useState<Berkas | null>(null);
  const [peta, setPeta] = useState<string[]>([]);
  const [hasil, setHasil] = useState<Pratinjau | null>(null);
  const [putus, setPutus] = useState<Record<string, "file" | "sedia">>({});
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [selesai, setSelesai] = useState("");
  const [seret, setSeret] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function muat(f: File | undefined) {
    if (!f) return;
    setPesan("");
    try {
      const csv = await bacaBerkasImpor(f);
      const [header, contoh = [], ...sisa] = bacaCsv(csv);
      const baris = sisa.length + (contoh.length ? 1 : 0);
      if (!header || baris < 1) return setPesan("Berkas kosong atau bukan Excel/CSV.");
      if (baris > IMPOR_BARIS_MAKS) return setPesan(`Maksimal ${n(IMPOR_BARIS_MAKS)} baris per impor.`);
      setBerkas({ nama: f.name, csv, header, contoh, baris });
      setPeta(k.tebak(header));
    } catch (e) { setPesan(e instanceof GalatBerkas ? e.message : "Berkas tidak bisa dibaca."); }
  }
  function unduhTemplat() {
    const adaCsv = jenis === "pasien" ? templatCsv(BIDANG_IMPOR.map((b, i) => ({ label: b.label, contoh: k.contoh[i] }))) : templatCsv(BIDANG_BARU[jenis]);
    const tautan = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([adaCsv], { type: "text/csv;charset=utf-8" })), download: `templat-impor-${jenis}.csv` });
    tautan.click(); URL.revokeObjectURL(tautan.href);
  }
  async function periksa() {
    setSibuk(true); setPesan("");
    const r = await kirim<{ jumlah: Record<Status, number>; baris: (BarisPratinjau & { nim?: string })[]; galat_pemetaan?: string[] }>("POST", `${k.api}/pratinjau`, { csv: berkas!.csv, pemetaan: peta });
    setSibuk(false);
    if (!r.ok) return setPesan(r.pesan);
    if (r.isi.galat_pemetaan) return setPesan(r.isi.galat_pemetaan.join(" "));
    setHasil({ jumlah: r.isi.jumlah, baris: r.isi.baris.map((b) => ({ ...b, kunci: b.nim ?? b.kunci })) }); setPutus({}); setLangkah(2);
  }
  const bentrok = hasil?.baris.filter((b) => b.status === "bentrok") ?? [];
  const belum = bentrok.filter((b) => !putus[b.kunci]).length;
  const perubahan = hasil ? hasil.jumlah.baru + hasil.jumlah.diperbarui + bentrok.filter((b) => putus[b.kunci] === "file").length : 0;
  async function terapkan() {
    setSibuk(true); setPesan("");
    const r = await kirim<{ baru: number; diperbarui: number }>("POST", `${k.api}/terapkan`, { csv: berkas!.csv, pemetaan: peta, keputusan: putus });
    setSibuk(false);
    if (!r.ok) return setPesan(r.pesan);
    setSelesai(`${n(r.isi.baru)} baru, ${n(r.isi.diperbarui)} diperbarui, ${n(bentrok.length)} bentrok diputuskan.`);
    router.refresh();
  }
  const galatPeta = berkas ? k.galat(peta) : [];

  if (selesai) return (
    <div className="pg-grup"><div className="row"><span className="tag t-ok">Selesai</span><b>{k.judul}</b></div><p>{selesai}</p>
      <p className="small muted">Yang diperbarui tercatat dengan isi sebelum dan sesudahnya. Tercatat di Catatan aktivitas.</p>
      <div><button type="button" className="btn sm" onClick={() => { setSelesai(""); setBerkas(null); setHasil(null); setLangkah(0); }}>Impor lagi</button></div></div>);

  return (
    <div className="pg-akses">
      <div className="between"><h3>Impor {k.judul.toLowerCase()}</h3>
        <div className="pg-langkah">{LANGKAH.map((l, i) => <span key={l} className={i === langkah ? "on" : undefined} aria-current={i === langkah ? "step" : undefined}>{i + 1} · {l}</span>)}</div></div>
      {pesan && <p className="note n-bad" role="alert">{pesan}</p>}

      {langkah === 0 && (
        <>
          <p className="small muted">{k.intro}</p>
          <div className={`pg-lepas${seret ? " seret" : ""}`} onDragOver={(e) => { e.preventDefault(); setSeret(true); }} onDragLeave={() => setSeret(false)} onDrop={(e) => { e.preventDefault(); setSeret(false); muat(e.dataTransfer.files[0]); }}>
            <b>{berkas ? `${berkas.nama} · ${n(berkas.baris)} baris · ${berkas.header.length} kolom` : "Tarik berkas ke sini atau pilih"}</b>
            <div className="row">
              <button type="button" className={`btn ${berkas ? "" : "pri"}`} onClick={() => input.current?.click()}>Pilih file…</button>
              <button type="button" className="btn ghost" onClick={unduhTemplat}>Unduh templat</button>
            </div>
            <input ref={input} type="file" accept=".csv,.xlsx,text/csv" className="pg-sembunyi" aria-label={`Berkas impor ${k.judul}`} onChange={(e) => { muat(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          <div className="row pg-kanan"><button type="button" className="btn pri" disabled={!berkas} onClick={() => setLangkah(1)}>Lanjut</button></div>
        </>)}

      {langkah === 1 && berkas && (
        <>
          <p className="small muted">SEDIA menebak dari nama kolom. Kolom yang tidak dikenal dipetakan ke (Abaikan). Ubah bila salah.</p>
          <div className="tbl geser"><table>
            <thead><tr><th>Kolom di file</th><th>Contoh isi</th><th>Masuk ke</th></tr></thead>
            <tbody>{berkas.header.map((h, i) => (
              <tr key={i}><td><b>{h}</b></td><td className="small muted">{berkas.contoh[i]}</td>
                <td><select aria-label={`Kolom ${h} masuk ke`} value={peta[i]} onChange={(e) => setPeta((p) => p.map((x, j) => (j === i ? e.target.value : x)))}>
                  <option value={k.kosong}>(Abaikan)</option>{k.bidang.map((b) => <option key={b.id} value={b.id}>{b.label}{b.wajib ? " *" : ""}</option>)}</select></td></tr>
            ))}</tbody></table></div>
          {galatPeta.map((g) => <p key={g} className="pg-peringatan" role="alert">{g}</p>)}
          <p className="small muted">* wajib dipetakan.</p>
          <div className="row pg-kanan"><button type="button" className="btn" onClick={() => setLangkah(0)}>Kembali</button><button type="button" className="btn pri" disabled={galatPeta.length > 0 || sibuk} onClick={periksa}>{sibuk ? "Memeriksa…" : "Lanjut"}</button></div>
        </>)}

      {langkah === 2 && hasil && (
        <>
          <div className="row">{(Object.keys(LABEL) as Status[]).map((s) => <span key={s} className={`tag ${LABEL[s][1]}`}>{n(hasil.jumlah[s])} {LABEL[s][0].toLowerCase()}{s === "sama" ? ", dilewati" : s === "bentrok" ? ", perlu dipilih" : s === "ditolak" ? ", tidak diterapkan" : ""}</span>)}</div>
          <div className="tbl geser"><table>
            <thead><tr><th>Status</th><th>Baris</th><th>Data</th><th>Keterangan</th></tr></thead>
            <tbody>{hasil.baris.map((b) => (
              <tr key={`${b.baris}-${b.kunci}`}>
                <td><span className={`tag ${LABEL[b.status][1]}`}>{LABEL[b.status][0]}</span></td><td>{b.baris}</td><td><b>{b.nama || "—"}</b>{jenis === "pasien" && b.kunci && <div className="small muted">NIM {b.kunci}</div>}</td>
                <td className="small">{b.keterangan}
                  {b.status === "bentrok" && (
                    <div className="row pg-atas">{([["file", "Pakai data file"], ["sedia", "Pertahankan SEDIA"]] as const).map(([v, l]) => (
                      <button key={v} type="button" className={`btn sm${putus[b.kunci] === v ? " pg-terpilih" : ""}`} aria-pressed={putus[b.kunci] === v} onClick={() => setPutus((p) => ({ ...p, [b.kunci]: v }))}>{l}</button>))}</div>)}
                </td></tr>))}</tbody></table></div>
          {hasil.baris.length === 0 && <p className="small muted">Tidak ada baris yang berubah.</p>}
          <p className="small muted">Baris yang ditolak tidak diterapkan; perbaiki di file lalu impor lagi. Baris sah tetap diterapkan. Tidak ada data SEDIA yang ditimpa tanpa pilihan Anda.</p>
          <div className="row pg-kanan"><button type="button" className="btn" onClick={() => setLangkah(1)}>Kembali</button>
            <button type="button" className="btn pri" disabled={belum > 0 || sibuk || perubahan === 0} onClick={terapkan}>{belum > 0 ? `Pilih ${belum} bentrok dulu` : sibuk ? "Menerapkan…" : `Terapkan ${n(perubahan)} perubahan`}</button></div>
        </>)}
    </div>
  );
}
