// Impor data akademik: baca CSV, tebak kolom, rapikan isi sel. Murni; dipakai browser (pratinjau kolom) dan server (yang menentukan).
import { DAFTAR_HUBUNGAN, PRODI, formatHp, formatNim, rapikanNama, tanpaSapaan } from "./identitas";

export const IMPOR_BARIS_MAKS = 5000;
export const IMPOR_BYTE_MAKS = 2_000_000;
/** Body JSON: CSV ditambah pemetaan dan keputusan. */
export const IMPOR_BODY_MAKS_BYTE = 2_200_000;

export const BIDANG_IMPOR = [
  { id: "nim", label: "NIM", wajib: true },
  { id: "nama", label: "Nama", wajib: true },
  { id: "tanggalLahir", label: "Tanggal lahir", wajib: true },
  { id: "tempatLahir", label: "Tempat lahir", wajib: false },
  { id: "hp", label: "No. HP mahasiswi", wajib: true },
  { id: "alamat", label: "Alamat rumah", wajib: false },
  { id: "prodi", label: "Program studi", wajib: false },
  { id: "angkatan", label: "Angkatan", wajib: false },
  { id: "namaWali", label: "Nama wali", wajib: true },
  { id: "hpWali", label: "No. HP wali", wajib: true },
  { id: "hubunganWali", label: "Hubungan wali", wajib: false },
  { id: "status", label: "Status", wajib: false },
] as const;
export type IdBidang = (typeof BIDANG_IMPOR)[number]["id"];
export const ABAIKAN = "";
/** Satu entri per kolom file, urutan sama dengan kolom: id bidang atau ABAIKAN. */
export type Pemetaan = string[];

/** CSV tanpa pustaka: tanda kutip ganda, pemisah koma, titik koma, atau tab (ekspor Excel Indonesia memakai titik koma). */
export function bacaCsv(teks: string): string[][] {
  const t = teks.replace(/^﻿/, "");
  const baris1 = t.split(/\r?\n/, 1)[0];
  const pemisah = [",", ";", "\t"].map((c) => [c, baris1.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const hasil: string[][] = [];
  let baris: string[] = [], sel = "", kutip = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (kutip) {
      if (c === '"' && t[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === pemisah) { baris.push(sel); sel = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      baris.push(sel); sel = "";
      hasil.push(baris); baris = [];
    } else sel += c;
  }
  if (sel || baris.length) { baris.push(sel); hasil.push(baris); }
  return hasil.filter((b) => b.some((s) => s.trim()));
}

const polos = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Kamus nama kolom -> bidang: aturan, bukan AI (mahasiswi.md §9). Kolom pertama yang cocok mengambil bidangnya. */
const KAMUS: Record<IdBidang, string[]> = {
  nim: ["nim", "nomorinduk", "nomorindukmahasiswa", "noinduk"],
  nama: ["nama", "namamahasiswa", "namalengkap", "namamahasiswi"],
  tanggalLahir: ["tanggallahir", "tgllahir", "tanggallahir", "lahir"],
  tempatLahir: ["tempatlahir", "tmplahir", "kotalahir"],
  hp: ["hp", "nohp", "nomorhp", "telepon", "notelp", "nowa", "whatsapp"],
  alamat: ["alamat", "alamatasal", "alamatrumah", "alamatortu"],
  prodi: ["prodi", "programstudi", "jurusan"],
  angkatan: ["angkatan", "thnmasuk", "tahunmasuk", "tahunangkatan"],
  namaWali: ["namaortu", "namawali", "namaorangtua", "ortu", "wali"],
  hpWali: ["hportu", "hpwali", "nohportu", "teleponortu", "teleponwali", "nohpwali"],
  hubunganWali: ["hubungan", "hubunganwali", "hubunganortu"],
  status: ["status", "statusakademik", "statusmahasiswa"],
};
export function tebakPemetaan(header: string[]): Pemetaan {
  const dipakai = new Set<string>();
  return header.map((h) => {
    const id = (Object.keys(KAMUS) as IdBidang[]).find((b) => !dipakai.has(b) && KAMUS[b].includes(polos(h)));
    if (id) dipakai.add(id);
    return id ?? ABAIKAN;
  });
}

/** Galat yang menghentikan impor sebelum satu baris pun dibaca. */
export function galatPemetaan(pemetaan: Pemetaan): string[] {
  const galat: string[] = [];
  const pakai = pemetaan.filter(Boolean);
  const ganda = [...new Set(pakai.filter((b, i) => pakai.indexOf(b) !== i))];
  if (ganda.length) galat.push(`${ganda.map(labelBidang).join(", ")} dipetakan lebih dari sekali.`);
  const hilang = BIDANG_IMPOR.filter((b) => b.wajib && !pakai.includes(b.id));
  if (hilang.length) galat.push(`Kolom wajib belum dipetakan: ${hilang.map((b) => b.label).join(", ")}.`);
  return galat;
}
const labelBidang = (id: string) => BIDANG_IMPOR.find((b) => b.id === id)?.label ?? id;

/** 2003-05-05, 05/05/2003, 5-5-2003 -> 2003-05-05. Tidak dikenal: dikembalikan apa adanya supaya validasi menolaknya. */
export function normalisasiTanggal(s: string): string {
  const t = s.trim();
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : t;
}

export const prodiDariTeks = (s: string) => {
  const t = polos(s);
  return PRODI.find((p) => polos(p.nama) === t || polos(p.singkatan) === t || polos(p.kode) === t);
};
export const hubunganDariTeks = (s: string) => DAFTAR_HUBUNGAN.find((h) => polos(h) === polos(s));
export const statusDariTeks = (s: string): "aktif" | "alumni" | "nonaktif" | undefined => {
  const t = polos(s);
  return t === "aktif" ? "aktif" : ["alumni", "lulus"].includes(t) ? "alumni" : ["nonaktif", "cuti"].includes(t) ? "nonaktif" : undefined;
};

export type BarisBersih = Partial<Record<IdBidang, string>>;
/** Sel -> nilai rapi per bidang (NIM, nama, HP, tanggal dirapikan). Sel kosong tidak masuk. */
export function bersihkanBaris(sel: string[], pemetaan: Pemetaan): BarisBersih {
  const out: BarisBersih = {};
  pemetaan.forEach((id, i) => {
    const v = (sel[i] ?? "").trim();
    if (!id || !v) return;
    const b = id as IdBidang;
    out[b] = b === "nim" ? formatNim(v) : b === "nama" ? rapikanNama(v) : b === "hp" || b === "hpWali" ? formatHp(v)
      : b === "tanggalLahir" ? normalisasiTanggal(v) : b === "namaWali" ? rapikanNama(tanpaSapaan(v)) : v;
  });
  return out;
}
