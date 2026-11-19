import { angka } from "../../lib/format";
import { persenTeks, type Gabungan } from "../../lib/rumus/perkiraan";
import { CARA } from "../../lib/rumus/perkiraanCara";
import { hariDicukupi, lamaTungguTerlihat, PELUANG_CUKUP_PERSEN } from "../../lib/rumus/perkiraanKebutuhan";
import { JARAK_BELANJA_HARI, Z_VEN, KELAS_VEN_BAWAAN } from "../../lib/rumus/pesan";
import type { BarisObat, KebutuhanObat } from "../../server/perkiraan/kebutuhan";

const PERSEN = 100;
const Z_TEKS = Z_VEN[KELAS_VEN_BAWAAN].toLocaleString("id-ID", { maximumFractionDigits: 3 });
const satuDesimal = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 });

function Contoh({ b, kelompok }: { b: BarisObat; kelompok: string }) {
  const { kebutuhan: h } = b;
  const total = Math.max(h.butuh, b.stok) || 1;
  const lebar = (v: number) => `${(v / total) * PERSEN}%`;
  const hari = hariDicukupi(b.lamaKirim);
  return (
    <div className="pk-contoh">
      <b>Contoh hitungan: {b.nama}</b>
      <span className="small">1. Pemakaian biasa {satuDesimal(b.harian)} {b.satuan}/hari × perkiraan kunjungan {kelompok} ({persenTeks(b.faktor - 1)}) = <b>{satuDesimal(h.perHari)} {b.satuan}/hari</b>.</span>
      <span className="small">2. Harus cukup sampai belanja berikutnya ({JARAK_BELANJA_HARI} hari) + menunggu barang datang ({lamaTungguTerlihat(b.lamaKirim)} hari) = {hari} hari → <b>{angka(h.pakai)} {b.satuan}</b>.</span>
      <span className="small">3. Ditambah <b>cadangan {angka(h.cadangan)} {b.satuan}</b>, jaga-jaga kalau pasien lebih banyak dari tebakan. Cukup untuk {PELUANG_CUKUP_PERSEN} dari 100 kemungkinan.</span>
      <span className="small">4. Total {angka(h.butuh)} − sisa di lemari {angka(b.stok)} = <b>{h.kurang > 0 ? `kurang ${angka(h.kurang)}` : "cukup, tidak perlu beli"}</b>{h.kurang > 0 && " (dibulatkan ke atas per kemasan)"}.</span>
      <div className="pk-bar3" aria-hidden="true"><i style={{ width: lebar(h.pakai), background: "#1F6FEB" }} /><i style={{ width: lebar(h.cadangan), background: "#6FA3F5" }} /></div>
      <div className="pk-leg"><span><i className="kotak" style={{ background: "#1F6FEB" }} />Pemakaian {hari} hari</span><span><i className="kotak" style={{ background: "#6FA3F5" }} />Cadangan</span></div>
    </div>
  );
}

export function CaraMenebak({ g, k, namaKelompok }: { g: Gabungan; k: KebutuhanObat; namaKelompok: Record<string, string> }) {
  const contoh = k.kurang[0] ?? k.cukup[0];
  const subjek = g.nama === "Semua penyakit" ? "pasien" : `pasien ${g.nama.toLowerCase()}`;
  return (
    <div className="card st">
      <div className="sp"><h2>Cara SEDIA menebak</h2><span className="tag t-ai">✦ SEDIA</span></div>
      <div className="small">Tiap penyakit dicoba dengan {CARA.length} cara pada data lama. SEDIA memakai cara paling sederhana yang terbukti lebih tepat.</div>
      <div>{CARA.map((c) => <div className="pk-cara" key={c.kode}><b>{c.nama}</b><span>{c.penjelasan}</span></div>)}</div>
      {g.meleset !== null && (
        <div className="pk-contoh">
          <b>Arti “meleset {g.meleset}%”</b>
          <span className="small">Kalau SEDIA menebak 100 {subjek}, kenyataannya biasanya antara {PERSEN - g.meleset} dan {PERSEN + g.meleset}. Pita hijau di grafik menunjukkan rentang biasa dari uji pada data lama.</span>
        </div>
      )}
      {contoh && <Contoh b={contoh} kelompok={namaKelompok[contoh.kelompokId] ?? ""} />}
      <details className="pk-det">
        <summary>Detail teknis</summary>
        <div className="st8 small">
          {CARA.map((c) => <div className="mini" key={c.kode}><span>{c.nama}</span><span className="muted pk-kanan">{c.teknis}</span></div>)}
          <div className="mini"><span>Meleset</span><span className="muted pk-kanan">WAPE, tebakan sepekan ke depan pada 12 pekan terakhir</span></div>
          <div className="mini"><span>Cadangan</span><span className="muted pk-kanan">Safety stock, Z = {Z_TEKS} (layanan {PELUANG_CUKUP_PERSEN}%)</span></div>
          <div className="mini"><span>Batas pesan</span><span className="muted pk-kanan">ROP = pemakaian × lama tunggu + cadangan</span></div>
          <div className="mini"><span>Jarak belanja {JARAK_BELANJA_HARI} hari</span><span className="muted pk-kanan">tetapan bawaan Belanja (EOQ belum dipakai)</span></div>
        </div>
      </details>
    </div>
  );
}
