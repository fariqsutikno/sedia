"use client";
import { useState } from "react";
import { ABAIKAN, BIDANG_IMPOR, IMPOR_BARIS_MAKS, IMPOR_BYTE_MAKS, bacaCsv, galatPemetaan, tebakPemetaan, type Pemetaan } from "../../lib/mahasiswi/impor";
import { kirim } from "./kirim";
import { Modal } from "./Modal";

type StatusBaris = "baru" | "sama" | "diperbarui" | "duplikat" | "bentrok" | "ditolak";
type Pratinjau = { jumlah: Record<StatusBaris, number>; baris: { baris: number; nim: string; nama: string; status: StatusBaris; keterangan: string }[] };
type Keputusan = Record<string, "file" | "sedia">;
const LANGKAH = ["1 · Pilih file", "2 · Cocokkan kolom", "3 · Periksa & terapkan"];
const LABEL: Record<StatusBaris, [string, string]> = {
  baru: ["Baru", "t-biru"], sama: ["Sama", "t-ok"], diperbarui: ["Diperbarui", "t-kuning"], duplikat: ["Duplikat", "t-abu"], bentrok: ["Bentrok", "t-merah"], ditolak: ["Ditolak", "t-merah"],
};
const n = (x: number) => x.toLocaleString("id-ID");

/** Impor CSV tiga langkah. Pratinjau dan hasil dihitung server; browser hanya membaca kolom untuk dipetakan. */
export function DialogImpor({ tutup, selesai }: { tutup: () => void; selesai: (pesan: string) => void }) {
  const [langkah, setLangkah] = useState(0);
  const [berkas, setBerkas] = useState<{ nama: string; csv: string; header: string[]; contoh: string[]; baris: number } | null>(null);
  const [peta, setPeta] = useState<Pemetaan>([]);
  const [hasil, setHasil] = useState<Pratinjau | null>(null);
  const [putus, setPutus] = useState<Keputusan>({});
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPesan("");
    if (f.size > IMPOR_BYTE_MAKS) return setPesan("Berkas terlalu besar (maks 2 MB).");
    const csv = await f.text();
    const [header, contoh = []] = bacaCsv(csv);
    const baris = bacaCsv(csv).length - 1;
    if (!header || baris < 1) return setPesan("Berkas kosong atau bukan CSV. Di Excel: Simpan sebagai › CSV.");
    if (baris > IMPOR_BARIS_MAKS) return setPesan(`Maksimal ${n(IMPOR_BARIS_MAKS)} baris per impor.`);
    setBerkas({ nama: f.name, csv, header, contoh, baris });
    setPeta(tebakPemetaan(header));
  }

  async function periksa() {
    setSibuk(true); setPesan("");
    const r = await kirim<Pratinjau & { galat_pemetaan?: string[] }>("POST", "/api/v1/mahasiswi/impor/pratinjau", { csv: berkas!.csv, pemetaan: peta });
    setSibuk(false);
    if (!r.ok) return setPesan(r.pesan);
    if (r.isi.galat_pemetaan) return setPesan(r.isi.galat_pemetaan.join(" "));
    setHasil(r.isi); setPutus({}); setLangkah(2);
  }
  const bentrok = hasil?.baris.filter((b) => b.status === "bentrok") ?? [];
  const belum = bentrok.filter((b) => !putus[b.nim]).length;
  const perubahan = hasil ? hasil.jumlah.baru + hasil.jumlah.diperbarui + bentrok.filter((b) => putus[b.nim] === "file").length : 0;

  async function terapkan() {
    setSibuk(true); setPesan("");
    const r = await kirim<{ baru: number; diperbarui: number; bentrok_dipakai_file: number; bentrok_pertahankan_sedia: number }>("POST", "/api/v1/mahasiswi/impor/terapkan", { csv: berkas!.csv, pemetaan: peta, keputusan: putus });
    setSibuk(false);
    if (!r.ok) return setPesan(r.pesan);
    selesai(`Impor selesai: ${r.isi.baru} baru, ${r.isi.diperbarui} diperbarui, ${bentrok.length} bentrok diputuskan. Tercatat di Catatan aktivitas.`);
  }
  const galatPeta = berkas ? galatPemetaan(peta) : [];

  return (
    <Modal judul="Impor data akademik" tutup={tutup} lebar={860}>
      <div className="row" style={{ marginBottom: 12 }}>{LANGKAH.map((l, i) => <span key={l} className={`tag ${i === langkah ? "t-biru" : "t-abu"}`} aria-current={i === langkah ? "step" : undefined}>{l}</span>)}</div>
      {pesan && <p className="note n-bad" role="alert">{pesan}</p>}

      {langkah === 0 && (
        <>
          <div className="note n-info">CSV dari bagian akademik (di Excel: Simpan sebagai › CSV). Kunci: NIM (format 2023.03.2532: tahun masuk, kode prodi, nomor urut).</div>
          <div style={{ border: "1px dashed var(--line-strong)", borderRadius: 12, padding: 16, margin: "12px 0" }} className="between">
            <span>{berkas ? `${berkas.nama} · ${n(berkas.baris)} baris · ${berkas.header.length} kolom` : "Belum ada file"}</span>
            <label className="btn">Pilih file…<input type="file" accept=".csv,text/csv" onChange={pilih} style={{ display: "none" }} /></label>
          </div>
          <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn pri" disabled={!berkas} onClick={() => setLangkah(1)}>Lanjut</button></div>
        </>
      )}

      {langkah === 1 && berkas && (
        <>
          <p className="small">SEDIA menebak dari nama kolom. Ubah bila salah. Kamar, alergi, dan persetujuan tidak ada di data akademik; diisi di UKK dan tidak ditimpa.</p>
          <div className="tbl"><table>
            <thead><tr><th>Kolom di file</th><th>Contoh isi</th><th>Masuk ke</th></tr></thead>
            <tbody>{berkas.header.map((h, i) => (
              <tr key={i}><td>{h}</td><td className="small muted">{berkas.contoh[i]}</td>
                <td><select aria-label={`Masuk ke untuk kolom ${h}`} value={peta[i]} onChange={(e) => setPeta((p) => p.map((x, k) => (k === i ? e.target.value : x)))}>
                  <option value={ABAIKAN}>(Abaikan)</option>{BIDANG_IMPOR.map((b) => <option key={b.id} value={b.id}>{b.label}{b.wajib ? " *" : ""}</option>)}
                </select></td></tr>
            ))}</tbody>
          </table></div>
          {galatPeta.map((g) => <p key={g} className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{g}</p>)}
          <p className="small muted">* wajib dipetakan. No. HP diubah ke format 0812-3301-1011, nama prodi dari singkatan (HKI, HES, IH, BSA) atau kode. Tahun dan kode prodi di NIM dicocokkan dengan kolom Prodi dan Angkatan; yang tidak cocok ditolak.</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setLangkah(0)}>Kembali</button>
            <button className="btn pri" disabled={galatPeta.length > 0 || sibuk} onClick={periksa}>Lanjut</button>
          </div>
        </>
      )}

      {langkah === 2 && hasil && (
        <>
          <div className="row" style={{ marginBottom: 8 }}>
            {(Object.keys(LABEL) as StatusBaris[]).map((s) => <span key={s} className={`tag ${LABEL[s][1]}`}>{n(hasil.jumlah[s])} {LABEL[s][0].toLowerCase()}{s === "sama" ? ", dilewati" : s === "bentrok" ? ", perlu dipilih" : s === "ditolak" ? ", tidak diterapkan" : ""}</span>)}
          </div>
          <div className="tbl"><table>
            <thead><tr><th>Status</th><th>Baris</th><th>NIM · nama</th><th>Keterangan</th></tr></thead>
            <tbody>{hasil.baris.map((b) => (
              <tr key={`${b.baris}-${b.nim}`}>
                <td><span className={`tag ${LABEL[b.status][1]}`}>{LABEL[b.status][0]}</span></td><td className="num">{b.baris}</td>
                <td><span className="num">{b.nim || "—"}</span> · {b.nama || "—"}</td>
                <td className="small">{b.keterangan}
                  {b.status === "bentrok" && (
                    <div className="row" style={{ marginTop: 4 }}>
                      {([["file", "Pakai data file"], ["sedia", "Pertahankan SEDIA"]] as const).map(([v, l]) => (
                        <button key={v} className="btn sm" aria-pressed={putus[b.nim] === v} style={putus[b.nim] === v ? { background: "var(--primary-tint)", borderColor: "var(--primary)" } : undefined} onClick={() => setPutus((p) => ({ ...p, [b.nim]: v }))}>{l}</button>
                      ))}
                    </div>)}
                </td>
              </tr>
            ))}</tbody>
          </table></div>
          {hasil.baris.length === 0 && <p className="small muted">Tidak ada baris yang berubah.</p>}
          <p className="small muted">Baris yang ditolak tidak diterapkan; perbaiki di file lalu impor lagi. Baris sah tetap diterapkan.</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setLangkah(1)}>Kembali</button>
            <button className="btn pri" disabled={belum > 0 || sibuk} onClick={terapkan}>{belum > 0 ? `Pilih ${belum} bentrok dulu` : `Terapkan ${n(perubahan)} perubahan`}</button>
          </div>
        </>
      )}
    </Modal>
  );
}
