import { and, eq, inArray } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { barisBelanja, berkasBelanja, hargaBeli, nota, pengaturanUang } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { pengguna } from "../../db/schema/orang";
import { katalogPemasok, pemasok } from "../../db/schema/pengadaan";
import { talangan } from "../../db/schema/uang";
import { bacaEd } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { hariIni } from "../../lib/rumus/stok";
import { GalatSedia } from "../galat";
import { catatTalangan, gantiTalangan } from "../uang/anggaran";
import { catatAktivitas } from "../audit/catat";
import { bacaFotoNota, bacaHasilBaca } from "./fotoNota";
import { SAAT_INI, barisBerkas, catatBerkas, jejakUbah, kunciBerkas, type Baris, type Berkas, type Pelaku } from "./dasar";
import { buatBerkas } from "./berkas";
import { nomorBerikut } from "./nomor";
import { masukkanStok } from "./penerimaan";
import { saranBelanja } from "./saran";
import { tambahVersi } from "../pengaturan/versi";

type Nota = typeof nota.$inferSelect;
const tolak = (pesan: string) => new GalatSedia("BELANJA_TIDAK_SAH", { pesan });
const bulat = (n: number) => Number.isInteger(n) && n > 0;

export async function pesan(tx: Tx, p: Pelaku, berkasId: string, barisId: string, tempat: string): Promise<void> {
  const teks = tempat.trim();
  if (!teks) throw tolak("Pilih tempat pesan.");
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["disetujui"]);
  const [b] = await tx.update(barisBelanja).set({ status: "dipesan", tempatPesan: teks, ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(and(eq(barisBelanja.id, barisId), eq(barisBelanja.berkasId, berkas.id), eq(barisBelanja.status, "belum"))).returning();
  if (!b) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  await catatBerkas(tx, berkas, p.penggunaId, `Memesan ${await namaObat(tx, b)} di ${teks}; menunggu barang`);
}

const namaObat = async (tx: Tx, b: Pick<Baris, "obatId">) => (await tx.select({ nama: obat.nama }).from(obat).where(eq(obat.id, b.obatId)))[0].nama;

/** Tidak tersedia di mana pun: baris ikut pengajuan berikutnya. */
export async function tidakTersedia(tx: Tx, p: Pelaku, berkasId: string, barisId: string): Promise<void> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["disetujui"]);
  const [b] = await tx.update(barisBelanja).set({ status: "tidak_tersedia", ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(and(eq(barisBelanja.id, barisId), eq(barisBelanja.berkasId, berkas.id), inArray(barisBelanja.status, ["belum", "dipesan"]))).returning();
  if (!b) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  await catatBerkas(tx, berkas, p.penggunaId, `${await namaObat(tx, b)} tidak tersedia; ikut pengajuan berikutnya`);
  await majuBilaTuntas(tx, p, berkas);
}

/** Semua baris yang tidak ditunda sudah Dibeli atau Tidak tersedia, dan ada minimal satu nota: berkas pindah ke Dibelanjakan. */
async function majuBilaTuntas(tx: Tx, p: Pelaku, berkas: Berkas): Promise<boolean> {
  const baris = (await barisBerkas(tx, berkas.id)).filter((b) => !b.dihapus && b.putusan !== "tunda");
  const adaNota = (await tx.select({ id: nota.id }).from(nota).where(eq(nota.berkasId, berkas.id))).length > 0;
  if (!adaNota || !baris.every((b) => b.status === "dibeli" || b.status === "tidak_tersedia")) return false;
  await tx.update(berkasBelanja).set({ tahap: "dibelanjakan", ...jejakUbah(berkasBelanja, p.penggunaId) }).where(eq(berkasBelanja.id, berkas.id));
  return true;
}

type IsiNota = { barisId: string; jumlah: number; harga: number };

/** Nota + harga terakhir baru (riwayat dan katalog pemasok) + talangan bila sumbernya uang perawat. Dipakai Catat nota dan Beli mendesak. */
async function simpanNota(tx: Tx, p: Pelaku, berkas: Berkas, m: {
  tempatBeli: string; pemasokId?: string; sumber: "dana_belanja" | "talangan"; dibayarOlehId: string;
  isi: { obatId: string; jumlah: number; harga: number }[]; sekarang: Date; diterimaLangsung: boolean; fotoKunci?: string; hasilBaca?: unknown;
}): Promise<Nota> {
  const hari = hariIni(m.sekarang);
  const total = m.isi.reduce((s, i) => s + i.jumlah * i.harga, 0);
  const [baru] = await tx.insert(nota).values({
    klinikId: p.klinikId, no: await nomorBerikut(tx, p.klinikId, "nota", hari), berkasId: berkas.id, pemasokId: m.pemasokId, tempatBeli: m.tempatBeli,
    tanggal: hari, nilai: total, sumber: m.sumber, dicatatOleh: p.penggunaId, createdBy: p.penggunaId, createdAt: SAAT_INI,
    fotoKunci: m.fotoKunci, hasilBaca: m.hasilBaca,
    ...(m.diterimaLangsung && { diterimaOleh: p.penggunaId, diterimaPada: m.sekarang }),
  }).returning();
  for (const i of m.isi) {
    await tx.insert(hargaBeli).values({
      klinikId: p.klinikId, obatId: i.obatId, pemasokId: m.pemasokId, tempatBeli: m.tempatBeli, harga: i.harga, mulai: hari,
      oleh: p.penggunaId, notaId: baru.id, createdBy: p.penggunaId, createdAt: m.sekarang,
    });
    if (m.pemasokId) {
      await tx.insert(katalogPemasok).values({ klinikId: p.klinikId, pemasokId: m.pemasokId, obatId: i.obatId, hargaTerakhir: i.harga, fakturTerakhirTgl: hari })
        .onConflictDoUpdate({ target: [katalogPemasok.pemasokId, katalogPemasok.obatId], set: { hargaTerakhir: i.harga, fakturTerakhirTgl: hari, ...jejakUbah(katalogPemasok, p.penggunaId) } });
    }
  }
  if (m.sumber === "talangan") {
    await catatTalangan(p.klinikId, { dibayarOlehId: m.dibayarOlehId, dibayarPada: m.sekarang, nilai: total, tempatBeli: m.tempatBeli, pemasokId: m.pemasokId, nomorNota: baru.no, notaId: baru.id }, tx);
  }
  return baru;
}

async function pastikanPemasok(tx: Tx, klinikId: string, pemasokId: string | undefined): Promise<void> {
  if (!pemasokId) return;
  const [ada] = await tx.select({ id: pemasok.id }).from(pemasok).where(and(eq(pemasok.id, pemasokId), eq(pemasok.klinikId, klinikId)));
  if (!ada) throw new GalatSedia("TIDAK_DITEMUKAN");
}

/** Keuangan mencatat nota dari satu tempat beli untuk sebagian atau semua baris yang belum dibeli. */
export async function catatNota(tx: Tx, p: Pelaku, berkasId: string, m: {
  tempatBeli: string; pemasokId?: string; sumber: "dana_belanja" | "talangan"; baris: IsiNota[]; sekarang: Date; fotoKunci?: string;
}): Promise<Nota> {
  const tempat = m.tempatBeli.trim();
  if (!tempat) throw tolak("Pilih tempat beli.");
  if (!m.baris.length || !m.baris.every((i) => bulat(i.jumlah) && bulat(i.harga)) || new Set(m.baris.map((i) => i.barisId)).size !== m.baris.length) {
    throw tolak("Centang obat yang ada di nota.");
  }
  if (m.fotoKunci && !(await bacaFotoNota(p.klinikId, m.fotoKunci))) throw tolak("Foto nota tidak ditemukan. Unggah ulang fotonya.");
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["disetujui"]);
  await pastikanPemasok(tx, p.klinikId, m.pemasokId);
  const baris = (await barisBerkas(tx, berkas.id)).filter((b) => !b.dihapus && b.putusan !== "tunda" && (b.status === "belum" || b.status === "dipesan"));
  const dipilih = m.baris.map((i) => ({ i, b: baris.find((b) => b.id === i.barisId) }));
  if (dipilih.some((d) => !d.b)) throw new GalatSedia("TAHAP_TIDAK_SESUAI");
  const dibayarOlehId = berkas.diajukanOleh ?? berkas.createdBy;
  if (m.sumber === "talangan" && !dibayarOlehId) throw tolak("Pembayar talangan tidak diketahui.");
  const baru = await simpanNota(tx, p, berkas, {
    tempatBeli: tempat, pemasokId: m.pemasokId, sumber: m.sumber, dibayarOlehId: dibayarOlehId!, sekarang: m.sekarang, diterimaLangsung: false,
    fotoKunci: m.fotoKunci, hasilBaca: m.fotoKunci ? (await bacaHasilBaca(m.fotoKunci)) ?? undefined : undefined,
    isi: dipilih.map(({ i, b }) => ({ obatId: b!.obatId, jumlah: i.jumlah, harga: i.harga })),
  });
  for (const { i } of dipilih) {
    await tx.update(barisBelanja).set({ status: "dibeli", notaId: baru.id, qtyBeli: i.jumlah, hargaBeli: i.harga, ...jejakUbah(barisBelanja, p.penggunaId) }).where(eq(barisBelanja.id, i.barisId));
  }
  const maju = await majuBilaTuntas(tx, p, berkas);
  await catatBerkas(tx, berkas, p.penggunaId, `Mencatat nota ${baru.no} ${tempat} · ${rp(baru.nilai)} · ${m.sumber === "talangan" ? "talangan" : "dana belanja"}${m.fotoKunci ? " · dengan foto" : ""}${maju ? " · semua sudah dibeli" : ""}`,
    { jenis: m.sumber === "talangan" ? "Talangan" : "Belanja" });
  return baru;
}

/** Koreksi nota: nilai lama tidak diubah; selisih menjadi nota baru bersumber koreksi (terpakai ikut berubah). */
export async function koreksiNota(tx: Tx, p: Pelaku, berkasId: string, notaId: string, nilaiBenar: number, alasan: string, sekarang: Date): Promise<Nota> {
  const teks = alasan.trim();
  if (!teks || !Number.isInteger(nilaiBenar) || nilaiBenar < 0) throw new GalatSedia("DATA_TIDAK_SAH");
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["dibelanjakan", "selesai"]);
  if (berkas.jenis === "talangan") throw tolak("Berkas talangan tidak punya koreksi nota.");
  const semua = await tx.select().from(nota).where(and(eq(nota.berkasId, berkas.id), eq(nota.klinikId, p.klinikId)));
  const asal = semua.find((n) => n.id === notaId && n.sumber !== "koreksi");
  if (!asal) throw new GalatSedia("TIDAK_DITEMUKAN");
  if (asal.sumber === "talangan") throw tolak("Nota talangan tidak bisa dikoreksi.");
  const koreksi = semua.filter((n) => n.koreksiDariId === asal.id);
  const sekarangNilai = asal.nilai + koreksi.reduce((s, k) => s + k.nilai, 0);
  if (nilaiBenar === sekarangNilai) throw tolak("Nilai sama dengan nilai sekarang.");
  const [baru] = await tx.insert(nota).values({
    klinikId: p.klinikId, no: `${asal.no}-K${koreksi.length + 1}`, berkasId: berkas.id, pemasokId: asal.pemasokId, tempatBeli: asal.tempatBeli,
    tanggal: hariIni(sekarang), nilai: nilaiBenar - sekarangNilai, sumber: "koreksi", dicatatOleh: p.penggunaId,
    koreksiDariId: asal.id, alasanKoreksi: teks, createdBy: p.penggunaId, createdAt: SAAT_INI,
  }).returning();
  await catatBerkas(tx, berkas, p.penggunaId, `Koreksi nota ${asal.no}: ${rp(sekarangNilai)} → ${rp(nilaiBenar)} · ${teks}`, { alasan: teks });
  return baru;
}

export async function bacaBatasTalangan(tx: Tx | typeof db, klinikId: string): Promise<number | null> {
  const [r] = await tx.select({ batas: pengaturanUang.batasTalangan }).from(pengaturanUang).where(eq(pengaturanUang.klinikId, klinikId));
  return r?.batas ?? null;
}

export async function setBatasTalangan(tx: Tx, p: Pelaku, batas: number | null, sekarang: Date): Promise<void> {
  if (batas !== null && !bulat(batas)) throw new GalatSedia("DATA_TIDAK_SAH");
  const lama = await bacaBatasTalangan(tx, p.klinikId);
  if (lama === batas) return;
  await tx.insert(pengaturanUang).values({ klinikId: p.klinikId, batasTalangan: batas, createdBy: p.penggunaId })
    .onConflictDoUpdate({ target: pengaturanUang.klinikId, set: { batasTalangan: batas, ...jejakUbah(pengaturanUang, p.penggunaId) } });
  const teksBatas = (b: number | null) => (b === null ? "Tidak dibatasi" : rp(b));
  const ringkas = `${teksBatas(lama)} → ${teksBatas(batas)}`;
  await tambahVersi(tx, p, "batas", { batas }, ringkas, sekarang);
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Pengaturan", objekJenis: "pengaturan:batas", objekId: null,
    apa: `Batas persetujuan belanja · Ubah batas: ${ringkas}`, sebelum: { batas: lama }, sesudah: { batas },
  });
}

/** "Saya bayar dulu": perawat membeli dengan uang sendiri; nota, talangan, dan stok tercatat sekaligus, berkas menunggu diganti. */
export async function buatTalangan(tx: Tx, p: Pelaku, m: {
  tempatBeli: string; pemasokId?: string; alasan: string; baris: { obatId: string; jumlah: number; harga: number; ed: string }[]; sekarang: Date;
}): Promise<{ berkas: Berkas; nota: Nota }> {
  const tempat = m.tempatBeli.trim();
  if (!tempat) throw tolak("Pilih tempat beli.");
  if (!m.baris.length || !m.baris.every((b) => bulat(b.jumlah) && bulat(b.harga))) throw tolak("Tambah minimal satu obat.");
  const ed = m.baris.map((b) => bacaEd(b.ed, m.sekarang));
  if (ed.some((e) => !e)) throw new GalatSedia("ED_TIDAK_SAH");
  await pastikanPemasok(tx, p.klinikId, m.pemasokId);
  const total = m.baris.reduce((s, b) => s + b.jumlah * b.harga, 0);
  const batas = await bacaBatasTalangan(tx, p.klinikId);
  if (batas !== null && total > batas) throw new GalatSedia("MELEBIHI_BATAS_TALANGAN");

  const [obatDb, saran] = await Promise.all([
    tx.select({ id: obat.id, nama: obat.nama }).from(obat).where(and(eq(obat.klinikId, p.klinikId), inArray(obat.id, m.baris.map((b) => b.obatId)))),
    saranBelanja(tx, p.klinikId, m.sekarang),
  ]);
  if (obatDb.length !== new Set(m.baris.map((b) => b.obatId)).size) throw new GalatSedia("TIDAK_DITEMUKAN");
  const berkas = await buatBerkas(tx, p, { jenis: "talangan", tahap: "talangan", sekarang: m.sekarang, judul: `Talangan · ${obatDb.map((o) => o.nama.split(" ")[0]).join(", ")}` });
  await tx.update(berkasBelanja).set({ diajukanOleh: p.penggunaId, diajukanPada: m.sekarang }).where(eq(berkasBelanja.id, berkas.id));
  const baru = await simpanNota(tx, p, berkas, {
    tempatBeli: tempat, pemasokId: m.pemasokId, sumber: "talangan", dibayarOlehId: p.penggunaId, sekarang: m.sekarang, diterimaLangsung: true,
    isi: m.baris.map((b) => ({ obatId: b.obatId, jumlah: b.jumlah, harga: b.harga })),
  });
  const alasan = m.alasan.trim() || "Mendesak";
  for (const [n, b] of m.baris.entries()) {
    const s = saran.find((x) => x.obatId === b.obatId && x.kelompok === "mendesak");
    await tx.insert(barisBelanja).values({
      klinikId: p.klinikId, berkasId: berkas.id, obatId: b.obatId, qty: b.jumlah, qtyAwal: s?.jumlah ?? b.jumlah, qtyDisetujui: b.jumlah,
      asal: s ? "sedia" : "perawat", alasan, rinci: s?.rinci, status: "dibeli", notaId: baru.id, qtyBeli: b.jumlah, hargaBeli: b.harga,
      qtyDiterima: b.jumlah, ed: ed[n], createdBy: p.penggunaId, createdAt: SAAT_INI,
    });
    await masukkanStok(tx, p, { obatId: b.obatId, jumlah: b.jumlah, ed: ed[n]!, hargaBeli: b.harga, notaId: baru.id, sekarang: m.sekarang });
  }
  await catatBerkas(tx, berkas, p.penggunaId, `Membeli dengan uang pribadi di ${tempat}; barang langsung masuk stok`, { jenis: "Talangan", alasan });
  return { berkas, nota: baru };
}

/** Keuangan mengganti uang perawat untuk satu nota talangan (satu arah). Berkas talangan selesai. */
export async function gantiUangTalangan(tx: Tx, p: Pelaku, berkasId: string, notaId: string, cara: "transfer" | "tunai", sekarang: Date): Promise<void> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["talangan", "disetujui", "dibelanjakan", "selesai"]);
  const [t] = await tx.select({ id: talangan.id, oleh: talangan.dibayarOleh }).from(talangan)
    .where(and(eq(talangan.notaId, notaId), eq(talangan.klinikId, p.klinikId)));
  const [n] = await tx.select({ id: nota.id }).from(nota).where(and(eq(nota.id, notaId), eq(nota.berkasId, berkas.id)));
  if (!t || !n) throw new GalatSedia("TIDAK_DITEMUKAN");
  await gantiTalangan(p.klinikId, t.id, { cara, tanggal: hariIni(sekarang), olehId: p.penggunaId }, tx);
  if (berkas.tahap === "talangan") await tx.update(berkasBelanja).set({ tahap: "selesai", ...jejakUbah(berkasBelanja, p.penggunaId) }).where(eq(berkasBelanja.id, berkas.id));
  const [pembayar] = await tx.select({ nama: pengguna.namaPendek, lengkap: pengguna.nama }).from(pengguna).where(eq(pengguna.id, t.oleh));
  await catatBerkas(tx, berkas, p.penggunaId, `Mengganti uang ${pembayar.nama ?? pembayar.lengkap} · ${cara}`, { jenis: "Talangan" });
}
