"use client";
import { useRouter } from "next/navigation";
import { angka, rp } from "../../lib/format";
import { tglPendek } from "../../lib/tanggal";
import { NamaProfil } from "../shell/LaciProfil";
import { BeliMendesak, type BeliMendesakProps } from "./BeliMendesak";
import { TombolDialog, TombolLangsung } from "./DialogAksi";

export type SaranTampil = { obatId: string; nama: string; satuan: string; stok: number; jumlah: number; kelompok: "mendesak" | "rutin" | "tahan"; batasTanggal: string | null; harga: number };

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
    mendesak.length ? `${mendesak.length} obat mendesak (${mendesak.map((s) => kata(s.nama)).join(", ")}) stoknya sudah di titik pesan, jadi diajukan hari ini.` : "",
    rutin.length ? `${rutin.length} obat lainnya dikumpulkan jadi satu belanja${tenggat ? ` yang diajukan paling lambat ${tglPendek(tenggat)}` : ""}.` : "",
    tahan.length ? `${tahan.length} obat ditahan karena stoknya masih cukup.` : "",
  ].filter(Boolean).join(" ") || "Semua obat sudah ada di pengajuan.";
  return (
    <div className="ai bl-saran">
      <div className="lbl">✦ SARAN SEDIA · KAPAN MEMESAN</div>
      <p>{kalimat}</p>
      {mendesak.length > 0 && (
        <div className="bl-blok bl-blok-bad">
          <h3>Ajukan hari ini · {mendesak.length} obat</h3>
          {mendesak.map((s) => <Baris key={s.obatId} s={s} />)}
          <p className="small muted">Kalau stok kosong sebelum barang datang, beli sendiri dulu (talangan), nanti diganti keuangan.</p>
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
          <h3>Belanja gabungan · {rutin.length} obat</h3>
          {rutin.map((s) => <Baris key={s.obatId} s={s} />)}
          <TombolLangsung label={`✦ Jadwalkan belanja gabungan${tenggat ? ` · ${tglPendek(tenggat)}` : ""}`} kelas="acc" id={berkasId} aksi="saran" sukses="Belanja gabungan dijadwalkan." />
        </div>
      )}
      {tahan.length > 0 && <p className="small muted">Ditahan ({tahan.length}): {tahan.slice(0, MAKS_TAHAN).map((s) => `${kata(s.nama)} stok ${angka(s.stok)}`).join(" · ")}{tahan.length > MAKS_TAHAN ? " …" : ""}</p>}
    </div>
  );
}

function Baris({ s }: { s: SaranTampil }) {
  return (
    <div className="bl-baris">
      <div><b><NamaProfil jenis="obat" id={s.obatId}>{s.nama}</NamaProfil></b><div className="small muted">stok {angka(s.stok)} {s.satuan}</div></div>
      <div className="r"><b>{s.jumlah} {s.satuan}</b><div className="small muted">{rp(s.jumlah * s.harga)}{s.batasTanggal ? ` · ajukan paling lambat ${tglPendek(s.batasTanggal)}` : ""}</div></div>
    </div>
  );
}
