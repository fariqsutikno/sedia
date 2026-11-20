import { and, asc, eq, gte, isNotNull } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { kalenderKejadian } from "../../db/schema/ai";
import { berkasBelanja } from "../../db/schema/belanja";
import { klinik } from "../../db/schema/klinik";
import { antrean, kunjungan } from "../../db/schema/pasien";
import { bacaAcuanPenyakit } from "../katalog/penyakit";
import { rp, rpJt } from "../../lib/format";
import { jatahPerBulan, perkirakanSisaTahun } from "../../lib/rumus/anggaran";
import { nomorBulan } from "../../lib/rumus/periode";
import {
  BATAS_ED_HARI, hariCukupTeks, hijriah, jamPuncak, kalimatKeuangan, kalimatPerawat, persenNaik, persenSisa, sapaanWaktu, selisihHari, sisaRendah, tenggatTeks,
  type Teks,
} from "../../lib/rumus/beranda";
import { hariIni, hariKeEd } from "../../lib/rumus/stok";
import { bulanPendek, bulanPenuh } from "../../lib/tanggal";
import { ZONA_KLINIK } from "../../lib/zona";
import { levelCukup } from "../auth/izin";
import type { SesiAktif } from "../auth/sesi";
import { daftarBerkas, penerimaPerTahap } from "../belanja/baca";
import { punyaGiliran } from "../belanja/giliran";
import { linkWhatsApp } from "../../lib/mahasiswi/identitas";
import { bacaMenunggu, type BarisAntre } from "../pemeriksaan/halaman";
import { bacaStokObat, hampirHabis } from "../stok/baca";
import { bacaHalamanAnggaran } from "../uang/halaman";

type Conn = Tx | typeof db;
const HARI_KUNJUNGAN_DASAR = 14;
const HARI_PEKAN = 7;
const MS_HARI = 86_400_000;
const JAM_TAMPIL_AWAL = 7; // jam buka dan tutup UKK; jadi pengaturan fasilitas nanti
const JAM_TAMPIL_AKHIR = 15;
const KODE_BATUK_PILEK = "J06.9";
const AKAN_DATANG_MAKS = 3;
const MENUNGGU_MAKS = 3;
const MENIT_MS = 60_000;
const jamFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: ZONA_KLINIK });
const jamKlinik = (d: Date): number => Number(jamFormat.format(d));

export type Tugas = { id: string; ikon: string; peringatan: boolean; judul: string; ket: Teks | string; tombol: string; href: string };
export type KotakAngka = { label: string; ikon: string; angka: string; persen?: number; rendah?: boolean };
export type Beranda = {
  tampilan: "klinis" | "keuangan";
  sapa: string; tanggal: string; peran: string; statusUkk: "buka" | "istirahat" | "tutup";
  tugas: Tugas[]; angka: KotakAngka[]; ai: { kalimat: Teks | string; href: string };
  menunggu: { id: string; judul: string; ket: string; ingatkan: string | null }[]; akanDatang: { id: string; tanggal: string; bulan: string; judul: string }[];
  antrean: BarisAntre[]; perJam: { jam: number; n: number }[];
};

const namaPendekObat = (nama: string) => nama.split(" ")[0];
const tahapTeks: Record<string, string> = { draf: "masih disusun perawat", talangan: "menunggu uang diganti", diajukan: "menunggu persetujuan keuangan", menunggu_pimpinan: "menunggu persetujuan pimpinan", disetujui: "disetujui, menunggu dibelanjakan", dibelanjakan: "dibelanjakan, menunggu barang diterima" };

/** Berkas belanja yang sedang di tangan orang lain (bukan giliran sesi ini), dengan tautan WhatsApp ke pemegang gilirannya bila nomornya ada. */
export async function menungguOrangLain(conn: Conn, s: Pick<SesiAktif, "klinikId" | "izin">) {
  const [{ baris }, penerima] = await Promise.all([daftarBerkas(conn, s.klinikId, s.izin, { status: "jalan", halaman: 1 }), penerimaPerTahap(conn, s.klinikId)]);
  return baris.filter((b) => b.tahap !== "selesai" && !punyaGiliran(s.izin, b.tahap)).slice(0, MENUNGGU_MAKS).map((b) => {
    const dituju = penerima[b.tahap];
    const ingatkan = dituju?.telepon ? `${linkWhatsApp(dituju.telepon)}?text=${encodeURIComponent(`Halo ${dituju.nama ?? dituju.peran}, ${b.judul} di SEDIA menunggu Anda.`)}` : null;
    return { id: b.id, judul: b.judul, ket: tahapTeks[b.tahap], ingatkan };
  });
}

async function akanDatang(conn: Conn, klinikId: string, hari: string) {
  const rows = await conn.select().from(kalenderKejadian).where(and(eq(kalenderKejadian.klinikId, klinikId), gte(kalenderKejadian.mulai, hari))).orderBy(asc(kalenderKejadian.mulai)).limit(AKAN_DATANG_MAKS);
  return rows.map((k) => {
    const [, bulan, tanggal] = k.mulai.split("-").map(Number);
    return { id: k.id, tanggal: String(tanggal), bulan: bulanPendek(bulan), judul: k.nama };
  });
}

/** Semua isi Beranda dalam satu baca; hak peran (data) menentukan tampilan klinis atau keuangan, tidak ada nama peran di kode. */
export async function bacaBeranda(conn: Conn, s: SesiAktif, sekarang: Date): Promise<Beranda> {
  const klinis = levelCukup(s.izin.pemeriksaan, "kerjakan");
  const hari = hariIni(sekarang);
  const [[k], masaDepan] = await Promise.all([
    conn.select({ status: klinik.statusUkk }).from(klinik).where(eq(klinik.id, s.klinikId)),
    akanDatang(conn, s.klinikId, hari),
  ]);
  const dasar = {
    sapa: `${sapaanWaktu(jamKlinik(sekarang))}, ${s.namaPendek}`,
    tanggal: `${new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONA_KLINIK }).format(sekarang)} · ${hijriah(sekarang, ZONA_KLINIK)}`,
    peran: s.jabatan, statusUkk: k?.status ?? "buka", akanDatang: masaDepan,
  };
  return klinis ? { ...dasar, ...(await bagianKlinis(conn, s, sekarang, hari)), tampilan: "klinis" } : { ...dasar, ...(await bagianKeuangan(conn, s, sekarang)), tampilan: "keuangan" };
}

async function bagianKlinis(conn: Conn, s: SesiAktif, sekarang: Date, hari: string) {
  const dasar = new Date(sekarang.getTime() - HARI_KUNJUNGAN_DASAR * MS_HARI);
  const [menunggu, selesai, riwayat, stok, draf] = await Promise.all([
    bacaMenunggu(conn, s.klinikId, sekarang),
    conn.select({ mulai: kunjungan.mulai, selesai: kunjungan.selesai, hasil: kunjungan.hasil }).from(kunjungan).innerJoin(antrean, eq(antrean.id, kunjungan.antreanId))
      .where(and(eq(kunjungan.klinikId, s.klinikId), eq(antrean.tanggal, hari), eq(kunjungan.status, "selesai"))),
    conn.select({ mulai: kunjungan.mulai, kode: kunjungan.kodePenyakit }).from(kunjungan)
      .where(and(eq(kunjungan.klinikId, s.klinikId), eq(kunjungan.status, "selesai"), gte(kunjungan.mulai, dasar))),
    bacaStokObat(s.klinikId, sekarang, conn),
    conn.select().from(berkasBelanja).where(and(eq(berkasBelanja.klinikId, s.klinikId), eq(berkasBelanja.tahap, "draf"), isNotNull(berkasBelanja.tenggat))).orderBy(asc(berkasBelanja.tenggat)),
  ]);

  const tugas: Tugas[] = [];
  for (const b of draf) {
    const n = selisihHari(hari, b.tenggat!);
    tugas.push({ id: `tenggat-${b.id}`, ikon: "kalender", peringatan: true, judul: `Ajukan “${b.judul}” ke keuangan`, ket: tenggatTeks(n, b.tenggat!), tombol: "Siapkan belanja", href: "/belanja" });
  }
  const hampir = stok.filter(hampirHabis).sort((a, b) => a.hariCukup - b.hariCukup);
  if (hampir.length) {
    const gawat = hampir[0];
    tugas.push({
      id: "stok", ikon: "obat", peringatan: true, judul: hampir.length > 1 ? `${hampir.length} obat hampir habis` : `${gawat.nama} hampir habis`,
      ket: [hampir.length > 1 ? "Paling gawat: " : "", { jenis: "obat", id: gawat.obatId, nama: gawat.nama }, `, sisa ${gawat.stok} ${gawat.satuan} · ${hariCukupTeks(gawat.hariCukup)}`], tombol: "Tinjau usulan", href: "/belanja",
    });
  }
  const dekat = stok.flatMap((o) => o.batches.map((b) => ({ o, b, hari: hariKeEd(b.ed, sekarang) }))).filter((x) => x.hari >= 0 && x.hari <= BATAS_ED_HARI).sort((a, b) => a.hari - b.hari)[0];
  if (dekat) tugas.push({ id: "pakai-dulu", ikon: "kalender", peringatan: true, judul: `Pakai dulu ${dekat.o.nama}`, ket: [`Kedaluwarsa ${dekat.hari} hari lagi · ${dekat.b.jumlah} ${dekat.o.satuan}`], tombol: "Lihat stok", href: "/stok" });

  const acuan = await bacaAcuanPenyakit(conn, s.klinikId, sekarang);
  const perJam = new Map<number, number>();
  const jamPer = new Map<number, number>();
  for (const r of riwayat) perJam.set(jamKlinik(r.mulai), (perJam.get(jamKlinik(r.mulai)) ?? 0) + 1);
  for (const r of selesai) jamPer.set(jamKlinik(r.mulai), (jamPer.get(jamKlinik(r.mulai)) ?? 0) + 1);
  const pekanIni = sekarang.getTime() - HARI_PEKAN * MS_HARI;
  const batuk = riwayat.filter((r) => r.kode?.[0] === KODE_BATUK_PILEK);
  const naik = persenNaik(batuk.filter((r) => r.mulai.getTime() >= pekanIni).length, batuk.filter((r) => r.mulai.getTime() < pekanIni).length);
  const durasi = selesai.filter((r) => r.selesai).map((r) => (r.selesai!.getTime() - r.mulai.getTime()) / MENIT_MS);
  const menunggu2 = await menungguOrangLain(conn, s);

  return {
    tugas, antrean: menunggu, menunggu: menunggu2,
    perJam: Array.from({ length: JAM_TAMPIL_AKHIR - JAM_TAMPIL_AWAL + 1 }, (_, i) => ({ jam: JAM_TAMPIL_AWAL + i, n: jamPer.get(JAM_TAMPIL_AWAL + i) ?? 0 })),
    angka: [
      { label: "Menunggu", ikon: "antre", angka: String(menunggu.length) },
      { label: "Selesai", ikon: "cek", angka: String(selesai.length) },
      { label: "Rata-rata periksa", ikon: "jam", angka: durasi.length ? `${Math.round(durasi.reduce((a, b) => a + b, 0) / durasi.length)} mnt` : "—" },
      { label: "Surat istirahat", ikon: "surat", angka: String(selesai.filter((r) => r.hasil === "istirahat").length) },
    ],
    ai: { kalimat: kalimatPerawat(jamPuncak(perJam), naik, (acuan.paket[KODE_BATUK_PILEK] ?? []).map((p) => { const o = stok.find((x) => x.nama === p.nama); return o ? { jenis: "obat" as const, id: o.obatId, nama: namaPendekObat(p.nama) } : namaPendekObat(p.nama); })), href: "/perkiraan" },
  };
}

async function bagianKeuangan(conn: Conn, s: SesiAktif, sekarang: Date) {
  const [h, usulan] = await Promise.all([
    bacaHalamanAnggaran(conn, s.klinikId, s.klinikNama, sekarang),
    daftarBerkas(conn, s.klinikId, s.izin, { status: "jalan", halaman: 1 }),
  ]);
  const { anggaran, terpakai, adaAnggaran } = h.ringkas;
  const sisa = anggaran - terpakai;
  const bolehKelola = levelCukup(s.izin.persetujuan_pesanan, "setujui");
  const diajukan = usulan.baris.filter((b) => b.tahap === "diajukan" && punyaGiliran(s.izin, "diajukan"));
  const totalUsulan = diajukan.reduce((n, b) => n + b.nilai, 0);
  const tugas: Tugas[] = [];
  if (punyaGiliran(s.izin, "menunggu_pimpinan")) {
    const menunggu = (await daftarBerkas(conn, s.klinikId, s.izin, { status: "anda", halaman: 1 })).baris.filter((b) => b.tahap === "menunggu_pimpinan");
    if (menunggu.length) tugas.push({
      id: "pimpinan", ikon: "cek", peringatan: true, judul: menunggu.length === 1 ? `Menunggu persetujuan Anda: “${menunggu[0].judul}”` : `${menunggu.length} pengajuan menunggu persetujuan Anda`,
      ket: `${rp(menunggu.reduce((n, b) => n + b.nilai, 0))} · di atas batas pimpinan`, tombol: "Buka pengajuan", href: `/belanja?status=anda${menunggu.length === 1 ? `&buka=${menunggu[0].id}` : ""}`,
    });
  }
  if (diajukan.length) {
    tugas.push({
      id: "setujui", ikon: "cek", peringatan: false, judul: diajukan.length === 1 ? `Setujui usulan “${diajukan[0].judul}”` : `Setujui ${diajukan.length} usulan belanja`,
      ket: `${rp(totalUsulan)} · ${totalUsulan <= sisa - h.ringkas.komitmen ? "masih dalam anggaran" : "melebihi sisa anggaran"}`, tombol: "Buka usulan", href: "/belanja",
    });
  }
  const belumDiganti = h.talangan.filter((t) => !t.digantiCara);
  if (belumDiganti.length && punyaGiliran(s.izin, "talangan")) {
    const t = belumDiganti[0];
    tugas.push({ id: "talangan", ikon: "uang", peringatan: true, judul: `Ganti talangan ${t.pembayar}`, ket: `${rp(t.nilai)} · ${t.tempatBeli}${belumDiganti.length > 1 ? ` · +${belumDiganti.length - 1} lagi` : ""}`, tombol: "Ganti talangan", href: "/belanja" });
  }
  const urutLalu = h.urut - 1; // bulan sebelumnya di tahun anggaran yang sama; di bulan pertama belum ada
  const bulanLalu = h.periode.bulan[urutLalu - 1]?.bulan;
  if (bolehKelola && bulanLalu !== undefined && !h.lpj[bulanLalu] && h.notaPerBulan[urutLalu - 1].jumlah > 0) {
    tugas.push({ id: "lpj", ikon: "surat", peringatan: true, judul: `Pertanggungjawaban ${bulanPenuh(bulanLalu)}`, ket: `${h.notaPerBulan[urutLalu - 1].jumlah} nota · ${rp(h.belanjaPerBulan[urutLalu - 1])}`, tombol: "Susun rekap", href: "/anggaran" });
  }
  const bulanKalender = nomorBulan(h.periode);
  const jatah = jatahPerBulan(anggaran, h.versi[0]?.pembagian ?? "pola", bulanKalender)[h.urut - 1];
  const sisaBulan = jatah - h.belanjaPerBulan[h.urut - 1];
  const totalCair = h.danaMasuk.reduce((n, d) => n + d.jumlah, 0);
  const saldo = h.kas.at(-1)?.saldo ?? 0;
  const kotak = (label: string, ikon: string, nilai: number, total: number): KotakAngka => {
    const persen = persenSisa(nilai, total);
    return { label, ikon, angka: rpJt(nilai), persen, rendah: sisaRendah(persen) };
  };
  const p = perkirakanSisaTahun({ belanjaPerBulan: h.belanjaPerBulan, bulan: bulanKalender, urut: h.urut, sisa });
  return {
    tugas, antrean: [] as BarisAntre[], perJam: [] as { jam: number; n: number }[],
    angka: [kotak(`Sisa anggaran ${bulanPendek(h.bulanBerjalan)}`, "uang", sisaBulan, jatah), kotak("Dana belanja", "dompet", saldo, totalCair), kotak(`Sisa anggaran ${h.periode.nama}`, "kalender", sisa, anggaran)],
    ai: { kalimat: kalimatKeuangan(adaAnggaran, h.periode.nama, p.akhir, bulanPenuh(h.periode.bulan.at(-1)!.bulan), rpJt), href: "/anggaran" },
    menunggu: await menungguOrangLain(conn, s),
  };
}
