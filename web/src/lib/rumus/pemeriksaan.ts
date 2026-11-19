// Hitungan halaman Pemeriksaan (docs/prd-ukk/halaman/pemeriksaan.md §8). Tanpa akses data.
import { PENGGANTI_FUNGSI, type KodePenyakit, type PaketObat } from "../acuanPemeriksaan";

const MS_PER_MENIT = 60_000;
const MENUNGGU_MINIMAL_MENIT = 1;
/** Dipanggil sekian kali tanpa datang → Dilewati (konsep §3). */
export const PANGGIL_SEBELUM_LEWAT = 2;
const SUHU_DEMAM_C = 38;
const SUHU_RUJUK_C = 39.5;
const SISTOL_TINGGI = 140;
const DIASTOL_TINGGI = 90;
const SISTOL_RENDAH = 90;
const KATA_KELUHAN_MINIMAL = 2; // panjang harus lebih dari ini

export const formatNomor = (seri: string, urut: number): string => `${seri}-${String(urut).padStart(2, "0")}`;
/** Nomor besar di kartu Antrean memakai angkanya saja. */
export const tanpaAwalan = (nomor: string): string => nomor.replace(/^[A-Z]-/, "");

/** Menit menunggu sejak jam daftar, paling sedikit 1. */
export const menitMenunggu = (jamDaftar: Date, sekarang: Date): number =>
  Math.max(MENUNGGU_MINIMAL_MENIT, Math.floor((sekarang.getTime() - jamDaftar.getTime()) / MS_PER_MENIT));

export type Vital = { suhu?: string; tensi?: string; nadi?: string; napas?: string; spo2?: string; gds?: string; bb?: string; nyeri?: string };

/** §8.7: kalimat peringatan dari suhu dan tensi saja; isian lain tanpa ambang. */
export function peringatanVital(v: Vital): string[] {
  const out: string[] = [];
  const suhu = parseFloat((v.suhu ?? "").replace(",", "."));
  if (suhu >= SUHU_DEMAM_C) out.push(`Suhu ${v.suhu}°C: demam${suhu >= SUHU_RUJUK_C ? ", pertimbangkan rujuk" : ""}`);
  const [sistol, diastol] = (v.tensi ?? "").split("/").map((x) => parseInt(x, 10));
  if (sistol >= SISTOL_TINGGI || diastol >= DIASTOL_TINGGI) out.push(`Tensi ${v.tensi}: tinggi`);
  else if (sistol < SISTOL_RENDAH) out.push(`Tensi ${v.tensi}: rendah`);
  return out;
}

const kataKeluhan = (keluhan: string): string[] =>
  keluhan.toLowerCase().split(/[^a-z]+/).filter((k) => k.length > KATA_KELUHAN_MINIMAL);

/** §8.4: banyaknya kata keluhan yang menjadi bagian dari kata pemicu + nama kode. */
export const skorKode = (keluhan: string, k: KodePenyakit): number => {
  const sasaran = `${k.pemicu} ${k.nama.toLowerCase()}`;
  return kataKeluhan(keluhan).filter((w) => sasaran.includes(w)).length;
};

/** Urut ubin: skor turun, lalu kunjungan per bulan turun. Penyaring cocok pada kode, nama, nama medis, atau kata pemicu. */
export function urutkanKode(penyakit: readonly KodePenyakit[], keluhan: string, saring = ""): { kode: KodePenyakit; skor: number }[] {
  const s = saring.trim().toLowerCase();
  return penyakit
    .filter((k) => !s || `${k.kode} ${k.nama} ${k.medis} ${k.pemicu}`.toLowerCase().includes(s))
    .map((kode) => ({ kode, skor: skorKode(keluhan, kode) }))
    .sort((a, b) => b.skor - a.skor || b.kode.perBulan - a.kode.perBulan);
}

/** Chip cepat: kata ditambah dengan koma di antara. */
export const tambahKata = (keluhan: string, kata: string): string => (keluhan.trim() ? `${keluhan.trimEnd()}, ${kata}` : kata);

/** Alergi pertama yang termuat (tanpa beda huruf) di nama obat; null bila tidak ada. */
export const alergiKena = (alergi: readonly string[], namaObat: string): string | null =>
  alergi.find((a) => a.trim() && namaObat.toLowerCase().includes(a.trim().toLowerCase())) ?? null;

// §8.6 saran paket obat dan pengganti
export type ObatKatalog = { id: string; nama: string; isi: string; satuan: string; golongan: "bebas" | "bebas_terbatas" | "keras"; stok: number };
export type Pengganti = { obat: ObatKatalog; isiSama: boolean };
export type Saran = { obat: ObatKatalog; jumlah: number; catatan: string };
export type ObatKenaAlergi = { nama: string; alergi: string; pengganti: Pengganti[] };

/** Obat yang boleh diberikan perawat: bukan obat keras; pada kunjungan diwakilkan hanya obat bebas (§8.2). */
export type Syarat = { diwakilkan?: boolean; maksWakil?: number; obatWakil?: readonly string[] | null };
/**
 * Obat yang boleh diambilkan teman. Obat keras tidak pernah (tidak ada pelimpahan dokter). Daftar null = belum pernah diatur:
 * semua obat bebas. Satu sumber untuk form Pemeriksaan, pengecekan server, dan daftar di Pengaturan.
 */
export const bolehDiwakilkan = (o: Pick<ObatKatalog, "id" | "golongan">, daftar: readonly string[] | null | undefined): boolean =>
  o.golongan !== "keras" && (daftar ? daftar.includes(o.id) : o.golongan === "bebas");
const boleh = (o: ObatKatalog, s: Syarat = {}): boolean => (s.diwakilkan ? bolehDiwakilkan(o, s.obatWakil) : o.golongan !== "keras");
/** Paling banyak per obat pada kunjungan diwakilkan; nanti jadi pengaturan perawat (pemeriksaan.md §8.1). */
export const BATAS_WAKIL = 6;
export const batasJumlah = (jumlah: number, s: Syarat = {}): number => (s.diwakilkan ? Math.min(jumlah, s.maksWakil ?? BATAS_WAKIL) : jumlah);
const KELUHAN_BERAT = /sesak|pingsan|kejang|darah|demam tinggi|tidak sadar|nyeri dada|lemas sekali/i;
export const keluhanBerat = (keluhan: string): boolean => KELUHAN_BERAT.test(keluhan);
const namaPendek = (nama: string): string => nama.split(" ")[0];

/** Obat lain yang boleh menggantikan `o`: isi zat sama dulu, lalu pengganti fungsi; stok ada, bukan obat keras, tidak kena alergi, belum di kartu. */
export function cariPengganti(o: ObatKatalog, katalog: readonly ObatKatalog[], alergi: readonly string[], kartu: ReadonlySet<string>, s: Syarat = {}): Pengganti[] {
  const layak = (x: ObatKatalog) => x.id !== o.id && x.stok > 0 && boleh(x, s) && !alergiKena(alergi, x.nama) && !kartu.has(x.id);
  const sama = katalog.filter((x) => x.isi === o.isi && layak(x)).map((obat) => ({ obat, isiSama: true }));
  const fungsi = (PENGGANTI_FUNGSI[o.nama] ?? []).flatMap((n) => katalog.filter((x) => x.nama === n && x.isi !== o.isi && layak(x))).map((obat) => ({ obat, isiSama: false }));
  return [...sama, ...fungsi];
}

/** Paket semua kode terpilih, digabung menurut isi zat (jumlah terbesar), tanpa yang sudah di kartu, obat keras, atau kena alergi. */
export function saranPaket(paket: PaketObat, kode: readonly string[], katalog: readonly ObatKatalog[], alergi: readonly string[], kartu: readonly ObatKatalog[], s: Syarat = {}): { saran: Saran[]; kenaAlergi: ObatKenaAlergi[] } {
  const gabung = new Map<string, { obat: ObatKatalog; jumlah: number }>();
  for (const k of kode) for (const { nama, jumlah } of paket[k] ?? []) {
    const obat = katalog.find((x) => x.nama === nama);
    if (!obat) continue;
    const ada = gabung.get(obat.isi);
    if (!ada || jumlah > ada.jumlah) gabung.set(obat.isi, { obat, jumlah });
  }
  const idKartu = new Set(kartu.map((o) => o.id));
  const isiKartu = new Set(kartu.map((o) => o.isi));
  const saran: Saran[] = [];
  const kenaAlergi: ObatKenaAlergi[] = [];
  for (const { obat, jumlah: jumlahPaket } of gabung.values()) {
    const jumlah = batasJumlah(jumlahPaket, s);
    if (isiKartu.has(obat.isi) || !boleh(obat, s)) continue;
    const kena = alergiKena(alergi, obat.nama);
    if (kena) { kenaAlergi.push({ nama: obat.nama, alergi: kena, pengganti: cariPengganti(obat, katalog, alergi, idKartu, s) }); continue; }
    if (obat.stok >= jumlah) { saran.push({ obat, jumlah, catatan: "" }); continue; }
    const sama = cariPengganti(obat, katalog, alergi, idKartu, s).find((p) => p.isiSama && p.obat.stok >= jumlah);
    saran.push(sama ? { obat: sama.obat, jumlah, catatan: `isi sama, stok ${namaPendek(obat.nama)} kurang` } : { obat, jumlah, catatan: `stok ${obat.stok}` });
  }
  return { saran, kenaAlergi };
}

/** §8.5: kunjungan lalu yang boleh dilanjutkan (berkode, paling lama 30 hari). */
export const BATAS_LANJUT_HARI = 30;
export const bisaLanjut = (t: { hariLalu: number; kode: readonly string[] } | null): boolean => !!t && t.kode.length > 0 && t.hariLalu <= BATAS_LANJUT_HARI;
/** "kemarin" bila selisih ≤ 1 hari; selain itu "{tanggal}, {n} hari lalu". */
export const kapanLalu = (hariLalu: number, tanggal: string): string => (hariLalu <= 1 ? "kemarin" : `${tanggal}, ${hariLalu} hari lalu`);
export const KONDISI = ["Membaik", "Sama saja", "Memburuk"] as const;

// Surat (§3.14, §8.9)
const AWALAN_SURAT = { SK: "SK-UKK", RJ: "RJ-UKK" } as const;
export type JenisSurat = keyof typeof AWALAN_SURAT;
const DIGIT_URUT_SURAT = 4;
/** `SK-UKK/2026/11/0043`; periode "2026-11". */
export const formatNomorSurat = (jenis: JenisSurat, periode: string, urut: number): string =>
  `${AWALAN_SURAT[jenis]}/${periode.replace("-", "/")}/${String(urut).padStart(DIGIT_URUT_SURAT, "0")}`;
export type AksiSurat = "batal" | "revisi";
export type StatusSurat = { status: "berlaku" | "batal"; revisi: number };
/** Status surat dari jejaknya (urutan bebas): batal bila pernah dibatalkan; revisi = nomor revisi tertinggi. */
export const statusSurat = (jejak: readonly { aksi: AksiSurat; revisi: number }[]): StatusSurat =>
  ({ status: jejak.some((j) => j.aksi === "batal") ? "batal" : "berlaku", revisi: Math.max(0, ...jejak.map((j) => j.revisi)) });
/** Revisi memakai nomor yang sama dengan akhiran -R{n}. */
export const nomorDenganRevisi = (nomor: string, revisi: number): string => (revisi > 0 ? `${nomor}-R${revisi}` : nomor);
const VITAL_LABEL: [keyof Vital, string][] = [["suhu", "Suhu"], ["tensi", "Tensi"], ["nadi", "Nadi"], ["napas", "Napas"], ["spo2", "SpO₂"], ["gds", "Gula darah"], ["bb", "Berat"], ["nyeri", "Nyeri"]];
/** "Suhu 38 · Tensi 120/80" dari isian yang terisi; kosong bila tidak diukur. */
export const ringkasVital = (v: Vital): string => VITAL_LABEL.filter(([k]) => v[k]).map(([k, l]) => `${l} ${v[k]}`).join(" · ");
/** Nama disamarkan di halaman cek keaslian: tiga huruf pertama lalu ***. */
const HURUF_AWAL_TERLIHAT = 3;
export const namaSamar = (nama: string): string => `${nama.trim().slice(0, HURUF_AWAL_TERLIHAT)}***`;
