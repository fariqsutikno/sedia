import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { db, Tx } from "../../db";
import { catatanAktivitas } from "../../db/schema/audit";
import { berkasBelanja, hargaBeli } from "../../db/schema/belanja";
import { batch, obat } from "../../db/schema/obat";
import { opname, opnameBaris } from "../../db/schema/opname";
import { pengguna } from "../../db/schema/orang";
import { penandaanPola } from "../../db/schema/penandaan";
import {
  HARI_KOREKSI, HARI_PEMBANDING_HARGA, HARI_PENGAWASAN_PIMPINAN, OPNAME_BERTURUT, POLA_PENGAWASAN, polaBatasPimpinan, polaHarga, polaKoreksi, polaPimpinanAkunSama, polaPimpinanHabis, polaSelisih, urutkanPola, type KunciPola, type Pola,
} from "../../lib/rumus/pola";
import { hariIni } from "../../lib/rumus/stok";
import { KEJADIAN_AKUN_DIBUAT, KEJADIAN_HAK_PIMPINAN_TANPA_PIMPINAN, KEJADIAN_PERAN_DIUBAH, KEJADIAN_PIMPINAN_HABIS, KEJADIAN_SANDI_DIATUR_ULANG } from "../pengaturan/aksesPengguna";
import { NAMA_HASIL } from "../../lib/aktivitas";
import { tambahHari } from "../../lib/tanggal";
import { catatAktivitas } from "../audit/catat";
import { levelCukup, type IzinPenuh } from "../auth/izin";
import type { Pelaku } from "../belanja/dasar";
import { GalatSedia } from "../galat";

type Conn = Tx | typeof db;
const MS_PER_HARI = 86_400_000;
const UUID_PANJANG = 36;
export const HASIL_TANDA = ["wajar", "ditindak"] as const;
export type HasilTanda = (typeof HASIL_TANDA)[number];
const DAFTAR_POLA: readonly KunciPola[] = ["selisih", "harga", "koreksi", "pimpinan_akun", "pimpinan_habis", "batas_pimpinan"];
export const adaPola = (v: unknown): v is KunciPola => DAFTAR_POLA.includes(v as KunciPola);

/** Semua pola yang terdeteksi sekarang, belum disaring tanda. Hanya uang, stok, dan catatan aktivitas; tanpa data pasien. */
export async function deteksiPola(conn: Conn, klinikId: string, sekarang: Date): Promise<Pola[]> {
  const hari = hariIni(sekarang);
  const terbaru = await conn.select({ id: opname.id }).from(opname)
    .where(and(eq(opname.klinikId, klinikId), eq(opname.status, "disetujui"))).orderBy(desc(opname.tanggal), desc(opname.createdAt)).limit(OPNAME_BERTURUT);
  const ids = terbaru.map((o) => o.id);
  const [selisih, harga, koreksi] = await Promise.all([
    ids.length < OPNAME_BERTURUT ? [] : conn.select({
      opnameId: opnameBaris.opnameId, obatId: obat.id, obat: obat.nama, satuan: obat.satuanJual,
      delta: sql<string>`${opnameBaris.diLemari} - ${opnameBaris.menurutCatatan}`,
    }).from(opnameBaris).innerJoin(batch, eq(batch.id, opnameBaris.batchId)).innerJoin(obat, eq(obat.id, batch.obatId))
      .where(and(eq(opnameBaris.klinikId, klinikId), inArray(opnameBaris.opnameId, ids))),
    conn.select({ id: hargaBeli.id, obatId: hargaBeli.obatId, obat: obat.nama, harga: hargaBeli.harga, mulai: hargaBeli.mulai, dibuat: hargaBeli.createdAt })
      .from(hargaBeli).innerJoin(obat, eq(obat.id, hargaBeli.obatId))
      .where(and(eq(hargaBeli.klinikId, klinikId), gte(hargaBeli.mulai, tambahHari(hari, -HARI_PEMBANDING_HARGA)))),
    conn.select({ id: catatanAktivitas.id, penggunaId: catatanAktivitas.penggunaId, nama: pengguna.namaPendek, lengkap: pengguna.nama })
      .from(catatanAktivitas).innerJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
      .where(and(eq(catatanAktivitas.klinikId, klinikId), eq(catatanAktivitas.jenis, "Koreksi"), gte(catatanAktivitas.waktu, new Date(sekarang.getTime() - HARI_KOREKSI * MS_PER_HARI))))
      .orderBy(desc(catatanAktivitas.waktu)),
  ]);
  const [akunSama, kejadian] = await Promise.all([bacaAkunPimpinanSama(conn, klinikId), bacaKejadianPengawas(conn, klinikId, sekarang)]);
  return urutkanPola([
    ...polaPimpinanAkunSama(akunSama),
    ...polaPimpinanHabis(kejadian.filter((k) => k.jenis === KEJADIAN_PIMPINAN_HABIS)),
    ...polaBatasPimpinan(kejadian.filter((k) => KEJADIAN_BATAS_DICURIGAI.includes(k.jenis))),
    ...polaSelisih(ids, selisih.map((s) => ({ ...s, delta: Number(s.delta) }))),
    ...polaHarga(hari, harga.map((h) => ({ ...h, dibuat: h.dibuat.getTime() }))),
    ...polaKoreksi(koreksi.map((k) => ({ id: k.id, penggunaId: k.penggunaId!, nama: k.nama ?? k.lengkap }))),
  ]);
}

/** Kejadian yang melemahkan pengawasan atas batas: Keuangan mengubah batas/hak pimpinan tanpa pimpinan, atau pimpinan yang terlarang memutuskan berkas mengubah batas. */
const KEJADIAN_BATAS_DICURIGAI = ["batas_pimpinan_diubah_keuangan", "batas_pimpinan_diubah_terlibat", KEJADIAN_HAK_PIMPINAN_TANPA_PIMPINAN];
const AKUN: Record<string, "dibuat" | "disetel ulang" | "diberi peran"> = { [KEJADIAN_AKUN_DIBUAT]: "dibuat", [KEJADIAN_SANDI_DIATUR_ULANG]: "disetel ulang", [KEJADIAN_PERAN_DIUBAH]: "diberi peran" };

/** Berkas yang disetujui akun pimpinan, padahal akun itu dibuat/disetel ulang/diberi peran oleh penyetuju (atau pencatat nota) berkas yang sama dalam jendela pengawasan. */
async function bacaAkunPimpinanSama(conn: Conn, klinikId: string) {
  const baris = await conn.execute(sql`
    select distinct on (b.id) b.id as berkas_id, b.no, c.sesudah->>'kejadian' as kejadian,
      coalesce(pim.nama_pendek, pim.nama) as pimpinan, coalesce(ke.nama_pendek, ke.nama) as keuangan
    from berkas_belanja b
    join catatan_aktivitas c on c.klinik_id = b.klinik_id and c.jenis = 'Hak akses' and c.objek_jenis = 'pengguna' and c.objek_id = b.pimpinan_oleh
      and c.sesudah->>'kejadian' in (${KEJADIAN_AKUN_DIBUAT}, ${KEJADIAN_SANDI_DIATUR_ULANG}, ${KEJADIAN_PERAN_DIUBAH})
      and c.waktu between b.pimpinan_pada - make_interval(days => ${HARI_PENGAWASAN_PIMPINAN}::int) and b.pimpinan_pada
      and (c.pengguna_id = b.diputus_oleh or exists (select 1 from nota n where n.berkas_id = b.id and n.dicatat_oleh = c.pengguna_id))
    join pengguna pim on pim.id = b.pimpinan_oleh
    join pengguna ke on ke.id = c.pengguna_id
    where b.klinik_id = ${klinikId} and b.pimpinan_oleh is not null
    order by b.id, c.waktu desc`);
  return [...baris].map((r) => ({ berkasId: String(r.berkas_id), no: String(r.no), pimpinan: String(r.pimpinan), keuangan: String(r.keuangan), akun: AKUN[String(r.kejadian)] }));
}

/** Kejadian yang melemahkan pengawasan: pimpinan terakhir dinonaktifkan, batas pimpinan diubah Keuangan tanpa pimpinan (dalam jendela pengawasan). */
async function bacaKejadianPengawas(conn: Conn, klinikId: string, sekarang: Date) {
  const baris = await conn.select({ id: catatanAktivitas.id, apa: catatanAktivitas.apa, jenis: sql<string>`${catatanAktivitas.sesudah}->>'kejadian'`, nama: pengguna.namaPendek, lengkap: pengguna.nama })
    .from(catatanAktivitas).leftJoin(pengguna, eq(pengguna.id, catatanAktivitas.penggunaId))
    .where(and(eq(catatanAktivitas.klinikId, klinikId), gte(catatanAktivitas.waktu, new Date(sekarang.getTime() - HARI_PENGAWASAN_PIMPINAN * MS_PER_HARI)),
      sql`${catatanAktivitas.sesudah}->>'kejadian' in (${sql.join([KEJADIAN_PIMPINAN_HABIS, ...KEJADIAN_BATAS_DICURIGAI].map((k) => sql`${k}`), sql`, `)})`))
    .orderBy(desc(catatanAktivitas.waktu));
  return baris.map((b) => ({ id: b.id, apa: b.apa, jenis: b.jenis, oleh: b.nama ?? b.lengkap ?? "Sistem" }));
}

/** Siapa memeriksa apa: pola uang/stok oleh pemegang hak menyetujui selisih (Keuangan); pola pengawasan ditandai hanya pimpinan, dilihat juga Keuangan. Tanpa `izin` = tanpa saringan. */
const bolehLihatPola = (izin: IzinPenuh | undefined, pola: KunciPola): boolean => !izin || (POLA_PENGAWASAN.includes(pola)
  ? levelCukup(izin.persetujuan_pimpinan, "setujui") || levelCukup(izin.selisih_stok, "setujui") : levelCukup(izin.selisih_stok, "setujui"));
const bolehTandaiPola = (izin: IzinPenuh | undefined, pola: KunciPola): boolean => !izin || (POLA_PENGAWASAN.includes(pola)
  ? levelCukup(izin.persetujuan_pimpinan, "setujui") && !levelCukup(izin.persetujuan_pesanan, "setujui") : levelCukup(izin.selisih_stok, "setujui"));
export const bolehMelihatPerluDicek = (izin: IzinPenuh): boolean => levelCukup(izin.selisih_stok, "setujui") || levelCukup(izin.persetujuan_pimpinan, "setujui");

export type PerluDicek = { belum: (Pola & { bolehTandai: boolean })[]; sudah: { pola: KunciPola; judul: string; obyek: string; hasil: HasilTanda }[] };

/** Pola belum ditandai, dan yang sudah ditandai (terbaru dulu). Satu kejadian ditandai sekali; kejadian baru dari pola yang sama muncul lagi. */
export async function bacaPerluDicek(conn: Conn, klinikId: string, sekarang: Date, izin?: IzinPenuh): Promise<PerluDicek> {
  const [semua, tanda] = await Promise.all([
    deteksiPola(conn, klinikId, sekarang),
    conn.select().from(penandaanPola).where(eq(penandaanPola.klinikId, klinikId)).orderBy(desc(penandaanPola.createdAt)),
  ]);
  const sudahKunci = new Set(tanda.map((t) => `${t.pola}|${t.kunci}`));
  return {
    belum: semua.filter((p) => bolehLihatPola(izin, p.pola) && !sudahKunci.has(`${p.pola}|${p.kunci}`)).map((p) => ({ ...p, bolehTandai: bolehTandaiPola(izin, p.pola) })),
    sudah: tanda.filter((t) => bolehLihatPola(izin, t.pola as KunciPola)).map((t) => ({ pola: t.pola as KunciPola, judul: t.judul, obyek: t.obyek, hasil: t.hasil })),
  };
}

/** Pola yang ditandai harus benar-benar sedang terdeteksi; teksnya dari server, bukan dari permintaan. */
export async function tandaiPola(tx: Tx, p: Pelaku, m: { pola: KunciPola; kunci: string; hasil: HasilTanda }, sekarang: Date, izin?: IzinPenuh): Promise<void> {
  if (!bolehTandaiPola(izin, m.pola)) throw new GalatSedia("TIDAK_ADA_IZIN");
  if (izin && POLA_PENGAWASAN.includes(m.pola)) {
    // Yang diawasi tidak menandai pengawasan atas dirinya: pemegang hak Keuangan, dan akun pimpinan yang disorot polanya.
    if (levelCukup(izin.persetujuan_pesanan, "setujui")) throw new GalatSedia("TIDAK_ADA_IZIN");
    if (m.pola === "pimpinan_akun") {
      const [b] = await tx.select({ pimpinan: berkasBelanja.pimpinanOleh }).from(berkasBelanja).where(and(eq(berkasBelanja.klinikId, p.klinikId), eq(berkasBelanja.id, m.kunci.slice(0, UUID_PANJANG))));
      if (b?.pimpinan === p.penggunaId) throw new GalatSedia("TIDAK_ADA_IZIN");
    }
  }
  const ada = (await deteksiPola(tx, p.klinikId, sekarang)).find((x) => x.pola === m.pola && x.kunci === m.kunci);
  if (!ada) throw new GalatSedia("TIDAK_DITEMUKAN");
  const [sudah] = await tx.select({ id: penandaanPola.id }).from(penandaanPola)
    .where(and(eq(penandaanPola.klinikId, p.klinikId), eq(penandaanPola.pola, m.pola), eq(penandaanPola.kunci, m.kunci)));
  if (sudah) throw new GalatSedia("SUDAH_DITANDAI");
  await tx.insert(penandaanPola).values({ klinikId: p.klinikId, createdBy: p.penggunaId, pola: m.pola, kunci: m.kunci, judul: ada.judul, obyek: ada.obyek, hasil: m.hasil });
  await catatAktivitas(tx, {
    klinikId: p.klinikId, penggunaId: p.penggunaId, jenis: "Perlu dicek", objekJenis: "pola", objekId: null,
    apa: `${ada.judul} · ${ada.obyek}`, sebelum: "Perlu dicek", sesudah: NAMA_HASIL[m.hasil],
  });
}
