"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTutupLaci } from "../shell/LaciProfil";
import { inisialDari } from "../../lib/nama";
import type { Blok } from "../../lib/mahasiswi/validasi";
import { BlokData, BlokKesehatan, BlokWali } from "./BlokIsi";
import { DialogStatus } from "./DialogStatus";
import { KartuBerobat } from "./KartuBerobat";
import { kirim } from "./kirim";
import { RiwayatBerobat } from "./RiwayatBerobat";
import { LABEL_STATUS, NADA_STATUS, type ProfilWire } from "./tipe";
import { useToast } from "./useToast";

const HTTP_TIDAK_DITEMUKAN = 404;
const kapan = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Isi laci profil (mahasiswi.md §3.5 dan §3.6). Server menentukan bagian apa yang dikirim; `klinis` kosong = peran tanpa izin pasien. */
export function ProfilOrang({ nomor }: { nomor: string }) {
  const router = useRouter();
  const tutupLaci = useTutupLaci();
  const { tampil, node } = useToast();
  const [p, setP] = useState<ProfilWire | null>(null);
  const [galat, setGalat] = useState("");
  const [muatKe, setMuatKe] = useState(0);
  const [generasi, setGenerasi] = useState(0); // naik = blok dibuat ulang dari data terbaru (draft lama dibuang)
  const [ubah, setUbah] = useState<Blok | null>(null);
  const [statusBaru, setStatusBaru] = useState<keyof typeof LABEL_STATUS | null>(null);
  const [kartu, setKartu] = useState(false);

  useEffect(() => {
    let batal = false;
    kirim<ProfilWire>("GET", `/api/v1/mahasiswi/${encodeURIComponent(nomor)}`).then((r) => {
      if (batal) return;
      if (r.ok) { setP(r.isi); setGalat(""); } else setGalat(r.status === HTTP_TIDAK_DITEMUKAN ? "Tidak ditemukan." : r.pesan);
    });
    return () => { batal = true; };
  }, [nomor, muatKe]);

  const batalUbah = () => { setUbah(null); setGenerasi((g) => g + 1); };
  const selesai = (pesan: string) => { tampil(pesan); batalUbah(); setMuatKe((n) => n + 1); router.refresh(); };

  if (galat) return <p className="muted" role="alert">{galat}</p>;
  if (!p) return <p className="muted">Memuat…</p>;
  const mhs = p.jenis === "mahasiswi";
  const k = p.klinis;
  const umum = { p, ubah, setUbah, batal: batalUbah, selesai, bolehUbah: true };
  const pilihStatus = (s: keyof typeof LABEL_STATUS) => (s === p.status ? tampil(`${p.nama} sudah ${LABEL_STATUS[s]}. Pilih status lain untuk mengubah.`) : setStatusBaru(s));

  return (
    <div>
      {node}
      <div className="row" style={{ gap: 12 }}>
        <div className="icirc" aria-hidden="true">{inisialDari(p.nama)}</div>
        <div><div style={{ fontSize: 18, fontWeight: 800 }}>{p.nama}</div><div className="small muted">{mhs ? `Mahasiswi · ${p.unit} ${p.angkatan ?? ""}` : p.unit}</div></div>
      </div>

      {k && (
        <div className="row" style={{ marginTop: 10 }}>
          {k.alergi === null ? <span className="chip c-warn">Alergi belum dijawab</span>
            : k.alergi.length ? k.alergi.map((a) => <span key={a} className="chip c-bad">Alergi {a}</span>) : <span className="chip c-ok">Tidak ada alergi</span>}
          {k.kondisi_kronis?.map((x) => <span key={x} className="chip c-warn">{x}</span>)}
          <span className="chip c-neu">{k.riwayat.length} kunjungan</span>
        </div>
      )}

      <BlokData key={`data-${generasi}`} {...umum} />
      {k && mhs && <BlokKesehatan key={`kes-${generasi}`} {...umum} />}
      {mhs && <BlokWali key={`wali-${generasi}`} {...umum} />}
      {!k && mhs && <div className="note n-info" style={{ marginTop: 12 }}>Kesehatan dan riwayat berobat hanya untuk perawat.</div>}
      {k && <RiwayatBerobat riwayat={k.riwayat} />}

      {p.versi.length > 0 && (
        <details className="card" style={{ padding: 14, marginTop: 12 }}>
          <summary>Riwayat perubahan data ({p.versi.length})</summary>
          {p.versi.map((v, i) => (
            <div key={i} style={{ marginTop: 8 }}>
              <b>{{ diri: "Data diri", kesehatan: "Kesehatan", wali: "Kontak wali" }[v.blok]}</b> <span className="small muted">· {kapan.format(new Date(v.kapan))} · {v.oleh ?? "Sistem"}</span>
              {v.perubahan.map((c) => <div key={c.label} className="small">{c.label}: <s className="muted">{c.lama}</s> → <b>{c.baru}</b></div>)}
            </div>
          ))}
        </details>
      )}

      {!mhs && <div className="note n-info" style={{ marginTop: 12 }}>Pegawai berobat ditanggung kampus, tidak ditagih.</div>}

      {k && (
        <section className="card" style={{ padding: 14, marginTop: 12 }} aria-label="Status">
          <div className="between"><h4 style={{ margin: 0 }}>Status</h4><span className={`chip ${NADA_STATUS[p.status]}`}>{LABEL_STATUS[p.status]}</span></div>
          <div className="row" style={{ margin: "8px 0" }}>
            {(Object.keys(LABEL_STATUS) as (keyof typeof LABEL_STATUS)[]).map((s) => (
              <button key={s} className="btn sm" aria-current={s === p.status ? "true" : undefined} style={s === p.status ? { background: "var(--primary-tint)", borderColor: "var(--primary)" } : undefined} onClick={() => pilihStatus(s)}>{s === "nonaktif" ? "Nonaktif" : LABEL_STATUS[s]}</button>
            ))}
          </div>
          <p className="small muted">Alumni &amp; nonaktif tidak muncul di pencarian Pemeriksaan, tetapi riwayatnya tetap tersimpan.</p>
          {mhs && p.kurang.length > 0 && <div className="note n-bad" style={{ marginBottom: 8 }}>Belum ada {p.kurang.join(" dan ")}. Lengkapi lewat tombol Ubah.</div>}
          <div className="row">
            <button className="btn pri" disabled={p.status !== "aktif"} onClick={() => { tutupLaci(); router.push(`/pemeriksaan?mulai=${encodeURIComponent(p.nomor)}`); }}>Mulai kunjungan</button>
            <button className="btn" onClick={() => setKartu(true)}>Cetak kartu berobat</button>
          </div>
        </section>
      )}
      {statusBaru && <DialogStatus p={p} baru={statusBaru} tutup={() => setStatusBaru(null)} selesai={(m) => { setStatusBaru(null); selesai(m); }} />}
      {kartu && <KartuBerobat p={p} tutup={() => setKartu(false)} />}
    </div>
  );
}
