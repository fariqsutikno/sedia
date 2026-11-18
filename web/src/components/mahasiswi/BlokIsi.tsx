"use client";
import { useState } from "react";
import { ASRAMA, DAFTAR_ALERGI, DAFTAR_HUBUNGAN, GOLONGAN_DARAH, PRODI, formatHp, linkTelepon, linkWhatsApp, namaWali, tanpaSapaan } from "../../lib/mahasiswi/identitas";
import type { Blok } from "../../lib/mahasiswi/validasi";
import { BlokProfil } from "./BlokProfil";
import { Isian } from "./Modal";
import type { Galat, ProfilWire, WaliWire } from "./tipe";

type Umum = { p: ProfilWire; ubah: Blok | null; setUbah: (b: Blok) => void; batal: () => void; selesai: (pesan: string) => void; bolehUbah: boolean };
const tglPanjang = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
export const tampilTanggal = (iso: string | null) => (iso ? tglPanjang.format(new Date(`${iso}T00:00:00Z`)) : "—");
const kosong = (v: string | number | null | undefined) => (v === null || v === undefined || v === "" ? "—" : String(v));

function Kv({ k, v, penuh }: { k: string; v: React.ReactNode; penuh?: boolean }) {
  return <div style={penuh ? { gridColumn: "1 / -1" } : undefined}><div className="small muted">{k}</div><div>{v}</div></div>;
}
const GRID = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 12px" } as const;

export function BlokData({ p, ubah, setUbah, batal, selesai, bolehUbah }: Umum) {
  const [d, setD] = useState({ tanggalLahir: p.tanggal_lahir ?? "", tempatLahir: p.tempat_lahir ?? "", prodi: p.unit, angkatan: String(p.angkatan ?? ""), asrama: p.asrama ?? "", kamar: p.kamar ?? "", alamat: p.alamat ?? "", hp: p.hp ?? "" });
  const [galat, setGalat] = useState<Galat>({});
  const set = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }));
  const pegawai = p.jenis !== "mahasiswi";
  const sedang = ubah === "diri";
  const teks = (k: keyof typeof d, label: string, tipe = "text") => (
    <Isian label={label} untuk={`ud-${k}`} galat={galat[k]}>
      <input id={`ud-${k}`} type={tipe} value={d[k]} onChange={(e) => set(k)(k === "hp" ? formatHp(e.target.value) : e.target.value)} aria-invalid={!!galat[k]} />
    </Isian>
  );
  return (
    <BlokProfil judul={pegawai ? "Data pegawai" : "Data pasien"} blok="diri" nomor={p.nomor} bolehUbah={bolehUbah && !pegawai} sedangUbah={sedang} bukaUbah={() => setUbah("diri")} batal={batal}
      selesai={selesai} setGalat={setGalat}
      ambilNilai={() => ({ ...d, angkatan: Number(d.angkatan) || null, diAsrama: !!d.asrama })}>
      {!sedang ? (
        <div style={GRID}>
          {pegawai ? <><Kv k="NIP" v={p.nomor} /><Kv k="Jabatan" v={kosong(p.unit)} penuh /></> : <>
            <Kv k="NIM" v={<span className="num">{p.nomor}</span>} /><Kv k="Angkatan" v={kosong(p.angkatan)} />
            <Kv k="Program studi" v={p.unit} penuh /><Kv k="Asrama" v={kosong(p.asrama)} /><Kv k="Kamar" v={kosong(p.kamar)} />
            <Kv k="Tempat, tanggal lahir" v={p.tempat_lahir || p.tanggal_lahir ? `${p.tempat_lahir ?? "—"}, ${tampilTanggal(p.tanggal_lahir)}` : "—"} penuh />
            <Kv k="HP pasien" v={kosong(p.hp)} penuh /><Kv k="Alamat rumah" v={kosong(p.alamat)} penuh />
          </>}
        </div>
      ) : (
        <div className="fm-edit">
          <Kv k="NIM (tidak bisa diubah)" v={<span className="num">{p.nomor}</span>} />
          <fieldset className="fm-sub">
            <legend>Akademik</legend>
            <div className="fm-dua">
              <Isian label="Program studi" untuk="ud-prodi" galat={galat.prodi}>
                <select id="ud-prodi" value={d.prodi} onChange={(e) => set("prodi")(e.target.value)}>{PRODI.map((x) => <option key={x.kode}>{x.nama}</option>)}</select>
              </Isian>
              {teks("angkatan", "Angkatan", "number")}
            </div>
          </fieldset>
          <fieldset className="fm-sub">
            <legend>Tempat tinggal</legend>
            <div className="fm-dua">
              <Isian label="Asrama" untuk="ud-asrama" galat={galat.asrama}>
                <select id="ud-asrama" value={d.asrama} onChange={(e) => set("asrama")(e.target.value)}>
                  <option value="">Tidak tinggal di asrama</option>{ASRAMA.map((a) => <option key={a.huruf}>{a.nama}</option>)}
                </select>
              </Isian>
              {teks("kamar", "Kamar")}
            </div>
            {teks("alamat", "Alamat rumah")}
          </fieldset>
          <fieldset className="fm-sub">
            <legend>Pribadi</legend>
            <div className="fm-dua">{teks("tanggalLahir", "Tanggal lahir", "date")}{teks("tempatLahir", "Tempat lahir")}</div>
            {teks("hp", "HP pasien")}
          </fieldset>
        </div>
      )}
    </BlokProfil>
  );
}

/** Daftar teks yang bisa ditambah dan dihapus (alergi, penyakit menahun). null = belum dijawab; [] = Tidak ada. */
function DaftarIsi({ nilai, setNilai, label, saran, id, galat }: { nilai: string[] | null; setNilai: (v: string[] | null) => void; label: string; saran?: string[]; id: string; galat?: string }) {
  const [baru, setBaru] = useState("");
  const tambah = () => {
    const t = baru.trim();
    if (t && !(nilai ?? []).some((x) => x.toLowerCase() === t.toLowerCase())) setNilai([...(nilai ?? []), t]);
    setBaru("");
    document.getElementById(id)?.focus();
  };
  return (
    <Isian label={label} untuk={id} galat={galat}>
      <div className="row">
        {nilai === null && <span className="tag t-kuning">Belum dijawab</span>}
        {nilai?.length === 0 && <span className="small"><b>Tidak ada</b></span>}
        {nilai?.map((x) => <span key={x} className="tag t-merah">{x} <button type="button" aria-label={`Hapus ${x}`} onClick={() => setNilai(nilai.filter((y) => y !== x))} style={{ border: 0, background: "none", color: "inherit", cursor: "pointer" }}>×</button></span>)}
        {nilai === null && <button type="button" className="btn sm" onClick={() => setNilai([])}>Tidak ada</button>}
      </div>
      <div className="row">
        <input id={id} type="text" list={saran ? `${id}-s` : undefined} value={baru} placeholder="Ketik lalu Tambah…" style={{ flex: 1 }}
          onChange={(e) => setBaru(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambah(); } }} />
        <button type="button" className="btn sm" onClick={tambah}>Tambah</button>
      </div>
      {saran && <datalist id={`${id}-s`}>{saran.map((s) => <option key={s} value={s} />)}</datalist>}
    </Isian>
  );
}

export function BlokKesehatan({ p, ubah, setUbah, batal, selesai, bolehUbah }: Umum) {
  const k = p.klinis!;
  const [d, setD] = useState({ alergi: k.alergi, kondisiKronis: k.kondisi_kronis, golonganDarah: k.golongan_darah ?? "" });
  const [galat, setGalat] = useState<Galat>({});
  const sedang = ubah === "kesehatan";
  return (
    <BlokProfil judul="Kesehatan" blok="kesehatan" nomor={p.nomor} bolehUbah={bolehUbah} sedangUbah={sedang} bukaUbah={() => setUbah("kesehatan")} batal={batal} selesai={selesai} setGalat={setGalat} ambilNilai={() => d}>
      {!sedang ? (
        <div style={GRID}>
          <Kv penuh k="Alergi obat" v={k.alergi === null ? <span className="tag t-kuning">Belum dijawab</span> : k.alergi.length ? k.alergi.map((a) => <span key={a} className="tag t-merah" style={{ marginRight: 4 }}>{a}</span>) : <b>Tidak ada</b>} />
          <Kv k="Golongan darah" v={kosong(k.golongan_darah)} />
          <Kv k="Penyakit menahun" v={k.kondisi_kronis === null ? "Belum dijawab" : k.kondisi_kronis.length ? k.kondisi_kronis.join(", ") : "Tidak ada"} />
        </div>
      ) : (
        <div className="fm-edit">
          <DaftarIsi id="uk-alergi" label="Alergi obat" nilai={d.alergi} setNilai={(v) => setD((x) => ({ ...x, alergi: v }))} saran={DAFTAR_ALERGI} galat={galat.alergi} />
          <DaftarIsi id="uk-kronis" label="Penyakit menahun" nilai={d.kondisiKronis} setNilai={(v) => setD((x) => ({ ...x, kondisiKronis: v }))} galat={galat.kondisiKronis} />
          <Isian label="Golongan darah" untuk="uk-goldar" galat={galat.golonganDarah}>
            <select id="uk-goldar" value={d.golonganDarah} onChange={(e) => setD((x) => ({ ...x, golonganDarah: e.target.value }))}>
              <option value="">—</option>{GOLONGAN_DARAH.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Isian>
        </div>
      )}
    </BlokProfil>
  );
}

type IsiWali = { hubungan: string; nama: string; hp: string; setujuDikabari: boolean | null };
const dariWire = (w: WaliWire): IsiWali => ({ hubungan: w.hubungan, nama: w.nama, hp: w.hp, setujuDikabari: w.setuju_dikabari });

export function BlokWali({ p, ubah, setUbah, batal, selesai, bolehUbah }: Umum) {
  const [d, setD] = useState<IsiWali[]>(p.wali.map(dariWire));
  const [galat, setGalat] = useState<Galat>({});
  const sedang = ubah === "wali";
  const ubahSatu = (i: number, isi: Partial<IsiWali>) => setD((x) => x.map((w, n) => (n === i ? { ...w, ...isi } : w)));
  const setuju = p.wali.some((w) => w.setuju_dikabari);
  return (
    <BlokProfil judul="Kontak wali" blok="wali" nomor={p.nomor} bolehUbah={bolehUbah} sedangUbah={sedang} bukaUbah={() => setUbah("wali")} batal={batal} selesai={selesai} setGalat={setGalat} ambilNilai={() => ({ wali: d })}>
      {!sedang ? (
        <>
          {p.wali.length === 0 && <div className="note n-warn">Belum ada kontak.</div>}
          {p.wali.map((w, i) => (
            <div key={w.urutan} className="list-row" style={{ padding: "8px 0" }}>
              <div>
                <b>{namaWali(w)}</b> <span className="tag t-abu">{w.hubungan}</span>{i === 0 && p.wali.length > 1 && <span className="tag t-biru" style={{ marginLeft: 4 }}>utama</span>}
                <div className="small muted num">{w.hp}</div>
              </div>
              <div className="row">
                <a className="btn sm" href={linkTelepon(w.hp)}>Telepon</a>
                <a className="btn sm" href={linkWhatsApp(w.hp)} target="_blank" rel="noopener noreferrer" style={{ color: "#0B7A3E" }}>WhatsApp</a>
              </div>
            </div>
          ))}
          <p className="small" style={setuju ? { color: "var(--ink-muted)" } : { color: "var(--warning)", fontWeight: 700 }}>
            {setuju ? "Pasien setuju wali dikabari saat dirujuk/darurat." : "Belum ada persetujuan pasien untuk mengabari wali."}
          </p>
        </>
      ) : (
        <div className="fm-edit">
          {d.map((w, i) => (
            <fieldset key={i} className="fm-sub">
              <legend>Kontak {i + 1}{i === 0 && d.length > 1 ? " · utama" : ""}</legend>
              <div className="fm-dua">
                <Isian label="Hubungan" untuk={`uw-${i}-h`} galat={galat[`wali.${i}.hubungan`]}>
                  <select id={`uw-${i}-h`} value={w.hubungan} onChange={(e) => ubahSatu(i, { hubungan: e.target.value })}>
                    <option value="">Pilih…</option>{DAFTAR_HUBUNGAN.map((h) => <option key={h}>{h}</option>)}
                  </select>
                </Isian>
                <Isian label="No. HP / WhatsApp" untuk={`uw-${i}-hp`} galat={galat[`wali.${i}.hp`]}>
                  <input id={`uw-${i}-hp`} type="tel" value={w.hp} onChange={(e) => ubahSatu(i, { hp: formatHp(e.target.value) })} />
                </Isian>
              </div>
              <Isian label="Nama (tanpa sapaan)" untuk={`uw-${i}-n`} galat={galat[`wali.${i}.nama`]}>
                <input id={`uw-${i}-n`} type="text" value={w.nama} onChange={(e) => ubahSatu(i, { nama: e.target.value })} onBlur={(e) => ubahSatu(i, { nama: tanpaSapaan(e.target.value) })} />
              </Isian>
              <fieldset className="fm-tanya">
                <legend className="small muted">Pasien setuju UKK mengabari wali bila dirujuk atau darurat</legend>
                <div className="radio-row">
                  {[true, false].map((v) => <label key={String(v)}><input type="radio" name={`uw-${i}-s`} checked={w.setujuDikabari === v} onChange={() => ubahSatu(i, { setujuDikabari: v })} /> {v ? "Ya" : "Tidak"}</label>)}
                </div>
                {galat[`wali.${i}.setujuDikabari`] && <span className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat[`wali.${i}.setujuDikabari`]}</span>}
              </fieldset>
              {i > 0 && <button type="button" className="btn sm" onClick={() => setD((x) => [x[i], ...x.filter((_, n) => n !== i)])}>Jadikan utama</button>}
            </fieldset>
          ))}
          {galat.wali && <p className="small" role="alert" style={{ color: "var(--danger)", fontWeight: 700 }}>{galat.wali}</p>}
          <button type="button" className="btn sm" onClick={() => setD((x) => [...x, { hubungan: "", nama: "", hp: "", setujuDikabari: null }])}>+ Tambah kontak</button>
        </div>
      )}
    </BlokProfil>
  );
}
