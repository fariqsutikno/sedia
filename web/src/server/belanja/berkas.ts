import { tglPendek } from "../../lib/tanggal";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { Tx } from "../../db";
import { barisBelanja, berkasBelanja } from "../../db/schema/belanja";
import { obat } from "../../db/schema/obat";
import { bolehMemutuskanSebagaiPimpinan, perluPemisahanTugas } from "../../lib/aturanBelanja";
import { rp } from "../../lib/format";
import { perluPersetujuanPimpinan } from "../../lib/rumus/anggaran";
import { hitungPutusan, jumlahDisetujui, type Putusan } from "../../lib/rumus/belanja";
import { hariIni } from "../../lib/rumus/stok";
import { bulanTahun, tambahHari } from "../../lib/tanggal";
import { GalatSedia } from "../galat";
import { bacaBatasUang } from "./batas";
import { SAAT_INI, barisBerkas, catatBerkas, jejakUbah, kunciBerkas, penggunaAktif, type Berkas, type Pelaku } from "./dasar";
import { hargaTerakhirPerObat } from "./harga";
import { adaPimpinanYangBisa, pencatatNota } from "./kelebihan";
import { nomorBerikut } from "./nomor";
import { tutupBilaTuntas } from "./penerimaan";
import { saranBaru, saranBelanja, type KelompokSaran } from "./saran";

const TENGGAT_MAKS_HARI = 14; // pilihan tanggal belanja gabungan: hari ini, saran, +7, +14
const TENGGAT_BAWAAN_HARI = 7; // belanja gabungan tanpa batas ajukan yang terbaca

const tolak = (pesan: string) => new GalatSedia("BELANJA_TIDAK_SAH", { pesan });

export async function buatBerkas(tx: Tx, p: Pelaku, b: {
  jenis: Berkas["jenis"]; judul: string; tahap: Berkas["tahap"]; sekarang: Date; tenggat?: string;
}): Promise<Berkas> {
  const hari = hariIni(b.sekarang);
  const no = await nomorBerikut(tx, p.klinikId, "berkas_belanja", hari);
  const diajukan = b.tahap === "diajukan";
  const [baru] = await tx.insert(berkasBelanja).values({
    klinikId: p.klinikId, no, jenis: b.jenis, judul: b.judul, tahap: b.tahap, tenggat: b.tenggat, createdBy: p.penggunaId, createdAt: SAAT_INI,
    ...(diajukan && { diajukanOleh: p.penggunaId, diajukanPada: b.sekarang }),
  }).returning();
  await catatBerkas(tx, baru, p.penggunaId, "Membuat pengajuan");
  return baru;
}

/** "+ Pengajuan rutin": satu draf rutin saja; bila sudah ada, yang itu dibuka. */
export async function buatRutin(tx: Tx, p: Pelaku, sekarang: Date): Promise<{ berkas: Berkas; sudahAda: boolean }> {
  const [ada] = await tx.select().from(berkasBelanja)
    .where(and(eq(berkasBelanja.klinikId, p.klinikId), eq(berkasBelanja.jenis, "rutin"), eq(berkasBelanja.tahap, "draf")));
  if (ada) return { berkas: ada, sudahAda: true };
  const berkas = await buatBerkas(tx, p, { jenis: "rutin", tahap: "draf", sekarang, judul: `Belanja rutin ${bulanTahun(hariIni(sekarang))}` });
  return { berkas, sudahAda: false };
}

/** Berkas draf berisi saran SEDIA ✦ untuk satu kelompok: rutin ("Jadwalkan belanja gabungan") atau mendesak. */
export async function susunDariSaran(tx: Tx, p: Pelaku, berkasId: string | null, kelompok: Extract<KelompokSaran, "rutin" | "mendesak">, sekarang: Date, pilihanHari?: number): Promise<Berkas> {
  const saran = saranBaru(await saranBelanja(tx, p.klinikId, sekarang)).filter((s) => s.kelompok === kelompok);
  if (!saran.length) throw tolak(kelompok === "mendesak" ? "Tidak ada obat mendesak." : "Tidak ada obat yang perlu dibelanjakan.");
  const hari = hariIni(sekarang);
  const lewat = Math.min(TENGGAT_BAWAAN_HARI, ...saran.flatMap((s) => (s.batasAjukanHari === null ? [] : [s.batasAjukanHari])));
  if (pilihanHari !== undefined && (!Number.isInteger(pilihanHari) || pilihanHari < 0 || pilihanHari > TENGGAT_MAKS_HARI)) throw tolak("Tanggal pengajuan di luar pilihan.");
  const tenggat = kelompok === "mendesak" ? hari : tambahHari(hari, pilihanHari ?? lewat);
  const berkas = berkasId
    ? await kunciBerkas(tx, p.klinikId, berkasId, ["draf"])
    : await buatBerkas(tx, p, { jenis: kelompok === "mendesak" ? "mendesak" : "rutin", tahap: "draf", sekarang, judul: `Belanja mendesak · ${saran.length} obat` });
  await tx.insert(barisBelanja).values(saran.map((s) => ({
    klinikId: p.klinikId, berkasId: berkas.id, obatId: s.obatId, qty: s.jumlah, qtyAwal: s.jumlah, qtyDisetujui: s.jumlah,
    asal: "sedia" as const, rinci: s.rinci, createdBy: p.penggunaId, createdAt: SAAT_INI,
  }))).onConflictDoNothing();
  await tx.update(berkasBelanja).set({ tenggat, ...jejakUbah(berkasBelanja, p.penggunaId) }).where(eq(berkasBelanja.id, berkas.id));
  await catatBerkas(tx, berkas, null, kelompok === "mendesak"
    ? "Menyusun pengajuan mendesak: stok habis sebelum barang sempat datang"
    : `Menyusun belanja gabungan dari stok, pemakaian, dan waktu tunggu; diajukan paling lambat ${tglPendek(tenggat)}`);
  return { ...berkas, tenggat };
}

export async function tambahBaris(tx: Tx, p: Pelaku, berkasId: string, b: { obatId: string; qty: number; alasan?: string }): Promise<void> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["draf"]);
  const [o] = await tx.select({ id: obat.id }).from(obat).where(and(eq(obat.id, b.obatId), eq(obat.klinikId, p.klinikId), eq(obat.aktif, true)));
  if (!o) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [ada] = await tx.select().from(barisBelanja).where(and(eq(barisBelanja.berkasId, berkas.id), eq(barisBelanja.obatId, b.obatId)));
  if (ada && !ada.dihapus) throw tolak("Obat ini sudah ada di pengajuan.");
  if (ada) {
    await tx.update(barisBelanja).set({ dihapus: false, qty: b.qty, qtyDisetujui: b.qty, ...jejakUbah(barisBelanja, p.penggunaId) })
      .where(eq(barisBelanja.id, ada.id));
    return;
  }
  await tx.insert(barisBelanja).values({
    klinikId: p.klinikId, berkasId: berkas.id, obatId: b.obatId, qty: b.qty, qtyAwal: b.qty, qtyDisetujui: b.qty,
    asal: "perawat", alasan: b.alasan, createdBy: p.penggunaId, createdAt: SAAT_INI,
  });
}

async function barisDraf(tx: Tx, p: Pelaku, berkasId: string, barisId: string): Promise<void> {
  await kunciBerkas(tx, p.klinikId, berkasId, ["draf"]);
  const [b] = await tx.select({ id: barisBelanja.id }).from(barisBelanja).where(and(eq(barisBelanja.id, barisId), eq(barisBelanja.berkasId, berkasId)));
  if (!b) throw new GalatSedia("TIDAK_DITEMUKAN");
}

export async function ubahJumlah(tx: Tx, p: Pelaku, berkasId: string, barisId: string, qty: number): Promise<void> {
  await barisDraf(tx, p, berkasId, barisId);
  await tx.update(barisBelanja).set({ qty, qtyDisetujui: qty, ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(eq(barisBelanja.id, barisId));
}

export async function hapusBaris(tx: Tx, p: Pelaku, berkasId: string, barisId: string): Promise<void> {
  await barisDraf(tx, p, berkasId, barisId);
  await tx.update(barisBelanja).set({ dihapus: true, ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(eq(barisBelanja.id, barisId));
}

/** Reset ke saran SEDIA ✦: jumlah awal dan baris yang dihapus kembali; obat tambahan perawat tidak berubah. */
export async function resetKeSaran(tx: Tx, p: Pelaku, berkasId: string): Promise<void> {
  await kunciBerkas(tx, p.klinikId, berkasId, ["draf"]);
  await tx.update(barisBelanja).set({ qty: sql`${barisBelanja.qtyAwal}`, qtyDisetujui: sql`${barisBelanja.qtyAwal}`, dihapus: false, ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(and(eq(barisBelanja.berkasId, berkasId), eq(barisBelanja.asal, "sedia")));
}

export async function ajukan(tx: Tx, p: Pelaku, berkasId: string, sekarang: Date): Promise<Berkas> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["draf"]);
  const baris = (await barisBerkas(tx, berkas.id)).filter((b) => !b.dihapus);
  const terisi = baris.filter((b) => b.qty > 0);
  if (!terisi.length) throw new GalatSedia("BELANJA_KOSONG");
  // Baris berjumlah 0 dibuang; yang SEDIA dan berubah dihitung ke catatan sebagai "berbeda dari usulan SEDIA".
  const beda = (await barisBerkas(tx, berkas.id)).filter((b) => b.asal === "sedia" && (b.dihapus || b.qty !== b.qtyAwal)).length;
  await tx.update(barisBelanja).set({ dihapus: true }).where(and(eq(barisBelanja.berkasId, berkas.id), eq(barisBelanja.qty, 0)));
  await tx.update(barisBelanja).set({ putusan: "setuju", qtyDisetujui: sql`${barisBelanja.qty}`, ...jejakUbah(barisBelanja, p.penggunaId) })
    .where(and(eq(barisBelanja.berkasId, berkas.id), eq(barisBelanja.dihapus, false)));
  const harga = await hargaTerakhirPerObat(tx, p.klinikId);
  const nilai = terisi.reduce((s, b) => s + b.qty * (harga.get(b.obatId) ?? 0), 0);
  const [baru] = await tx.update(berkasBelanja).set({
    tahap: "diajukan", alasanTolak: null, tenggat: null, diajukanOleh: p.penggunaId, diajukanPada: sekarang,
    ...jejakUbah(berkasBelanja, p.penggunaId),
  }).where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Mengajukan ${rp(nilai)}${beda ? ` · ${beda} berbeda dari usulan SEDIA` : ""}`);
  return baru;
}

/** Perawat membatalkan pengajuan yang belum diputus keuangan. Tidak ada hapus (tabel append-only): berkas dan barisnya tetap, tahap jadi Dibatalkan. */
export async function batalkan(tx: Tx, p: Pelaku, berkasId: string, alasan?: string): Promise<Berkas> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["draf", "diajukan"]);
  const [baru] = await tx.update(berkasBelanja).set({ tahap: "dibatalkan", tenggat: null, ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Membatalkan pengajuan${alasan ? `: ${alasan}` : ""}`, { alasan, sebelum: { tahap: berkas.tahap }, sesudah: { tahap: baru.tahap } });
  return baru;
}

export type MasukanPutusan = { barisId: string; putusan: Putusan; qty?: number; alasan?: string };

/** Kolom yang dikosongkan tiap berkas keluar dari putusan Keuangan (kembali ke draf atau ke diajukan): keputusan lama tidak berlaku lagi. */
const PUTUSAN_BATAL = { diputusOleh: null, diputusPada: null, disetujuiSendiri: false, nilaiMenunggu: null, nilaiDisetujui: null, alasanPimpinan: null, tahapSebelum: null } as const;

/**
 * Keuangan memutuskan tiap baris lalu menyetujui. Hanya tahap Diajukan; melebihi sisa anggaran tidak memblokir.
 * Di atas batas pimpinan berkas belum disetujui: pindah ke Menunggu pimpinan dengan nilai dibekukan; pimpinan memutuskan lewat `pimpinanSetujui`.
 */
export async function setujui(tx: Tx, p: Pelaku, berkasId: string, putusan: MasukanPutusan[], sekarang: Date): Promise<Berkas> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["diajukan"]);
  const sendiri = berkas.diajukanOleh === p.penggunaId;
  if (sendiri && perluPemisahanTugas(await penggunaAktif(tx, p.klinikId))) throw new GalatSedia("SETUJUI_SENDIRI");
  const baris = (await barisBerkas(tx, berkas.id)).filter((b) => !b.dihapus);
  const putus = new Map(putusan.map((m) => [m.barisId, m]));
  if ([...putus.keys()].some((id) => !baris.some((b) => b.id === id))) throw new GalatSedia("DATA_TIDAK_SAH");
  const hasil = baris.map((b) => {
    const m = putus.get(b.id);
    const keputusan = m?.putusan ?? "setuju";
    return { b, putusan: keputusan, qtyDisetujui: jumlahDisetujui(keputusan, b.qty, m?.qty), alasan: keputusan === "setuju" ? null : m?.alasan?.trim() || null };
  });
  if (!hasil.some((h) => h.putusan !== "tunda" && h.qtyDisetujui > 0)) throw new GalatSedia("TIDAK_ADA_YANG_DISETUJUI");
  const harga = await hargaTerakhirPerObat(tx, p.klinikId);
  const nilai = hasil.reduce((s, h) => s + (h.putusan === "tunda" ? 0 : h.qtyDisetujui * (harga.get(h.b.obatId) ?? 0)), 0);
  const keTahapPimpinan = perluPersetujuanPimpinan(nilai, (await bacaBatasUang(tx, p.klinikId)).pimpinan);
  if (keTahapPimpinan && !(await adaPimpinanYangBisa(tx, berkas, p.penggunaId))) throw new GalatSedia("TIDAK_ADA_PIMPINAN");
  for (const h of hasil) {
    await tx.update(barisBelanja).set({ putusan: h.putusan, qtyDisetujui: h.qtyDisetujui, alasanPutusan: h.alasan, ...jejakUbah(barisBelanja, p.penggunaId) })
      .where(eq(barisBelanja.id, h.b.id));
  }
  const [baru] = await tx.update(berkasBelanja).set({
    tahap: keTahapPimpinan ? "menunggu_pimpinan" : "disetujui", diputusOleh: p.penggunaId, diputusPada: sekarang, disetujuiSendiri: sendiri,
    nilaiMenunggu: keTahapPimpinan ? nilai : null, nilaiDisetujui: nilai, alasanPimpinan: null, ...jejakUbah(berkasBelanja, p.penggunaId),
  }).where(eq(berkasBelanja.id, berkas.id)).returning();
  const n = hitungPutusan(hasil);
  const ringkas = `${rp(nilai)} · ${n.setuju} disetujui, ${n.kurang} dikurangi, ${n.tunda} ditunda${sendiri ? " · disetujui sendiri" : ""}`;
  await catatBerkas(tx, baru, p.penggunaId, keTahapPimpinan ? `Menyetujui dan meneruskan ke pimpinan (di atas batas): ${ringkas}` : `Menyetujui ${ringkas}`,
    { sebelum: { tahap: berkas.tahap }, sesudah: { tahap: baru.tahap, disetujui_sendiri: sendiri, nilai } });
  return baru;
}

/** Pelaku tahap pimpinan: terkunci berkas, tahap benar, dan bukan orang yang menyusun, mengajukan, atau menyetujui di tahap Keuangan. */
async function kunciUntukPimpinan(tx: Tx, p: Pelaku, berkasId: string): Promise<Berkas> {
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["menunggu_pimpinan"]);
  if (!bolehMemutuskanSebagaiPimpinan(berkas, p.penggunaId, await pencatatNota(tx, berkas.id))) throw new GalatSedia("PEMISAHAN_TUGAS_PIMPINAN");
  return berkas;
}

/** Pimpinan menyetujui nilai yang dibekukan Keuangan; namanya diambil dari akun, bukan diketik. Sesudahnya berkas seperti Disetujui biasa. */
export async function pimpinanSetujui(tx: Tx, p: Pelaku, berkasId: string, sekarang: Date): Promise<Berkas> {
  const berkas = await kunciUntukPimpinan(tx, p, berkasId);
  let [baru] = await tx.update(berkasBelanja).set({ tahap: berkas.tahapSebelum ?? "disetujui", tahapSebelum: null, pimpinanOleh: p.penggunaId, pimpinanPada: sekarang, nilaiPimpinan: berkas.nilaiMenunggu, alasanPimpinan: null, ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Disetujui pimpinan ${rp(berkas.nilaiMenunggu ?? 0)}`,
    { sebelum: { tahap: berkas.tahap }, sesudah: { tahap: baru.tahap, pimpinan_id: p.penggunaId, nilai: berkas.nilaiMenunggu } });
  if (berkas.tahapSebelum === "dibelanjakan") { await tutupBilaTuntas(tx, p, berkas.id); baru = (await tx.select().from(berkasBelanja).where(eq(berkasBelanja.id, berkas.id)))[0]; } // semua nota sudah diterima: tutup
  return baru;
}

/** Kolom keluar dari Menunggu pimpinan: kembali ke tahap asal (kelebihan nota/talangan) atau ke Diajukan (persetujuan pertama, putusan Keuangan batal). */
const keluarDariPimpinan = (berkas: Berkas) => berkas.tahapSebelum
  ? { tahap: berkas.tahapSebelum, tahapSebelum: null, nilaiMenunggu: null }
  : { ...PUTUSAN_BATAL, tahap: "diajukan" as const };

/** Pimpinan mengembalikan dengan alasan. Persetujuan pertama: ke Keuangan (tahap Diajukan) untuk memutuskan ulang. Kelebihan nota/talangan: tahap asal dipulihkan, kelebihan tetap tertahan. */
export async function pimpinanKembalikan(tx: Tx, p: Pelaku, berkasId: string, alasan: string): Promise<Berkas> {
  const teks = alasan.trim();
  if (!teks) throw new GalatSedia("DATA_TIDAK_SAH");
  const berkas = await kunciUntukPimpinan(tx, p, berkasId);
  const [baru] = await tx.update(berkasBelanja).set({ ...keluarDariPimpinan(berkas), alasanPimpinan: teks, ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Pimpinan mengembalikan ke Keuangan${berkas.tahapSebelum ? " (kelebihan tidak disetujui)" : ""}: ${teks}`,
    { alasan: teks, sebelum: { tahap: berkas.tahap, nilai: berkas.nilaiMenunggu }, sesudah: { tahap: baru.tahap } });
  return baru;
}

/** Keuangan menarik berkas dari pimpinan (mis. pimpinan berhalangan atau batas diubah): kembali ke Diajukan agar diputuskan ulang. */
export async function tarikDariPimpinan(tx: Tx, p: Pelaku, berkasId: string, alasan: string): Promise<Berkas> {
  const teks = alasan.trim();
  if (!teks) throw new GalatSedia("DATA_TIDAK_SAH");
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["menunggu_pimpinan"]);
  if (berkas.tahapSebelum) throw tolak("Kelebihan nilai tidak bisa ditarik kembali; pimpinan yang memutuskan, atau koreksi nota yang keliru."); // menarik akan menghapus kelebihan dari antrean tanpa persetujuan
  const [baru] = await tx.update(berkasBelanja).set({ ...keluarDariPimpinan(berkas), ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Menarik kembali dari pimpinan: ${teks}`,
    { alasan: teks, sebelum: { tahap: berkas.tahap, nilai: berkas.nilaiMenunggu }, sesudah: { tahap: baru.tahap } });
  return baru;
}

export async function kembalikan(tx: Tx, p: Pelaku, berkasId: string, alasan: string): Promise<Berkas> {
  const teks = alasan.trim();
  if (!teks) throw new GalatSedia("DATA_TIDAK_SAH");
  const berkas = await kunciBerkas(tx, p.klinikId, berkasId, ["diajukan"]);
  await tx.update(barisBelanja).set({ putusan: "setuju", qtyDisetujui: sql`${barisBelanja.qty}`, alasanPutusan: null })
    .where(eq(barisBelanja.berkasId, berkas.id));
  const [baru] = await tx.update(berkasBelanja).set({ tahap: "draf", alasanTolak: teks, alasanPimpinan: null, ...jejakUbah(berkasBelanja, p.penggunaId) })
    .where(eq(berkasBelanja.id, berkas.id)).returning();
  await catatBerkas(tx, baru, p.penggunaId, `Mengembalikan: ${teks}`, { alasan: teks });
  return baru;
}

/** "Minta keuangan membeli": berkas mendesak yang langsung masuk tahap Diajukan. Baris yang cocok dengan saran mendesak diberi tanda SEDIA ✦. */
export async function mintaMendesak(tx: Tx, p: Pelaku, m: { baris: { obatId: string; qty: number }[]; alasan: string }, sekarang: Date): Promise<Berkas> {
  const baris = m.baris.filter((b) => b.qty > 0);
  if (!baris.length) throw tolak("Tambah minimal satu obat.");
  const [nama, saran] = await Promise.all([
    tx.select({ id: obat.id, nama: obat.nama }).from(obat).where(and(eq(obat.klinikId, p.klinikId), inArray(obat.id, baris.map((b) => b.obatId)))),
    saranBelanja(tx, p.klinikId, sekarang),
  ]);
  if (nama.length !== new Set(baris.map((b) => b.obatId)).size) throw new GalatSedia("TIDAK_ADA_IZIN");
  const pendek = nama.map((o) => o.nama.split(" ")[0]).join(", ");
  const berkas = await buatBerkas(tx, p, { jenis: "mendesak", tahap: "diajukan", sekarang, judul: `Mendesak · ${pendek}` });
  const alasan = m.alasan.trim() || "Mendesak";
  await tx.insert(barisBelanja).values(baris.map((b) => {
    const s = saran.find((x) => x.obatId === b.obatId && x.kelompok === "mendesak");
    return {
      klinikId: p.klinikId, berkasId: berkas.id, obatId: b.obatId, qty: b.qty, qtyAwal: s?.jumlah ?? b.qty, qtyDisetujui: b.qty,
      asal: s ? ("sedia" as const) : ("perawat" as const), alasan, rinci: s?.rinci, createdBy: p.penggunaId, createdAt: SAAT_INI,
    };
  }));
  await catatBerkas(tx, berkas, p.penggunaId, `Mengajukan mendesak: ${alasan}`, { alasan });
  return berkas;
}

