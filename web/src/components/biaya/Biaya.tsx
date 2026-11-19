import Link from "next/link";
import { NAMA_PENANGGUNG, PENANGGUNG } from "../../lib/acuanBiaya";
import { rp, rpJt } from "../../lib/format";
import { kalimatTemuan, MIN_KELOMPOK_KEUANGAN, PER_HALAMAN } from "../../lib/rumus/biaya";
import { rpBertanda } from "../../lib/rumus/opname";
import { bulanPenuh, tglLengkap } from "../../lib/tanggal";
import type { Biaya } from "../../server/biaya/baca";
import { GantiTalangan } from "../belanja/AksiUang";
import { PilihBulan } from "./PilihBulan";

const PENUH = 100;
const persenBatang = (nilai: number, maks: number) => (maks > 0 ? (nilai / maks) * PENUH : 0);
const rentang = (a: number, b: number, f: (n: number) => string) => `${f(a)}–${f(b)}`;
const Kotak = ({ label, nilai }: { label: string; nilai: string }) => <div className="bi-kotak"><span className="small muted">{label}</span><b>{nilai}</b></div>;
const Sel = ({ n }: { n: number }) => (n > 0 ? <>{rp(n)}</> : <span className="muted">—</span>);

export function KartuBiaya({ b, periodeTeks }: { b: Biaya; periodeTeks: string }) {
  const { ringkas, penanggung, kelompok } = b;
  const terbesar = Math.max(0, ...kelompok.map((k) => k.biaya));
  return (
    <section className="card" aria-label="Biaya pelayanan">
      <div className="between"><h2>Biaya pelayanan</h2><span className="small muted">{periodeTeks} · {ringkas.n} kunjungan</span></div>
      <p className="small muted">Gratis bagi mahasiswi & pegawai; ini biaya yang ditanggung kampus, bukan uang keluar.</p>
      <div className="bi-kotak-baris">
        <Kotak label="Biaya obat" nilai={rp(ringkas.obat)} /><Kotak label="Biaya layanan (BHP)" nilai={rp(ringkas.layanan)} />
        <Kotak label="Obat rusak/kedaluwarsa" nilai={rp(b.rusak)} /><Kotak label="Rata-rata per kunjungan" nilai={rp(ringkas.rata)} />
      </div>
      <div className="bi-memo small between"><span><b>Nilai jasa perawat (memo):</b> {rp(ringkas.jasa)} · layanan senilai ini diberikan gratis. Bukan beban; gaji dibayar terpisah.</span>
        <Link className="btn sm" href={`/pengaturan?bagian=${b.lihatAnggaran ? "jasa" : "bhp"}`}>Tarif & BHP di Pengaturan ›</Link></div>
      <h3>Per penanggung</h3>
      <div className="tbl"><table><thead><tr><th>Penanggung</th><th className="r">Kunjungan</th><th className="r">Biaya obat + layanan</th></tr></thead>
        <tbody>{PENANGGUNG.map((p) => <tr key={p}><td>{NAMA_PENANGGUNG[p]}</td><td className="r">{penanggung[p].n}</td><td className="r">{rp(penanggung[p].biaya)}</td></tr>)}</tbody></table></div>
      <h3>Biaya obat per kelompok obat</h3>
      {kelompok.length ? kelompok.map((k) => (
        <div key={k.kelompok} className="bi-batang"><span className="small">{k.kelompok}</span><span className="bi-bar"><i style={{ width: `${persenBatang(k.biaya, terbesar)}%` }} /></span><span className="small muted">{rp(k.biaya)}</span></div>
      )) : <p className="small muted">Belum ada pemakaian obat pada periode ini.</p>}
    </section>
  );
}

export function TabelSilang({ b, periodeTeks }: { b: Biaya; periodeTeks: string }) {
  const { silang } = b;
  return (
    <section className="card" aria-label="Tabel silang biaya obat">
      <div className="between"><h2>Tabel silang biaya obat</h2><span className="small muted">{periodeTeks}</span></div>
      {!b.lihatKlinis && <p className="small muted">Sel yang berisi kurang dari 5 kunjungan disembunyikan.</p>}
      <div className="tbl geser"><table><thead><tr><th>Kelompok obat</th>{PENANGGUNG.map((p) => <th key={p} className="r">{NAMA_PENANGGUNG[p]}</th>)}<th className="r">Total</th></tr></thead>
        <tbody>
          {silang.baris.map((r) => (
            <tr key={r.kelompok}><td>{r.kelompok}</td>{PENANGGUNG.map((p) => <td key={p} className="r">{b.sembunyi(r.kelompok, p) ? <span className="muted" title="Kurang dari 5 kunjungan">·</span> : <Sel n={r.sel[p].biaya} />}</td>)}<td className="r">{rp(r.total)}</td></tr>
          ))}
          <tr><td><b>Total</b></td>{PENANGGUNG.map((p) => <td key={p} className="r"><b>{rp(silang.total[p])}</b></td>)}<td className="r"><b>{rp(silang.jumlah)}</b></td></tr>
        </tbody></table></div>
    </section>
  );
}

const PERSEN = 100;

export function KartuPerkiraan({ b }: { b: Biaya }) {
  const [bawah, atas] = b.perkiraan.total;
  return (
    <section className="card" aria-label="Perkiraan biaya">
      <div className="between"><h2>Perkiraan biaya <span className="tag t-ai">✦ SEDIA</span></h2><span className="small muted">sampai {bulanPenuh(b.tahunAnggaran.bulan.at(-1)!.bulan)}</span></div>
      <div className="note ai"><b className="small">SEDIA ✦</b><br />Perkiraan biaya pelayanan sampai {bulanPenuh(b.tahunAnggaran.bulan.at(-1)!.bulan)} <b>{rentang(bawah, atas, rpJt)}</b>.
        {b.lihatAnggaran && b.adaAnggaran && <> Sisa anggaran {rpJt(b.sisa)}: {atas <= b.sisa ? <><b>cukup</b>, masih ada ±{rpJt(b.sisa - atas)} untuk stok awal tahun depan.</> : <><b>bisa kurang</b> bila kunjungan di batas atas.</>}</>}</div>
      <div className="tbl"><table><thead><tr><th>Bulan</th><th className="r">Kunjungan</th><th className="r">Biaya (rentang)</th></tr></thead>
        <tbody>
          {b.perkiraan.baris.map((r, i) => <tr key={r.bulan}><td>{i === 0 ? `Sisa ${bulanPenuh(r.bulan)}` : bulanPenuh(r.bulan)}</td><td className="r">{rentang(r.kunjungan[0], r.kunjungan[1], String)}</td><td className="r">{rentang(r.biaya[0], r.biaya[1], rpJt)}</td></tr>)}
          {b.lihatAnggaran && b.adaAnggaran && <tr><td><b>Sisa anggaran {b.tahun}</b></td><td /><td className="r"><b>{rpJt(b.sisa)}</b></td></tr>}
        </tbody></table></div>
      <p className="small muted">Dari laju kunjungan harian (rata-rata bulan ini dan sepekan terakhir) × biaya rata per kunjungan. Aturan, bukan model; bisa meleset.</p>
      <details className="tabel"><summary>Cara menghitung · per kelompok penyakit</summary>
        <p className="small muted">Kunjungan per kelompok (porsi bulan ini × perkiraan total) × biaya rata-rata kelompok itu.{!b.lihatKlinis && ` Kelompok di bawah ${MIN_KELOMPOK_KEUANGAN} kunjungan tidak ditampilkan.`}</p>
        <div className="tbl"><table><thead><tr><th>Kelompok</th><th className="r">Porsi</th><th className="r">Rata-rata biaya</th></tr></thead>
          <tbody>{b.kelompokKunjungan.length ? b.kelompokKunjungan.map((x) => <tr key={x.kelompok}><td>{x.kelompok}</td><td className="r">{Math.round(x.porsi * PERSEN)}%</td><td className="r">{rp(Math.round(x.rata))}</td></tr>) : <tr><td colSpan={3} className="muted">Belum ada kunjungan bulan ini.</td></tr>}</tbody></table></div>
      </details>
    </section>
  );
}

export function KartuUtang({ b }: { b: Biaya }) {
  const total = b.utang.reduce((n, u) => n + u.nilai, 0);
  return (
    <section className="card" id="utang" aria-label="Utang ke perawat">
      <div className="between"><h2>Utang ke perawat</h2>{total ? <span className="tag t-kuning">{rp(total)}</span> : <span className="tag t-ok">Lunas</span>}</div>
      <p className="small muted">Talangan dicatat sebagai utang kampus ke perawat sampai diganti keuangan.</p>
      {b.utang.length ? b.utang.map((u) => (
        <div key={u.id} className="between bi-utang"><div><b>{u.nomor}</b> · {u.ket}<div className="small muted">{u.tempat}</div></div>
          {b.lihatAnggaran ? <GantiTalangan berkasId={u.berkasId} notaId={u.notaId} nilai={u.nilai} pembayar={u.pembayar} /> : <span className="tag t-kuning">Menunggu keuangan</span>}</div>
      )) : <p className="small muted">Tidak ada utang.</p>}
    </section>
  );
}

export function CekKeuangan({ b }: { b: Biaya }) {
  const t = b.temuan;
  const TAG = { tindak: ["t-merah", "Perlu ditindak"], perhatikan: ["t-kuning", "Perhatikan"], baik: ["t-ok", "Baik"] } as const;
  return (
    <section className="card" aria-label="Cek kesehatan keuangan">
      <div className="between"><h2>Cek kesehatan keuangan <span className="tag t-ai">✦ SEDIA</span></h2><span className="small muted">{bulanPenuh(b.bulan)}</span></div>
      <div className="note ai"><b className="small">SEDIA ✦</b><br />{kalimatTemuan(t)}</div>
      {t.map((x) => (
        <div key={x.judul} className="between bi-temuan"><div><span className={`tag ${TAG[x.tingkat][0]}`}>{TAG[x.tingkat][1]}</span> <b>{x.judul}</b><div className="small muted">{x.ket}</div></div>
          {x.aksi && (!x.aksi.hanyaKeuangan || b.lihatAnggaran) && <Link className="btn sm" href={x.aksi.href}>{x.aksi.label}</Link>}</div>
      ))}
      <p className="small muted">Dihitung dari angka di halaman ini; bisa meleset. Keputusan tetap di keuangan.</p>
    </section>
  );
}

export function TabKunjungan({ b, q, penanggung, hal, periodeTeks, ringkasHref }: { b: Biaya; q: string; penanggung: string; hal: number; periodeTeks: string; ringkasHref: (o: Record<string, string>) => string }) {
  const cari = q.trim().toLowerCase();
  const saring = b.baris.filter((r) => (penanggung === "semua" || r.penanggung === penanggung) && (!cari || r.nomor.toLowerCase().includes(cari) || (b.lihatKlinis && (r.pasien ?? "").toLowerCase().includes(cari)))).reverse();
  const total = saring.length;
  const halaman = Math.min(Math.max(1, hal), Math.max(1, Math.ceil(total / PER_HALAMAN)));
  const tampil = saring.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN);
  const obat = saring.reduce((n, r) => n + r.obat.reduce((m, o) => m + o.biaya, 0), 0);
  const layanan = saring.reduce((n, r) => n + b.layananPer(r), 0);
  const jasa = saring.reduce((n, r) => n + b.jasaPer(r), 0);
  return (
    <section className="card" aria-label="Baris pelayanan">
      <div className="between"><h2>Baris pelayanan</h2><span className="small muted">satu baris per kunjungan selesai · tanpa diagnosis{b.lihatKlinis ? "" : " · tanpa nama"}</span></div>
      <div className="bi-kotak-baris"><Kotak label={`${periodeTeks}${penanggung !== "semua" ? ` · ${NAMA_PENANGGUNG[penanggung as keyof typeof NAMA_PENANGGUNG]}` : ""}`} nilai={`${total} kunjungan`} />
        <Kotak label="Biaya obat" nilai={rp(obat)} /><Kotak label="Biaya layanan" nilai={rp(layanan)} /><Kotak label="Rata-rata / kunjungan" nilai={rp(total ? Math.round((obat + layanan) / total) : 0)} /></div>
      <p className="small muted">Nilai jasa perawat (memo): {rp(jasa)}</p>
      <form className="row bi-saring" method="get"><input type="hidden" name="tab" value="baris" />
        <input type="search" name="q" defaultValue={q} aria-label="Cari kunjungan" placeholder={b.lihatKlinis ? "Cari nama atau nomor…" : "Cari nomor kunjungan…"} />
        <span className="seg">{(["semua", ...PENANGGUNG] as const).map((p) => <Link key={p} href={ringkasHref({ tab: "baris", q, penanggung: p })} className={penanggung === p ? "on" : ""} aria-current={penanggung === p}>{p === "semua" ? "Semua" : p === "tamu" ? "Tamu" : NAMA_PENANGGUNG[p]}</Link>)}</span></form>
      <div className="tbl geser"><table><thead><tr><th>Kunjungan</th><th>{b.lihatKlinis ? "Pasien" : "Penanggung"}</th><th className="r">Obat</th><th className="r">Layanan</th><th className="r">Jasa (memo)</th></tr></thead>
        <tbody>
          {tampil.length ? tampil.map((r) => (
            <tr key={r.id}><td><b>{r.nomor}</b><div className="small muted">{tglLengkap(r.tanggal)} · {r.jam}</div></td>
              <td>{b.lihatKlinis ? <>{r.pasien}<div className="small muted">{NAMA_PENANGGUNG[r.penanggung]}</div></> : NAMA_PENANGGUNG[r.penanggung]}</td>
              <td className="r">{rp(r.obat.reduce((n, o) => n + o.biaya, 0))}{b.lihatKlinis && <div className="small muted">{r.obatNama?.length ? r.obatNama.join(", ") : "—"}</div>}</td>
              <td className="r">{rp(b.layananPer(r))}{b.lihatKlinis && r.tindakan.length > 0 && <div className="small muted">{r.tindakan.join(", ")}</div>}</td>
              <td className="r">{rp(b.jasaPer(r))}</td></tr>
          )) : <tr><td colSpan={5} className="muted">Tidak ada.</td></tr>}
        </tbody></table></div>
      {total > PER_HALAMAN && (
        <div className="between"><span className="small muted">{(halaman - 1) * PER_HALAMAN + 1}–{Math.min(total, halaman * PER_HALAMAN)} dari {total}</span>
          <span className="row">{halaman > 1 ? <Link className="btn sm" href={ringkasHref({ tab: "baris", q, penanggung, hal: String(halaman - 1) })}>‹ Sebelumnya</Link> : <span className="btn sm" aria-disabled>‹ Sebelumnya</span>}
            {halaman * PER_HALAMAN < total ? <Link className="btn sm" href={ringkasHref({ tab: "baris", q, penanggung, hal: String(halaman + 1) })}>Berikutnya ›</Link> : <span className="btn sm" aria-disabled>Berikutnya ›</span>}</span></div>
      )}
    </section>
  );
}

/** Nilai pengurang bertanda minus; nol ditulis Rp 0, bukan "Rp -0". */
const pengurang = (n: number) => (n === 0 ? rp(0) : rpBertanda(-n));

function CekCocok({ b }: { b: Biaya }) {
  const c = b.cek;
  if (!c) return <p className="small muted">Cek cocok persediaan tersedia setelah ada opname bulan lalu yang disetujui. Buka Stok › Opname.</p>;
  const perubahan = b.lpj.belanja - b.lpj.obat - b.lpj.rusak;
  return (
    <section className="card" aria-label="Cek cocok persediaan">
      <div className="between"><h2>Cek cocok persediaan</h2>{c.bermakna ? <span className="tag t-kuning">Selisih {rpBertanda(c.selisih)}</span> : <span className="tag t-ok">Cocok</span>}</div>
      <div className="tbl"><table><tbody>
        <tr><td>Belanja {bulanPenuh(b.lpj.bulan)}</td><td className="r"><b>{rp(b.lpj.belanja)}</b></td></tr>
        <tr><td>− Biaya obat</td><td className="r">{pengurang(b.lpj.obat)}</td></tr>
        <tr><td>− Obat rusak/kedaluwarsa</td><td className="r">{pengurang(b.lpj.rusak)}</td></tr>
        <tr><td><b>= Perubahan persediaan (hitungan)</b></td><td className="r"><b>{rpBertanda(perubahan)}</b></td></tr>
      </tbody></table></div>
      <div className="tbl"><table><tbody>
        <tr><td>Persediaan awal bulan (opname terakhir)</td><td className="r">{rp(c.awal)}</td></tr>
        <tr><td>Persediaan menurut catatan <span className="small muted">(awal + belanja − obat terpakai − rusak)</span></td><td className="r">{rp(c.menurutCatatan)}</td></tr>
        <tr><td>Persediaan di lemari (stok)</td><td className="r">{rp(c.diLemari)}</td></tr>
      </tbody></table></div>
      {c.bermakna
        ? <p className="small" style={{ color: "var(--warning)", fontWeight: 700 }}>Selisih {rpBertanda(c.selisih)}: {c.selisih < 0 ? "ada barang keluar yang belum tercatat" : "stok lebih banyak dari catatan"}. Dicek saat opname berikutnya.</p>
        : <p className="small muted">Cocok: belanja, pemakaian, dan stok sejalan.</p>}
    </section>
  );
}

export function TabLpj({ b }: { b: Biaya }) {
  const l = b.lpj;
  const bulanIni = l.bulan === b.bulan;
  return (
    <div className="bi-grid bi-lpj">
      {bulanIni ? <CekCocok b={b} /> : <section className="card" aria-label="Cek cocok persediaan"><h2>Cek cocok persediaan</h2><p className="small muted">Cek cocok dihitung dari stok sekarang, jadi hanya tersedia untuk bulan berjalan. Untuk bulan lalu, lihat hasil opname di Stok › Riwayat opname.</p></section>}
      <section className="card" aria-label="Tambahan di LPJ">
        <div className="between"><h2>Tambahan di LPJ {bulanPenuh(l.bulan)}</h2><span className="small muted">baris baru</span></div>
        <div className="tbl"><table><tbody>
          <tr><td>Belanja</td><td className="r">{rp(l.belanja)}</td></tr><tr><td>Biaya obat</td><td className="r">{rp(l.obat)}</td></tr>
          <tr><td>Biaya layanan (BHP)</td><td className="r">{rp(l.layanan)}</td></tr><tr><td>Obat rusak/kedaluwarsa</td><td className="r">{rp(l.rusak)}</td></tr>
          <tr><td>Nilai persediaan akhir (obat)</td><td className="r">{l.akhirDiketahui ? rp(l.persediaanAkhir) : "—"}</td></tr><tr><td><i>Nilai jasa perawat (memo)</i></td><td className="r"><i>{rp(l.jasa)}</i></td></tr>
        </tbody></table></div>
        <p className="small muted">Kalimat di LPJ: “Selama {bulanPenuh(l.bulan)}, UKK memberikan {l.n} pelayanan gratis senilai {rp(l.obat + l.layanan + l.jasa)} (obat, bahan, dan jasa perawat).”</p>
        {b.lihatAnggaran && <Link className="btn sm" href="/anggaran">Buka LPJ di Anggaran ›</Link>}
      </section>
    </div>
  );
}

/** Bilah bulan (biaya.md §3.3) untuk tab Cek keuangan dan Persediaan & LPJ: bulan tahun anggaran ini sampai bulan berjalan, berjalan di atas. */
export function BilahBulan({ b, tab }: { b: Biaya; tab: string }) {
  const { bulan: bulanBerjalan } = b;
  const bulanDipilih = b.lpj.bulan;
  const bulan = b.tahunAnggaran.bulan.slice(0, b.tahunAnggaran.bulan.findIndex((x) => x.bulan === bulanBerjalan) + 1).map((x) => x.bulan).reverse();
  const opsi = Object.fromEntries(bulan.map((m) => [m, `${bulanPenuh(m)}${m === bulanBerjalan ? " (berjalan)" : ""}`]));
  return (
    <section className="card sp bi-periode" aria-label="Bulan">
      <PilihBulan tab={tab} bulan={bulan} dipilih={bulanDipilih} opsi={opsi} />
      <span className="small muted">{tab === "cek" && bulanDipilih !== bulanBerjalan ? "Temuan dihitung untuk bulan berjalan; pilih bulan lain di tab Persediaan & LPJ." : "Cek persediaan & LPJ dihitung per bulan penuh."}</span>
    </section>
  );
}
