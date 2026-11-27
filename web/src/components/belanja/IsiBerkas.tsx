import Link from "next/link";
import { hariKeEd, hariIni } from "../../lib/rumus/stok";
import { ZONA_KLINIK } from "../../lib/zona";
import { rp } from "../../lib/format";
import { tglPendek } from "../../lib/tanggal";
import { linkWhatsApp } from "../../lib/mahasiswi/identitas";
import { levelCukup, type IzinPenuh } from "../../server/auth/izin";
import type { DetailBerkas, Penerima, TagBayar } from "../../server/belanja/baca";
import { bolehMemutuskanSebagaiPimpinan } from "../../lib/aturanBelanja";
import { punyaGiliran } from "../../server/belanja/giliran";
import { NamaProfil } from "../shell/LaciProfil";
import { GantiTalangan, KoreksiNota } from "./AksiUang";
import { BatalkanBerkas } from "./BatalkanBerkas";
import { Belanja, type BarisBelanja } from "./Belanja";
import { Draf, type BarisDraf, type ObatPilihan } from "./Draf";
import { KartuSaran, type SaranTampil } from "./KartuSaran";
import type { BeliMendesakProps } from "./BeliMendesak";
import { GILIRAN_ANDA, GILIRAN_DRAF_KOSONG, JENIS_LABEL, LANGKAH_AKTIF, LANGKAH_JEJAK, LANGKAH_PIMPINAN, MENUNGGU, PUTUSAN_LABEL, STATUS_BELI_LABEL, STATUS_BELI_WARNA, TAG_BAYAR_KELAS, type Tahap } from "./label";
import { Legenda, PerKelompok, type KelompokObat } from "./KelompokBaris";
import { Putusan, type BarisPutusan } from "./Putusan";
import { PutusanPimpinan, TarikDariPimpinan } from "./TahapPimpinan";
import { Terima, type NotaTerima } from "./Terima";
import type { Tempat } from "./PilihTempat";

export type KonteksBerkas = {
  izin: IzinPenuh; penggunaId: string; punyaPin: boolean; sekarang: Date; peran: Partial<Record<Tahap, string>>; kelompok: KelompokObat; penerima: Partial<Record<Tahap, Penerima>>; sisaAnggaran: number | null; batasPimpinan: number | null;
  pilihan: ObatPilihan[]; saran: SaranTampil[]; tempat: Tempat[]; belanjaMendesak: BeliMendesakProps;
};

const tanggalDari = (d: Date) => hariIni(d);
const BULAN_AWAL = 5, BULAN_AKHIR = 7; // posisi bulan dalam "2026-11-19"

function Jejak({ d }: { d: DetailBerkas }) {
  const talangan = d.berkas.jenis === "talangan"; // jejak talangan dua langkah: pimpinan menahan langkah "Diganti keuangan"
  const lewatPimpinan = !talangan && (d.berkas.tahap === "menunggu_pimpinan" || d.berkas.pimpinanOleh !== null);
  const dasar = LANGKAH_JEJAK[d.berkas.jenis];
  const langkah = lewatPimpinan ? [...dasar.slice(0, 2), LANGKAH_PIMPINAN, ...dasar.slice(2)] : dasar;
  const asal = d.berkas.tahap === "menunggu_pimpinan" ? d.berkas.tahapSebelum : d.berkas.tahap; // kelebihan: langkah tempat berkas tertahan
  const dasarAktif = asal ? LANGKAH_AKTIF[asal] : LANGKAH_AKTIF.menunggu_pimpinan;
  const aktif = talangan ? Math.min(dasarAktif, 1) : lewatPimpinan && (asal ? dasarAktif >= 2 : false) ? dasarAktif + 1 : dasarAktif;
  return (
    <ol className="bl-jejak" aria-label="Tahap pengajuan">
      {langkah.map((l, i) => {
        const lewat = i < aktif;
        return <li key={l} className={lewat ? "lewat" : i === aktif ? "kini" : ""} aria-current={i === aktif ? "step" : undefined}>
          <i className="bl-bulat">{lewat ? "✓" : i + 1}</i><b>{l}</b>{i === aktif && "sekarang"}</li>;
      })}
    </ol>
  );
}

const KEPUTUSAN_GRUP = { setuju: ["Disetujui", "t-ok"], kurang: ["Dikurangi", "t-kuning"], tunda: ["Ditunda", "t-abu"] } as const;

function BarisBaca({ d, b }: { d: DetailBerkas; b: DetailBerkas["baris"][number] }) {
  const susun = d.berkas.tahap === "draf" || d.berkas.tahap === "diajukan";
  return (
    <div key={b.id} className={`bl-obr bl-baca ${b.putusan === "tunda" && !susun ? "bl-tunda" : ""}`}>
      <div className="bl-obr-nama"><b>{b.asal === "sedia" && "✦ "}<NamaProfil jenis="obat" id={b.obatId}>{b.nama}</NamaProfil></b>
        <div className="small muted">{b.alasan}{b.putusan !== "setuju" && b.alasanPutusan ? ` · alasan: ${b.alasanPutusan}` : ""}</div></div>
      <div className="bl-uang">{b.qty !== b.qtyDisetujui && !susun ? <><s>{b.qty}</s> → {b.qtyDisetujui}</> : b.qty} {b.satuan}</div>
      {!susun && d.berkas.jenis !== "talangan" && (d.berkas.tahap === "menunggu_pimpinan"
        ? <span className={`tag ${KEPUTUSAN_GRUP[b.putusan][1]}`}>{KEPUTUSAN_GRUP[b.putusan][0]}</span>
        : <span className={`tag ${STATUS_BELI_WARNA[b.status]}`}>{b.putusan === "tunda" ? PUTUSAN_LABEL.tunda : STATUS_BELI_LABEL[b.status]}</span>)}
      <div className="bl-uang"><b className={b.putusan === "tunda" ? "bl-coret" : ""}>{rp((susun || b.putusan === "tunda" ? b.qty : b.qtyDisetujui) * b.harga)}</b></div>
    </div>
  );
}

/** Mode baca: sebelum disetujui dikelompokkan menurut sisa hari stok; sesudah selesai menurut putusan keuangan. */
function DaftarBaca({ d, kelompok }: { d: DetailBerkas; kelompok: KelompokObat }) {
  const tahap = d.berkas.tahap;
  const adaSedia = d.baris.some((b) => b.asal === "sedia");
  if (tahap === "draf" || tahap === "diajukan") {
    return <>{adaSedia && <Legenda />}<PerKelompok baris={d.baris} kelompok={kelompok} tampil={(b) => <BarisBaca key={b.id} d={d} b={b} />} /></>;
  }
  if (tahap === "selesai" && d.berkas.jenis !== "talangan") {
    return (
      <>{(Object.keys(KEPUTUSAN_GRUP) as (keyof typeof KEPUTUSAN_GRUP)[]).map((p) => {
        const isi = d.baris.filter((b) => b.putusan === p);
        return isi.length ? (
          <div key={p} className="bl-kelompok">
            <div className="bl-ghead"><h3><span className={`tag ${KEPUTUSAN_GRUP[p][1]}`}>{KEPUTUSAN_GRUP[p][0]}</span> · {isi.length}</h3></div>
            <div className="bl-daftar">{isi.map((b) => <BarisBaca key={b.id} d={d} b={b} />)}</div>
          </div>
        ) : null;
      })}</>
    );
  }
  return <div className="bl-daftar">{d.baris.map((b) => <BarisBaca key={b.id} d={d} b={b} />)}</div>;
}

function NotaBaca({ d, bolehKoreksi, bolehGanti }: { d: DetailBerkas; bolehKoreksi: boolean; bolehGanti: boolean }) {
  return (
    <div className="stack">
      {d.nota.map((n) => {
        const efektif = n.nilai + n.koreksi.reduce((s, k) => s + k.nilai, 0);
        return (
          <div key={n.id} className="bl-nota">
            <div className="between">
              <div><b>{n.pemasokId ? <NamaProfil jenis="pemasok" id={n.pemasokId}>{n.tempatBeli}</NamaProfil> : n.tempatBeli}</b>
                <div className="small muted">{n.no} · {n.sumber === "talangan" ? "Talangan" : "Dana belanja"}{n.diterimaSendiri ? " · diterima sendiri" : ""}</div></div>
              <span className={`tag ${n.diterimaPada ? "t-ok" : "t-abu"}`}>{n.diterimaPada ? "Diterima" : "Belum diterima"}</span>
              <div className="r"><b>{rp(efektif)}</b>{n.koreksi.length > 0 && <div className="small muted bl-coret">{rp(n.nilai)}</div>}</div>
            </div>
            {n.koreksi.map((k) => <div key={k.id} className="note n-warn">Dikoreksi {tglPendek(k.tanggal)}: {rp(n.nilai)} → {rp(n.nilai + k.nilai)} · {k.alasanKoreksi}</div>)}
            <div className="row bl-kanan">
              {n.sumber === "talangan" && (n.diganti ? <span className="tag t-ok">Sudah diganti · {n.diganti.cara}</span>
                : bolehGanti ? <GantiTalangan berkasId={d.berkas.id} notaId={n.id} nilai={n.nilai} pembayar={d.pengaju ?? "perawat"} /> : <span className="tag t-kuning">Belum diganti</span>)}
              {bolehKoreksi && n.sumber !== "talangan" && <KoreksiNota berkasId={d.berkas.id} notaId={n.id} no={n.no} nilai={efektif} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Tenggat({ d, sekarang }: { d: DetailBerkas; sekarang: Date }) {
  const t = d.berkas.tenggat;
  if (d.berkas.tahap !== "draf" || !t) return null;
  const hari = hariKeEd(t, sekarang);
  if (d.berkas.jenis === "mendesak") return <div className="bl-giliran tolak">Ajukan <b>hari ini</b>: stok obat ini sudah di titik pesan. Makin lama diajukan, makin lama stok kosong.</div>;
  return <div className={`bl-giliran ${hari < 0 ? "tolak" : "anda"}`}>Ajukan ke keuangan paling lambat <b>{tglPendek(t)}</b> ({hari <= 0 ? "hari ini" : `${hari} hari lagi`}). Sesudah itu, obat yang batasnya lebih awal bisa habis sebelum barang datang.</div>;
}

/** Kolom kanan: satu berkas dengan isi dan tombol yang mengikuti tahap dan hak pemakai. */
export function IsiBerkas({ d, k }: { d: DetailBerkas; k: KonteksBerkas }) {
  const { berkas } = d;
  const tahap = berkas.tahap;
  const giliran = punyaGiliran(k.izin, tahap);
  const pengaju = d.pengaju ?? "perawat";
  const nilaiTampil = d.nota.length ? d.nilai.nota : tahap === "draf" || tahap === "diajukan" ? d.nilai.usulan : tahap === "menunggu_pimpinan" ? (berkas.nilaiMenunggu ?? d.nilai.disetujui) : d.nilai.disetujui;
  const pencatatNota = d.nota.flatMap((n) => [n.dicatatOleh, ...n.koreksi.map((x) => x.dicatatOleh)]);
  const bolehPutuskanPimpinan = giliran && tahap === "menunggu_pimpinan" && bolehMemutuskanSebagaiPimpinan(berkas, k.penggunaId, pencatatNota);
  const bolehTarik = tahap === "menunggu_pimpinan" && !berkas.tahapSebelum && levelCukup(k.izin.persetujuan_pesanan, "setujui");
  const bolehKoreksi = levelCukup(k.izin.persetujuan_pesanan, "setujui") && berkas.jenis !== "talangan" && (tahap === "dibelanjakan" || tahap === "selesai");
  const bolehBatalkan = (tahap === "draf" || tahap === "diajukan") && levelCukup(k.izin.pesanan, "kerjakan");
  const bolehGanti = levelCukup(k.izin.persetujuan_pesanan, "setujui");
  const dituju = tahap === "selesai" || tahap === "dibatalkan" ? undefined : k.penerima[tahap];
  const ingatkan = dituju?.telepon ? `${linkWhatsApp(dituju.telepon)}?text=${encodeURIComponent(`Halo ${dituju.nama}, ${berkas.no} (${berkas.judul}) di SEDIA menunggu Anda.`)}` : null;
  const strip = tahap === "selesai" || tahap === "dibatalkan" ? null : giliran && tahap === "menunggu_pimpinan" && !bolehPutuskanPimpinan
    ? <div className="bl-giliran tolak">Anda ikut menyusun, mengajukan, atau menyetujui pengajuan ini di tahap Keuangan, jadi tidak bisa memutuskan sebagai pimpinan. Minta pimpinan lain.</div>
    : giliran
    ? <div className="bl-giliran anda">Giliran Anda: {tahap === "draf" && !d.baris.length ? GILIRAN_DRAF_KOSONG : GILIRAN_ANDA[tahap]}</div>
    : (
      <div className="bl-giliran lain">
        <span>{MENUNGGU(tahap, k.peran[tahap] ?? "orang lain", pengaju)}</span>
        {ingatkan && <a className="btn sm" href={ingatkan} target="_blank" rel="noopener noreferrer">Ingatkan lewat WhatsApp</a>}
      </div>
    );
  const belumAdaBaris = !d.baris.length;

  const barisDraf: BarisDraf[] = d.baris.map((b) => ({ id: b.id, obatId: b.obatId, nama: b.nama, satuan: b.satuan, qty: b.qty, qtyAwal: b.qtyAwal, asal: b.asal, alasan: b.alasan, rinci: b.rinci, harga: b.harga }));
  const barisPutusan: BarisPutusan[] = barisDraf;
  const barisBelanja: BarisBelanja[] = d.baris.filter((b) => b.putusan !== "tunda").map((b) => ({
    id: b.id, obatId: b.obatId, nama: b.nama, satuan: b.satuan, qtyDisetujui: b.qtyDisetujui, harga: b.harga, status: b.status, tempatPesan: b.tempatPesan,
    noNota: d.nota.find((n) => n.id === b.notaId)?.no ?? null,
  }));
  const notaTerima: NotaTerima[] = d.nota.filter((n) => !n.diterimaPada && n.sumber !== "koreksi").map((n) => ({
    id: n.id, no: n.no, tempatBeli: n.tempatBeli, nilai: n.nilai,
    baris: d.baris.filter((b) => b.notaId === n.id).map((b) => ({ id: b.id, obatId: b.obatId, nama: b.nama, satuan: b.satuan, qtyBeli: b.qtyBeli ?? 0 })),
  }));

  return (
    <section className="card stack bl-kanan-kartu" aria-label={berkas.judul}>
      <Link href="/belanja" className="btn sm bl-kembali">← Semua pengajuan</Link>
      <div className="sp">
        <div>
          <h2>{berkas.judul}</h2>
          <div className="kecil mut">{berkas.no} · {JENIS_LABEL[berkas.jenis]} · dibuat {tglPendek(tanggalDari(berkas.createdAt))}{d.tagBayar && <TagBayarTeks t={d.tagBayar} />}{d.pimpinan && <> · disetujui pimpinan {d.pimpinan}</>}</div>
        </div>
        <b className="bl-nilai">{rp(nilaiTampil)}</b>
      </div>
      {tahap === "dibatalkan" ? <div className="bl-giliran lain">Pengajuan ini dibatalkan. Obatnya tidak diproses; SEDIA bisa menyusun usulan baru.</div> : <Jejak d={d} />}
      {strip}
      {tahap !== "menunggu_pimpinan" && berkas.alasanPimpinan && <div className="bl-giliran tolak">Dikembalikan pimpinan: “{berkas.alasanPimpinan}”. {tahap === "diajukan" ? "Putuskan ulang, kurangi, atau kembalikan ke perawat." : "Kelebihan nilai belum disetujui: langkah berikutnya tertahan sampai pimpinan menyetujui; koreksi nota bila nilainya keliru."}</div>}
      {tahap === "draf" && berkas.alasanTolak && <div className="bl-giliran tolak">Dikembalikan {d.penyetuju ?? "keuangan"}: “{berkas.alasanTolak}”. Perbaiki lalu ajukan lagi.</div>}

      {tahap === "draf" && (giliran
        ? <>
          <Tenggat d={d} sekarang={k.sekarang} />
          {belumAdaBaris && berkas.jenis !== "talangan" && <KartuSaran berkasId={berkas.id} jenis={berkas.jenis === "mendesak" ? "mendesak" : "rutin"} saran={k.saran} hari={tanggalDari(k.sekarang)} belanjaMendesak={k.belanjaMendesak} />}
          <Draf berkasId={berkas.id} baris={barisDraf} dihapus={d.dihapusSedia} kelompok={k.kelompok} pilihan={k.pilihan.filter((o) => !d.baris.some((b) => b.obatId === o.obatId))}
            sisaAnggaran={k.sisaAnggaran} ada={!belumAdaBaris} bisaReset={d.baris.some((b) => b.asal === "sedia" && b.qty !== b.qtyAwal)} />
        </>
        : belumAdaBaris ? <p className="muted">Belum ada obat.</p> : <DaftarBaca d={d} kelompok={k.kelompok} />)}
      {tahap === "diajukan" && (giliran ? <Putusan berkasId={berkas.id} baris={barisPutusan} sisaAnggaran={k.sisaAnggaran} batasPimpinan={k.batasPimpinan} pengaju={pengaju} kelompok={k.kelompok} /> : <DaftarBaca d={d} kelompok={k.kelompok} />)}
      {tahap === "menunggu_pimpinan" && (
        <>
          {berkas.tahapSebelum
            ? <div className="note n-warn">Nilai sebenarnya <b>{rp(nilaiTampil)}</b> (nota atau talangan) melebihi yang sudah disetujui{berkas.nilaiPimpinan ? <> pimpinan ({rp(berkas.nilaiPimpinan)})</> : <> dan batas pimpinan{k.batasPimpinan !== null ? <> {rp(k.batasPimpinan)}</> : ""}</>}. Kelebihannya menunggu persetujuan pimpinan; mengganti uang dan menutup berkas tertahan sampai itu.</div>
            : <div className="note">Disetujui {d.penyetuju ?? "keuangan"} sebesar <b>{rp(nilaiTampil)}</b>, di atas batas pimpinan{k.batasPimpinan !== null ? <> {rp(k.batasPimpinan)}</> : ""}. Nilai dan jumlah dibekukan sampai pimpinan memutuskan.</div>}
          <DaftarBaca d={d} kelompok={k.kelompok} />
          {berkas.tahapSebelum && <NotaBaca d={d} bolehKoreksi={false} bolehGanti={false} />}
          {bolehPutuskanPimpinan && <PutusanPimpinan berkasId={berkas.id} nilai={nilaiTampil} punyaPin={k.punyaPin} />}
          {bolehTarik && <TarikDariPimpinan berkasId={berkas.id} />}
        </>
      )}
      {tahap === "disetujui" && <Belanja berkasId={berkas.id} baris={barisBelanja} tempat={k.tempat} namaPembayar={pengaju} bisaKerja={giliran} />}
      {tahap === "dibelanjakan" && (
        <>
          {giliran && notaTerima.length > 0 && <Terima berkasId={berkas.id} nota={notaTerima} />}
          <NotaBaca d={{ ...d, nota: giliran ? d.nota.filter((n) => n.diterimaPada) : d.nota }} bolehKoreksi={bolehKoreksi} bolehGanti={false} />
          {!giliran && <DaftarBaca d={d} kelompok={k.kelompok} />}
        </>
      )}
      {tahap === "selesai" && (
        <div className="stack">
          <div className="grid g3 bl-banding">
            <div className="card"><div className="small muted">Disetujui</div><b>{rp(d.nilai.disetujui)}</b></div>
            <div className="card"><div className="small muted">Total nota</div><b>{rp(d.nilai.nota)}</b></div>
            <div className="card"><div className="small muted">Selisih</div><b>{rp(d.nilai.disetujui - d.nilai.nota)}</b></div>
          </div>
          <h3>Nota</h3>
          <NotaBaca d={d} bolehKoreksi={bolehKoreksi} bolehGanti={bolehGanti} />
          <DaftarBaca d={d} kelompok={k.kelompok} />
          {berkas.jenis !== "talangan" && levelCukup(k.izin.persetujuan_pesanan, "setujui") && (
            <div><Link className="btn" href={`/anggaran?lpj=${Number(tanggalDari(berkas.createdAt).slice(BULAN_AWAL, BULAN_AKHIR))}`}>Lihat di laporan pertanggungjawaban</Link></div>
          )}
        </div>
      )}
      {tahap === "dibatalkan" && (d.baris.length ? <DaftarBaca d={d} kelompok={k.kelompok} /> : null)}
      {tahap === "talangan" && <><DaftarBaca d={d} kelompok={k.kelompok} /><NotaBaca d={d} bolehKoreksi={false} bolehGanti={giliran} /><p className="small muted">{d.baris[0]?.alasan ?? "Mendesak"} · barang sudah masuk stok</p></>}

      {d.peringatanAkun && <div className="note n-warn" role="note">{d.peringatanAkun}</div>}
      <details className="bl-riwayat" open={tahap === "selesai"}>
        <summary>Riwayat pengajuan · {d.riwayat.length}</summary>
        <ol className="kecil">{d.riwayat.map((r, i) => (
          <li key={i} className={r.sedia ? "sedia" : ""}><span className="bl-titik" /><span><b>{r.pelaku}</b><span className="mut">{r.apa.replace(`${berkas.no} · `, "")}</span></span>
            <time className="mut" dateTime={r.waktu.toISOString()}>{tglPendek(tanggalDari(r.waktu))} {r.waktu.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: ZONA_KLINIK })}</time></li>
        ))}</ol>
      </details>
      {bolehBatalkan && <div className="bl-batal"><BatalkanBerkas berkasId={berkas.id} judul={berkas.judul} tahap={tahap as "draf" | "diajukan"} /></div>}
    </section>
  );
}

const TagBayarTeks = ({ t }: { t: TagBayar }) => <> · <span className={`tag ${TAG_BAYAR_KELAS[t.warna]}`}>{t.teks}</span></>;
