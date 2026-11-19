"use client";
import { useState } from "react";
import { jenisHasil, labelHasil, teksObat, type JenisHasil } from "../../lib/mahasiswi/riwayat";
import { ZONA_KLINIK } from "../../lib/zona";
import { DialogKoreksi } from "./DialogKoreksi";
import { DialogSuratRiwayat } from "./DialogSuratRiwayat";
import type { RiwayatWire } from "./tipe";

const HARI_MS = 86_400_000;
const HARI_BULAN = 30, HARI_TRIWULAN = 90, HARI_TAHUN = 365;
const hariTgl = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const kapanKoreksi = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const jam = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA_KLINIK, hour: "2-digit", minute: "2-digit" });
const NADA = { ok: "t-ok", biru: "t-biru", warn: "t-kuning" } as const;
const PILIHAN_HASIL: [JenisHasil | "", string][] = [["", "Semua"], ["kembali", "Kembali beraktivitas"], ["surat", "Istirahat (surat)"], ["rujuk", "Dirujuk"]];
const PILIHAN_TANGGAL: [number, string][] = [[0, "Semua waktu"], [HARI_BULAN, "30 hari terakhir"], [HARI_TRIWULAN, "3 bulan terakhir"], [HARI_TAHUN, "Setahun terakhir"]];
const teksVital = (v: RiwayatWire["vital"]) => (v && Object.keys(v).length ? Object.entries(v).map(([k, x]) => `${k} ${x}`).join(" · ") : "Tidak diukur");

/** `diubah` dipanggil setelah koreksi atau surat berubah: induk menampilkan pesan dan memuat ulang profil. */
export function RiwayatBerobat({ nomor, riwayat, daftarPenyakit, diubah }: { nomor: string; riwayat: RiwayatWire[]; daftarPenyakit: { kode: string; nama: string }[]; diubah: (pesan: string) => void }) {
  const [hasil, setHasil] = useState<JenisHasil | "">("");
  const [penyakit, setPenyakit] = useState("");
  const [hari, setHari] = useState(0);
  const [buka, setBuka] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ id: string; jenis: "surat" | "koreksi" } | null>(null);
  const [sekarang] = useState(() => Date.now());
  const namaKode = new Map(riwayat.flatMap((r) => (r.kode_penyakit ?? []).map((k, i) => [k, r.nama_penyakit[i] ?? k] as const)));
  const tampil = riwayat.filter((r) => (!hasil || jenisHasil(r.hasil) === hasil) && (!penyakit || r.kode_penyakit?.includes(penyakit))
    && (!hari || (sekarang - new Date(r.mulai).getTime()) / HARI_MS <= hari));
  const adaSaring = !!(hasil || penyakit || hari);
  const saring = (f: () => void) => { f(); setBuka(null); };

  return (
    <section className="blok" aria-label="Riwayat berobat">
      <div className="blok-h"><h3>Riwayat berobat</h3></div>
      {riwayat.length === 0 ? <div className="note n-info">Belum pernah berobat ke UKK.</div> : (
        <>
          <div className="pf-saring">
            <label className="field"><span>Hasil kunjungan</span>
              <select value={hasil} onChange={(e) => saring(() => setHasil(e.target.value as JenisHasil | ""))}>{PILIHAN_HASIL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="field"><span>Penyakit</span>
              <select value={penyakit} onChange={(e) => saring(() => setPenyakit(e.target.value))}><option value="">Semua</option>{[...namaKode].map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="field"><span>Tanggal</span>
              <select value={hari} onChange={(e) => saring(() => setHari(Number(e.target.value)))}>{PILIHAN_TANGGAL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          <div className="between small muted" style={{ margin: "8px 0 2px" }}>
            <span>{tampil.length} dari {riwayat.length} kunjungan</span>
            {adaSaring && <button className="btn sm ghost" onClick={() => saring(() => { setHasil(""); setPenyakit(""); setHari(0); })}>Hapus filter</button>}
          </div>
          {tampil.length === 0 && <div className="note n-info">Tidak ada kunjungan yang cocok.</div>}
          {tampil.map((r) => {
            const l = labelHasil(r.hasil, r.hari_surat, r.rujuk_tujuan);
            const hasilTeks = r.hasil_koreksi ?? l.teks;
            const terbuka = buka === r.id;
            const d = new Date(r.mulai);
            const obat = r.obat_koreksi ?? teksObat(r.obat);
            return (
              <div key={r.id}>
                <button type="button" className={`rwb${terbuka ? " on" : ""}`} aria-expanded={terbuka} onClick={() => setBuka(terbuka ? null : r.id)}>
                  <span className="rwb-titik" />
                  <span className="rwb-isi">
                    <span className="small muted tebal">{hariTgl.format(d)} · pukul {jam.format(d)}</span><br />
                    <b>{r.nama_penyakit.join(", ") || "Tanpa diagnosis"}</b> <span className="small muted">{r.kode_penyakit?.join(", ")}</span><br />
                    <span className={`tag ${NADA[l.nada]}`}>{hasilTeks}</span> {r.surat?.status === "batal" && <span className="tag t-merah">Surat dibatalkan</span>} {!!r.surat?.revisi && r.surat.status !== "batal" && <span className="tag t-ok">Surat revisi {r.surat.revisi}</span>} <span className="small muted">{obat}</span>
                  </span>
                  <span className="muted" aria-hidden="true">{terbuka ? "▴" : "▾"}</span>
                </button>
                {terbuka && (
                  <div className="rwd kv">
                    <div>Keluhan</div><div>{r.keluhan || "—"}</div>
                    <div>Tanda vital</div><div>{teksVital(r.vital)}</div>
                    <div>Penyakit</div><div>{r.nama_penyakit.length ? r.nama_penyakit.map((n, i) => `${n} (${r.kode_penyakit?.[i]})`).join(", ") : "—"}</div>
                    <div>Obat</div><div>{obat || "—"}</div>
                    <div>Tindakan</div><div>{r.tindakan?.join("; ") || "—"}</div>
                    <div>Hasil</div><div>{hasilTeks}</div>
                    {r.alasan_rujuk && <><div>Alasan rujuk</div><div>{r.alasan_rujuk}</div></>}
                    <div>Perawat</div><div>{r.perawat ?? "—"}</div>
                    {r.koreksi.length > 0 && (
                      <div className="koreksi" style={{ gridColumn: "1 / -1" }}>
                        {r.koreksi.map((k) => (
                          <div key={k.kapan}><b>Dikoreksi {kapanKoreksi.format(new Date(k.kapan))}</b> oleh {k.oleh ?? "Sistem"} · {k.alasan}<br />
                            <span className="muted">Sebelumnya: <s>{k.sebelum.penyakit} · {k.sebelum.obat} · {k.sebelum.hasil}</s></span></div>
                        ))}
                      </div>
                    )}
                    <div className="rwd-aksi">
                      <button type="button" className="btn" onClick={() => setDialog({ id: r.id, jenis: "koreksi" })}>Koreksi kunjungan</button>
                      {r.surat && <button type="button" className="btn" onClick={() => setDialog({ id: r.id, jenis: "surat" })}>Lihat surat {r.surat.jenis === "SK" ? "istirahat" : "rujukan"}</button>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
      {(() => {
        const r = riwayat.find((x) => x.id === dialog?.id);
        if (!r || !dialog) return null;
        return dialog.jenis === "surat" ? <DialogSuratRiwayat nomor={nomor} r={r} tutup={() => setDialog(null)} diubah={diubah} />
          : <DialogKoreksi nomor={nomor} r={r} daftarPenyakit={daftarPenyakit} tutup={() => setDialog(null)} diubah={diubah} />;
      })()}
    </section>
  );
}
