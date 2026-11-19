"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import "../../styles/profil.css";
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
export function ProfilOrang({ nomor, kembali, bukaDi }: { nomor: string; kembali?: () => void; bukaDi?: { label: string; href: string } }) {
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
    <div className="st">
      {node}
      <div className="phead">
        <div className="pf-ava" aria-hidden="true">{inisialDari(p.nama)}</div>
        <div className="pf-judul"><h2>{p.nama}</h2><div className="small muted">{mhs ? `Mahasiswi · ${p.unit} ${p.angkatan ?? ""}` : p.unit}</div></div>
        {kembali && <button className="btn sm" onClick={kembali}>‹ Kembali</button>}
        {bukaDi && <button className="btn sm" onClick={() => { tutupLaci(); router.push(bukaDi.href); }}>{bukaDi.label}</button>}
        <button className="btn sm" onClick={tutupLaci} autoFocus>Tutup</button>
      </div>

      {k && (
        <div className="row">
          {k.alergi === null ? <span className="tag t-kuning">Alergi belum dijawab</span>
            : k.alergi.length ? k.alergi.map((a) => <span key={a} className="tag t-merah">Alergi {a}</span>) : <span className="tag t-ok">Tidak ada alergi</span>}
          {k.kondisi_kronis?.map((x) => <span key={x} className="tag t-kuning">{x}</span>)}
          <span className="tag t-abu">{k.riwayat.length} kunjungan</span>
        </div>
      )}

      <BlokData key={`data-${generasi}`} {...umum} />
      {k && mhs && <BlokKesehatan key={`kes-${generasi}`} {...umum} />}
      {mhs && <BlokWali key={`wali-${generasi}`} {...umum} />}
      {!k && mhs && <div className="ket">Kesehatan dan riwayat berobat hanya untuk perawat.</div>}
      {k && <RiwayatBerobat nomor={p.nomor} riwayat={k.riwayat} daftarPenyakit={k.daftar_penyakit} diubah={(pesan) => { tampil(pesan); setMuatKe((n) => n + 1); }} />}

      {p.versi.length > 0 && (
        <details className="blok">
          <summary className="tebal">Riwayat perubahan data ({p.versi.length})</summary>
          {p.versi.map((v, i) => (
            <div key={i} className="small pf-versi">
              <b>{{ diri: "Data diri", kesehatan: "Kesehatan", wali: "Kontak wali" }[v.blok]}</b> <span className="small muted">· {kapan.format(new Date(v.kapan))} · {v.oleh ?? "Sistem"}</span>
              {v.perubahan.map((c) => <div key={c.label} className="small">{c.label}: <s className="muted">{c.lama}</s> → <b>{c.baru}</b></div>)}
            </div>
          ))}
        </details>
      )}

      {!mhs && <div className="ket">Pegawai berobat ditanggung kampus, tidak ditagih.</div>}

      {k && (
        <section className="blok st8" aria-label="Status">
          <div className="blok-h"><h3>Status</h3><span className={`tag ${NADA_STATUS[p.status]}`}>{LABEL_STATUS[p.status]}</span></div>
          <div className="pil">
            {(Object.keys(LABEL_STATUS) as (keyof typeof LABEL_STATUS)[]).map((s) => (
              <button key={s} className={s === p.status ? "on" : undefined} aria-current={s === p.status ? "true" : undefined} onClick={() => pilihStatus(s)}>{s === "nonaktif" ? "Nonaktif" : LABEL_STATUS[s]}</button>
            ))}
          </div>
          <div className="small muted">Alumni &amp; nonaktif tidak muncul di pencarian Pemeriksaan, tetapi riwayatnya tetap tersimpan.</div>
          {mhs && p.kurang.length > 0 && <div className="peringatan">Belum ada {p.kurang.join(" dan ")}. Lengkapi lewat tombol Ubah.</div>}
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
