"use client";
import { useState } from "react";
import { jenisHasil, labelHasil, type JenisHasil } from "../../lib/mahasiswi/riwayat";
import { ZONA_KLINIK } from "../../lib/zona";
import type { RiwayatWire } from "./tipe";

const HARI_MS = 86_400_000;
const HARI_BULAN = 30, HARI_TRIWULAN = 90, HARI_TAHUN = 365;
const hariTgl = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const jam = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, hour: "2-digit", minute: "2-digit" });
const NADA = { ok: "t-ok", biru: "t-biru", warn: "t-kuning" } as const;
const PILIHAN_HASIL: [JenisHasil | "", string][] = [["", "Semua"], ["kembali", "Kembali beraktivitas"], ["surat", "Istirahat (surat)"], ["rujuk", "Dirujuk"]];
const PILIHAN_TANGGAL: [number, string][] = [[0, "Semua waktu"], [HARI_BULAN, "30 hari terakhir"], [HARI_TRIWULAN, "3 bulan terakhir"], [HARI_TAHUN, "Setahun terakhir"]];
const teksVital = (v: RiwayatWire["vital"]) => (v && Object.keys(v).length ? Object.entries(v).map(([k, x]) => `${k} ${x}`).join(" · ") : "Tidak diukur");

export function RiwayatBerobat({ riwayat }: { riwayat: RiwayatWire[] }) {
  const [hasil, setHasil] = useState<JenisHasil | "">("");
  const [penyakit, setPenyakit] = useState("");
  const [hari, setHari] = useState(0);
  const [buka, setBuka] = useState<string | null>(null);
  const [sekarang] = useState(() => Date.now());
  const kode = [...new Set(riwayat.flatMap((r) => r.kode_penyakit ?? []))];
  const tampil = riwayat.filter((r) => (!hasil || jenisHasil(r.hasil) === hasil) && (!penyakit || r.kode_penyakit?.includes(penyakit))
    && (!hari || (sekarang - new Date(r.mulai).getTime()) / HARI_MS <= hari));
  const adaSaring = !!(hasil || penyakit || hari);
  const saring = (f: () => void) => { f(); setBuka(null); };

  return (
    <section className="card" style={{ padding: 14, marginTop: 12 }} aria-label="Riwayat berobat">
      <h4 style={{ margin: "0 0 8px" }}>Riwayat berobat</h4>
      {riwayat.length === 0 ? <div className="note n-info">Belum pernah berobat ke UKK.</div> : (
        <>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))" }}>
            <label className="field"><span className="small muted">Hasil kunjungan</span>
              <select value={hasil} onChange={(e) => saring(() => setHasil(e.target.value as JenisHasil | ""))}>{PILIHAN_HASIL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="field"><span className="small muted">Penyakit</span>
              <select value={penyakit} onChange={(e) => saring(() => setPenyakit(e.target.value))}><option value="">Semua</option>{kode.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="field"><span className="small muted">Tanggal</span>
              <select value={hari} onChange={(e) => saring(() => setHari(Number(e.target.value)))}>{PILIHAN_TANGGAL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          <div className="between small muted" style={{ margin: "8px 0" }}>
            <span>{tampil.length} dari {riwayat.length} kunjungan</span>
            {adaSaring && <button className="btn sm ghost" onClick={() => saring(() => { setHasil(""); setPenyakit(""); setHari(0); })}>Hapus filter</button>}
          </div>
          {tampil.length === 0 && <div className="note n-info">Tidak ada kunjungan yang cocok.</div>}
          {tampil.map((r) => {
            const l = labelHasil(r.hasil, r.hari_surat, r.rujuk_tujuan);
            const terbuka = buka === r.id;
            const d = new Date(r.mulai);
            return (
              <div key={r.id} style={{ borderLeft: "2px solid var(--primary)", paddingLeft: 12, marginBottom: 8 }}>
                <button type="button" aria-expanded={terbuka} onClick={() => setBuka(terbuka ? null : r.id)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
                  <div className="small muted">{hariTgl.format(d)} · pukul {jam.format(d)}</div>
                  <div><b>{r.kode_penyakit?.join(", ") || "Tanpa diagnosis"}</b> <span className={`tag ${NADA[l.nada]}`}>{l.teks}</span> <span aria-hidden="true">{terbuka ? "▴" : "▾"}</span></div>
                </button>
                {terbuka && (
                  <div className="kv" style={{ marginTop: 6 }}>
                    <div>Keluhan</div><div>{r.keluhan || "—"}</div>
                    <div>Tanda vital</div><div>{teksVital(r.vital)}</div>
                    <div>Penyakit</div><div>{r.kode_penyakit?.join(", ") || "—"}</div>
                    <div>Tindakan</div><div>{r.tindakan?.join("; ") || "—"}</div>
                    <div>Hasil</div><div>{l.teks}</div>
                    {r.alasan_rujuk && <><div>Alasan rujuk</div><div>{r.alasan_rujuk}</div></>}
                    <div>Perawat</div><div>{r.perawat ?? "—"}</div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
