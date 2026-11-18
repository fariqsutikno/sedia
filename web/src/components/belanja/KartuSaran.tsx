"use client";
import { useRouter } from "next/navigation";
import { angka, rp } from "../../lib/format";
import { tglPendek } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";
import { BeliMendesak, type BeliMendesakProps } from "./BeliMendesak";
import { TombolDialog, TombolLangsung } from "./DialogAksi";

export type SaranTampil = { obatId: string; nama: string; satuan: string; stok: number; jumlah: number; kelompok: "mendesak" | "rutin" | "tahan"; batasTanggal: string | null; batasHari: number | null; harga: number; hariCukup: number | null; rinci: string };

const MAKS_TAHAN = 6;
const kata = (nama: string) => nama.split(" ")[0];

/** Saran SEDIA ✦ "kapan memesan" untuk Draf kosong (belanja.md §3.5a), dari rumus pesan di server. */
export function KartuSaran({ berkasId, jenis, saran, belanjaMendesak }: { berkasId: string; jenis: "rutin" | "mendesak"; saran: SaranTampil[]; belanjaMendesak: BeliMendesakProps }) {
  const router = useRouter();
  const mendesak = saran.filter((s) => s.kelompok === "mendesak");
  const rutin = saran.filter((s) => s.kelompok === "rutin");
  const tahan = saran.filter((s) => s.kelompok === "tahan");
  const tenggat = rutin.map((s) => s.batasTanggal).filter((t): t is string => !!t).sort()[0];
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
      {mendesak.length > 0 && (
        <div className="bl-blok bl-blok-bad">
          <div className="sp"><h3>Ajukan hari ini · {mendesak.length} obat</h3><span className="kecil">Barang butuh waktu, stok tidak menunggu</span></div>
          <div className="st8">{mendesak.map((s) => <Baris key={s.obatId} s={s} tag="t-merah" />)}</div>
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
      {rutin.length > 0 && jenis === "rutin" && (
        <div className="bl-blok">
          <div className="sp"><h3>Belanja gabungan · {rutin.length} obat</h3><span className="kecil">Satu nota, satu persetujuan keuangan</span></div>
          {tenggat && (
            <div>
              <div className="kecil mut">Diajukan ke keuangan tanggal:</div>
              {/* Tanggal ditetapkan server dari batas ajukan paling awal; belum ada pilihan lain di API. */}
              <div className="bl-opsi-tgl"><div className="btn on" aria-current="date"><b>{tglPendek(tenggat)}</b><span className="kecil mut">saran SEDIA</span></div></div>
            </div>
          )}
          <div className="st8">{rutin.map((s) => <Baris key={s.obatId} s={s} tag="t-ok" />)}</div>
          <div><TombolLangsung label={`✦ Jadwalkan belanja gabungan${tenggat ? ` · ${tglPendek(tenggat)}` : ""}`} kelas="acc" id={berkasId} aksi="saran" sukses="Belanja gabungan dijadwalkan." /></div>
        </div>
      )}
      {tahan.length > 0 && <div className="kecil mut">Ditahan ({tahan.length}): {tahan.slice(0, MAKS_TAHAN).map((s) => `${kata(s.nama)} stok ${angka(s.stok)}`).join(" · ")}{tahan.length > MAKS_TAHAN ? " …" : ""}</div>}
    </div>
  );
}

const teksCukup = (hari: number | null) => (hari === null ? "" : hari < 1 ? "habis hari ini" : `cukup ±${Math.floor(hari)} hari`);

function Baris({ s, tag }: { s: SaranTampil; tag: string }) {
  const cukup = teksCukup(s.hariCukup);
  return (
    <div className="bl-baris">
      <div>
        <div className="tebal"><NamaProfil jenis="obat" id={s.obatId}>{s.nama}</NamaProfil></div>
        <div className="kecil mut">stok {angka(s.stok)} {s.satuan} · saran beli {angka(s.jumlah)} {s.satuan} · {rp(s.jumlah * s.harga)}</div>
        <details className="kenapa"><summary>Kenapa jumlah ini?</summary><div className="kecil">{s.rinci}</div></details>
      </div>
      <div className="bl-q">{cukup && <span className={`tag ${tag}`}>{cukup}</span>}</div>
      <div className="bl-v">{s.batasHari === 0 ? <b>Hari ini</b> : s.batasTanggal ? <b>{tglPendek(s.batasTanggal)}</b> : "—"}<div className="kecil mut">batas ajukan</div></div>
    </div>
  );
}
