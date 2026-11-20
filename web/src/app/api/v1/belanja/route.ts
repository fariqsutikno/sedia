import { db } from "../../../../db";
import { daftarBerkas, STATUS_DAFTAR, type StatusDaftar } from "../../../../server/belanja/baca";
import { wajibLihatBelanja } from "../../../../server/belanja/giliran";
import { keWire } from "../../../../server/belanja/wire";
import { GalatSedia } from "../../../../server/galat";
import { bungkus, json } from "../../../../server/http";
import { ringkasanAnggaran } from "../../../../server/uang/ringkasan";

const JENIS = ["rutin", "mendesak", "talangan"] as const;
const angkaAtau = (v: string | null): number | undefined => {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new GalatSedia("DATA_TIDAK_SAH");
  return n;
};

export const GET = bungkus({}, async ({ req, sesi }) => {
  wajibLihatBelanja(sesi);
  const u = new URL(req.url).searchParams;
  const status = u.get("status") ?? "jalan";
  const jenis = u.get("jenis");
  if (!STATUS_DAFTAR.includes(status as StatusDaftar) || (jenis !== null && !JENIS.includes(jenis as (typeof JENIS)[number]))) throw new GalatSedia("DATA_TIDAK_SAH");
  const [daftar, anggaran] = await Promise.all([
    daftarBerkas(db, sesi.klinikId, sesi.izin, {
      status: status as StatusDaftar, jenis: (jenis as (typeof JENIS)[number] | null) ?? undefined, periode: /^\d{4}-\d{2}-\d{2}$/.test(u.get("periode") ?? "") ? (u.get("periode") as string) : undefined,
      cari: u.get("q") ?? undefined, talanganBelumDiganti: u.get("talangan") === "1", halaman: angkaAtau(u.get("halaman")) ?? 1,
    }),
    ringkasanAnggaran(db, sesi.klinikId, new Date()),
  ]);
  return json(keWire({ berkas: daftar.baris, total: daftar.total, anggaran }));
});
