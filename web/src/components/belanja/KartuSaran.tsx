"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { angka, rp } from "../../lib/format";
import { tambahHari, tglPendek } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";
import { BeliMendesak, type BeliMendesakProps } from "./BeliMendesak";
import { TombolDialog, TombolLangsung } from "./DialogAksi";

export type SaranTampil = { obatId: string; nama: string; satuan: string; stok: number; jumlah: number; kelompok: "mendesak" | "rutin" | "tahan"; batasTanggal: string | null; batasHari: number | null; harga: number; hariCukup: number | null; lamaTunggu: number; rinci: string };

const MAKS_TAHAN = 6;
const SEPEKAN_HARI = 7, DUA_PEKAN_HARI = 14; // pilihan tanggal di samping "hari ini" dan saran SEDIA (belanja.md §8.5)
const HARI_PILIHAN_TAMBAHAN = [SEPEKAN_HARI, DUA_PEKAN_HARI];
const TENGGAT_BAWAAN_HARI = 7;
/** Hari stok kosong sebelum barang datang bila diajukan `tunda` hari lagi; 0 = ada penyangga. */
const hariKosong = (s: SaranTampil, tunda: number) => (s.hariCukup === null ? 0 : Math.max(0, Math.round(s.lamaTunggu - (s.hariCukup - tunda))));
const kata = (nama: string) => nama.split(" ")[0];

/** Saran SEDIA ✦ "kapan memesan" untuk Draf kosong (belanja.md §3.5a), dari rumus pesan di server. */
export function KartuSaran({ berkasId, jenis, saran, belanjaMendesak, hari }: { berkasId: string; jenis: "rutin" | "mendesak"; saran: SaranTampil[]; belanjaMendesak: BeliMendesakProps; hari: string }) {
  const router = useRouter();
  const mendesak = saran.filter((s) => s.kelompok === "mendesak");
  const rutin = saran.filter((s) => s.kelompok === "rutin");
  const tahan = saran.filter((s) => s.kelompok === "tahan");
  const saranHari = rutin.length ? Math.min(...rutin.map((s) => s.batasHari ?? TENGGAT_BAWAAN_HARI)) : TENGGAT_BAWAAN_HARI;
  const [pilih, setPilih] = useState<number | null>(null);
  const T = pilih ?? saranHari;
  const bisaGabungan = rutin.length > 0 && jenis === "rutin";
  const [kapan, setKapan] = useState<"hari_ini" | "gabungan">(mendesak.length ? "hari_ini" : "gabungan");
  const mode = mendesak.length && bisaGabungan ? kapan : mendesak.length ? "hari_ini" : "gabungan";
  const opsi = [...new Set([0, saranHari, ...HARI_PILIHAN_TAMBAHAN])].sort((a, b) => a - b);
  const terlambat = rutin.filter((s) => (s.batasHari ?? TENGGAT_BAWAAN_HARI) < T);
  const tenggat = tambahHari(hari, T);
  const kalimat = [
    mendesak.length ? <><b>{mendesak.length} obat mendesak</b> ({mendesak.map((s) => kata(s.nama)).join(", ")}) stoknya sudah di titik pesan, jadi diajukan <b>hari ini</b>.</> : null,
    rutin.length ? <><b>{rutin.length} obat lainnya</b> dikumpulkan jadi satu belanja{tenggat ? <> yang diajukan paling lambat <b>{tglPendek(tenggat)}</b></> : ""}.</> : null,
    tahan.length ? <>{tahan.length} obat ditahan karena stoknya masih cukup.</> : null,
  ].filter(Boolean);
  return (
    <div className="stack bl-saran">
      <div className="ai">
        <div className="lbl">✦ SARAN SEDIA · KAPAN MEMESAN</div>
        {kalimat.length ? kalimat.map((k, i) => <span key={i}>{i > 0 && " "}{k}</span>) : "Semua obat sudah ada di pengajuan."}
      </div>
      {mendesak.length > 0 && bisaGabungan && (
        <div>
          <div className="kecil mut">Mau diajukan kapan?</div>
          <div className="bl-opsi-tgl" role="group" aria-label="Kapan diajukan">
            <button type="button" className={`btn${mode === "hari_ini" ? " on" : ""}`} aria-pressed={mode === "hari_ini"} onClick={() => setKapan("hari_ini")}>
              <b>Hari ini</b><span className="kecil mut">{mendesak.length} obat mendesak</span>
            </button>
            <button type="button" className={`btn${mode === "gabungan" ? " on" : ""}`} aria-pressed={mode === "gabungan"} onClick={() => setKapan("gabungan")}>
              <b>Belanja gabungan</b><span className="kecil mut">{rutin.length} obat · {tglPendek(tenggat)}</span>
            </button>
          </div>
        </div>
      )}
      {mendesak.length > 0 && mode === "hari_ini" && (
        <div className="bl-blok bl-blok-bad">
          <div className="sp"><h3>Ajukan hari ini · {mendesak.length} obat</h3><span className="kecil">Barang butuh waktu, stok tidak menunggu</span></div>
          <div className="st8">{mendesak.map((s) => <Baris key={s.obatId} s={s} tag={hariKosong(s, 0) ? { kelas: "t-merah", teks: `bisa kosong ±${hariKosong(s, 0)} hari` } : { kelas: "t-kuning", teks: "tanpa penyangga" }} />)}</div>
          <div className="kecil mut">Kalau stok kosong sebelum barang datang, beli sendiri dulu (talangan), nanti diganti keuangan.</div>
          <div className="row">
            {jenis === "rutin"
              ? <TombolLangsung label={`Buat pengajuan mendesak · ${mendesak.length} obat`} kelas="pri" id="baru" aksi="mendesak" sukses="Pengajuan mendesak disusun. Periksa lalu ajukan hari ini."
                sesudah={(h) => router.push(`/belanja?buka=${h.berkasId}`)} />
              : <TombolLangsung label="✦ Tambahkan saran mendesak" kelas="pri" id={berkasId} aksi="saran" sukses="Saran mendesak ditambahkan." />}
            <TombolDialog label="Beli sendiri dulu (talangan)" dialog={(tutup) => <BeliMendesak {...belanjaMendesak} onTutup={tutup} />} />
          </div>
        </div>
      )}
      {bisaGabungan && mode === "gabungan" && (
        <div className="bl-blok">
          <div className="sp"><h3>Belanja gabungan · {rutin.length} obat</h3><span className="kecil">Satu nota, satu persetujuan keuangan</span></div>
          <div>
            <div className="kecil mut">Diajukan ke keuangan tanggal:</div>
            <div className="bl-opsi-tgl">
              {opsi.map((d) => (
                <button key={d} type="button" className={`btn${d === T ? " on" : ""}`} aria-pressed={d === T} onClick={() => setPilih(d)}>
                  <b>{tglPendek(tambahHari(hari, d))}</b><span className="kecil mut">{d === 0 ? "hari ini" : d === saranHari ? "saran SEDIA" : `${d} hari lagi`}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="kecil">{terlambat.length
            ? <><span className="tag t-merah">{terlambat.length} terlambat</span> {terlambat.map((s) => kata(s.nama)).join(", ")} akan habis sebelum barang datang.</>
            : <><span className="tag t-ok">Semua aman</span> tidak ada yang habis sebelum barang datang.</>}</div>
          <div className="st8">{rutin.map((s) => <Baris key={s.obatId} s={s} tag={(s.batasHari ?? TENGGAT_BAWAAN_HARI) < T ? (hariKosong(s, T) ? { kelas: "t-merah", teks: `kosong ±${hariKosong(s, T)} hari` } : { kelas: "t-kuning", teks: "penyangga terpakai" }) : { kelas: "t-ok", teks: "aman" }} />)}</div>
          <div><TombolLangsung label={`✦ Jadwalkan belanja gabungan · ${tglPendek(tenggat)}`} kelas="acc" id={berkasId} aksi="saran" badan={{ hari: T }} sukses="Belanja gabungan dijadwalkan." /></div>
        </div>
      )}
      {tahan.length > 0 && <div className="kecil mut">Ditahan ({tahan.length}): {tahan.slice(0, MAKS_TAHAN).map((s) => `${kata(s.nama)} stok ${angka(s.stok)}`).join(" · ")}{tahan.length > MAKS_TAHAN ? " …" : ""}</div>}
    </div>
  );
}

function Baris({ s, tag }: { s: SaranTampil; tag: { kelas: string; teks: string } }) {
  return (
    <div className="bl-baris">
      <div>
        <div className="tebal"><NamaProfil jenis="obat" id={s.obatId}>{s.nama}</NamaProfil></div>
        <div className="kecil mut">stok {angka(s.stok)} {s.satuan} · saran beli {angka(s.jumlah)} {s.satuan} · {rp(s.jumlah * s.harga)}</div>
        <details className="kenapa"><summary>Kenapa jumlah ini?</summary><div className="kecil">{s.rinci}</div></details>
      </div>
      <div className="bl-q"><span className={`tag ${tag.kelas}`}>{tag.teks}</span></div>
      <div className="bl-v">{s.batasHari === 0 ? <b>Hari ini</b> : s.batasTanggal ? <b>{tglPendek(s.batasTanggal)}</b> : "—"}<div className="kecil mut">batas ajukan</div></div>
    </div>
  );
}
