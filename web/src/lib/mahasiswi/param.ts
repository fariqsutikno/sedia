// Parameter daftar Mahasiswi: dibaca dari URL (halaman) dan dipakai server (saringan). Tanpa import server.
import { ASRAMA, CARI_PANJANG_MIN, PRODI } from "./identitas";

export const BARIS_PER_HALAMAN = 20;
const CARI_PANJANG_MAKS = 100;
const ANGKATAN_MIN = 1900;
const ANGKATAN_MAKS = 3000;
export const TAB = ["mahasiswi", "pegawai"] as const;
export const STATUS_SARING = ["aktif", "alumni", "nonaktif", "semua"] as const;
export const SARING_PIL = ["alergi", "kronis", "belumSetuju", "belumLengkap"] as const;
export type TabOrang = (typeof TAB)[number];
export type StatusSaring = (typeof STATUS_SARING)[number];
export type ParamDaftar = {
  tab: TabOrang; cari: string; asrama: string; angkatan: number | null; prodi: string; status: StatusSaring;
  alergi: boolean; kronis: boolean; belumSetuju: boolean; belumLengkap: boolean; hal: number; // hal dari 0
};
export const PARAM_BAWAAN: ParamDaftar = {
  tab: "mahasiswi", cari: "", asrama: "", angkatan: null, prodi: "", status: "aktif",
  alergi: false, kronis: false, belumSetuju: false, belumLengkap: false, hal: 0,
};

const dalam = <T extends string>(daftar: readonly T[], v: string | undefined, awal: T): T => (daftar.includes(v as T) ? (v as T) : awal);

/** Nilai tak dikenal jatuh ke bawaan (URL boleh diketik orang). */
export function bacaParamDaftar(ambil: (k: string) => string | undefined): ParamDaftar {
  const angkatan = Number(ambil("angkatan"));
  const hal = Number(ambil("hal"));
  return {
    tab: dalam(TAB, ambil("tab"), "mahasiswi"),
    cari: (ambil("q") ?? "").trim().slice(0, CARI_PANJANG_MAKS),
    asrama: ASRAMA.some((a) => a.nama === ambil("asrama")) ? ambil("asrama")! : "",
    angkatan: Number.isInteger(angkatan) && angkatan > ANGKATAN_MIN && angkatan < ANGKATAN_MAKS ? angkatan : null,
    prodi: PRODI.some((p) => p.nama === ambil("prodi")) ? ambil("prodi")! : "",
    status: dalam(STATUS_SARING, ambil("status"), "aktif"),
    alergi: ambil("alergi") === "1", kronis: ambil("kronis") === "1",
    belumSetuju: ambil("belumSetuju") === "1", belumLengkap: ambil("belumLengkap") === "1",
    hal: Number.isInteger(hal) && hal > 0 ? hal : 0,
  };
}

/** Kebalikan bacaParamDaftar: hanya yang berbeda dari bawaan masuk URL. */
export function paramKeQuery(p: ParamDaftar): string {
  const q = new URLSearchParams();
  const b = PARAM_BAWAAN;
  if (p.tab !== b.tab) q.set("tab", p.tab);
  if (p.cari) q.set("q", p.cari);
  if (p.asrama) q.set("asrama", p.asrama);
  if (p.angkatan) q.set("angkatan", String(p.angkatan));
  if (p.prodi) q.set("prodi", p.prodi);
  if (p.status !== b.status) q.set("status", p.status);
  for (const k of SARING_PIL) if (p[k]) q.set(k, "1");
  if (p.hal) q.set("hal", String(p.hal));
  return q.toString();
}

export const cariBerlaku = (cari: string): boolean => cari.trim().length >= CARI_PANJANG_MIN;
/** §8.3: ada saringan bila beda dari bawaan, atau teks cari berlaku (hal tidak dihitung). */
export const adaSaring = (p: ParamDaftar): boolean =>
  cariBerlaku(p.cari) || paramKeQuery({ ...p, cari: "", hal: 0, tab: PARAM_BAWAAN.tab }) !== "";
