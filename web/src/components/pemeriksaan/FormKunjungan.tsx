"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ALASAN_BATAL, CHIP_KELUHAN, type AcuanPenyakit } from "../../lib/acuanPemeriksaan";
import { alergiKena, keluhanBerat, peringatanVital, tambahKata, urutkanKode } from "../../lib/rumus/pemeriksaan";
import { HARI_SURAT_MAKS } from "../../db/schema/pasien";
import type { Aktif, BarisAntre, DrafTampil, ObatPilih } from "../../server/pemeriksaan/halaman";
import { ZONA_KLINIK } from "../../lib/zona";
import { toast } from "../belanja/kirim";
import { useBukaLaci } from "../shell/LaciProfil";
import { kirimPeriksa } from "./kirim";
import { bisaLanjut } from "../../lib/rumus/pemeriksaan";
import type { PengaturanPeriksa } from "../../lib/pengaturan";
import type { SuratData } from "../../server/pemeriksaan/surat";
import { ringkasVital } from "../../lib/rumus/pemeriksaan";
import { BarisTerakhir } from "./BarisTerakhir";
import { DialogSurat } from "./DialogSurat";
import { Lanjutan } from "./Lanjutan";
import { ObatTindakan } from "./ObatTindakan";

const VITAL_UTAMA = [["suhu", "Suhu °C", "36,8"], ["tensi", "Tensi", "110/70"], ["nadi", "Nadi /menit", "80"], ["napas", "Napas /menit", "18"]] as const;
const VITAL_LAIN = [["spo2", "SpO₂ %", "98"], ["gds", "Gula darah", "110"], ["bb", "Berat kg", "50"], ["nyeri", "Skala nyeri 0–10", "3"]] as const;
const HASIL_WAKIL = [["cukup", "Cukup obat", "Diantar teman ke kamar"], ["datang", "Minta datang sendiri", "Bila belum membaik dalam 1–2 hari"]] as const;
const HASIL = [["kembali", "Kembali beraktivitas", "Kuliah/asrama seperti biasa"], ["istirahat", "Istirahat di asrama", "Dengan surat keterangan untuk dosen"], ["rujuk", "Dirujuk", "Ke puskesmas, klinik, atau RS"]] as const;

/** Kartu kunjungan (pemeriksaan.md §3.5–3.11): empat bagian dan bilah aksi. Isian dipegang di sini; Jeda dan Selesai mengirim semuanya. */
export function FormKunjungan({ aktif, katalog, berikut, namaPerawat, pengaturan, acuan }: { acuan: AcuanPenyakit; aktif: Aktif; katalog: ObatPilih[]; berikut: BarisAntre | null; namaPerawat: string; pengaturan: PengaturanPeriksa }) {
  const router = useRouter();
  const NAMA_KODE = acuan.nama;
  const [draf, setDraf] = useState<DrafTampil>(aktif.draf);
  const [lain, setLain] = useState(false);
  const [saring, setSaring] = useState("");
  const [batal, setBatal] = useState(false);
  const [surat, setSurat] = useState<SuratData | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const kotakKode = useRef<HTMLDivElement>(null);
  const { orang } = aktif;
  const buka = useBukaLaci();
  const wakil = aktif.seri === "W";
  const tamu = orang.jenis === "tamu";
  const bisaWali = orang.jenis === "mahasiswi";
  const adaWaliSetuju = aktif.wali.some((w) => w.setuju);
  const ubah = useCallback((p: Partial<DrafTampil>) => setDraf((d) => ({ ...d, ...p })), []);
  const peringatan = peringatanVital(draf.vital);
  const ubin = urutkanKode(acuan.penyakit, draf.keluhan, saring);

  const badan = () => ({
    antrean_id: aktif.id, vital: draf.vital, keluhan: draf.keluhan, kode: draf.kode,
    obat: draf.obat.map((o) => ({ obat_id: o.obatId, jumlah: o.jumlah, aturan: o.aturan })), tak_terlayani: draf.takTerlayani.map((t) => ({ obat_id: t.obatId, diminta: t.diminta })), tindakan: draf.tindakan, catatan: draf.catatan,
    hasil: draf.hasil, hari_surat: draf.hariSurat, rujuk_tujuan: draf.rujukTujuan || (pengaturan.rujukan[0] ?? ""), alasan_rujuk: draf.alasanRujuk, kabari_wali: draf.kabariWali,
  });

  async function jalankan(aksi: string, extra: object, pesan: string) {
    setSibuk(true);
    const ok = await kirimPeriksa(aksi, extra);
    setSibuk(false);
    if (ok) { toast(pesan); router.refresh(); }
    return ok;
  }
  const jeda = () => jalankan("jeda", badan(), "Dijeda. Isian disimpan; buka lagi dari antrean.");
  async function selesai() {
    if (!draf.kode.length) { toast('Pilih minimal satu penyakit (boleh "Belum pasti").'); kotakKode.current?.scrollIntoView({ behavior: "smooth" }); return; }
    const kena = draf.obat.map((b) => alergiKena(orang.alergi, katalog.find((o) => o.id === b.obatId)?.nama ?? "")).find(Boolean);
    if (kena) { toast(`Ada obat yang cocok dengan alergi ${kena}. Hapus dulu.`); return; }
    if (draf.hasil === "rujuk" && !draf.alasanRujuk.trim()) { toast("Tulis alasan rujukan dulu."); return; }
    const ok = await jalankan("selesai", badan(), `${orang.nama} selesai.${berikut ? ` Memanggil ${berikut.nomor}.` : ""}`);
    if (ok && berikut) await kirimPeriksa("panggil", { antrean_id: berikut.id }).then(() => router.refresh());
  }
  const selesaiRef = useRef(selesai);
  useEffect(() => { selesaiRef.current = selesai; });
  useEffect(() => {
    const tombol = (e: KeyboardEvent) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void selesaiRef.current(); } };
    window.addEventListener("keydown", tombol);
    return () => window.removeEventListener("keydown", tombol);
  }, []);

  const pilihKode = (k: string) => ubah({ kode: draf.kode.includes(k) ? draf.kode.filter((x) => x !== k) : [...draf.kode, k] });
  const lihatSurat = (jenis: "SK" | "RJ") => {
    const kodeUtama = draf.kode[0];
    const utama = kodeUtama && NAMA_KODE[kodeUtama] ? { kode: kodeUtama, nama: NAMA_KODE[kodeUtama] } : undefined;
    const sekarang = new Date();
    setSurat({
      jenis, nomor: null, kode: null, tanggal: sekarang.toLocaleDateString("en-CA", { timeZone: ZONA_KLINIK }), jam: sekarang.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: ZONA_KLINIK }).replace(":", "."),
      hari: jenis === "SK" ? draf.hariSurat : null, penyakit: utama ? `${utama.nama} (${utama.kode})` : null, tujuan: draf.rujukTujuan || (pengaturan.rujukan[0] ?? ""), alasan: draf.alasanRujuk,
      orang: { nama: orang.nama, nomorIdentitas: orang.nomorIdentitas, jenis: orang.jenis, unit: orang.unit, angkatan: orang.angkatan, kamar: [orang.asrama, orang.kamar].filter(Boolean).join(" ") || null,
        tempatTglLahir: [orang.tempatLahir, orang.tanggalLahir].filter(Boolean).join(", "), alamat: orang.alamat ?? "", alergi: orang.alergi },
      keluhan: draf.keluhan, vital: ringkasVital(draf.vital),
      penanganan: [draf.obat.map((b) => `${katalog.find((o) => o.id === b.obatId)?.nama ?? ""} ${b.jumlah}`).join(", "), draf.tindakan.join(", ")].filter(Boolean).join("; "), perawat: namaPerawat, jabatanTtd: "", hijriah: null, qr: null, status: "berlaku", revisi: 0, jejak: [],
    });
  };
  const ringkas = [draf.kode.length ? draf.kode.map((k) => NAMA_KODE[k]).join(", ") : "penyakit belum dipilih", draf.obat.length ? `${draf.obat.length} obat` : "", draf.tindakan.length ? `${draf.tindakan.length} tindakan` : ""].filter(Boolean).join(" · ");
  const inisial = orang.nama.split(" ").slice(0, 2).map((x) => x[0]).join("");

  return (
    <section className="card pm-kunjungan" aria-label="Kunjungan">
      {wakil && aktif.pengambil && <div className="pm-pita"><b>DIWAKILKAN</b> · obat diambilkan oleh <b>{aktif.pengambil.nama}</b> (kamar {aktif.pengambil.kamar ?? "—"}) · hanya obat bebas, tanpa surat</div>}
      {aktif.darurat && <div className="pm-pita pm-pita-darurat"><b>DARURAT</b> · dilayani tanpa antre{tamu ? " · tamu" : ""}</div>}
      <div className="pm-sp">
        <div className="pm-pasien">
          <span className="pm-ava" aria-hidden>{inisial}</span>
          <div><div className="small muted">{aktif.nomor} · {aktif.keperluan}</div><h2>{orang.nama}</h2>
            <div className="small muted">{orang.jenis === "mahasiswi" ? `NIM ${orang.nomorIdentitas} · Kamar ${orang.kamar ?? "—"} · ${orang.unit} ${orang.angkatan ?? ""}` : orang.unit}</div></div>
        </div>
        <div className="row">
          {orang.alergi.length ? <span className="tag t-merah">Alergi: {orang.alergi.join(", ")}</span> : !tamu && <span className="tag t-ok">Alergi: tidak ada</span>}
          {orang.kronis.length > 0 && <span className="tag t-kuning">{orang.kronis.join(", ")}</span>}
          {aktif.jumlahKunjungan > 0 && <span className="tag t-abu">{aktif.jumlahKunjungan} kunjungan sebelumnya</span>}
          {!tamu && <button type="button" className="btn sm" onClick={() => buka?.({ jenis: "orang", id: orang.nomorIdentitas, nama: orang.nama })}>Profil & riwayat</button>}
        </div>
      </div>
      {aktif.terakhir && <BarisTerakhir terakhir={aktif.terakhir} namaKode={NAMA_KODE} />}

      <div className="pm-bagian"><div className="pm-judul"><span className="pm-no">1</span><h3>Tanda vital</h3><span className="small muted">{wakil ? "tidak diukur, yang sakit tidak datang" : "bila perlu, boleh dilewati"}</span></div>
      {!wakil && <><div className="pm-vital">
        {[...VITAL_UTAMA, ...(lain ? VITAL_LAIN : [])].map(([k, label, contoh]) => (
          <div key={k} className="field"><label htmlFor={`pm-${k}`}>{label}</label>
            <input id={`pm-${k}`} inputMode="decimal" placeholder={contoh} value={draf.vital[k] ?? ""} onChange={(e) => ubah({ vital: { ...draf.vital, [k]: e.target.value } })} /></div>
        ))}
      </div>
      {!lain && <button type="button" className="btn ghost sm" onClick={() => setLain(true)}>+ SpO₂, gula darah, berat, skala nyeri</button>}
      {peringatan.length > 0 && <p className="note n-bad" role="alert">{peringatan.join(" · ")}</p>}</>}

      </div>
      <div className="pm-bagian"><div className="pm-judul"><span className="pm-no">2</span><h3>Keluhan dan penyakit</h3><span className="small muted">boleh lebih dari satu</span></div>
      {!wakil && bisaLanjut(aktif.terakhir) && <Lanjutan namaKode={NAMA_KODE} terakhir={aktif.terakhir!} draf={draf} ubah={ubah} katalog={katalog} alergi={orang.alergi} aturan={pengaturan.aturan} />}
      <div className="field"><label htmlFor="pm-keluhan">{wakil ? "Keluhan menurut cerita teman" : "Keluhan, dengan kata-kata pasien"}</label>
        <textarea id="pm-keluhan" rows={2} placeholder="mis. demam sejak semalam, batuk, tenggorokan sakit" value={draf.keluhan} onChange={(e) => ubah({ keluhan: e.target.value })} /></div>
      {wakil && keluhanBerat(draf.keluhan) && <p className="note n-bad" role="alert">Keluhan terdengar berat. Minta yang sakit datang sendiri, atau minta musyrifah menengok ke kamar.</p>}
      <div className="chips">{CHIP_KELUHAN.map((k) => <button key={k} type="button" className="pm-chipq" onClick={() => ubah({ keluhan: tambahKata(draf.keluhan, k) })}>+ {k}</button>)}</div>
      <div ref={kotakKode}>
        <div className="field"><label>Penyakit (kode untuk laporan)</label></div>
        {draf.kode.length === 0 ? <p className="pm-ket">Belum dipilih. Ketuk salah satu di bawah; ketuk lagi untuk membatalkan. Yang pertama dipilih menjadi penyakit utama.</p> : (
          <div className="chips">{draf.kode.map((k, i) => (
            <span key={k} className={`pm-kapsul${i === 0 ? " pm-utama" : ""}`}>{i === 0 ? "Utama: " : ""}{NAMA_KODE[k]} {k}
              {i > 0 && <button type="button" title="Jadikan utama" aria-label={`Jadikan ${NAMA_KODE[k]} utama`} onClick={() => ubah({ kode: [k, ...draf.kode.filter((x) => x !== k)] })}>↑</button>}
              <button type="button" title="Hapus" aria-label={`Hapus ${NAMA_KODE[k]}`} onClick={() => pilihKode(k)}>×</button></span>
          ))}</div>
        )}
        <div className="between">
          <span className="small">{ubin.some((u) => u.skor > 0) ? <><span className="tag t-ai">✦ Saran SEDIA</span> yang cocok dengan keluhan ditaruh paling depan</> : <span className="muted">Urut dari yang paling sering di UKK ini</span>}</span>
          <input className="pm-saring" value={saring} onChange={(e) => setSaring(e.target.value)} placeholder="Saring: nama atau kode…" aria-label="Saring kode penyakit" />
        </div>
        <div className="pm-ubin">
          {ubin.length ? ubin.map(({ kode, skor }) => {
            const on = draf.kode.includes(kode.kode);
            return <button key={kode.kode} type="button" aria-pressed={on} className={on ? "on" : skor > 0 ? "cocok" : ""} onClick={() => pilihKode(kode.kode)}>
              <b>{kode.nama}</b><span className="small muted">{kode.kode} · {kode.medis}</span></button>;
          }) : <p className="pm-ket">Tidak ada yang cocok. Pilih <b>Belum pasti (R69)</b> lalu koreksi nanti.</p>}
        </div>
      </div>

      </div>
      <div className="pm-bagian"><div className="pm-judul"><span className="pm-no">3</span><h3>Obat dan tindakan</h3><span className="small muted">keduanya boleh diisi bersamaan</span></div>
      <ObatTindakan acuan={acuan} draf={draf} ubah={ubah} katalog={katalog} alergi={orang.alergi} diwakilkan={wakil} aturan={pengaturan.aturan} tindakanBaku={pengaturan.tindakan} maksWakil={pengaturan.maksWakil} obatWakil={pengaturan.obatWakil} />

      </div>
      <div className="pm-bagian"><div className="pm-judul"><span className="pm-no">4</span><h3>Hasil kunjungan</h3></div>
      <div className="pm-hasilk" role="radiogroup" aria-label="Hasil kunjungan">
        {(wakil ? HASIL_WAKIL : HASIL).map(([nilai, judul, ket]) => (
          <label key={nilai} className={`pm-opt${draf.hasil === nilai ? " on" : ""}`}>
            <input type="radio" name="hasil" checked={draf.hasil === nilai} onChange={() => ubah({ hasil: nilai })} />
            <span><b>{judul}</b><br /><span className="small muted">{ket}</span></span></label>
        ))}
      </div>
      {draf.hasil === "istirahat" && (
        <div className="row"><span>Surat istirahat</span>
          <div className="pm-step"><button type="button" aria-label="Kurangi hari" onClick={() => ubah({ hariSurat: Math.max(1, draf.hariSurat - 1) })}>−</button>
            <span>{draf.hariSurat}</span>
            <button type="button" aria-label="Tambah hari" onClick={() => ubah({ hariSurat: Math.min(HARI_SURAT_MAKS, draf.hariSurat + 1) })}>+</button></div><span>hari</span>
          <button type="button" className="btn sm" onClick={() => lihatSurat("SK")}>Lihat surat</button></div>
      )}
      {draf.hasil === "rujuk" && (
        <div className="pm-duakol">
          <div className="field"><label htmlFor="pm-tujuan">Tujuan</label>
            <select id="pm-tujuan" value={draf.rujukTujuan || (pengaturan.rujukan[0] ?? "")} onChange={(e) => ubah({ rujukTujuan: e.target.value })}>{pengaturan.rujukan.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div className="field"><label htmlFor="pm-alasan">Alasan (wajib)</label>
            <input id="pm-alasan" placeholder="mis. demam 3 hari, suhu 39,5" value={draf.alasanRujuk} onChange={(e) => ubah({ alasanRujuk: e.target.value })} /></div>
        </div>
      )}
      {draf.hasil === "rujuk" && <button type="button" className="btn sm" onClick={() => lihatSurat("RJ")}>Lihat surat rujukan</button>}
      {draf.hasil === "rujuk" && bisaWali && (
        <label className="row"><input type="checkbox" checked={draf.kabariWali} onChange={(e) => ubah({ kabariWali: e.target.checked })} />
          <span>Kabari wali ({aktif.wali.length ? aktif.wali.map((w) => `${w.hubungan} ${w.nama}`).join(", ") : "belum ada kontak"})</span>
          <span className={`tag ${adaWaliSetuju ? "t-ok" : "t-kuning"}`}>{adaWaliSetuju ? "pasien sudah setuju" : "tanyakan persetujuan pasien dulu"}</span></label>
      )}

      </div>

      <div className="pm-bilah">
        <span className="row"><button type="button" className="btn" disabled={sibuk} onClick={jeda}>Jeda</button>
          <button type="button" className="btn ghost merah" disabled={sibuk} onClick={() => setBatal(true)}>Batalkan</button></span>
        <span className="row"><span className="small muted" id="pm-ringkas">{ringkas}</span>
          <button type="button" className="btn pri" disabled={sibuk} onClick={selesai}>{berikut ? `Selesai & panggil ${berikut.nomor}` : "Selesai"}</button></span>
      </div>

      {surat && <DialogSurat pratinjau={surat} tutup={() => setSurat(null)} />}
      {batal && (
        <div className="modal-bg"><div className="modal" role="dialog" aria-modal="true" aria-label="Batalkan kunjungan">
          <h2>Batalkan kunjungan?</h2><p className="small muted pm-ket-nol">Isian dibuang. Alasan tercatat di Catatan aktivitas.</p>
          <div className="pm-kolom">{ALASAN_BATAL.map((a) => (
            <button key={a} type="button" className="btn" disabled={sibuk} onClick={async () => { if (await jalankan("batal", { antrean_id: aktif.id, alasan: a }, `Kunjungan dibatalkan: ${a}.`)) setBatal(false); }}>{a}</button>
          ))}</div>
          <div className="row pm-aksi-dialog"><button type="button" className="btn" onClick={() => setBatal(false)}>Tutup</button></div>
        </div></div>
      )}
    </section>
  );
}
