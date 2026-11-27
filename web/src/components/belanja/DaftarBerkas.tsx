import Link from "next/link";
import { angka, rp } from "../../lib/format";
import { tglPendek } from "../../lib/tanggal";
import { PER_HALAMAN, type RingkasBerkas, type StatusDaftar } from "../../server/belanja/baca";
import { JENIS_LABEL, TAG_BAYAR_KELAS } from "./label";
import { SaringBerkas } from "./SaringBerkas";

const STATUS: [StatusDaftar, string][] = [["jalan", "Berjalan"], ["anda", "Giliran saya"], ["selesai", "Selesai"], ["semua", "Semua"]];
const GESER_HALAMAN = 1;

type Param = { status: StatusDaftar; jenis?: string; periode?: string; q?: string; talangan?: boolean; halaman: number };

function tautan(p: Param, u: Partial<Param>, buka?: string): string {
  const x = { ...p, ...u };
  const qs = new URLSearchParams();
  if (x.status !== "jalan") qs.set("status", x.status);
  if (x.jenis) qs.set("jenis", x.jenis);
  if (x.periode) qs.set("periode", x.periode);
  if (x.q) qs.set("q", x.q);
  if (x.talangan) qs.set("talangan", "1");
  if (x.halaman > 1) qs.set("halaman", String(x.halaman));
  if (buka) qs.set("buka", buka);
  return qs.size ? `/belanja?${qs}` : "/belanja";
}

/** Nomor halaman: pertama, sebelum, kini, sesudah, terakhir; celah ditulis "…". */
function nomorHalaman(kini: number, akhir: number): (number | "…")[] {
  const set = [...new Set([1, kini - GESER_HALAMAN, kini, kini + GESER_HALAMAN, akhir].filter((n) => n >= 1 && n <= akhir))].sort((a, b) => a - b);
  return set.flatMap((n, i) => (i > 0 && n - set[i - 1] > 1 ? ["…" as const, n] : [n]));
}

function TagTahap({ b, peran }: { b: RingkasBerkas; peran: string }) {
  if (b.tahap === "selesai") return <span className="tag t-ok">Selesai</span>;
  if (b.tahap === "dibatalkan") return <span className="tag t-abu">Dibatalkan</span>;
  return b.giliran ? <span className="tag t-biru">Giliran Anda</span> : <span className="tag t-abu">Menunggu {peran}</span>;
}

/** Kolom kiri: Pengajuan belanja (cari, saringan, kartu berkas, pager). */
export function DaftarBerkas({ baris, total, param, tahunTersedia, bukaId, bolehTalangan, peranTahap }: {
  baris: RingkasBerkas[]; total: number; param: Param; tahunTersedia: { mulai: string; nama: string }[]; bukaId?: string; bolehTalangan: boolean; peranTahap: Record<string, string>;
}) {
  const akhir = Math.max(1, Math.ceil(total / PER_HALAMAN));
  return (
    <section className="card bl-kiri" aria-label="Pengajuan belanja">
      <h2>Pengajuan belanja</h2>
      <div className="kecil mut">Usulan belanja dan talangan perawat, dari diajukan sampai barang diterima.</div>
      <SaringBerkas param={param} tahunTersedia={tahunTersedia} bukaId={bukaId}>
        <div className="seg" role="group" aria-label="Status">
          {STATUS.map(([v, l]) => <Link key={v} href={tautan(param, { status: v, talangan: false, halaman: 1 }, bukaId)} className={param.status === v ? "on" : ""} aria-current={param.status === v ? "true" : undefined}>{l}</Link>)}
        </div>
      </SaringBerkas>
      <div className="sp kecil mut">
        <span>{total ? `${angka(total)} pengajuan` : "Tidak ada yang cocok."}</span>
        {bolehTalangan && !param.talangan && <Link className="bl-chip" href={tautan(param, { status: "semua", jenis: undefined, talangan: true, halaman: 1 }, bukaId)}>Talangan belum diganti</Link>}
      </div>
      <ul className="bl-kartu-daftar">
        {baris.map((b) => (
          <li key={b.id}>
            <Link href={tautan(param, {}, b.id)} className={`bl-kartu ${b.id === bukaId ? "on" : ""}`} aria-current={b.id === bukaId ? "true" : undefined}>
              <div className="sp bl-nowrap"><b>{b.judul}</b><b>{rp(b.nilai)}</b></div>
              <div className="kecil mut">{b.no} · {tglPendek(b.tanggal)} · {JENIS_LABEL[b.jenis]}</div>
              <div className="bl-tags"><TagTahap b={b} peran={peranTahap[b.tahap] ?? "orang lain"} />{b.tagBayar && <span className={`tag ${TAG_BAYAR_KELAS[b.tagBayar.warna]}`}>{b.tagBayar.teks}</span>}</div>
            </Link>
          </li>
        ))}
      </ul>
      {akhir > 1 && (
        <nav className="bl-pager" aria-label="Halaman">
          {param.halaman > 1 ? <Link href={tautan(param, { halaman: param.halaman - 1 }, bukaId)} aria-label="Halaman sebelumnya">‹</Link> : <span aria-disabled="true">‹</span>}
          {nomorHalaman(param.halaman, akhir).map((n, i) => n === "…" ? <span key={`g${i}`}>…</span>
            : <Link key={n} href={tautan(param, { halaman: n }, bukaId)} aria-label={`Halaman ${n}`} aria-current={n === param.halaman ? "page" : undefined} className={n === param.halaman ? "on" : ""}>{n}</Link>)}
          {param.halaman < akhir ? <Link href={tautan(param, { halaman: param.halaman + 1 }, bukaId)} aria-label="Halaman berikutnya">›</Link> : <span aria-disabled="true">›</span>}
        </nav>
      )}
    </section>
  );
}
